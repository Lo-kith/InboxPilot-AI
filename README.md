# InboxPilot AI

AI-assisted customer support inbox built for the Kelvin Home Appliances take-home assessment. It processes the **24 supplied emails**, matches them against the supplied service-ticket export, drafts context-aware replies with local Qwen 3.5, and requires **human approval for every reply**. The application never sends email.

## Quick start (one command)

Run the entire project (frontend, backend, and Ollama) with a single command from the repository root:

**Linux / macOS / Git Bash:**

```bash
./start.sh
```

**Windows PowerShell:**

```powershell
.\start.ps1
```

What the single-command script does automatically:

1. Creates `backend/.env` from `.env.example` if missing.
2. Detects whether Docker is running:
   - **Docker mode (default when Docker is running):**
     - If Ollama is already running on your machine (`http://localhost:11434`), it reuses your host Ollama and starts `backend` + `frontend` in Docker.
     - Otherwise it starts the full Docker Compose stack (`ollama`, `ollama-init` to pull `qwen3.5:2b`, `backend`, and `frontend`).
   - **Local fallback mode (if Docker is unavailable or `--local` / `-Local` is passed):** installs npm dependencies if missing and runs `npm run dev`.
3. Waits for the backend health check and prints the ready URLs:
   - **Frontend:** `http://localhost:5173`
   - **Backend health:** `http://localhost:3001/api/health`

Additional script flags:

| Action | Bash (`start.sh`) | PowerShell (`start.ps1`) |
| --- | --- | --- |
| Auto-detect Docker or local Node.js | `./start.sh` | `.\start.ps1` |
| Force Docker Compose mode | `./start.sh --docker` | `.\start.ps1 -Docker` |
| Force local Node.js mode | `./start.sh --local` | `.\start.ps1 -Local` |
| Stop Docker containers | `./start.sh --stop` | `.\start.ps1 -Stop` |
| Follow Docker logs | `./start.sh --logs` | `.\start.ps1 -Logs` |

---

## Run with Docker Compose directly

You can also run the full stack directly with Docker Compose (no host Node.js or host Ollama required):

```bash
docker compose up --build
```

Services defined in `docker-compose.yml`:

| Service | Container | Port | Purpose |
| --- | --- | --- | --- |
| `frontend` | `inboxpilot-frontend` | `5173 -> 80` | Nginx serving the built React UI and proxying `/api/*` to `backend` |
| `backend` | `inboxpilot-backend` | `3001 -> 3001` | Express API server reading `./data` and writing `./outputs` |
| `ollama` | `inboxpilot-ollama` | internal `11434` | Local Ollama runtime persisted in the `ollama_data` volume |
| `ollama-init` | `inboxpilot-ollama-init` | — | Pulls `OLLAMA_MODEL` (`qwen3.5:2b` by default) into `ollama_data` |

Stop containers:

```bash
docker compose down
```

> **Note:** On first startup without a local Ollama instance, `ollama-init` pulls `qwen3.5:2b` in the background. The UI is immediately usable and falls back safely until the model finishes downloading.

---

## What it does

- Gmail-inspired three-pane UI: sidebar (`Inbox`, `Starred`, `Snoozed`, `Sent`, `Drafts`, `Important`, `All Mail`, `Spam`, `Trash`), email list, conversation detail, AI assistant panel.
- Loads the real client dataset from `data/client-inbox.json`.
- Deterministic intent/priority classification and email-to-ticket matching.
- Escalates sensitive, ambiguous, legal, safety, and non-support messages.
- Uses Ollama's native `/api/chat` with the installed `qwen3.5:2b` tag.
- Validates model JSON with Zod and applies safety checks.
- Writes all 24 processed results to `outputs/processed-emails.json`.
- Review actions (approve / reject / edit / human review) and Compose drafts change local state only.

## How it works (architecture)

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full architecture and risk notes.

### Three parts

1. **Frontend (React + TypeScript + Vite + Tailwind)** — a Gmail-inspired inbox with a sidebar, email list, conversation view, and an AI assistant panel where suggested drafts are reviewed.
2. **Backend (Express + TypeScript + Zod)** — loads emails and service tickets, classifies intent/priority, matches emails to tickets, calls the local AI model, validates output, and manages human review (approve / reject / edit / human-review).
3. **Ollama (local Qwen 3.5:2b)** — runs entirely on your machine. Only the backend talks to it. The frontend never contacts Ollama directly.

### Request flow

```
Browser
  -> GET /api/emails, /api/tickets, /api/ai/processed
     -> Express modules
        -> data/client-inbox.json (validated with Zod)
        -> outputs/processed-emails.json (cached batch output)

Browser (Generate / Regenerate suggestion)
  -> POST /api/ai/suggestions/:emailId
     -> classification -> ticket matching -> escalation pre-check
     -> Ollama /api/chat with Qwen 3.5
     -> Zod validation -> safety validation -> structured suggestion
     -> Frontend panel (editable draft)

Browser (Approve / Reject / Edit / Human review)
  -> POST /api/reviews/:emailId/*
     -> In-memory review state
     -> UI review state update
     -> No email is ever sent
```

### Safety boundaries (human-in-the-loop by design)

- **No automatic sending.** There is no mail provider integration. Approval only changes local review state.
- **Every draft is editable** before a human approves it.
- **Model output is treated as untrusted.** It is parsed and validated with Zod; unsafe replies are rejected.
- **No fabricated claims.** The AI cannot claim an issue is resolved unless the ticket data confirms it, and dated promises are rejected without a verified ticket.
- **Fail-safe fallback.** If Ollama is offline, the model is missing, the request times out, JSON is invalid, or safety checks fail, the system shows a conservative fallback draft with a visible error reason instead of blanking out.

### Key design decisions

- **Deterministic routing + AI drafting:** intent, priority, and category are decided by local rules (reproducible); Qwen only drafts the reply text. This cuts down model variance on routing.
- **Cached batch output:** the UI reads `outputs/processed-emails.json` instead of calling the model 24 times on page load.
- **Safe fallback over blank UI:** when generation fails, the email still appears with a conservative draft and a visible failure reason.
- **In-memory review state:** sufficient for this single-server assessment. Production would persist this in a database.

### Source structure

```text
frontend/       React + TypeScript + Vite + Tailwind + Zustand + Axios + Lucide
  Dockerfile    Multi-stage Node build -> Nginx runtime
  nginx.conf    SPA fallback + /api/ reverse proxy to backend:3001
backend/        Express + TypeScript + Zod
  Dockerfile    Multi-stage Node build -> production Node runtime
data/           Original client dataset
outputs/        Processed results
docs/           Architecture and analysis
backend/tests/  Backend Vitest suites
docker-compose.yml
start.sh        One-command startup script (Linux/macOS/Git Bash)
start.ps1       One-command startup script (Windows PowerShell)
```

Detailed source structure:

```text
frontend/src/
  components/              TopBar, Sidebar, EmailList, EmailRow, StatusPill, dialogs
  features/inbox/          InboxView
  features/email-details/  EmailConversation
  features/ai-assistant/   AiAssistantPanel
  features/ticket-details/ TicketDetails
  features/email-actions/  EmailActionBar, ComposeDialog
  layouts/                 MailLayout
  services/                Axios API client
  stores/                  Zustand inbox store
  types/                   Shared frontend types
  utils/                   Formatting helpers

backend/src/
  modules/emails/          loader, schema, types, service, controller, routes
  modules/tickets/         types, schema, service, controller, routes
  modules/classification/  types, service
  modules/ai-assistant/    prompts, types, service, safety, processing, controller, routes
  modules/escalation/      types, service
  modules/review/          types, schema, service, controller, routes
  integrations/ollama/     client, service, types
  config/                  environment
  middleware/              error handling
  utils/                   file I/O
  app.ts, server.ts
```

## Manual local setup (without Docker)

### Prerequisites

- Node.js 20+ (tested with Node 26)
- npm
- Ollama running locally with Qwen 3.5 installed

Verify the installed model:

```bash
ollama list
```

The installed tag in this environment is `qwen3.5:2b`, so the default configuration uses:

```env
OLLAMA_MODEL=qwen3.5:2b
```

Use the exact tag shown by `ollama list` if your machine differs.

### Configuration

Copy the example environment file before starting the backend:

```bash
cp .env.example backend/.env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example backend\.env
```

`backend/.env`:

```env
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=qwen3.5:2b
OLLAMA_TIMEOUT_MS=180000
PORT=3001
```

Secrets are not committed. `.env` is ignored by Git.

### Installation and startup

```bash
npm install
npm run dev
```

The root `npm run dev` starts both:

- backend on `http://localhost:3001`
- frontend on `http://localhost:5173` (Vite proxies `/api` to the backend)

**Ollama must already be running separately.** Start it before `npm run dev` if it is not running:

```bash
ollama serve
```

If Ollama is unreachable or the configured model is missing, the backend still starts and logs a clear warning. Suggestions then use a visible safe fallback instead of fabricating model output.

## Useful scripts

From the repository root:

| Script | Purpose |
| --- | --- |
| `./start.sh` / `.\start.ps1` | Single-command start (Docker or local fallback) |
| `npm run docker:up` | Build and start containers with `docker compose` |
| `npm run docker:down` | Stop containers with `docker compose down` |
| `npm run docker:logs` | Tail container logs |
| `npm run dev` | Start frontend and backend together locally |
| `npm run build` | Type-check/build backend and frontend |
| `npm test` | Run backend Vitest suites |
| `npm run ollama:check` | Check Ollama and configured model |
| `npm run process:emails` | Process all 24 emails with Qwen and write outputs |

## API endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Backend health |
| GET | `/api/emails` | List/search emails (`?query=`) |
| GET | `/api/emails/summary` | Sidebar counts from actual state |
| GET | `/api/emails/:emailId` | Individual email |
| PATCH | `/api/emails/:emailId` | Update read/star/important/folder/snooze |
| GET | `/api/tickets` | All service tickets |
| GET | `/api/tickets/:ticketId` | Individual ticket |
| GET | `/api/ai/status` | Real Ollama availability and model status |
| GET | `/api/ai/processed` | Cached 24-email processing output |
| POST | `/api/ai/suggestions/:emailId` | Generate/regenerate a suggestion |
| GET | `/api/reviews` | Review records |
| GET | `/api/reviews/:emailId` | Review record for one email |
| POST | `/api/reviews/:emailId/approve` | Save edited draft and approve (no send) |
| POST | `/api/reviews/:emailId/reject` | Reject suggestion |
| POST | `/api/reviews/:emailId/edit` | Edit draft |
| POST | `/api/reviews/:emailId/human-review` | Mark for human review |

## Ollama integration

All model communication stays in `backend/src/integrations/ollama/`.

- Availability: `GET /api/tags`
- Model verification: `GET /api/tags` against `OLLAMA_MODEL`
- Generation: `POST /api/chat` with `stream: false`, `format: "json"`, `think: false`, bounded `num_predict`, and system + user messages
- Timeout: `OLLAMA_TIMEOUT_MS` (default 180s to cover local model cold starts)
- Failures: connection error, timeout, missing model, invalid JSON, or failed safety check produce a safe fallback draft with an error reason

The frontend never receives the Ollama URL and never calls Ollama directly.

## Safety model

- No automatic sending. No mail-provider integration exists.
- Every suggested reply is editable before approval.
- Approval changes review state only; the UI states this explicitly.
- Replies cannot claim resolution unless ticket data confirms it (the supplied export has no `resolved` status).
- Dated promises are rejected without a verified ticket.
- The internal client brief is never sent to the customer; only supplied email, ticket, and explicitly approved context are used.
- Replies that leak internal AI-project context or repeat identity document numbers are rejected.
- Sensitive identity documents, legal threats, safety hazards, rude technician/cash complaints, sales outreach, and billing messages are flagged.
- Uncertain ticket references such as `SR-4011` are marked `NEEDS_INFORMATION` and require human review.

## Testing

```bash
npm test
```

Tests mock Ollama and do not require the model to be running. Covered cases:

1. Unresolved tickets never receive a suggested reply claiming resolution.
2. Uncertain ticket matches require human review.
3. Missing customer information is not fabricated.
4. All 24 emails appear exactly once in processing output.
5. Invalid model JSON is rejected safely.

## Processing the dataset

```bash
npm run process:emails
```

Output: `outputs/processed-emails.json`.

The file records whether each result came from Qwen (`generationSource: "qwen"`) or the safe fallback (`generationSource: "safe_fallback"`) and includes any generation error.

## Known limitations

- Review state is in memory and resets on backend restart.
- Sender names are not present in the client export; the loader labels them `Customer M01` ... `Customer M24`.
- The model is a 2B local model; wording quality varies. Safety checks catch major unsupported claims but are not exhaustive.
- No real email sending, calendar, CRM, or identity database integration exists by design.
- The dataset is a one-day snapshot from the client brief, not a live feed.

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [docs/DATA_ANALYSIS.md](docs/DATA_ANALYSIS.md)
- [docs/CLIENT_NOTE.md](docs/CLIENT_NOTE.md)
