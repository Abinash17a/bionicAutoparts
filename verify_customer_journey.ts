import assert from "node:assert/strict";
import { chat } from "./src/lib/tony_beta3/chat";
import { createContext } from "./src/lib/tony_beta3/context";
import { SessionRepository } from "./src/lib/tony_beta3/database/session_repository";
import { CustomerRequestRepository } from "./src/lib/tony_beta3/database/customer_request_repository";
import { getRepository } from "./src/lib/tony_beta3/database/repository";

async function verifyCustomerJourney() {
  const repository = getRepository();
  await repository.ensureLoaded();

  // Test Case 1: Direct sequence "need transmission for 2014 f150"
  console.log("=== Scenario 1: need transmission for 2014 f150 ===");
  const sessionRepo = new SessionRepository(false);
  const requestRepo = new CustomerRequestRepository(false);
  const sessionId = "journey-f150-" + Date.now();

  const turn1 = await chat("need transmission for 2014 f150", {
    sessionId,
    sessionRepository: sessionRepo,
    customerRequestRepository: requestRepo,
      });

  console.log(`Turn 1 Category: ${turn1.category}`);
  console.log(`Turn 1 Reply: ${turn1.reply}`);

  assert.equal(turn1.context.vehicle.year, 2014, "Year must be 2014");
  assert.equal(turn1.context.vehicle.manufacturer, "Ford", "Manufacturer must be Ford");
  assert.equal(turn1.context.vehicle.model, "F-150", "Model must be F-150");
  assert.equal(turn1.context.part, "transmission", "Part must be transmission");
  assert.notEqual(turn1.category, "ASK_MAKE", "Must not ask for make when Ford is uniquely inferable");
  assert.equal(turn1.category, "ASK_NAME", "Searched before contact collection and moved to contact stage");
  assert.equal(turn1.context.conversation_stage, "contact");

  // Test Case 2: If Tony were to ask for model confirmation (simulated candidate) and user replies "yes"
  console.log("\n=== Scenario 2: Simulation of confirmation flow with 'yes' ===");
  const ctx = createContext();
  ctx.vehicle.year = 2014;
  ctx.part = "transmission";
  ctx.pending_confirmation = {
    field: "model",
    candidate: "F-150",
    confidence: 0.7,
  };

  const turnConfirm = await chat("yes", {
    context: ctx,
      });

  console.log(`Confirm Reply: ${turnConfirm.reply}`);
  assert.equal(turnConfirm.context.vehicle.year, 2014, "Year must stay intact after confirmation");
  assert.equal(turnConfirm.context.vehicle.manufacturer, "Ford", "Ford must be inferred");
  assert.equal(turnConfirm.context.vehicle.model, "F-150", "Model must be F-150");
  assert.equal(turnConfirm.context.part, "transmission", "Part must stay intact after confirmation");
  assert.notEqual(turnConfirm.category, "ASK_MAKE", "Must not ask for make again");
  assert.equal(turnConfirm.context.pending_confirmation, null);

  // Test Case 3: Unknown vehicle/part combination is still accepted
  console.log("\n=== Scenario 3: Unknown vehicle/part combination accepted ===");
  const turnUnknown = await chat("need transmission for 2021 bmw m3", {
    sessionId: "journey-unknown-" + Date.now(),
  });

  assert.equal(turnUnknown.context.vehicle.year, 2021, "Year must be 2021");
  assert.equal(turnUnknown.context.vehicle.manufacturer, "BMW", "Manufacturer must be BMW");
  assert.equal(turnUnknown.context.vehicle.model, "M3", "Model must be M3");
  assert.equal(turnUnknown.context.part, "transmission", "Part must be transmission");
  // Should progress to contact collection, not fail
  assert.equal(turnUnknown.category, "ASK_NAME", "Unknown model should still progress to contact collection");
  assert.equal((turnUnknown as any).inventory, undefined, "No inventory lookup should be performed");

  console.log("\nAll customer journey scenarios verified successfully!");
}

verifyCustomerJourney().catch((err) => {
  console.error("Journey verification failed:", err);
  process.exit(1);
});
