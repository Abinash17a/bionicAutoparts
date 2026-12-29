/**
 * Final chatbot orchestration layer for Tony Beta 3 (Stages 5 & 6).
 */

import { evaluateConfirmation } from "./confirmation";
import { createContext, updateContext } from "./context";
import { detectEntities, isValidVin } from "./detector";
import {
  detectCustomer,
  isCustomerComplete,
  isValidName,
  isValidPhone,
  isValidZip,
} from "./customer_detector";
import {
  CustomerRequestRepository,
  getCustomerRequestRepository,
} from "./database/customer_request_repository";
import { CatalogRepository, getRepository } from "./database/repository";
import { getSessionRepository, SessionRepository } from "./database/session_repository";
import { generateResponse } from "./response";
import {
  ChatOutput,
  ConversationContext,
  CustomerContext,
  PendingField,
} from "./types";

export interface ChatOptions {
  context?: ConversationContext | null;
  sessionId?: string | null;
  customerName?: string | null;
  phone?: string | null;
  email?: string | null;
  repository?: CatalogRepository | null;
  sessionRepository?: SessionRepository | null;
  customerRequestRepository?: CustomerRequestRepository | null;
  seed?: number | null;
}

function getMissingVehicleField(context: ConversationContext): PendingField | null {
  if (!context.vehicle.manufacturer) return "manufacturer";
  if (!context.vehicle.model) return "model";
  if (context.vehicle.year == null) return "year";
  if (!context.part) return "part";
  return null;
}

function wasPendingFieldAnswered(
  field: PendingField | null | undefined,
  detection: ReturnType<typeof detectEntities>,
  confirmation: ReturnType<typeof evaluateConfirmation>,
  customer: CustomerContext,
  context: ConversationContext
): boolean {
  if (!field) return true;
  if (field === "customer_name") return isValidName(customer.name);
  if (field === "phone") return isValidPhone(customer.phone);
  if (field === "zip") return isValidZip(customer.zip);
  if (field === "vin") return Boolean(detection.entities.vin && isValidVin(detection.entities.vin));
  if (field === "engine") return Boolean(detection.entities.engine);
  if (field === "drivetrain") return Boolean(detection.entities.drivetrain);
  if (field === "trim") return Boolean(detection.entities.trim);
  if (field === "manufacturer") return Boolean(context.vehicle.manufacturer && (detection.entities.manufacturer || context.vehicle.manufacturer));
  if (field === "model") return Boolean(context.vehicle.model && (detection.entities.model || context.vehicle.model));
  if (field === "year") return context.vehicle.year != null;
  if (field === "part") return Boolean(context.part && (detection.entities.part || context.part));
  if (confirmation.action === "accept" && confirmation.field === field) return true;

  return false;
}


export async function chat(
  message: string | null | undefined,
  options?: ChatOptions
): Promise<ChatOutput> {
  const repo = options?.repository || getRepository();
  await repo.ensureLoaded();
  const sessionRepo = options?.sessionRepository || getSessionRepository();
  const customerRequestRepo =
    options?.customerRequestRepository || getCustomerRequestRepository();
  const rawMsg = message == null ? "" : String(message);
  const sessionId = options?.sessionId ? options.sessionId.trim() : null;
  const explicitContext = options?.context || null;
  const seed = options?.seed ?? null;

  // 1. Resolve one server-authoritative session when available.
  let currentCtx: ConversationContext;
  if (sessionId) {
    const sessionRecord = await sessionRepo.getSession(sessionId);
    if (sessionRecord && sessionRecord.context) {
      currentCtx = sessionRecord.context;
    } else {
      currentCtx = explicitContext ? JSON.parse(JSON.stringify(explicitContext)) : createContext();
    }
  } else {
    currentCtx = explicitContext ? JSON.parse(JSON.stringify(explicitContext)) : createContext();
  }

  const previousPendingField = currentCtx.pending_field || null;
  const askingForName =
    currentCtx.conversation_stage === "contact" &&
    currentCtx.pending_field === "customer_name";

  // 2. Strip contact values only during the explicit contact stage.
  const prevCustomer = currentCtx.customer || {
    name: options?.customerName || null,
    phone: options?.phone || null,
    email: options?.email || null,
    zip: null,
  };
  const { customer: found, remaining: vehicleMsg } = detectCustomer(
    rawMsg,
    currentCtx.conversation_stage || "vehicle",
    askingForName
  );
  const customer: CustomerContext = {
    name: found.name || (isValidName(prevCustomer.name) ? prevCustomer.name : null),
    phone: found.phone || (isValidPhone(prevCustomer.phone) ? prevCustomer.phone : null),
    email: found.email || prevCustomer.email || options?.email || null,
    zip: found.zip || (isValidZip(prevCustomer.zip) ? prevCustomer.zip : null),
  };

  // 3. Detect once and reuse the result for confirmation and slot validation.
  const detection = detectEntities(vehicleMsg, repo, currentCtx.vehicle.manufacturer);

  const internalState = {
    confirmed_entities: {
      manufacturer: currentCtx.vehicle.manufacturer,
      model: currentCtx.vehicle.model,
      year: currentCtx.vehicle.year,
      part: currentCtx.part,
      details: { ...currentCtx.details },
    },
    pending_confirmation: currentCtx.pending_confirmation,
  };
  const stage2Result = evaluateConfirmation(vehicleMsg, internalState, detection);
  let action: string = stage2Result.action || "none";

  // 4. Merge all detected entities and preserve customer contact state.
  const updatedCtx = updateContext(currentCtx, undefined, stage2Result);
  updatedCtx.customer = customer;

  // Fallback for rare/newer model names when Tony explicitly asked for the model
  if (
    previousPendingField === "model" &&
    !updatedCtx.vehicle.model &&
    updatedCtx.vehicle.manufacturer &&
    detection.entities.unrecognized_tokens &&
    detection.entities.unrecognized_tokens.length > 0 &&
    detection.entities.unrecognized_tokens.length <= 3 &&
    stage2Result.action !== "out_of_scope"
  ) {
    const fallbackModel = detection.entities.unrecognized_tokens
      .map((t) => (t.length <= 3 ? t.toUpperCase() : t.charAt(0).toUpperCase() + t.slice(1)))
      .join(" ");
    updatedCtx.vehicle.model = fallbackModel;
  }

  // Fallback for exotic/unlisted part names when Tony explicitly asked for the part
  if (
    previousPendingField === "part" &&
    !updatedCtx.part &&
    updatedCtx.vehicle.manufacturer &&
    updatedCtx.vehicle.model &&
    detection.entities.unrecognized_tokens &&
    detection.entities.unrecognized_tokens.length > 0 &&
    detection.entities.unrecognized_tokens.length <= 5 &&
    stage2Result.action !== "out_of_scope"
  ) {
    updatedCtx.part = detection.entities.unrecognized_tokens.join(" ");
  }

  // Store fitment data from detection into context details (after merge so the
  // confirmation engine sees the original context, not the fitment fields).
  if (detection.entities.vin) {
    updatedCtx.details.vin = detection.entities.vin;
  }
  if (detection.entities.engine) {
    updatedCtx.details.engine = detection.entities.engine;
  }
  if (detection.entities.drivetrain) {
    updatedCtx.details.drivetrain = detection.entities.drivetrain;
  }
  if (detection.entities.trim) {
    updatedCtx.details.trim = detection.entities.trim;
  }

  if (
    previousPendingField &&
    !wasPendingFieldAnswered(previousPendingField, detection, stage2Result, customer, updatedCtx)
  ) {
    updatedCtx.pending_field = previousPendingField;
  } else {
    updatedCtx.pending_field = null;
  }

  const missingVehicleField = getMissingVehicleField(updatedCtx);
  if (missingVehicleField) {
    updatedCtx.conversation_stage = "vehicle";
  } else {
    updatedCtx.conversation_stage = "contact";
  }

  // The search logic has been removed — Tony now collects customer requests
  // without consulting inventory. All vehicle/part combinations are accepted
  // regardless of whether the part exists in any catalog.

  const vehicleComplete = Boolean(
    updatedCtx.vehicle.manufacturer &&
    updatedCtx.vehicle.model &&
    updatedCtx.vehicle.year != null &&
    updatedCtx.part
  );

  // Determine conversation stage and pending field for contact collection
  if (vehicleComplete) {
    // Vehicle info is complete, now we're in contact collection stage
    updatedCtx.conversation_stage = "contact";

    // Determine which contact field is missing
    if (!isValidName(customer.name)) {
      updatedCtx.pending_field = "customer_name";
    } else if (!isValidPhone(customer.phone)) {
      updatedCtx.pending_field = "phone";
    } else if (!isValidZip(customer.zip)) {
      updatedCtx.pending_field = "zip";
    } else {
      updatedCtx.pending_field = null;
    }
  } else {
    // Still collecting vehicle info
    const missingVehicleField = getMissingVehicleField(updatedCtx);
    if (missingVehicleField) {
      updatedCtx.conversation_stage = "vehicle";
      updatedCtx.pending_field = missingVehicleField;
    }
  }

  const isComplete = Boolean(
    vehicleComplete &&
    isCustomerComplete(customer)
  );

  let category: string;
  let reply: string;
  let persistenceError = false;

  if (isComplete) {
    const details = { ...updatedCtx.details, zip: String(customer.zip) };
    const saveResult = await customerRequestRepo.saveCustomerRequest({
      session_id: sessionId,
      customer_name: customer.name,
      phone: customer.phone,
      email: customer.email || options?.email || null,
      manufacturer: String(updatedCtx.vehicle.manufacturer),
      model: String(updatedCtx.vehicle.model),
      year: Number(updatedCtx.vehicle.year),
      part: String(updatedCtx.part),
      details_json: details,
      status: "new",
    });

    if (saveResult.success) {
      updatedCtx.conversation_stage = "complete";
      updatedCtx.pending_field = null;
      const responseObj = generateResponse(
        updatedCtx,
        vehicleMsg,
        stage2Result,
        repo,
        seed,
        "REQUEST_COMPLETE"
      );
      category = "REQUEST_COMPLETE";
      reply = responseObj.reply || "Thanks! We have all the details we need. Our team will get in touch with you shortly.";
    } else {
      category = "ERROR";
      reply = "Sorry, I'm having trouble recording your request right now. Please try again in a moment.";
    }
  } else {
    const responseObj = generateResponse(
      updatedCtx,
      vehicleMsg,
      stage2Result,
      repo,
      seed
    );
    category = responseObj.category || "NOT_FOUND";
    reply = responseObj.reply || "";

    if (
      previousPendingField === "manufacturer" &&
      detection.entities.year != null &&
      !wasPendingFieldAnswered(previousPendingField, detection, stage2Result, customer, updatedCtx)
    ) {
      const target = updatedCtx.vehicle.model ? `your ${updatedCtx.vehicle.model}` : "your vehicle";
      reply = `${detection.entities.year} is the year. What make is ${target}?`;
    }
  }

  // 6. Persist the canonical context. A failed write is surfaced to callers.
  if (sessionId) {
    try {
      await sessionRepo.saveSession(sessionId, updatedCtx);
    } catch (sessionErr: any) {
      persistenceError = true;
      console.error("[TonyBeta3 Chat] Session save failed", {
        sessionId,
        error: sessionErr?.message || "Unknown error",
      });
    }
  }

  const result: ChatOutput = {
    reply,
    context: updatedCtx,
    action,
    category,
    persistence_error: persistenceError || undefined,
  };

  if (sessionId) result.session_id = sessionId;
  return result;
}
