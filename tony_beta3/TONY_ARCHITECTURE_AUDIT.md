# Tony Auto Parts Assistant — Architecture Audit

**Scope:** `E:\bionicAutoparts\tony_beta3`, plus the active Next.js integration that currently serves the website chatbot.

**Audit-only status:** No application code, configuration, deployment, or tests were modified by this audit. The audit report itself is the only artifact being saved.

## Important scope finding

The observed transcript is produced by the **TypeScript implementation in the parent repository**, not by the Python package inside `E:\bionicAutoparts\tony_beta3`.

The active website path is:

```text
src/app/layout.tsx
  → src/app/components/chatbot/ChatbotPanel.tsx
  → src/lib/chatbot/api.ts
  → src/app/api/chat/route.ts
  → src/lib/tony_beta3/chat.ts
```

The requested directory contains a parallel Python implementation:

```text
tony_beta3/app.py
  → tony_beta3/chat.py
```

The Python implementation does not contain customer-name collection or inventory lookup. The TypeScript implementation does. This parallel implementation is itself an architectural risk.

# 1. Executive summary

The demonstrated failure is **not primarily an LLM-memory problem**.

The active Tony implementation is deterministic. It does not use an LLM provider, prompt, model, tool call, or function-calling API in the `src/lib/tony_beta3` path. The repeated questions are caused by a missing deterministic conversation-state layer.

The main confirmed causes are:

1. **`f150` is treated as a fuzzy model match instead of a canonical alias.** It becomes `F-150` with confidence `0.88`, which triggers an unnecessary confirmation.
2. **The system has no reverse model-to-make inference.** It can validate whether `Ford` and `F-150` are compatible after both are known, but it cannot infer `Ford` from the recognized `F-150` model.
3. **The system stores `pending_confirmation`, but not the field currently being requested.** After asking for a make, the context does not contain `pending_field: "manufacturer"` or an equivalent. Therefore `"2014"` is accepted as a valid year entity but does not resolve the make question or produce a corrective response.
4. **Response selection is derived from incomplete context rather than an explicit conversation stage.** The response engine sees `model=F-150` and `manufacturer=null`, so it keeps returning `ASK_MAKE`.
5. **Customer contact collection is incorrectly placed before inventory search.** Once year, make, model, and part are present, the TypeScript implementation immediately requires name, phone, and ZIP before completing the request. There is no inventory search before asking for the name.
6. **Tony does not currently call the inventory repository.** Templates say “Searching available stock,” but `chat.ts` never invokes `getInventoryByVehicle()` or another inventory lookup.
7. **Conversation state has multiple competing owners.** Browser `sessionStorage`, Supabase Tony sessions, Firebase `quinbot_sessions`, and the Python session repository all exist. The active route does not use one authoritative source consistently.

The smallest reliable correction is:

> Keep the deterministic detector and response engine, but add explicit slot-aware conversation state, canonical vehicle aliases, model-to-make inference, type validation against the requested field, a search-first stage, and one authoritative persistence path.

A full agent or workflow rewrite is not justified by the evidence.

# 2. Existing architecture and request lifecycle

## 2.1 Active website chat path

### UI initialization

`src/app/layout.tsx:148-155` mounts `ChatbotRoot`.

`src/app/components/chatbot/ChatbotRoot.tsx:7-13` lazy-loads the chatbot panel.

`src/app/components/chatbot/ChatbotPanel.tsx:31-37` initializes:

- a browser session ID,
- browser-persisted messages,
- the current chat state.

The UI stores messages in:

```text
sessionStorage["bionic_chatbot_messages"]
```

The session ID is stored separately in:

```text
sessionStorage["bionic_chatbot_session_id"]
```

See `lib/chatbot/session.ts:4-5,18-33,35-88`.

### Message submission

`src/app/components/chatbot/ChatbotPanel.tsx:57-87`:

1. Appends the user message to the local UI state.
2. Sets `isLoading=true`.
3. Calls `sendChatMessage(text, sessionId)`.
4. Appends the returned assistant message.
5. Stores the returned context in the browser.

The UI prevents a second send while `isLoading` is true, but there is no request ID or backend idempotency key.

### Client API wrapper

`lib/chatbot/api.ts:44-117`:

1. Reads `bionic_chatbot_state` from `sessionStorage`.
2. Sends both `context` and `session_state`.
3. Sends the browser session ID.
4. Receives the backend context.
5. Saves that context back to browser storage.

The client is therefore sending conversation state on every request instead of sending only the session identifier.

## 2.2 Next.js API route

`src/app/api/chat/route.ts:4-77`:

1. Parses `session_id`, `message`, `context`, and `session_state`.
2. Chooses:

```ts
let sessionState = body.session_state || body.context || null;
```

3. It only attempts Firebase recovery when no state was supplied:

```ts
if (!isTestMode && !sessionState && sessionId) {
```

Because the browser client normally always sends `session_state`, Firebase recovery is normally bypassed.

4. Calls the TypeScript Tony orchestrator:

```ts
const chatOutput = await chat(body.message, {
  sessionId: sessionId || null,
  context: sessionState,
});
```

5. Returns reply, context, extracted data, action, and category.
6. Starts a non-blocking Firebase write through `saveToFirebase()`.

## 2.3 Tony TypeScript orchestrator

`src/lib/tony_beta3/chat.ts:35-186` follows this flow:

```text
load catalog
  ↓
load session from Supabase Tony session repository
  ↓
extract customer contact information
  ↓
detect vehicle/part entities
  ↓
evaluate confirmation
  ↓
merge context
  ↓
determine response category
  ↓
possibly save customer request
  ↓
save session context
  ↓
return reply
```

### Session resolution

`chat.ts:49-60`:

- If a session exists in the Tony session repository, that session context wins.
- If no session exists, the explicit client context is used.
- If neither exists, a new empty context is created.

This means the client context and server session context can disagree.

### Customer extraction

`chat.ts:62-76` calls `detectCustomer(rawMsg, askingForName)`.

`askingForName` is inferred from the response category:

```ts
const askingForName =
  determineResponseCategory(currentCtx, "", null) === "ASK_NAME";
```

The current response category is therefore used as a proxy for the active question.

### Entity detection and confirmation

`chat.ts:78-94` builds a partial confirmation state and calls:

```ts
```

Then:

```ts
updateContext(currentCtx, undefined, stage2Result)
```

is used to merge the result.

### Completion gate

`chat.ts:97-147` considers a request complete only when all of these are present:

```text
manufacturer
model
part
customer name
valid phone
valid ZIP
```

Only then does it call `CustomerRequestRepository.saveCustomerRequest()`.

## 2.4 Entity detection

`src/lib/tony_beta3/detector.ts:25-169` detects:

- manufacturer,
- model,
- year,
- part,
- side,
- position,
- color,
- unrecognized tokens.

### Year

`year_detector.ts:13-29` recognizes standalone four-digit years from 1990 through 2026.

### Manufacturer

`detector.ts:63-84` searches the manufacturer catalog.

### Model

`detector.ts:86-119`:

1. Searches models scoped to the detected manufacturer if a manufacturer was already detected.
2. Otherwise performs a global model search.

It does **not** infer the manufacturer from the model.

### Part

`detector.ts:121-139` searches canonical parts and synonyms.

## 2.5 Context manager

`src/lib/tony_beta3/context.ts:23-183` maintains effectively:

```ts
{
  vehicle: {
    manufacturer,
    model,
    year
  },
  part,
  details,
  pending_confirmation,
  customer?
}
```

It supports cumulative merging, model/manufacturer compatibility validation, clearing incompatible models, confirmation acceptance, and correction by replacement.

It does not store:

- `pending_field`,
- `pending_question`,
- `conversation_stage`,
- derived missing required fields,
- search status,
- inventory result count,
- search key,
- engine,
- transmission,
- trim,
- VIN.

## 2.6 Response engine

`src/lib/tony_beta3/response.ts:114-187` calculates a response category from current fields:

- complete vehicle + part → `ASK_NAME` unless contact is complete,
- make + model without year → `ASK_YEAR`,
- make + model without part → `ASK_PART`,
- make without model → `ASK_MODEL`,
- model without make → `ASK_MAKE`,
- part/year without make/model → `ASK_VEHICLE`.

There is no explicit state machine. The same category can be recalculated repeatedly from the same incomplete context.

## 2.7 Customer collection

`src/lib/tony_beta3/customer_detector.ts:123-170` can extract name, phone, and ZIP.

When the current category is `ASK_NAME`, a bare response is treated as a name.

This works for `"john"` in the demonstrated flow, but it can also misclassify other automotive answers as names when the system has prematurely entered `ASK_NAME`. The TypeScript migration check demonstrated this with `"left side"` becoming the customer name `"Left"`.

## 2.8 Customer persistence

`src/lib/tony_beta3/database/customer_request_repository.ts:102-253` writes to:

```text
usaautopartsbot_customer_requests
```

It requires customer name and phone, does not validate ZIP in its own required-field check, deduplicates by `session_id`, and updates an existing request for the same session.

The chat layer nevertheless requires ZIP before it calls the repository. That is an internal contract mismatch.

## 2.9 Session persistence

`src/lib/tony_beta3/database/session_repository.ts:29-224` uses:

```text
usaautopartsbot_chat_sessions
```

The route also writes a separate Firebase session:

```text
quinbot_sessions/{sessionId}
```

This creates at least three state representations:

1. Browser `sessionStorage`.
2. Supabase Tony session context.
3. Firebase `quinbot_sessions`.

They are not treated as one canonical state store.

## 2.10 Python implementation in the requested directory

`E:\bionicAutoparts\tony_beta3\app.py:61-102` uses the Python chat pipeline.

`E:\bionicAutoparts\tony_beta3\tony_beta3\chat.py:37-132` calls confirmation, context, response, and session persistence.

The Python state contains no customer context. Its response engine stops at `FOUND` when vehicle and part are known. It also has no inventory lookup.

Therefore:

- the Python code can reproduce the repeated make question,
- it cannot produce the observed `"What's your name?"` step,
- the active website behavior comes from the TypeScript port.

## 2.11 LLM, prompts, and tool calling

No LLM provider, model configuration, prompt, tool call, or function-calling path was found in the active Tony implementation.

The active path is deterministic:

```text
catalog matching
→ confidence thresholds
→ context merge
→ template response
```

There is a separate `part finder bot/src/llm/provider.js` elsewhere in the repository, but it is not imported by `src/app/api/chat/route.ts`.

# 3. Root-cause findings ranked by severity and confidence

## Finding 1 — The requested Python directory is not the active website implementation

**Severity:** High  
**Confidence:** Confirmed defect

Evidence:

- Active route: `src/app/api/chat/route.ts:2,36-40`
- Active import: `import { chat } from "@/lib/tony_beta3"`
- Active UI: `src/app/layout.tsx:155`
- Python UI is separate: `tony_beta3/app.py:134-239`

The active site uses the TypeScript implementation in the parent repository. Fixing only `E:\bionicAutoparts\tony_beta3` would not fix the observed website behavior.

The two implementations also have different behavior:

- Python: no customer collection.
- TypeScript: customer name, phone, and ZIP gate completion.

## Finding 2 — `f150` lacks canonical alias normalization

**Severity:** High  
**Confidence:** Confirmed defect

The catalog contains `F-150` at `src/lib/tony_beta3/database/default_catalog.ts:101`.

Input normalization preserves the hyphen:

```text
f150 → f150
f-150 → f-150
```

See `normalizer.ts:5-30`.

The fuzzy matcher treats `f150` as one edit away from `f-150`, producing confidence `0.88`. That causes:

```text
Did you mean F-150?
```

The user supplied a recognizable model alias, so the confirmation is unnecessary.

## Finding 3 — No reverse model-to-make inference

**Severity:** High  
**Confidence:** Confirmed defect

`detector.ts:91-109` only scopes model detection by manufacturer when manufacturer is already known.

The repository has the relationship:

```text
F-150 → manufacturer_id mfg_ford
```

but no code performs:

```text
recognized model → unique manufacturer → infer make
```

`isModelCompatible()` in `database/repository.ts:241-248` only validates an already populated make/model pair.

Therefore the state after confirming F-150 is:

```json
{
  "vehicle": {
    "manufacturer": null,
    "model": "F-150",
    "year": 2014
  },
  "part": "transmission"
}
```

## Finding 4 — There is no explicit pending question or expected field

**Severity:** Critical  
**Confidence:** Confirmed defect

The context contains `pending_confirmation`, but that is only for uncertain entity confirmation. It does not represent an active question such as:

```text
pending_field = "manufacturer"
```

Evidence:

- `types.ts:23-29`
- `context.ts:23-27`
- `confirmation.ts:144-181`
- `response.ts:167-175`

After the assistant asks for the make, the state only contains:

```text
manufacturer = null
model = F-150
part = transmission
pending_confirmation = null
```

When the user replies `"2014"`, no code says that the current question expects a manufacturer. This is the direct cause of the repeated make question.

## Finding 5 — Recognized entities are not validated against the requested slot

**Severity:** Critical  
**Confidence:** Confirmed defect

The confirmation engine is entity-oriented, not slot-oriented.

Thus:

```text
Asked for: manufacturer
Received: 2014
Detected as: year
Action: accept
```

The number is not written into the manufacturer field, so this is not field-type corruption. It is a conversation-control failure: the assistant accepts the answer without acknowledging that it did not satisfy the requested field.

## Finding 6 — Customer collection is a hard gate before search

**Severity:** High  
**Confidence:** Confirmed defect relative to the stated objective

`response.ts:149-155` makes vehicle + part incomplete until name, phone, and ZIP are valid.

`chat.ts:97-121` saves a customer request only after all seven fields are present.

Templates at `default_catalog.ts:313-316` explicitly ask for contact information immediately after vehicle and part are known.

There is no preceding inventory query.

## Finding 7 — No inventory search is connected to Tony chat

**Severity:** Critical  
**Confidence:** Confirmed defect

The active Tony chat does not import `src/lib/inventory/inventoryRepository.ts` and never invokes `getInventoryByVehicle()`.

The words “Searching available stock” are only response templates at `src/lib/tony_beta3/database/default_catalog.ts:303-320`.

They do not represent actual search execution.

## Finding 8 — Multiple persistence systems create state disagreement

**Severity:** High  
**Confidence:** Confirmed architecture; production impact probable

Related state exists in:

1. Browser `sessionStorage`.
2. Supabase `usaautopartsbot_chat_sessions`.
3. Firebase `quinbot_sessions`.
4. Python local/in-memory or Python Supabase sessions if the Python app is run.

The API route only attempts Firebase recovery when no request state exists. The browser normally always sends state, so Firebase is not authoritative.

The TypeScript migration check also logged session-save failures when Supabase was unavailable. Chat continued returning responses while persistence failed.

## Finding 9 — Customer detection is coupled to response category

**Severity:** Medium/High  
**Confidence:** Confirmed defect

`chat.ts:69-70` decides whether a bare message is a name based on whether the current category is `ASK_NAME`.

The TypeScript migration verification demonstrated the consequence:

```text
full vehicle + part
→ user says "left side"
→ customer name becomes "Left"
```

## Finding 10 — Test expectations and implementation are out of sync

**Severity:** Medium  
**Confidence:** Confirmed

`src/lib/tony_beta3/chat.check.ts` tests the newer customer-contact flow.

`scripts/verify-tony-ts-migration.ts` still expects older behavior such as vehicle + part → `FOUND` and detail collection before contact collection.

The migration check reported failures for Tests 2, 4, 5, 6, 12, and 13.

# 4. Evidence and reproduction of the observed transcript

The exact transcript was run against the active TypeScript implementation using local in-memory repositories.

## Current active result

| Turn | User input | Current extracted/state result | Current reply |
|---|---|---|---|
| 1 | Initial assistant greeting | Static UI message, not a backend turn | `Hey! Tell me the year, make, model, and part you need.` |
| 2 | `need transmission for 2014 f150` | year `2014`, part `transmission`, model `F-150` at confidence `0.88`, manufacturer missing, pending model confirmation | `Did you mean F-150?` |
| 3 | `yes` | model accepted; manufacturer still missing; pending confirmation cleared | `What make is your F-150?` |
| 4 | `2014` | year detected as `2014`; manufacturer remains missing; no active pending field exists | `What make is your F-150?` |
| 5 | `ford` | manufacturer becomes `Ford`; vehicle and part are now complete | `Got it, a transmission for your 2014 Ford F-150. What's your name?` |
| 6 | `john` | customer name becomes `John`; phone and ZIP remain missing | `Thanks, John. Please enter your phone number and 6-digit ZIP code below so we can contact you.` |

The active TypeScript run produced this state after the first user request:

```json
{
  "user": "need transmission for 2014 f150",
  "context": {
    "vehicle": {
      "manufacturer": null,
      "model": null,
      "year": 2014
    },
    "part": "transmission",
    "pending_confirmation": {
      "field": "model",
      "candidate": "F-150",
      "confidence": 0.88
    }
  }
}
```

After `"yes"`:

```json
{
  "vehicle": {
    "manufacturer": null,
    "model": "F-150",
    "year": 2014
  },
  "part": "transmission",
  "pending_confirmation": null
}
```

After `"2014"`:

```json
{
  "vehicle": {
    "manufacturer": null,
    "model": "F-150",
    "year": 2014
  },
  "part": "transmission",
  "pending_confirmation": null
}
```

The state is internally consistent but conversationally insufficient because it does not say that the active question is still the manufacturer.

## Python reproduction

The Python pipeline reproduced the repeated make question through the Ford step, but it did not ask for a name because the Python context model has no customer fields.

That confirms that the name step is specific to the active TypeScript implementation.

# 5. Current versus proposed conversation flow

## Current flow

```text
User message
  ↓
Client sends message + browser context + session ID
  ↓
Next.js route chooses client context when present
  ↓
Tony loads Supabase session if available
  ↓
Customer detector may strip name/phone/ZIP
  ↓
Entity detector recognizes fields independently
  ↓
Confirmation handles only uncertain candidates
  ↓
Context merges recognized values
  ↓
Response category inferred from currently populated fields
  ↓
If vehicle + part:
    require customer name/phone/ZIP
  else:
    ask next category-derived question
  ↓
No inventory lookup
  ↓
Save to Supabase session
  ↓
Also asynchronously save to Firebase
```

## Proposed flow

```text
User message + session ID
  ↓
Load one canonical server-side conversation state
  ↓
Extract every recognizable entity from the complete message
  ↓
Normalize aliases:
    f150 → F-150
  ↓
Infer unambiguous relationships:
    F-150 → Ford
  ↓
Reconcile against pending field:
    pending manufacturer + "2014"
      → store year
      → keep manufacturer pending
      → explain that 2014 is a year
  ↓
Validate/reconcile corrections:
    new part replaces old part
    new year replaces old year
    incompatible make/model clears only incompatible model
  ↓
Compute missing vehicle/part fields
  ↓
If sufficient:
    perform inventory lookup
  ↓
If zero results:
    report no match and ask targeted fitment information
  ↓
If ambiguous:
    ask only the attribute needed to disambiguate
  ↓
Only then enter contact stage if lead capture is required
  ↓
Persist state once through the authoritative repository
  ↓
Return reply + structured state + search result status
```

For the observed conversation, the proposed result would be:

1. `need transmission for 2014 f150` normalizes and infers:

   ```json
   {
     "vehicle": {
       "year": 2014,
       "manufacturer": "Ford",
       "model": "F-150"
     },
     "part": "transmission"
   }
   ```

   An inventory lookup happens immediately.

2. `yes` accepts F-150 if confirmation is still required, infers Ford, and does not ask for Ford again.
3. `2014` while waiting for make is treated as a duplicate year or year correction, not as a make answer.
4. `ford` is treated as confirmation of already-known data or a no-op correction.
5. `john` is interpreted as a name only when the explicit contact stage is active.

# 6. Recommended minimal architectural change

## 6.1 Make the active TypeScript implementation authoritative

Do not begin by changing both Python and TypeScript implementations.

First establish whether `tony_beta3/app.py` is still deployed independently. The website route currently uses the TypeScript implementation.

Recommended immediate scope:

```text
src/lib/tony_beta3/*
src/app/api/chat/route.ts
lib/chatbot/api.ts
```

If the Python Gradio/Hugging Face app remains deployed, port the same state contract afterward or explicitly mark it as a separate product.

## 6.2 Add only the missing state fields

The minimum useful extension is:

```ts
type PendingField =
  | "manufacturer"
  | "model"
  | "year"
  | "part"
  | "customer_name"
  | "phone"
  | "zip";

type ConversationStage =
  | "vehicle"
  | "part"
  | "search"
  | "contact"
  | "complete"
  | "no_match";
```

Then add:

```text
pending_field
conversation_stage
```

Do not persist `missing_required_fields` unless necessary. Derive it from the current state to avoid stale duplicated state.

Do not add `engine`, `transmission`, `trim`, and `vin` to every conversation by default. Add them only when:

- the inventory result is ambiguous,
- the category requires a more specific fitment,
- or the user provides them.

## 6.3 Normalize aliases before confidence scoring

The current matcher already recognizes `F-150`; the smallest fix is an alias/canonical-key layer.

Examples:

```text
f150
f-150
f 150
ford f150
```

should resolve to:

```text
F-150
```

This should happen before fuzzy matching so common aliases do not become medium-confidence confirmation candidates.

## 6.4 Infer make from a uniquely identified model

When the loaded catalog maps a model to exactly one manufacturer:

```text
F-150 → Ford
```

populate the manufacturer automatically.

If a model is ambiguous across manufacturers, do not infer it.

This should use the actual loaded catalog rather than a universal automotive assumption.

## 6.5 Validate responses against the pending field

When:

```text
pending_field = "manufacturer"
```

and the user replies:

```text
2014
```

the system should:

1. Recognize `2014` as a year.
2. Store it if it is a valid correction or missing value.
3. Preserve `pending_field = "manufacturer"`.
4. Respond with a targeted correction, for example:

   ```text
   2014 is the year. What make is the F-150?
   ```

The system must not treat a recognized entity as satisfying an unrelated slot.

## 6.6 Separate search from contact collection

The current code combines vehicle/part completion with customer lead completion.

Recommended behavior:

```text
vehicle + part sufficient
  → search inventory
  → report matches/no matches/ambiguity
  → collect name/phone/ZIP only if business policy requires it
```

The name should not be required to determine whether a part can be searched.

## 6.7 Connect Tony to the existing inventory repository

The existing inventory helper accepts:

```ts
getInventoryByVehicle(
  categorySlug,
  makeSlug,
  modelSlug?,
  year?
)
```

See `src/lib/inventory/inventoryRepository.ts:211-255`.

The part category can be derived using `mapPartToCategorySlug()` from `src/app/data/inventoryData.ts:757-814`.

For the current implementation, category, make, model, and year are sufficient to issue a first lookup.

However, the existing vehicle verification code explicitly warns that these do not guarantee exact fitment. `src/lib/nhtsa/nhtsaService.ts:425-429` states that exact interchange numbers, engine casting codes, transmission codes, and donor VIN documentation may be needed for final fitment.

Therefore:

- search first with known fields,
- ask for engine/drivetrain/trim/VIN only if the result is ambiguous or exact fitment cannot be established,
- do not ask for all of those fields universally.

## 6.8 Establish one source of truth for session state

The smallest reliable persistence correction is:

- server-side session state is authoritative,
- browser state is only a temporary UI cache,
- Firebase is either an event/message log or removed from state recovery.

Currently, `route.ts` accepts client state first and only reads Firebase if client state is absent. That makes state ownership ambiguous.

Recommended contract:

```text
client sends:
  session_id
  message

server loads:
  canonical session state

server returns:
  canonical updated state
```

If stateless callers must remain supported, retain an explicit context input but define precedence and versioning clearly.

## 6.9 Add idempotency only where needed

The UI currently prevents duplicate sends while loading, but retries can still produce duplicate processing.

The customer request repository deduplicates completed requests by `session_id`, but Firebase message writes use `addDoc()` and have no idempotency key.

A small follow-up improvement would be a client-generated message/turn ID used for request deduplication. This is not required to fix the demonstrated make-question bug, but it is relevant to duplicate-message prevention.

# 7. Exact files and components likely to require modification

## Active TypeScript implementation

### State contract

```text
src/lib/tony_beta3/types.ts
```

Add `pending_field`, `conversation_stage`, and possibly search status/result metadata.

### Alias normalization and inference

```text
src/lib/tony_beta3/detector.ts
src/lib/tony_beta3/database/repository.ts
src/lib/tony_beta3/database/default_catalog.ts
```

Responsibilities:

- canonicalize `f150` to `F-150`,
- infer manufacturer from unique model,
- preserve catalog relationships.

### Confirmation and slot validation

```text
src/lib/tony_beta3/confirmation.ts
```

Responsibilities:

- recognize genuine yes/no confirmation,
- validate responses against the requested field,
- keep a pending field when the user supplies a different valid entity.

### State reconciliation

```text
src/lib/tony_beta3/context.ts
```

Responsibilities:

- merge all entities from every message,
- preserve valid data,
- apply corrections,
- prevent incompatible overwrites,
- update stage and pending field.

### Response progression

```text
src/lib/tony_beta3/response.ts
src/lib/tony_beta3/database/default_catalog.ts
```

Responsibilities:

- stop deriving all state from field presence alone,
- add targeted correction responses,
- separate search responses from contact responses,
- avoid `ASK_NAME` before search.

### Orchestration and inventory lookup

```text
src/lib/tony_beta3/chat.ts
src/lib/inventory/inventoryRepository.ts
src/app/data/inventoryData.ts
```

Responsibilities:

- invoke inventory search once sufficient fields exist,
- handle zero matches and ambiguity,
- only transition into contact collection after search policy allows it.

### Persistence source of truth

```text
src/lib/tony_beta3/database/session_repository.ts
src/app/api/chat/route.ts
lib/chatbot/api.ts
```

Responsibilities:

- define server/client precedence,
- avoid silently preferring stale browser state,
- decide whether Firebase is state storage or event logging,
- preserve backward compatibility for `context` and `session_state`.

### Active UI state

```text
src/app/components/chatbot/ChatbotPanel.tsx
lib/chatbot/session.ts
```

Likely changes:

- ensure reset clears the same authoritative backend state,
- optionally add a request/turn ID,
- avoid treating browser cache as authoritative.

## Python implementation

Only modify these if the Python app is still independently deployed:

```text
tony_beta3/tony_beta3/detector.py
tony_beta3/tony_beta3/context.py
tony_beta3/tony_beta3/confirmation.py
tony_beta3/tony_beta3/response.py
tony_beta3/tony_beta3/chat.py
tony_beta3/tony_beta3/database/session_repository.py
tony_beta3/app.py
```

Do not patch both implementations until the deployment target is confirmed.

# 8. Risks, edge cases, and backward-compatibility concerns

## Vehicle normalization

- `F-150` is unique in the checked-in catalog, but remote catalog data could contain aliases or duplicate model names.
- Inference should require a unique manufacturer relationship.
- Do not infer a make from an ambiguous model shared by multiple manufacturers.

## Corrections

The state layer must distinguish:

```text
new information
correction
duplicate information
answer to the active question
```

Examples such as `Actually Toyota`, `Actually 2015`, and `No, I need an engine` should not be treated like unrelated new searches.

## Duplicate values

If the user says `2014` after year `2014` is already known:

- do not erase the year,
- do not restart the vehicle flow,
- do not ask the same make question without explaining why.

## Multiple vehicles in one message

Messages containing two vehicles need an explicit policy. The current detector returns one best candidate per entity type and has no multi-vehicle state.

## Contact names that resemble vehicle data

`customer_detector.ts` tries to reject names that match known vehicle or part entities, but its heuristic is not sufficient once the conversation enters `ASK_NAME` prematurely.

`"left side"` becoming `"Left"` demonstrates this risk.

## Inventory ambiguity

Make/model/year may produce:

- zero matches,
- one match,
- multiple matches with different engines,
- multiple matches with different transmissions,
- different drivetrain or trim variants.

The assistant should ask only for the attribute needed to resolve the ambiguity.

## Current 2014 F-150 transmission data

The checked-in static inventory contains a Ford F-150 transmission entry for 2017 with fitment notes covering 2015–2017 at `src/app/data/inventoryData.ts:213-236`.

There is no static inventory item matching:

```text
2014 Ford F-150 transmission
```

A direct static check returned zero matches.

The assistant should therefore not claim a result for that exact request. It should report no indexed match or escalate for VIN/fitment review.

Remote inventory availability was not verified because that would require inspecting the configured deployment database.

## Persistence and concurrency

- Browser state can be stale relative to the server.
- Supabase session saves may fail while the chat still returns success.
- Firebase writes are asynchronous and non-blocking.
- Concurrent messages for the same session have no explicit version or turn ordering protection.
- `CustomerRequestRepository` deduplication by session ID can overwrite a previous request when the user changes the part.

## Schema/table compatibility

The TypeScript Tony repository expects:

```text
usaautopartsbot_manufacturers
usaautopartsbot_models
usaautopartsbot_parts
usaautopartsbot_chat_sessions
usaautopartsbot_customer_requests
```

The checked-in inventory schema and repository also use separate tables such as:

```text
makes
models
vehicles
parts
part_fitments
```

No checked-in migration defining the `usaautopartsbot_*` tables was found. Remote deployment schema must be verified before coding against it.

## Backward compatibility

Existing API clients may send:

- `context`,
- `session_state`,
- `vehicle.manufacturer`,
- `vehicle.make`.

Any change must continue accepting those shapes while returning one canonical structure.

Old sessions will not contain new state fields. Missing fields must default safely.

# 9. Regression-test plan

The following tests should target the active TypeScript `chat()` function with deterministic local repositories.

| Test | Expected structured state | Next assistant action | Inventory search? |
|---|---|---|---|
| `need transmission for 2014 f150` | `year=2014`, `manufacturer=Ford` if unique inference succeeds, `model=F-150`, `part=transmission`, no unnecessary model confirmation | Search inventory; if no match, report no indexed match and ask targeted fitment/VIN information | **Yes** |
| Genuine clarification followed by `yes` | Pending field is accepted; pending state cleared; all unrelated fields preserved | Continue to next missing field or search | **Yes if vehicle + part are sufficient** |
| `2014` while the pending field is `manufacturer` | `year=2014`; `pending_field=manufacturer` remains; manufacturer unchanged | Explain that 2014 is a year and ask for make | **No** |
| `ford` after vehicle details are already known | State remains canonical; no duplicate or conflicting make question | Search or continue to the next stage | **Yes if not already searched** |
| `I need a transmission for my 2014 Ford F-150` | Canonical year/make/model/part in one turn | Search inventory directly; do not ask for name first | **Yes** |
| User changes requested part: `Actually I need an engine` | Same vehicle; `part=engine`; prior search result invalidated | Search engine category | **Yes, new query** |
| User corrects year: `Actually 2015` | Same make/model/part; `year=2015` | Re-search with corrected year | **Yes** |
| User corrects model: `Actually Ranger` | Make retained if compatible; model replaced; old model-specific result invalidated | Search corrected vehicle or ask for missing data | **Yes if complete** |
| Multiple details: `2018 Ford F-150 transmission 4x4 5.0L` | Year/make/model/part plus recognized drivetrain/engine detail if supported | Search; ask only if multiple compatible configurations remain | **Yes** |
| New session after another session has Ford F-150 | New session contains empty vehicle/part/customer state | Ask for vehicle/part; no inherited values | **No** |
| Missing inventory match for 2014 Ford F-150 transmission | Complete requested vehicle/part state, search result count `0`, no false success | Report no indexed match; ask for VIN or targeted fitment details | **Yes, returns zero** |
| Ambiguous transmission configurations | Vehicle/part state retained; unresolved fitment attribute recorded as pending | Ask only for needed engine, drivetrain, trim, transmission code, or VIN | **Yes, then targeted follow-up** |
| `john` after explicit `ASK_NAME` stage | `customer.name="John"`; vehicle/part preserved | Ask for phone/ZIP only if contact is required by business policy | **No repeated vehicle question** |
| `left side` after vehicle/part completion | `details.side="left"`; must not become customer name unless contact stage was explicitly entered | Update search details or search again | **Yes if details affect search** |
| Repeated same message | Same state; no duplicate customer request or duplicate processing side effects | Return idempotent result | **At most one effective search** |

## Measurable acceptance criteria

The fix should satisfy all of the following:

1. The exact observed transcript never asks the make question more than once.
2. `f150`, `F150`, and `F-150` resolve to the same canonical model.
3. A uniquely identified `F-150` infers `Ford`.
4. A year is never treated as an answer to a pending manufacturer question.
5. Vehicle/part information is preserved across turns and sessions.
6. A part correction invalidates the prior search result.
7. Search is invoked before customer contact collection.
8. No inventory result is fabricated when the lookup returns zero rows.
9. A new session cannot inherit another session's vehicle.
10. The active TypeScript and Python implementations either share the same contract or one is clearly retired from deployment.
11. Session persistence failures are visible in the API response or handled through a documented fallback, not silently swallowed.
12. Duplicate sends are idempotent or explicitly recorded as separate user turns.

# 10. Implementation sequence, verification criteria, and rollback plan

## Recommended implementation sequence

### Step 1 — Confirm deployment target

Before coding, verify whether production runs:

- Next.js `/api/chat`,
- Python Gradio/Hugging Face `app.py`,
- the separate `part finder bot`,
- or more than one of them.

The repository evidence currently points to the Next.js TypeScript route for the website.

### Step 2 — Add slot-aware state to the active TypeScript path

Implement `pending_field`, `conversation_stage`, and derived missing-field calculation.

Do not integrate inventory or redesign the UI yet.

### Step 3 — Fix canonicalization and inference

Implement `f150 → F-150`, unique model-to-make inference, and catalog-backed aliases.

Run the required vehicle/entity tests.

### Step 4 — Fix response validation

Ensure that `2014` while waiting for make is recognized as a year, retained, and accompanied by a targeted correction response. The assistant must not repeat the same generic question without context.

### Step 5 — Separate search from customer collection

Update orchestration so:

```text
vehicle + part
  → inventory lookup
  → result handling
  → optional/contact stage
```

### Step 6 — Connect the search to the existing inventory layer

Use `mapPartToCategorySlug()` and `getInventoryByVehicle()`. Add zero-result handling, multiple-result handling, and targeted fitment follow-up.

### Step 7 — Consolidate persistence

Choose one authoritative session store.

Recommended:

- server-side Tony session repository as source of truth,
- browser state as cache,
- Firebase as message/event logging only, or remove it from state recovery.

### Step 8 — Replace stale checks

Update or replace `scripts/verify-tony-ts-migration.ts` so it tests the intended search-first/contact-second behavior rather than the older `FOUND` behavior.

Add the transcript and regression cases listed above.

### Step 9 — Decide the Python implementation policy

Either port the same behavior to `E:\bionicAutoparts\tony_beta3`, or explicitly document it as a separate legacy/prototype implementation.

Do not leave two silently divergent production candidates.

## Verification criteria

A successful implementation should demonstrate:

- exact transcript replay with structured state printed after every turn,
- no duplicate make question,
- canonical `Ford / F-150 / 2014 / transmission`,
- an actual inventory lookup call,
- zero-match handling for the checked-in 2014 F-150 transmission case,
- name collection only after the search stage,
- isolation between two sessions,
- corrections and part changes re-query inventory,
- no state loss after a simulated restart,
- no false success when persistence or inventory lookup fails.

## Rollback plan

The fix should be introduced behind a narrow feature flag or equivalent route-level switch if the deployment process supports it.

Rollback should:

1. Disable the new state/search flow.
2. Preserve existing context fields: `vehicle`, `part`, `details`, `pending_confirmation`, and `customer`.
3. Leave existing session rows readable.
4. Avoid destructive migrations.
5. Revert only orchestration/state changes, not customer request records already created.
6. Retain diagnostic logs containing session ID, stage, pending field, search key, and result count, without secrets or customer contact values.

## Evidence needed before coding begins

The following should be confirmed first:

1. Which runtime is deployed for the failing user flow: Next.js TypeScript or Python Gradio.
2. Whether `usaautopartsbot_*` tables exist in the deployed Supabase project.
3. Whether `quinbot_sessions` is intended to be state storage or only an activity log.
4. Whether contact information is truly required before a lead can be created, or merely being collected too early.
5. Whether the inventory lookup should use the checked-in `src/lib/inventory/inventoryRepository.ts` or a different production service.
6. Whether the remote inventory contains any 2014 Ford F-150 transmission candidates.
7. Whether a transmission search must eventually require VIN, engine, drivetrain, trim, or transmission code for exact fitment.
8. A redacted production request trace showing session ID, request payload shape, returned context, category/action, and persistence result.

## Final priority order

1. **Confirm and standardize the active implementation.**
2. **Add explicit pending-field/stage state.**
3. **Canonicalize `F150` and infer Ford from F-150.**
4. **Validate answers against the requested field.**
5. **Search inventory before asking for customer contact information.**
6. **Consolidate session-state ownership.**
7. **Update regression tests and retire or synchronize the parallel Python implementation.**

## Audit verification notes

- The exact active TypeScript transcript was reproduced.
- The Python pipeline reproduced the repeated make question but does not implement customer collection.
- `src/lib/tony_beta3/chat.check.ts` completed successfully.
- `src/lib/tony_beta3/contact.check.ts` completed successfully.
- `scripts/verify-tony-ts-migration.ts` reported failures in its older expectations, including `FOUND` behavior, detail handling, and session persistence without configured Supabase.
- `python -m pytest --version` exited with status 1 because `pytest` is not installed in the available Python 3.11 environment. This is unrelated to saving this audit and was not caused by an application change.
