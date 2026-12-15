# Windows desktop app

The Electron shell packages the existing frontend with a PyInstaller-built
FastAPI backend. It binds the backend to `127.0.0.1:8765`, waits for the
backend `/health` response before opening the UI, and terminates the child
process when the app exits. Backend stdout/stderr are not forwarded to the
renderer or console.

## Requirements

- Windows 10 or later (x64)
- Node.js and npm
- Python matching the backend's supported dependencies
- The backend repository checkout, used only while building the executable

## Build the installer

From the frontend repository, set the path to the backend checkout. Use a
Python virtual environment with the backend requirements and PyInstaller
installed:

```powershell
$env:VOICEBOT_BACKEND_SOURCE = 'D:\INTERNSHIP BACKEND'
Set-Location $env:VOICEBOT_BACKEND_SOURCE
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt pyinstaller

Set-Location 'D:\voice Anti.worktrees\pr-6-1ee9a5ea'
npm ci
npm run desktop:dist
```

`desktop:dist` builds the frontend with a live API URL pointing at the local
backend, packages the backend as `backend.exe` with its private runtime files,
and creates the NSIS installer under `release/`. The installer creates a
desktop shortcut and Start Menu shortcut. It can be installed per-user and
permits choosing the install directory.

The backend packager uses only the backend entrypoint, Python package, and
template directory. It does not collect `.env`, `.env.*`, or arbitrary files
from the backend checkout. The installer resources contain the built frontend,
Electron shell, and `backend.exe`; no provider keys are needed or bundled.

For iterative development, first build `desktop/bin/backend/backend.exe` with
`npm run desktop:backend`, then run `npm run desktop:dev`. The package step
requires the same `VOICEBOT_BACKEND_SOURCE` value.

## First launch and provider configuration

The app creates `%APPDATA%\VoiceBot\.env` on first launch with empty
credential fields and mock providers enabled. It shows a first-run message
with an option to open that configuration file. Demo mode works without
provider keys. To use live providers, add keys to this per-user file and set
the desired provider/model options there; never put credentials in the
frontend repository or installer.

The backend reads `.env` from `%APPDATA%\VoiceBot` because Electron launches
it with that working directory. Notes and bounded workspace access are also
kept under this user-specific directory. The Electron main process removes
provider-related environment overrides inherited from the launching shell so
the backend reads the per-user configuration.

## Local API and microphone

The desktop frontend is built with `VITE_API_CLIENT_MODE=live` and
`VITE_API_BASE_URL=http://127.0.0.1:8765`. The backend binds to loopback only;
it is not exposed on the LAN. FastAPI's local CORS policy supports the
Electron `file://` renderer, and the backend local-authorization boundary
continues to require a loopback client.

The window uses context isolation, no Node integration, and sandboxing. Its
permission handler grants audio capture only to the app window and denies
other permission requests. The operating system may still require the user to
grant microphone access in Windows privacy settings.

## Tests and verification

```powershell
npm run test:desktop
$env:DEMO_MODE = 'true'
$env:MOCK_MODE = 'true'
$env:LLM_PROVIDER = 'mock'
$env:STT_PROVIDER = 'mock'
npm test -- --minWorkers=1 --maxWorkers=1
```

Run the backend suite from its checkout with the same mock settings:

```powershell
python -m pytest -q
```

After installation, launch the desktop shortcut, confirm that the app reaches
the workspace after `/health` is ready, start a session, and use the explicit
recording control to verify microphone permission. Close the app and confirm
that the local backend process has exited. A fixed local port is used; an
unavailable port or failed health check produces a startup error window.
