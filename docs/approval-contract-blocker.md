# Approval integration status

**Mock contract follow-up: implemented and locally verified. Production executor safety remains
blocked.**

The frontend live approval flow consumes session-bound approval events, displays operation and
affected-resource details, requires the typed decision response to confirm its action/session and
tool outcome, and uses correlated session events as the workflow-progress source of truth. Demo
mode remains a clearly labeled local simulation.

## Implemented mock contract

- `tool_approval_required` events include session, action, tool, risk, operation summary, affected
  resource, workflow/step, and correlation identifiers.
- Approval-gated tools are allowlisted, minimum risk is enforced, and an affected resource is
  required before an approval can be created.
- `POST /api/v1/approvals` requires `session_id` and verifies that the action belongs to it.
  Responses include decision status, tool status, session/workflow/step identifiers, and the
  originating correlation ID.
- A newly resolved decision emits one `approval_resolved` session event with the full resolution
  payload. Same-decision retries do not dispatch twice; opposite stale decisions return `409`,
  unknown actions return `404`, and cross-session resolution returns `404`.
- The frontend and backend mock suites, live integration flow, and rejection-zero-dispatch test
  cover the contract. These checks exercise only the in-memory mock dispatcher.

## Production limitations

- Pending approvals, sessions, events, and idempotency state are in memory. Restart-safe durable
  decisions and event delivery are not implemented.
- The tool dispatcher is mock-only. No production executor, queue, scheduler, or protected external
  side effect was exercised, so mock rejection tests do not establish production rejection safety.
- Production authorization, provider wiring, persistence, and durable event ordering/replay remain
  unspecified and unverified.
- The HTTP response confirms the mock gateway decision and tool status; the live UI does not use it
  as a substitute for correlated session events when updating workflow progress.

Do not represent the backend as production-ready until persistence, authorization, real executor
integration, and rejection-safety tests at the actual side-effect boundary are implemented and
verified.
