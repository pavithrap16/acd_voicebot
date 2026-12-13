# Backend handoff: approvals and executor safety

The backend team must provide the following before approval behavior can be
treated as verified. Every item is **pending**.

1. **Approval event schema — Status: pending**
   - Define the approval-required event with a stable, unique approval ID.
   - Include the proposed operation, its rationale, risk, and the affected
     resource.
   - Specify required fields, types, allowed values, and how the event
     identifies the session, workflow, and step.

2. **Decision route contract — Status: pending**
   - Document the decision route, including its method and path.
   - Define request and response schemas, allowed decisions, and all success
     and error statuses.
   - Specify behavior for duplicate decisions and decisions against stale,
     expired, or no-longer-pending approvals, including idempotency and
     conflict handling.

3. **Post-decision and completion events — Status: pending**
   - Define the events emitted after approval or rejection and after execution
     completion or failure, including names and payload schemas.
   - Specify their ordering, sequence/replay behavior, and correlation rules
     linking each event to the approval ID, session, workflow, step, and
     operation.

4. **Real executor wiring — Status: pending**
   - Wire `POST /api/v1/approvals` to resolve the authoritative pending
     workflow action and the real execution boundary.
   - Ensure execution can proceed only after a valid approval; rejection,
     stale decisions, and duplicate requests must not schedule or dispatch the
     rejected operation.
   - Identify the executor boundary and any queue, scheduler, or dispatcher
     involved so safety can be tested there.

5. **Backend rejection-safety test — Status: pending**
   - Add and run a pytest that submits a valid pending action's rejection
     through the decision route and asserts `call_count == 0` on the real
     executor boundary.
   - The test must also ensure no queued or dispatched execution can run as a
     result of rejection; document how duplicate or replayed decisions are
     covered.

Mock results do not prove backend safety. Frontend and mock-mode evidence only
demonstrates simulated behavior; it does not establish that the real backend
or executor prevents execution after rejection.
