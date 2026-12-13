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
selector in Edge. The screen-reader test script records Windows 11 and NVDA
2025.3.3 as its test environment, but all 19 journey rows remain **not
verified** and their **Heard** cells are blank. No spoken announcement is
verified with NVDA. VoiceOver and mobile screen readers remain **not
verified**. See
[`accessibility-report.md`](./accessibility-report.md) for scope and details.

## Approval limitation and open items

- **Approval is not verified at a real executor boundary.** The frontend has
  typed decision submission, but local/mock outcomes do not show that a real
  backend resolves an authoritative pending action or prevents execution
  after rejection. Demo execution counts are simulated.
- Backend work remains pending: finalize the approval event and decision
  contracts, define post-decision/completion event ordering and correlation,
  wire `POST /api/v1/approvals` to the real executor, and add/run a backend
  pytest asserting `call_count == 0` on rejection. See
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
- Remote CI, PR merge, and final demo delivery are not established by these
  local test results.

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
