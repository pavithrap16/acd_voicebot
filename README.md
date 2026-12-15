# AI Voice Co-Pilot — Backend & Sessions (W5 Weeks 1–4 Release Candidate)

> **Core Backend Hub & Release-Hardened Session Service**: Audio, Transcription, Reasoning & Workflow Gateways, Human Approval Gate (Risk Levels C/D), Concurrency-Safe Monotonic Event History & Reconnect Replay, Log Privacy Hygiene, Local Authorization Boundary, Sliding-Window Rate Limiting, OpenAPI Examples & Operational Runbook.

[![Tests](https://img.shields.io/badge/tests-automated-brightgreen.svg)](#running-automated-tests)
[![Demo Mode](https://img.shields.io/badge/demo%20mode-safe%20default-blue.svg)](#quick-start--clean-clone-setup)
[![Streaming](https://img.shields.io/badge/streaming-SSE%20%2F%20reconnect-purple.svg)](#event-history--ordered-replay)
[![Security](https://img.shields.io/badge/security-local%20boundary%20%2B%20rate%20limit-orange.svg)](#local-authorization-boundary--rate-limiting)
[![FastAPI](https://img.shields.io/badge/FastAPI-1.0-009688.svg?logo=fastapi)](https://fastapi.tiangolo.com)
[![Branch](https://img.shields.io/badge/branch-RADHIKA--BACKEND-orange.svg)](#git-workflow)

---

## 1. Overview & Architecture

The Backend Hub unifies all four product subsystems behind a privacy-first, observable, and schema-validated API gateway:

```
                      +-----------------------------+
                      |   Desktop UI / Browser /    |
                      |   Client Applications       |
                      +--------------+--------------+
                                     |
               HTTP / SSE (with Last-Event-ID reconnect)
                                     |
                                     v
                  +----------------------------------------+
                  |           Security Middleware          |
                  |  - Local Auth Boundary (127.0.0.1)     |
                  |  - Sliding-Window Rate Limiter (120/m) |
                  |  - Payload Size Enforcer (1 MB)        |
                  |  - X-Request-ID & X-Correlation-ID     |
                  |  - Secret & Payload Log Sanitizer      |
                  +-------------------+--------------------+
                                      |
                                      v
 +---------------------------------------------------------------------------------+
 |                           Backend Orchestrator Hub                              |
 |                                                                                 |
 |  [Session Lifecycle]          [Event Replay Engine]       [Aggregated Health]  |
 |  /create, /pause, /resume     /events/replay (from_seq)   /health/aggregate    |
 |  /stop (Idempotent)           SSE reconnect (id: seq)     (Audio+STT+AI+Policy)|
 |                                                                                 |
 |  +---------------------------------------------------------------------------+  |
 |  |                     Module Gateways & Pipeline                            |  |
 |  |                                                                           |  |
 |  |    +-------------------+           +----------------------------+         |  |
 |  |    |   AudioGateway    | --------> |    TranscriptionGateway    |         |  |
 |  |    | (PCM 16kHz, VAD)  |           | (Whisper Mock, Safe Logs)  |         |  |
 |  |    +-------------------+           +--------------+-------------+         |  |
 |  |                                                   |                       |  |
 |  |                                                   v                       |  |
 |  |    +-------------------+           +----------------------------+         |  |
 |  |    |  WorkflowGateway  | <-------- |      ReasoningGateway      |         |  |
 |  |    | (Risk A/B/C/D)    |           | (Intent, LLM Chat, Tools)  |         |  |
 |  |    +---------+---------+           +----------------------------+         |  |
 |  |              |                                                            |  |
 |  |              v                                                            |  |
 |  |    [Human Approval Gate] ---> Level C/D Sensitive Action Hold / Resume    |  |
 |  +---------------------------------------------------------------------------+  |
 |                                                                                 |
 |                         +-------------------------+                             |
 |                         |   InMemorySessionRepo   |                             |
 |                         | - Atomic SSE Snapshot   |                             |
 |                         | - Monotonic seq counter |                             |
 |                         | - Per-session isolation |                             |
 |                         +-------------------------+                             |
 +---------------------------------------------------------------------------------+
```

---

## 2. Quick Start & Clean-Clone Setup

A fresh clone sets up and runs with zero external credentials (`DEMO_MODE=true` default):

```powershell
# 1. Clone and enter repository
git clone <repo-url>
cd "INTERNSHIP BACKEND"

# 2. Create virtual environment and install dependencies
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt

# 3. Run the automated tests (with built-in 15s per-test timeout guard)
python -m pytest

# 4. Launch the backend server in safe Demo Mode
python run.py
```

Once launched, verify in your browser:
- **Interactive Web Console (`HEALTH CHECK: PASSED`)**: [http://localhost:8000/](http://localhost:8000/)
- **Swagger OpenAPI Docs (with Request/Response Examples)**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **Liveness Health Probe**: [http://localhost:8000/health](http://localhost:8000/health)
- **Aggregated Readiness Probe**: [http://localhost:8000/api/v1/health/aggregate](http://localhost:8000/api/v1/health/aggregate)

### Automated Clean-Clone Check Script
```powershell
powershell -ExecutionPolicy Bypass -File scripts/verify_clean_clone.ps1
```

### Provider and approved-note configuration

The backend API runs normally in Demo Mode by default. Demo adapters return
clearly labeled simulated results and never write notes. To use live adapters,
copy `.env.example` to `.env`, remove any deprecated `MOCK_MODE` override, set
`DEMO_MODE=false`, then configure:

- `LLM_PROVIDER=gemini` with `GEMINI_API_KEY`, or
  `LLM_PROVIDER=openai_compatible` with a provider key and optional
  `LLM_BASE_URL`/`LLM_MODEL`.
- `STT_PROVIDER=openai_whisper` with `OPENAI_API_KEY`.
- `NOTES_DIR` for approved note output and `WORKSPACE_ROOT` for bounded,
  read-only text search.

All credential values in `.env.example` are blank. See
[Provider setup](docs/provider-setup.md) for provider-specific variables,
mocked-response tests, and limitations; real provider credentials were not
used to verify the integration.

The `save_note` tool requires an explicit approval decision, accepts text
content only (maximum 10 KB), uses a generated `.md` filename, and creates files
exclusively under `NOTES_DIR`; it never overwrites an existing file. Rejected
actions create no file. `file_export` and `modify_file` are disabled outside
Demo Mode. Session and approval state remain in memory and are lost on restart.

---

## 3. Deliverables Summary (Weeks 1–4)

### Week 1–2: Foundation, Lifecycle, Idempotency & Validation
- 7-state session FSM (`created`, `active`, `paused`, `stopping`, `completed`, `failed`, `expired`) with TTL expiry.
- Idempotent lifecycle endpoints (`/pause`, `/resume`, `/stop`) and `X-Idempotency-Key` support.
- Real-time SSE streaming (`/events/stream`), 1 MB payload limit enforcement (`413`), fail-fast startup config checks (`validate_startup_config`), and typed `ErrorEnvelope`.

### Week 3: Module Gateways, Event Replay, Auth Boundary & Rate Limits
- **`AudioGateway`**, **`TranscriptionGateway`**, **`ReasoningGateway`**, and **`WorkflowGateway`** orchestrated via `PipelineOrchestrator` (`/api/v1/sessions/{id}/pipeline/run`).
- Human Approval Gate enforcing Level C & D user authorization with verified **zero tool execution** on rejection (`approved=false`).
- Monotonic sequence tracking (`seq`), REST replay (`/events/replay`), and SSE `Last-Event-ID` reconnect.
- Local authorization boundary (`403 LOCAL_AUTH_FORBIDDEN`) and sliding-window rate limiter (`429 RATE_LIMIT_EXCEEDED`).

### Week 4: Release Hardening, Log Hygiene, OpenAPI Examples & Runbook
- **Concurrent-Session Isolation**: Atomic `subscribe_and_snapshot` and per-session locks verified across parallel async workers with zero cross-session leaks.
- **Malformed Request Safety**: Broken JSON, invalid enums, bad base64, invalid query types, and unhandled 500s always return typed `ErrorEnvelope`—never stack traces.
- **Log Hygiene**: Logs strip audio bytes/base64, transcripts, screen OCR content, API keys, passwords, and bearer tokens.
- **OpenAPI Spec Examples**: Every API endpoint and schema publishes request and response examples visible at `/docs` and `/openapi.json` without duplicating models.
- **Operational Runbook**: Full startup, troubleshooting, demo walkthrough, and disclosure in [docs/RUNBOOK.md](docs/RUNBOOK.md).

---

## 4. API Endpoints Reference

| Method | Endpoint | Description | Status Code |
|---|---|---|---|
| **GET** | `/health` / `/api/v1/health` | Service liveness probe | `200 OK` |
| **GET** | `/ready` / `/api/v1/health/aggregate` | Aggregated readiness probe (Gateways + Repo + Security) | `200 OK` / `503` |
| **GET** | `/` or `/dashboard` | Interactive Web Status Console | `200 OK` |
| **POST** | `/api/v1/sessions` | Create a new session (Idempotent with `X-Idempotency-Key`) | `201 Created` |
| **GET** | `/api/v1/sessions` | List sessions with optional state filter and pagination | `200 OK` |
| **GET** | `/api/v1/sessions/{id}` | Get session state and event counts | `200 OK` |
| **POST** | `/api/v1/sessions/{id}/pause` | Idempotently pause session | `200 OK` |
| **POST** | `/api/v1/sessions/{id}/resume` | Idempotently resume session | `200 OK` |
| **POST** | `/api/v1/sessions/{id}/stop` | Idempotently stop session | `200 OK` |
| **POST** | `/api/v1/sessions/{id}/transition` | Apply explicit state transition | `200 OK` |
| **POST** | `/api/v1/sessions/{id}/pipeline/run` | Run end-to-end multi-module pipeline | `200 OK` |
| **POST** | `/api/v1/pipeline/run` | Standalone/convenience end-to-end pipeline run | `200 OK` |
| **GET** | `/api/v1/sessions/{id}/events/replay` | Gapless, ordered event replay (`from_seq`) | `200 OK` |
| **GET** | `/api/v1/sessions/{id}/events/stream` | Real-time SSE stream (`Last-Event-ID` reconnect) | `200 OK` |
| **GET** | `/api/v1/sessions/{id}/history` | Session state transition audit trail | `200 OK` |
| **POST** | `/api/v1/approvals` | Submit human approval/rejection decision for Level C/D | `200 OK` |
| **POST** | `/api/v1/ai/chat` | AI Reasoning / chat completion contract | `200 OK` |
| **POST** | `/api/v1/context` | Screen / application context ingestion contract | `200 OK` |
| **POST** | `/api/v1/tools/execute` | Tool execution with risk policy check | `200 OK` |
| **POST** | `/api/v1/voice/transcribe` | Voice audio-to-text transcription contract | `200 OK` |
| **POST** | `/api/v1/agent/plan` | Multi-step agent plan contract | `200 OK` |

---

## 5. Running Automated Tests

Run all automated unit, integration, concurrency, log-hygiene, provider-path, and OpenAPI tests:
```bash
python -m pytest
```

Every test is guarded by a strict **15-second timeout** in `tests/conftest.py` so nothing can hang.

Test suite breakdown:
- `tests/test_provider_backed_paths.py`: Mocked Gemini, OpenAI-compatible, and Whisper requests; safe defaults, missing keys, provider failures, malformed responses, and secret non-disclosure.
- `tests/test_week4_release_readiness.py`: Concurrent parallel sessions isolation, atomic SSE snapshot/subscribe, malformed requests & 500 stack-trace prevention, disconnect/reconnect replay, log privacy hygiene, OpenAPI request/response example verification.
- `tests/test_week3_gateways_and_security.py`: End-to-end 4-gateway pipeline, Level C approval & rejection zero-execution safety, monotonic sequence replay, SSE `Last-Event-ID`, local auth 403, rate limit 429, aggregated health.
- `tests/test_week2_lifecycle.py`, `tests/test_week2_streaming.py`, `tests/test_week2_validation_limits.py`: Idempotency, SSE order, 1MB payload limits, startup config validation, structured logging.
- `tests/test_sessions.py`, `tests/test_mock_gateway.py`, `tests/test_mock_events.py`, `tests/test_health.py`, `tests/test_errors.py`, `tests/test_middleware.py`: Core state machine, Document 04 contracts, probes, error envelopes, correlation middleware.

---

## 6. Known Limitations

1. **In-Memory Session Store**: Sessions, events, and idempotency keys live in process memory (`InMemorySessionRepository`) and clear on server restart.
2. **Demo adapters by default**: STT, LLM reasoning, and tool results are simulated under `DEMO_MODE=true`. Live LLM providers, OpenAI Whisper, and Groq Whisper require explicit provider settings and credentials. Credentials belong in the local `.env`, never in source control.
3. **Single-Process Rate Limiting**: `SlidingWindowRateLimiter` uses in-memory per-process tracking; horizontal scaling across multiple workers requires an external Redis backend.
4. **Localhost Authorization Model**: Designed for desktop loopback (`127.0.0.1`, `localhost`, `::1`, `testclient`) or `X-Local-Auth-Token`; multi-user remote deployments should layer OAuth/JWT ahead of the gateway.

For operational procedures, troubleshooting, and demo walkthroughs, see [docs/RUNBOOK.md](docs/RUNBOOK.md).
