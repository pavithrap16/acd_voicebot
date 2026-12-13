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

## Run the demo

Follow the [demo walkthrough](docs/demo-walkthrough.md) to start the app and
exercise the completion, rejection, and timeout-recovery scenarios. Demo
results are simulated frontend behavior; they do not prove backend approval
enforcement or executor safety.

For recovery instructions, see the [Troubleshooting Guide](docs/troubleshooting.md).
