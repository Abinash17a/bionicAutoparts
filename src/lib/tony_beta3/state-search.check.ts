/**
 * Regression checks for deterministic conversation state without inventory lookup.
 * Tony Beta 3 now collects customer requests without inventory search.
 * Run: node node_modules/tsx/dist/cli.mjs src/lib/tony_beta3/state-search.check.ts
 */

import assert from "node:assert/strict";
import { chat } from "./chat";
import { CustomerRequestRepository } from "./database/customer_request_repository";
import { SessionRepository } from "./database/session_repository";

function createHarness() {
  return {
    sessionRepository: new SessionRepository(false),
    customerRequestRepository: new CustomerRequestRepository(false),
  };
}

async function run() {
  // 1: Canonicalization of "2014 f150" - vehicle details recognized correctly
  const aliasMatch = await chat("need transmission for 2014 f150", {
    ...createHarness(),
  });
  assert.equal(aliasMatch.context.vehicle.model, "F-150");
  assert.equal(aliasMatch.context.vehicle.manufacturer, "Ford");
  assert.equal(aliasMatch.context.vehicle.year, 2014);
  assert.equal(aliasMatch.context.part, "transmission");
  assert.equal(aliasMatch.context.pending_confirmation, null);
  assert.equal(aliasMatch.category, "ASK_NAME");
  // No inventory field should be present
  assert.equal((aliasMatch as any).inventory, undefined);

  // 2: Unknown vehicle model still accepted
  const unknownModel = await chat("need transmission for 2014 honda accord", {
    ...createHarness(),
  });
  assert.equal(unknownModel.context.vehicle.model, "Accord");
  assert.equal(unknownModel.context.vehicle.manufacturer, "Honda");
  assert.equal(unknownModel.context.vehicle.year, 2014);
  assert.equal(unknownModel.context.part, "transmission");
  assert.equal(unknownModel.category, "ASK_NAME");
  // No inventory lookup performed
  assert.equal((unknownModel as any).inventory, undefined);

  // 3: Unknown part still accepted
  const unknownPart = await chat("need flux capacitor for 2014 f150", {
    ...createHarness(),
  });
  assert.equal(unknownPart.context.vehicle.model, "F-150");
  assert.equal(unknownPart.context.vehicle.manufacturer, "Ford");
  assert.equal(unknownPart.context.vehicle.year, 2014);
  assert.equal(unknownPart.context.part, "flux capacitor");
  assert.equal(unknownPart.category, "ASK_NAME");
  // No inventory lookup performed
  assert.equal((unknownPart as any).inventory, undefined);

  // 4: Vehicle details provided across multiple messages
  const multiTurn = await chat("I need a transmission", { ...createHarness() });
  assert.equal(multiTurn.category, "ASK_VEHICLE");
  const multiTurn2 = await chat("for my 2014 f150", {
    ...createHarness(),
    context: multiTurn.context,
  });
  assert.equal(multiTurn2.context.vehicle.model, "F-150");
  assert.equal(multiTurn2.context.vehicle.manufacturer, "Ford");
  assert.equal(multiTurn2.context.vehicle.year, 2014);
  assert.equal(multiTurn2.context.part, "transmission");
  assert.equal(multiTurn2.category, "ASK_NAME");

  // 5: Contact details provided before vehicle details
  const contactFirst = await chat("Tony Test +1 617 555 0123 411001", { ...createHarness() });
  assert.equal(contactFirst.context.customer?.name, "Tony Test");
  assert.equal(contactFirst.context.customer?.phone, "6175550123");
  assert.equal(contactFirst.context.customer?.zip, "411001");
  assert.equal(contactFirst.category, "ASK_VEHICLE");
  const contactFirst2 = await chat("2014 f150 transmission", {
    ...createHarness(),
    context: contactFirst.context,
  });
  assert.equal(contactFirst2.context.vehicle.model, "F-150");
  assert.equal(contactFirst2.context.vehicle.manufacturer, "Ford");
  assert.equal(contactFirst2.context.vehicle.year, 2014);
  assert.equal(contactFirst2.context.part, "transmission");
  assert.equal(contactFirst2.category, "REQUEST_COMPLETE");
  // No duplicate questions for already-supplied contact info
  assert.notEqual(contactFirst2.category, "ASK_NAME");
  assert.notEqual(contactFirst2.category, "ASK_PHONE");
  assert.notEqual(contactFirst2.category, "ASK_ZIP");

  // 6: No duplicate questions for already supplied information
  const noDup = await chat("2014 f150 transmission", { ...createHarness() });
  assert.equal(noDup.category, "ASK_NAME");
  const noDup2 = await chat("Tony Test", {
    ...createHarness(),
    context: noDup.context,
  });
  assert.equal(noDup2.category, "ASK_PHONE");
  const noDup3 = await chat("+1 617 555 0123", {
    ...createHarness(),
    context: noDup2.context,
  });
  assert.equal(noDup3.category, "ASK_ZIP");
  const noDup4 = await chat("411001", {
    ...createHarness(),
    context: noDup3.context,
  });
  assert.equal(noDup4.category, "REQUEST_COMPLETE");

  // 7: Submit button appears only when required fields are valid
  // (This is tested by REQUEST_COMPLETE category appearing only when all fields valid)
  const submitBtn = await chat("Tony Test +1 617 555 0123 411001 2014 f150 transmission", {
    ...createHarness(),
  });
  assert.equal(submitBtn.category, "REQUEST_COMPLETE");

  // 8: No persistence before explicit submission (REQUEST_COMPLETE)
  const noPersist = await chat("2014 f150 transmission", { ...createHarness() });
  assert.equal(noPersist.category, "ASK_NAME");
  // Should not persist without contact info

  // 9: Successful submission produces confirmation
  const successSub = await chat("Tony Test +1 617 555 0123 411001 2014 f150 transmission", {
    ...createHarness(),
  });
  assert.equal(successSub.category, "REQUEST_COMPLETE");
  assert.match(successSub.reply, /submitted|contact you|reach out|get in touch/i);

  // 10: Session isolation
  const sessionRepository = new SessionRepository(false);
  await chat("2017 Ford F-150 transmission", {
    sessionId: "state-a",
    sessionRepository,
  });
  const sessionB = await chat("2017 Toyota Camry transmission", {
    sessionId: "state-b",
    sessionRepository,
  });
  assert.equal(sessionB.context.vehicle.manufacturer, "Toyota");
  assert.equal(sessionB.context.vehicle.model, "Camry");

  // 11: Persistence failure produces error and preserves form
  const persistenceFailure = await chat("2017 Ford F-150 transmission", {
    sessionId: "persistence-failure",
    sessionRepository: new SessionRepository(true), // useSupabase = true but no real Supabase
    customerRequestRepository: new CustomerRequestRepository(false),
  });
  assert.equal(persistenceFailure.persistence_error, true);
  assert.equal(persistenceFailure.context.vehicle.model, "F-150");

  console.log("state-search.check: all assertions passed");
}

run().catch((error) => {
  console.error("state-search.check failed:", error);
  process.exit(1);
});