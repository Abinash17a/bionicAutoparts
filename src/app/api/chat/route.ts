import { NextResponse } from "next/server";
import { waitUntil } from "@vercel/functions";
import {
  chat,
  ConversationContext,
  CustomerRequestRepository,
  SessionRepository,
  getSupabaseClient,
} from "@/lib/tony_beta3";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const sessionId = (body.session_id || body.sessionId || "").trim();
    const isTestMode = process.env.USA_AUTOPARTSBOT_TEST_MODE === "true";
    const hasSupabase = Boolean(getSupabaseClient());

    // Prefer authoritative Firebase session state; fall back to client-supplied context if not found
    let sessionState: ConversationContext | null = null;
    if (!isTestMode && sessionId) {
      try {
        const { db } = await import("../../lib/firebase");
        const { doc, getDoc } = await import("firebase/firestore");
        const sessionSnap = await getDoc(doc(db, "quinbot_sessions", sessionId));
        if (sessionSnap.exists()) {
          const data = sessionSnap.data();
          if (data.status !== "reset") {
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

    // When Supabase is not configured, Firebase is the active persistent backend,
    // so run Tony Beta 3 repositories without enforcing Supabase credentials.
    const chatOutput = await chat(body.message, {
      sessionId: sessionId || null,
      context: sessionState,
      ...(hasSupabase
        ? {}
        : {
            sessionRepository: new SessionRepository(false),
            customerRequestRepository: new CustomerRequestRepository(false),
          }),
    });

    const ctx = chatOutput.context;
    const veh = ctx?.vehicle || ({} as any);
    const isCompleted =
      chatOutput.category === "REQUEST_COMPLETE" ||
      ctx?.conversation_stage === "complete";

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
    };

    const partial = Boolean(
      chatOutput.persistence_error ||
      chatOutput.category === "ERROR"
    );

    const responsePayload = {
      status: partial ? "partial" : "success",
      session_id: sessionId || chatOutput.session_id || null,
      reply: chatOutput.reply,
      context: chatOutput.context,
      extracted_data: extractedData,
      action: chatOutput.action,
      category: chatOutput.category,
      persistence_error: Boolean(chatOutput.persistence_error),
    };

    // Persist session state to Firebase (quinbot_sessions/{sessionId}) reliably
    const resolvedSessionId = sessionId || chatOutput.session_id;
    if (!isTestMode && resolvedSessionId) {
      try {
        await saveSessionToFirebase(resolvedSessionId, responsePayload);
      } catch (err) {
        console.error("[Chat API] Firebase session save error:", err);
      }

      // Append message log in background with Vercel waitUntil so it completes after response
      waitUntil(
        appendMessagesToFirebase(resolvedSessionId, body.message, responsePayload).catch((err) => {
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
        reply: "Sorry, I'm having trouble processing your request right now. Please try again in a moment.",
      },
      { status: 500 }
    );
  }
}

async function saveSessionToFirebase(
  sessionId: string,
  botResponse: Record<string, unknown>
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
