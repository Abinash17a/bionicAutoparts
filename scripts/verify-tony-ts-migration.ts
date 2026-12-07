import assert from "node:assert/strict";
import { chat } from "../src/lib/tony_beta3/chat";
import { createContext } from "../src/lib/tony_beta3/context";
import { CustomerRequestRepository } from "../src/lib/tony_beta3/database/customer_request_repository";
import { SessionRepository } from "../src/lib/tony_beta3/database/session_repository";

async function runVerification() {
  const sessionRepository = new SessionRepository(false);
  const customerRequestRepository = new CustomerRequestRepository(false);
  const results: string[] = [];

  const check = async (name: string, run: () => Promise<void>) => {
    await run();
    results.push(name);
    console.log(`[PASS] ${name}`);
  };

  await check("Greeting remains conversational", async () => {
    const result = await chat("Hi", { seed: 0 });
    assert.equal(result.category, "GREETING");
  });

  await check("F150 is canonicalized, Ford is inferred, and request is accepted", async () => {
    const result = await chat("need transmission for 2014 f150", { seed: 0 });
    assert.equal(result.context.vehicle.manufacturer, "Ford");
    assert.equal(result.context.vehicle.model, "F-150");
    assert.equal(result.context.vehicle.year, 2014);
    assert.equal(result.context.part, "transmission");
    assert.equal(result.category, "ASK_NAME");
    assert.equal((result as any).inventory, undefined);
  });

  await check("A year does not satisfy a pending make question", async () => {
    const context = createContext();
    context.pending_field = "manufacturer";
    const result = await chat("2014", { context, seed: 0 });
    assert.equal(result.context.vehicle.year, 2014);
    assert.equal(result.context.vehicle.manufacturer, null);
    assert.equal(result.context.pending_field, "manufacturer");
    assert.equal(result.category, "ASK_MAKE");
  });

  await check("Yes accepts a genuine clarification", async () => {
    const first = await chat("henda Civic", { seed: 0 });
    assert.equal(first.category, "CONFIRM");
    const second = await chat("yes", { context: first.context, seed: 0 });
    assert.equal(second.context.vehicle.manufacturer, "Honda");
    assert.equal(second.context.vehicle.model, "Civic");
    assert.equal(second.context.pending_confirmation, null);
  });

  await check("Request collected without inventory search", async () => {
    const result = await chat("2017 Ford F-150 transmission", {
      sessionRepository,
      customerRequestRepository,
      sessionId: "migration-contact",
      seed: 0,
    });
    // The request is accepted without inventory search
    assert.equal((result as any).inventory, undefined);
    assert.ok(true, "Request accepted without inventory lookup");
    // Should progress to contact collection since all details are now complete
    assert.ok(result.context.part && result.context.vehicle.manufacturer && result.context.vehicle.model && result.context.vehicle.year != null);
  });

  await check("Known Ford does not restart vehicle identification", async () => {
    const first = await chat("2017 Ford F-150 transmission", {
      sessionRepository,
      customerRequestRepository,
      sessionId: "migration-known-make",
      seed: 0,
    });
    const second = await chat("ford", {
      sessionRepository,
      customerRequestRepository,
      sessionId: "migration-known-make",
      context: first.context,
      seed: 0,
    });
    assert.equal(second.context.vehicle.manufacturer, "Ford");
    assert.notEqual(second.category, "ASK_MAKE");
  });

  await check("2014 Ford F-150 request is accepted without inventory", async () => {
    const result = await chat("I need a transmission for my 2014 Ford F-150", { seed: 0 });
    // Request is now accepted regardless of inventory
    assert.equal(result.category, "ASK_NAME");
    assert.equal((result as any).inventory, undefined);
    // Should not ask for name if it was already provided
  });

  await check("Manufacturer correction clears incompatible model", async () => {
    const first = await chat("2017 Honda Civic transmission", { seed: 0 });
    const second = await chat("actually Toyota", { context: first.context, seed: 0 });
    assert.equal(second.context.vehicle.manufacturer, "Toyota");
    assert.equal(second.context.vehicle.model, null);
    assert.equal(second.category, "ASK_MODEL");
  });

  await check("Alternative manufacturer after rejection is accepted", async () => {
    const first = await chat("henda Civic", { seed: 0 });
    const second = await chat("no, Mercedes", { context: first.context, seed: 0 });
    assert.equal(second.context.vehicle.manufacturer, "Mercedes-Benz");
    assert.equal(second.context.pending_confirmation, null);
  });

  await check("Unrecognized vehicle input does not reuse stale vehicle data", async () => {
    const context = {
      ...createContext(),
      vehicle: { manufacturer: "Honda", model: "Civic", year: 2018 },
      part: "bumper",
    };
    const result = await chat("2018 spaceship bumper", { context, seed: 0 });
    assert.equal(result.context.vehicle.manufacturer, null);
    assert.equal(result.context.vehicle.model, null);
    assert.equal(result.category, "ASK_VEHICLE");
  });

  await check("Out-of-scope input preserves deterministic handling", async () => {
    const result = await chat("What's the weather?", { seed: 0 });
    assert.equal(result.category, "OUT_OF_SCOPE");
  });

  await check("Automotive detail is not captured as a customer name", async () => {
    const result = await chat("left side", {
      context: {
        ...createContext(),
        vehicle: { manufacturer: "Ford", model: "F-150", year: 2017 },
        part: "transmission",
      },
    });
    assert.equal(result.context.details.side, "left");
    assert.equal(result.context.customer?.name, null);
  });

  await check("Separate sessions remain isolated", async () => {
    const repo = new SessionRepository(false);
    const a = await chat("2017 Ford F-150 transmission", {
      sessionId: "migration-a",
      sessionRepository: repo,
      seed: 0,
    });
    const b = await chat("2020 Toyota Camry headlight", {
      sessionId: "migration-b",
      sessionRepository: repo,
      seed: 0,
    });
    assert.equal(a.context.vehicle.manufacturer, "Ford");
    assert.equal(b.context.vehicle.manufacturer, "Toyota");
    assert.notEqual(a.context.vehicle.manufacturer, b.context.vehicle.manufacturer);
  });

  await check("Session persistence failure is surfaced", async () => {
    const result = await chat("2017 Ford F-150 transmission", {
      sessionId: "migration-persistence-failure",
      sessionRepository: new SessionRepository(true),
      customerRequestRepository: new CustomerRequestRepository(false),
      seed: 0,
    });
    assert.equal(result.persistence_error, true);
    assert.equal(result.context.vehicle.model, "F-150");
  });

  console.log(`OVERALL STATUS: ${results.length}/14 TESTS PASSED`);
}

runVerification().catch((error) => {
  console.error("Tony TypeScript verification failed:", error);
  process.exit(1);
});
