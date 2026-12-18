# InboxPilot AI

AI-assisted customer support inbox built for the Kelvin Home Appliances take-home assessment. It processes the **24 supplied emails**, matches them against the supplied service-ticket export, drafts context-aware replies with local Qwen 3.5, and requires **human approval for every reply**. The application never sends email.

## What it does

- Gmail-inspired three-pane UI: sidebar, email list, conversation detail, AI assistant panel.
- Loads the real client dataset from `data/client-inbox.json`.
- Deterministic intent/priority classification and email-to-ticket matching.
- Escalates sensitive, ambiguous, legal, safety, and non-support messages.
- Uses Ollama's native `/api/chat` with the installed `qwen3.5:2b` tag.
- Validates model JSON with Zod and applies safety checks.
- Writes all 24 processed results to `outputs/processed-emails.json`.
- Review actions (approve / reject / edit / human review) change local state only.

## Architecture

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the final architecture, request flow, and risk notes.

```text
frontend/   React + TypeScript + Vite + Tailwind + Zustand + Axios + Lucide
backend/    Express + TypeScript + Zod
data/       Original client dataset
outputs/    Processed results
docs/       Architecture and analysis
tests/      Backend Vitest suites (backend/tests)
```

Detailed structure:

```text
frontend/src/
  components/        TopBar, Sidebar, EmailList, EmailRow, StatusPill, dialogs
  features/inbox/    InboxView
  features/email-details/  EmailConversation
  features/ai-assistant/   AiAssistantPanel
  features/ticket-details/ TicketDetails
  features/email-actions/  EmailActionBar, ComposeDialog
  layouts/           MailLayout
  hooks/             Reserved for future hooks
  services/          Axios API client
  stores/            Zustand inbox store
  types/             Shared frontend types
  utils/             Formatting helpers

backend/src/
  modules/emails/       loader, schema, types, service, controller, routes
  modules/tickets/      types, schema, service, controller, routes
  modules/classification/ types, service
  modules/ai-assistant/ prompts, types, service, safety, processing, controller, routes
  modules/escalation/   types, service
  modules/review/       types, schema, service, controller, routes
  integrations/ollama/  client, service, types
  config/               environment
  middleware/           error handling
  utils/                file I/O
  app.ts, server.ts
```

## Prerequisites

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

## Configuration

Copy the example environment file before starting the backend:

```bash
cp .env.example backend/.env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example backend/.env
```

`backend/.env`:

```env
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=qwen3.5:2b
OLLAMA_TIMEOUT_MS=180000
PORT=3001
```

Secrets are not committed. `.env` is ignored by Git.

## Installation and startup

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
| `npm run dev` | Start frontend and backend together |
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
- No real email sending, CRM, calendar, identity, or database integration exists.
- The dataset is a one-day snapshot from the client brief, not a live inbox.

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [docs/DATA_ANALYSIS.md](docs/DATA_ANALYSIS.md)
- [docs/CLIENT_NOTE.md](docs/CLIENT_NOTE.md)
