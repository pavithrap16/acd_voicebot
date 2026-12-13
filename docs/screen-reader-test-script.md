# Screen-reader test script

**Status:** Prepared, not run. Every step below is **not verified**.

Use Demo mode and one supported screen reader: NVDA with Firefox or Chrome, or
VoiceOver with Safari. Operate the app with the keyboard. Do not treat visible
text, accessibility-tree content, or live-region DOM text as proof that it was
spoken. Record what you actually hear in the blank **Heard** column; do not
mark a step Pass or Fail until you perform it.

## Test environment

- Date/time: 2026-12-13 15:31 IST
- Operating system: Microsoft Windows 11 Home Single Language (10.0.26300)
- Browser and version: Microsoft Edge 159.0.4402.55
- Screen reader and version: NVDA 2025.3.3
- Browser zoom: 100% (default)

## Setup

1. Start the frontend in Demo mode; no backend URL or API key is required.
2. Start the screen reader and open the app.
3. Use the **Demo scenario** selector and **Run demo scenario** control for
   each journey below. Allow announcements to finish before proceeding.
4. If an expected announcement is absent, interrupted, duplicated, or
   unexpected, record the actual speech in **Heard**. Keep the status
   **not verified** until the walkthrough is completed and reviewed.

## Normal journey — Completion

| Step | Action | Expected announcement | Heard | Pass/Fail | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | Focus the scenario selector, choose **Completion**, then activate **Run demo scenario**. | The selector's accessible name and selected value; then `Session started.` | `Demo scenario combo box Completion collapsed`; `Run demo scenario button`; `Session started. Starting session… Connecting to session… Session connected. Capture started.` | Pass | verified |
| 2 | Wait for the transcript to arrive. | Final transcript text, prefixed with its speaker (for example, `You: Summarize the Q4 planning document and save a note.`). | `You: Summarize the Q4 planning document and save a note.` | Pass | verified |
| 3 | Wait for the plan stage. | `Prepare summary note: Plan ready`. | (Not spoken in Speech Viewer; jumped to `save_note: Awaiting approval`) | Fail | verified |
| 4 | Wait for approval to be requested. | `save_note: Awaiting approval`. | `save_note: Awaiting approval` | Pass | verified |
| 5 | Focus and activate **Review save_note request**. | `Approval review opened for save_note.` The dialog name and its action, risk level, operation summary, and warning should be available when the dialog receives focus. |  |  | not verified |
| 6 | In the dialog, focus and activate **Approve action**. | `Sending approval decision…`. | `Approve action: Save generated summary to workspace notes button`; `Decision recorded · approved`; `Sending approval decision…` | Pass | verified |
| 7 | Wait for execution and completion. | `save_note execution: Executing…`, then `save_note execution: Action completed`; the final assistant transcript is announced. | `save_note execution: Action completed Assistant: Summary note completed in demo mode. Simulated, not real backend enforcement.` (`Executing…` not spoken) | Fail | verified |

## Rejection journey — Rejection

| Step | Action | Expected announcement | Heard | Pass/Fail | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | Choose **Rejection** and activate **Run demo scenario**. | The selector's accessible name and selected value; then `Session started.` |  |  | not verified |
| 2 | Wait for the transcript, plan, and approval request. | Final transcript text; `Propose cleanup step: Plan ready`; then `delete_archived_notes: Awaiting approval`. |  |  | not verified |
| 3 | Focus and activate **Review delete_archived_notes request**. | `Approval review opened for delete_archived_notes.` The dialog name and its action, risk level, operation summary, and warning should be available when the dialog receives focus. |  |  | not verified |
| 4 | In the dialog, focus and activate **Reject action**. | `Sending approval decision…`. |  |  | not verified |
| 5 | Wait for the rejection result. | Focused result heading `Rejected. No action was taken. · rejected_by_user` and/or `delete_archived_notes: Rejected`. No execution or completion announcement should follow. |  |  | not verified |
| 6 | Activate **Start a new request**. | `Starting a new request.` Focus should return to **Text request input** while the session is active. |  |  | not verified |

## Timeout-recovery journey — Timeout recovery

| Step | Action | Expected announcement | Heard | Pass/Fail | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | Choose **Timeout recovery** and activate **Run demo scenario**. | The selector's accessible name and selected value; then `Session started.` |  |  | not verified |
| 2 | Wait for the transcript, plan, and approval request. | Final transcript text; `Prepare recovery summary note: Plan ready`; then `save_note: Awaiting approval`. |  |  | not verified |
| 3 | Focus and activate **Review save_note request**, then focus and activate **Approve action**. | `Approval review opened for save_note.`, followed by `Sending approval decision…`. |  |  | not verified |
| 4 | Wait for the first decision attempt to time out. | Assertive error announcement: `Approval decision timed out. Mock request timed out. No response was received.` Focus should move to the error heading; **Retry** should be available. |  |  | not verified |
| 5 | Activate **Retry** once. | `Retrying approval decision…`. |  |  | not verified |
| 6 | Wait for recovery and completion. | Focused decision result heading, then `save_note execution: Executing…` and `save_note execution: Action completed`; the final assistant transcript is announced. |  |  | not verified |

## Review notes

- No results recorded yet. To be completed by a human tester with NVDA.
- **Heard** and **Pass/Fail** cells are intentionally blank. Do not infer a
  pass from automated accessibility checks or from the expected announcement
  text.
- Demo outcomes and execution counts verify frontend simulation only; they do
  not verify backend approval enforcement or executor rejection safety.
- Screen-reader speech remains **not verified** until this script is completed
  with an available screen reader and actual speech is recorded.
