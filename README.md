# acd_voicebot

## Clean-clone setup and checks

From the repository root, install the locked dependencies and run the local
checks in demo mode. No backend URL, API key, or `.env` file is required.

```powershell
npm ci
$env:VITE_API_CLIENT_MODE = 'demo'
$env:VITE_API_BASE_URL = ''
npm test -- --run
npm run build
npm run test:e2e
```

Playwright starts and stops its local Vite servers for the end-to-end tests. If
the required Chromium browser is not installed, install it with:

```powershell
npx playwright install chromium
```

## Run live-backend integration tests

These tests keep the frontend client in live mode and connect to the backend's
safe demo adapter. They need no provider credentials. In a backend terminal,
from the backend repository root:

```powershell
$env:DEMO_MODE = 'true'
$env:MOCK_MODE = 'true'
$env:LLM_PROVIDER = 'mock'
$env:STT_PROVIDER = 'mock'
$env:NOTES_DIR = Join-Path $env:TEMP 'voice-copilot-integration-notes'
New-Item -ItemType Directory -Force -Path $env:NOTES_DIR | Out-Null
python run.py
```

In a frontend terminal, from this repository root, use the same empty
`NOTES_DIR`:

```powershell
$env:VITE_API_BASE_URL = 'http://127.0.0.1:8000'
$env:NOTES_DIR = Join-Path $env:TEMP 'voice-copilot-integration-notes'
npm run test:integration
```

The tests verify completion, rejection, and timeout recovery through the live
HTTP client, check backend execution counters, and assert that the isolated
notes directory stays empty.

## Run the demo

Follow the [demo walkthrough](docs/demo-walkthrough.md) to start the app and
exercise the completion, rejection, and timeout-recovery scenarios. Demo
results are simulated frontend behavior; they do not prove backend approval
enforcement or executor safety.

For recovery instructions, see the [Troubleshooting Guide](docs/troubleshooting.md).
