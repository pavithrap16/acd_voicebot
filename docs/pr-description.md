# PR: Week 4 frontend and UX readiness

## Summary

Completes the Week 4 frontend/UX work for the normal, rejected-approval, and
timeout-recovery journeys. The demo runs on deterministic mock data without
backend keys. **Demo mode demonstrates frontend behavior only; it does not
prove backend approval enforcement or executor safety.**

## Completed frontend work

- Added automated end-to-end coverage for normal completion, rejected approval,
  and timeout recovery, including duplicate retry behavior and execution-trace
  failure handling.
- Improved keyboard support, including approval-dialog focus containment and
  focus return, and ensured Tab moves focus without changing the native demo
  scenario selection.
- Added live-region status and error handling, responsive layouts, and
  automated accessibility checks.
- Added deterministic demo scenarios and documented setup, walkthrough,
  troubleshooting, accessibility findings, screen-reader test steps, and
  backend handoff requirements.
- A failed mock execution-trace request is reported as unavailable; it cannot
  produce an “Action completed” result.

## Verification

Latest local results, recorded in
[`evidence/test-run-2026-12-13.txt`](./evidence/test-run-2026-12-13.txt):

- `npm test -- --run`: **193 passed, 5 skipped**. The skipped tests are
  opt-in live-backend integration tests.
- `npm run test:e2e`: **22 passed**.
- Isolated accessibility spec: **3 passed**.
- `npm run build`: **passed**.
- The axe spec reported zero violations across its nine tested journey stages.

Manual accessibility review was limited to the approval dialog and scenario
selector in Edge. The user reports successful NVDA testing, but no per-journey
results are recorded; the script's environment fields and all 19 journey rows
remain blank as requested. Screen-reader speech remains **not verified**.
VoiceOver and mobile screen readers remain **not verified**. See
[`accessibility-report.md`](./accessibility-report.md) for scope and details.

## Approval limitation and open items

- **Approval is not verified at a real executor boundary.** The frontend has
  typed decision submission, but local/mock outcomes do not show that a real
  backend resolves an authoritative pending action or prevents execution
  after rejection. Demo execution counts are simulated.
- The supplied backend's approval route was exercised in mock mode. A focused
  backend test asserts `dispatcher.call_count == 0` after rejection, and the
  current route tests cover duplicate, stale, and unknown decisions. This does
  not prove safety at a real executor boundary. Production executor wiring,
  durable decision state, and complete event correlation/order remain open.
  See
  [`backend-handoff.md`](./backend-handoff.md).
- Screen-reader speech remains **not verified**; execute
  [`screen-reader-test-script.md`](./screen-reader-test-script.md) with NVDA
  and record only speech actually heard. VoiceOver and mobile screen readers
  remain **not verified**.
- **Open item — support contact: TODO.** No confirmed issue-tracker URL or
  support contact has been supplied; do not publish an invented contact. Update
  [`troubleshooting.md`](./troubleshooting.md) when one is confirmed.
  Do not substitute the repository's Issues page unless the team confirms that
  Issues is enabled and approves it for support.
- A secret-free CI workflow is configured, but no remote CI run is established.
  PR merge and final demo delivery are also not established by these local
  test results.

## Demo script: three journeys

Follow the full setup in [`demo-walkthrough.md`](./demo-walkthrough.md). From
the repository root:

```powershell
npm ci
$env:VITE_API_CLIENT_MODE = 'demo'
$env:VITE_API_BASE_URL = ''
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Open `http://127.0.0.1:5173/`. Confirm the banner says
`DEMO MODE: simulated data, not real backend enforcement`. In **Demo
scenarios**, choose the named scenario and click **Run demo scenario**.

1. **Normal completion**
   - Choose **Completion**.
   - Confirm the transcript, summary, plan, and approval preview appear.
   - Click **Approve action**.
   - Confirm `Decision recorded · approved` and `Action completed`; the demo
     shows one simulated execution.

2. **Rejected approval**
   - Choose **Rejection**.
   - Wait for the approval preview, then click **Reject action**.
   - Confirm the rejection explanation, `Rejected` workflow state, and
     `Executions: 0`. Confirm neither `Executing…` nor `Action completed`
     appears.
   - This is a mock result, not proof of backend rejection safety.

3. **Timeout recovery**
   - Choose **Timeout recovery**.
   - When the approval preview appears, click **Approve action**.
   - Confirm the timeout message appears and **Retry** is available; no
     automatic retry occurs.
   - Click **Retry** once. Confirm `Retrying…`, then the approved/completed
     result and one simulated execution.

All three journeys are local mock scenarios. They require no backend URL, API
key, or `.env` file and do not prove real backend enforcement.
