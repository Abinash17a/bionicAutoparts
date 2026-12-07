
import assert from "node:assert/strict";
import { chat } from "./src/lib/tony_beta3/chat";
import { SessionRepository } from "./src/lib/tony_beta3/database/session_repository";
import { CustomerRequestRepository } from "./src/lib/tony_beta3/database/customer_request_repository";

async function testSingleMessage() {
  const sessionRepository = new SessionRepository(false);
  const customerRequestRepository = new CustomerRequestRepository(false);

  const res = await chat("Tony Test, +91 9011657373, 411001, 2018 Honda Civic front bumper", {
    sessionId: "test-c",
    sessionRepository,
    customerRequestRepository,
      });

  console.log(`Category: ${res.category}`);
  console.log(`Context: ${JSON.stringify(res.context, null, 2)}`);
}

testSingleMessage().catch(console.error);
