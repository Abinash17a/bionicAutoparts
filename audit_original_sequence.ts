
import { chat } from "./src/lib/tony_beta3/chat";
import { SessionRepository } from "./src/lib/tony_beta3/database/session_repository";
import { CustomerRequestRepository } from "./src/lib/tony_beta3/database/customer_request_repository";
import { getRepository } from "./src/lib/tony_beta3/database/repository";

async function runAudit() {
  const sessionRepository = new SessionRepository(false);
  const customerRequestRepository = new CustomerRequestRepository(false);
  const repository = getRepository();
  await repository.ensureLoaded();

  const sessionId = `audit-${Date.now()}`;

  console.log("--- Turn 1: need transmission for 2014 f150 ---");
  const r1 = await chat("need transmission for 2014 f150", {
    sessionId,
    sessionRepository,
    customerRequestRepository,
      });
  console.log(`Reply: ${r1.reply}`);
  console.log(`Context: ${JSON.stringify(r1.context, null, 2)}`);

  // Based on current logic, f150 is canonicalized to F-150.
  // F-150 has a unique manufacturer Ford in the catalog.
  // So it should NOT ask "Did you mean F-150?" if it's high confidence.
  // BUT, if it does ask, we follow the user's test path.

  if (r1.category === "CONFIRM") {
      console.log("\n--- Turn 2: yes ---");
      const r2 = await chat("yes", {
        sessionId,
        sessionRepository,
        customerRequestRepository,
        context: r1.context,
      });
      console.log(`Reply: ${r2.reply}`);
      console.log(`Context: ${JSON.stringify(r2.context, null, 2)}`);

      console.log("\n--- Turn 3: ford (simulating the frustration) ---");
      // If it already knows Ford, it shouldn't ask for it.
  } else {
      console.log("\n(Bot did not ask for confirmation, it extracted F-150 directly)");
  }
}

runAudit().catch(console.error);
