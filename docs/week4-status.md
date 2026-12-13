# Week 4 status

**Updated:** 2026-12-13

## Verified

- Local validation passed: `npm test -- --run` reported **193 passed, 5
  skipped**; `npm run test:e2e` reported **22 passed**; the isolated
  accessibility spec reported **3 passed**; and `npm run build` succeeded.
  The full console output and exit codes are in
  [test-run-2026-12-13.txt](./evidence/test-run-2026-12-13.txt). The five
  skipped unit tests are the opt-in live-backend integration tests.
- Automated journeys cover normal completion, rejected approval, timeout
  recovery, keyboard operation, responsive layouts, and the mock execution
  trace failure path. The full suite includes a 200% zoom scenario. See
  [e2e-evidence.md](./e2e-evidence.md) and
  [accessibility-report.md](./accessibility-report.md).
- The isolated axe spec passed with zero violations across the nine documented
  journey stages. Automated checks supplement—but do not replace—manual review.
- The focused manual keyboard retest verified the approval dialog keeps focus
  inside while open, Escape returns focus to its opener, and Tab does not
  change the selected demo scenario; ArrowDown does. This was a limited review
  in Edge at 80% zoom, not a complete manual accessibility pass.
- A prior live-mode integration exercise against the supplied backend in mock
  mode is documented in [backend-integration.md](./evidence/backend-integration.md).
  It verifies the recorded HTTP/SSE integration only, not production executor
  safety.

## Not verified

- **Screen-reader speech:** NVDA and VoiceOver were unavailable. Live-region
  DOM text and automated assertions do not verify what a screen reader says,
  when it says it, or in what order. Speech remains **not verified**.
- **Support contact:** no team-confirmed issue-tracker URL or support contact
  was provided. The TODO remains in
  [troubleshooting.md](./troubleshooting.md) and is an open handoff item in
  [week3-completion.md](./week3-completion.md).
- The manual review was limited to the approval dialog and scenario selector;
  other browser/screen-reader combinations and a full manual journey were not
  verified. Remote CI status, PR merge, and demo delivery are not established
  by these local checks.

## Blocked on backend

- **Approval route:** the frontend has typed decision submission, and the
  supplied backend's mock route has been exercised. The authoritative route
  still needs to resolve and persist the actual pending workflow action and
  drive its state at the real workflow/executor boundary.
- **Event schemas:** finalize the approval request/response and error contract,
  including operation parameters, affected resource, session/workflow/step
  correlation, decision status, and authoritative post-decision event names,
  payloads, ordering, and replay behavior.
- **Executor rejection safety:** mock-mode zero-execution checks do not prove
  that a real executor, queue, scheduler, or dispatcher cannot run after
  rejection. Instrument and test the actual execution boundary, including
  duplicate decisions and replay, and verify zero executor calls, scheduled
  jobs, dispatches, and protected side effects.

## Demo-mode scope

Demo mode proves **frontend behavior only**. Its approvals, rejections,
timeouts, and execution counts are simulated locally; they do not prove
backend authentication, persistence, workflow enforcement, or executor
rejection safety.
