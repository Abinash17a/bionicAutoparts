import { NextResponse } from "next/server";
import { waitUntil } from "@vercel/functions";
import {
  chat,
  createContext,
  ConversationContext,
  CustomerRequestRepository,
  SessionRepository,
  getSupabaseClient,
} from "@/lib/tony_beta3";
import { matchFaqIntent } from "@/lib/tony_beta3/faq";
import { decodeVin } from "@/lib/nhtsa/nhtsaService";
import { generateOptionalAiReply } from "@/lib/chatbot/optionalAi";
import {
  saveChatbotLeadToSubmissions,
  sendChatbotLeadEmail,
} from "@/lib/submissions/saveLeadSubmission";
import { sanitizeAttributionPayload } from "@/lib/attribution/clientAttribution";

const VIN_REGEX = /\b([A-HJ-NPR-Z0-9]{17})\b/i;

function buildQuickReplies(category?: string | null, context?: ConversationContext | null): string[] {
  switch (category) {
    case "GREETING":
    case "NOT_FOUND":
    case "OUT_OF_SCOPE":
    case "ASK_VEHICLE":
    case "ASK_MAKE":
      return [
        "Find a Used Engine",
        "Find a Transmission",
        "I have a VIN to decode",
        "Warranty & Shipping Info",
      ];
    case "ASK_PART":
      return ["Engine", "Transmission", "Front Bumper", "Headlight", "Side Mirror"];
    case "ASK_YEAR":
    case "ASK_MODEL":
      return ["I have a VIN to decode", "Warranty & Shipping Info"];
    case "CONFIRM":
      return ["Yes, that's right", "No, let me correct it"];
    case "ASK_NAME":
      return [];
    case "ASK_PHONE":
    case "ASK_ZIP":
      return [];
    case "REQUEST_COMPLETE":
      return [];
    default:
      if (!context?.vehicle?.manufacturer) {
        return ["Find a Used Engine", "Find a Transmission", "I have a VIN to decode"];
      }
      return [];
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const rawMessage = typeof body.message === "string" ? body.message.trim() : "";
    const sessionId = (body.session_id || body.sessionId || "").trim();
    const attribution = sanitizeAttributionPayload(body.attribution);
    const isTestMode = process.env.USA_AUTOPARTSBOT_TEST_MODE === "true";
    const hasSupabase = Boolean(getSupabaseClient());

    // 1. Prefer authoritative Firebase session state; fall back to client-supplied context
    let sessionState: ConversationContext | null = null;
    let existingSubmissionOrderId: string | null = null;

    if (!isTestMode && sessionId) {
      try {
        const { db } = await import("../../lib/firebase");
        const { doc, getDoc } = await import("firebase/firestore");
        const sessionSnap = await getDoc(doc(db, "quinbot_sessions", sessionId));
        if (sessionSnap.exists()) {
          const data = sessionSnap.data();
          if (data.status !== "reset") {
            existingSubmissionOrderId = data.submissionOrderId || null;
            sessionState = {
              vehicle: {
                manufacturer: data.vehicle?.make || data.vehicle?.manufacturer || null,
                model: data.vehicle?.model || null,
                year: data.vehicle?.year || null,
              },
              part: data.part || null,
              details: data.details || {},
              pending_confirmation: data.pending_confirmation || null,
              pending_field: data.pending_field || null,
              conversation_stage: data.conversation_stage || "vehicle",
              last_search: data.last_search || null,
              customer: data.customer || undefined,
            } as ConversationContext;
          }
        }
      } catch (err) {
        console.error("[Chat API] Firebase state recovery error (non-blocking):", err);
      }
    }

    if (!sessionState) {
      sessionState = body.session_state || body.context || null;
    }

    const workingContext: ConversationContext = sessionState
      ? JSON.parse(JSON.stringify(sessionState))
      : createContext();

    // 2. Auto-decode 17-character VINs using NHTSA vPIC service
    let decodedVinInfo: { vin: string; label: string; specs?: string } | null = null;
    let messageForBot = rawMessage;
    const vinMatch = rawMessage.match(VIN_REGEX);

    if (vinMatch) {
      const vin = vinMatch[1].toUpperCase();
      try {
        const decoded = await decodeVin(vin);
        const yearNum = decoded.modelYear ? parseInt(decoded.modelYear, 10) : null;
        if (decoded.make || decoded.model || (yearNum && !Number.isNaN(yearNum))) {
          if (decoded.make) workingContext.vehicle.manufacturer = decoded.make;
          if (decoded.model) workingContext.vehicle.model = decoded.model;
          if (yearNum && !Number.isNaN(yearNum)) workingContext.vehicle.year = yearNum;

          workingContext.details = {
            ...(workingContext.details || {}),
            vin,
            ...(decoded.displacementL ? { engine: `${decoded.displacementL}L` } : {}),
            ...(decoded.driveType ? { drivetrain: decoded.driveType } : {}),
            ...(decoded.trim ? { trim: decoded.trim } : {}),
          };

          const label = [decoded.modelYear, decoded.make, decoded.model].filter(Boolean).join(" ");
          const specs = [
            decoded.displacementL ? `${decoded.displacementL}L` : null,
            decoded.engineCylinders ? `${decoded.engineCylinders}-cyl` : null,
            decoded.driveType || null,
            decoded.trim || null,
          ]
            .filter(Boolean)
            .join(" • ");

          decodedVinInfo = { vin, label, ...(specs ? { specs } : {}) };

          // Strip VIN from text sent to entity detector so remaining words (e.g. "need engine") parse cleanly
          const stripped = rawMessage.replace(vinMatch[0], " ").replace(/\s+/g, " ").trim();
          messageForBot = stripped || `${decoded.modelYear} ${decoded.make} ${decoded.model}`.trim();
        }
      } catch (vinErr) {
        console.warn("[Chat API] NHTSA VIN decode failed, continuing normally:", vinErr);
      }
    }

    // 3. Handle FAQ questions naturally without dropping current quote context
    const faqMatch = !decodedVinInfo ? matchFaqIntent(rawMessage, workingContext) : null;
    if (faqMatch) {
      const faqResponse = {
        status: "success",
        session_id: sessionId || null,
        reply: faqMatch.reply,
        context: workingContext,
        extracted_data: {
          customer: workingContext.customer || null,
          vehicle: {
            make: workingContext.vehicle.manufacturer || null,
            manufacturer: workingContext.vehicle.manufacturer || null,
            model: workingContext.vehicle.model || null,
            year: workingContext.vehicle.year || null,
          },
          part: workingContext.part || null,
          details: workingContext.details || {},
          pending_confirmation: workingContext.pending_confirmation || null,
          pending_field: workingContext.pending_field || null,
          conversation_stage: workingContext.conversation_stage || "vehicle",
          status: workingContext.conversation_stage === "complete" ? "completed" : "in_progress",
        },
        action: "faq",
        category: faqMatch.category,
        quick_replies: faqMatch.quickReplies,
        persistence_error: false,
      };

      if (!isTestMode && sessionId) {
        waitUntil(
          appendMessagesToFirebase(sessionId, rawMessage, faqResponse).catch((err) => {
            console.error("[Chat API] Firebase FAQ message log error:", err);
          })
        );
      }

      return NextResponse.json(faqResponse);
    }

    // 4. Execute Tony Beta 3 engine (using Firebase persistence when Supabase is unconfigured)
    const chatOutput = await chat(messageForBot, {
      sessionId: sessionId || null,
      context: workingContext,
      ...(hasSupabase
        ? {}
        : {
            sessionRepository: new SessionRepository(false),
            customerRequestRepository: new CustomerRequestRepository(false),
          }),
    });

    const ctx = chatOutput.context;
    const veh = ctx?.vehicle || ({} as any);
    let replyText = chatOutput.reply;
    let finalCategory = chatOutput.category;

    // 5. Optional AI enhancement for open-ended/unmatched messages (zero cost if no key set)
    if (
      !decodedVinInfo &&
      (finalCategory === "NOT_FOUND" || finalCategory === "OUT_OF_SCOPE")
    ) {
      const aiReply = await generateOptionalAiReply(rawMessage, ctx);
      if (aiReply) {
        replyText = aiReply;
      } else if (finalCategory === "NOT_FOUND") {
        replyText =
          "I can help you get a fast quote on any recycled OEM auto part! Share your vehicle's year, make, model, and part (for example: \"2019 Ram 1500 engine\"), or paste your 17-character VIN.";
      }
    }

    // Add friendly pricing note if user asked about price alongside a specific vehicle/part
    if (
      /\b(how\s+much|price|pricing|cost)\b/i.test(rawMessage) &&
      (veh.manufacturer || veh.model || ctx.part) &&
      finalCategory !== "REQUEST_COMPLETE"
    ) {
      replyText = `Pricing depends on donor mileage and delivery ZIP — I've noted your details! ${replyText}`;
    }

    // Prepend clear VIN confirmation if we decoded one
    if (decodedVinInfo) {
      const specsPart = decodedVinInfo.specs ? ` (${decodedVinInfo.specs})` : "";
      replyText = `VIN Decoded: ${decodedVinInfo.label}${specsPart}.\n\n${replyText}`;
    }

    const isCompleted =
      finalCategory === "REQUEST_COMPLETE" ||
      ctx?.conversation_stage === "complete";

    // 6. Save completed chatbot leads into the same Firebase Admin Submissions & Email pipeline
    let submissionOrderId = existingSubmissionOrderId;
    if (isCompleted && !isTestMode && !submissionOrderId && ctx?.customer?.name && ctx?.customer?.phone) {
      const partSummary = [
        veh.year ? String(veh.year) : "",
        veh.manufacturer || "",
        veh.model || "",
        ctx.part || "",
        ctx.details?.vin ? `(VIN: ${ctx.details.vin})` : "",
      ]
        .filter(Boolean)
        .join(" ");

      const leadInput = {
        name: ctx.customer.name,
        contact: ctx.customer.phone,
        email: ctx.customer.email || null,
        zipCode: ctx.customer.zip || "",
        searchedPartFormatted: partSummary,
        sessionId: sessionId || null,
        vin: ctx.details?.vin || null,
        ...(attribution ? { attribution } : {}),
      };

      try {
        const savedLead = await saveChatbotLeadToSubmissions(leadInput);
        submissionOrderId = savedLead.orderId;

        waitUntil(
          sendChatbotLeadEmail(leadInput, savedLead.orderId, savedLead.targetCollection).catch((err) => {
            console.error("[Chat API] Background chatbot lead email failed:", err);
          })
        );
      } catch (subErr) {
        console.error("[Chat API] Failed saving chatbot lead to submissions:", subErr);
      }
    }

    const extractedData = {
      customer: ctx?.customer || null,
      vehicle: {
        make: veh.manufacturer || null,
        manufacturer: veh.manufacturer || null,
        model: veh.model || null,
        year: veh.year || null,
      },
      part: ctx?.part || null,
      details: ctx?.details || {},
      pending_confirmation: ctx?.pending_confirmation || null,
      pending_field: ctx?.pending_field || null,
      conversation_stage: ctx?.conversation_stage || "vehicle",
      status: isCompleted ? "completed" : "in_progress",
      ...(submissionOrderId ? { order_id: submissionOrderId } : {}),
    };

    const partial = Boolean(
      chatOutput.persistence_error ||
      finalCategory === "ERROR"
    );

    const responsePayload = {
      status: partial ? "partial" : "success",
      session_id: sessionId || chatOutput.session_id || null,
      reply: replyText,
      context: ctx,
      extracted_data: extractedData,
      action: chatOutput.action,
      category: finalCategory,
      quick_replies: buildQuickReplies(finalCategory, ctx),
      ...(decodedVinInfo ? { decoded_vin: decodedVinInfo } : {}),
      ...(submissionOrderId ? { order_id: submissionOrderId } : {}),
      persistence_error: Boolean(chatOutput.persistence_error),
    };

    // 7. Persist session state to Firebase (quinbot_sessions/{sessionId}) reliably
    const resolvedSessionId = sessionId || chatOutput.session_id;
    if (!isTestMode && resolvedSessionId) {
      try {
        await saveSessionToFirebase(resolvedSessionId, responsePayload, submissionOrderId);
      } catch (err) {
        console.error("[Chat API] Firebase session save error:", err);
      }

      waitUntil(
        appendMessagesToFirebase(resolvedSessionId, rawMessage, responsePayload).catch((err) => {
          console.error("[Chat API] Firebase message append error:", err);
        })
      );
    }

    return NextResponse.json(responsePayload);
  } catch (err: unknown) {
    console.error("[Chat API] Direct bot execution error:", err);
    return NextResponse.json(
      {
        status: "error",
        reply: "Sorry, I'm having trouble processing your request right now. Please try again in a moment, or call us directly at (617) 318-7948.",
      },
      { status: 500 }
    );
  }
}

async function saveSessionToFirebase(
  sessionId: string,
  botResponse: Record<string, unknown>,
  submissionOrderId?: string | null
) {
  if (process.env.USA_AUTOPARTSBOT_TEST_MODE === "true") return;

  const { db } = await import("../../lib/firebase");
  const { doc, setDoc, serverTimestamp } = await import("firebase/firestore");

  const sessionRef = doc(db, "quinbot_sessions", sessionId);
  const extracted = (botResponse.extracted_data || botResponse.context || {}) as Record<string, unknown>;
  const vehicle = (extracted.vehicle || {}) as Record<string, unknown>;

  const normalizedVehicle = {
    make: vehicle.make || vehicle.manufacturer || null,
    model: vehicle.model || null,
    year: vehicle.year || null,
  };

  await setDoc(
    sessionRef,
    {
      sessionId,
      vehicle: normalizedVehicle,
      part: extracted.part || null,
      details: extracted.details || null,
      customer: extracted.customer || null,
      pending_confirmation: extracted.pending_confirmation || null,
      pending_field: extracted.pending_field || null,
      conversation_stage: extracted.conversation_stage || "vehicle",
      last_search: extracted.last_search || null,
      status: extracted.status || "in_progress",
      action: botResponse.action || null,
      category: botResponse.category || null,
      ...(submissionOrderId ? { submissionOrderId } : {}),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

async function appendMessagesToFirebase(
  sessionId: string,
  userMessage: string,
  botResponse: Record<string, unknown>
) {
  if (process.env.USA_AUTOPARTSBOT_TEST_MODE === "true") return;

  const { db } = await import("../../lib/firebase");
  const { collection, addDoc, serverTimestamp } = await import("firebase/firestore");

  const extracted = (botResponse.extracted_data || botResponse.context || {}) as Record<string, unknown>;
  const messagesRef = collection(db, "quinbot_sessions", sessionId, "messages");

  await addDoc(messagesRef, {
    role: "user",
    text: userMessage,
    timestamp: serverTimestamp(),
  });
  await addDoc(messagesRef, {
    role: "bot",
    text: (botResponse.reply as string) || "",
    extracted_data: extracted,
    action: botResponse.action || null,
    category: botResponse.category || null,
    timestamp: serverTimestamp(),
  });
}
