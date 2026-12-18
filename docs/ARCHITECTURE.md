# Final Architecture — InboxPilot AI

## Overview

InboxPilot AI is a three-tier application:

1. **React client** — Gmail-inspired triage UI with inbox list, conversation detail, and AI suggestion panel.
2. **Express API** — feature modules for emails, tickets, classification, escalation, AI, and review.
3. **Ollama runtime** — local Qwen model (`qwen3.5:2b`) accessed only by the backend through the native `/api/chat` endpoint.

The frontend never contacts Ollama directly. All model traffic goes through `backend/src/integrations/ollama/`.

## Request flow

```text
Browser
  -> GET /api/emails, /api/tickets, /api/ai/processed
  -> Express modules
       -> data/client-inbox.json (loaded and validated with Zod)
       -> outputs/processed-emails.json (cached batch output)

Browser (Generate / Regenerate)
  -> POST /api/ai/suggestions/:emailId
  -> classification -> ticket matching -> escalation pre-check
  -> Ollama integration -> qwen3.5:2b /api/chat
  -> Zod validation -> safety validation -> structured suggestion
  -> Frontend panel (editable draft)

Browser (Approve / Reject / Edit / Human review)
  -> POST /api/reviews/:emailId/*
  -> In-memory review state
  -> UI review state update
  -> No email is sent
```

## Backend modules

| Module | Responsibility |
| --- | --- |
| `modules/emails` | Load, search, read/star/important/folder/snooze state |
| `modules/tickets` | Ticket lookup, email-to-ticket matching, confidence explanation |
| `modules/classification` | Deterministic intent, priority, and category rules |
| `modules/ai-assistant` | Qwen prompts, generation, validation, safe fallback, batch processing |
| `modules/escalation` | Missing info, sensitive data, legal/complaint and safety detection |
| `modules/review` | Approve, reject, edit, human-review state |
| `integrations/ollama` | Availability check, model verification, chat request, timeouts |
| `config`, `middleware`, `utils` | Environment, error handling, file I/O |

## Safety boundaries

- Approval changes only local review state. There is no mail provider integration.
- Generated JSON is parsed and validated with Zod; model output is treated as untrusted.
- Safety validation rejects replies claiming resolution on unresolved tickets and dated promises without a verified ticket.
- If Ollama is offline, the model is missing, the request times out, JSON is invalid, or safety checks fail, the system returns a safe fallback draft and records the failure.
- Escalated, ambiguous, sensitive, sales, and billing messages are flagged for human handling.

## Processing output

`outputs/processed-emails.json` contains exactly 24 rows, one per supplied email. Each row records:

- email ID, sender, subject, timestamp
- intent, priority, category
- matched ticket ID, confidence, and ticket status
- suggested reply (or safe fallback)
- AI reasoning summary and confidence
- processing status (`DRAFT_READY`, `NEEDS_INFORMATION`, `HUMAN_REVIEW`, `ESCALATED`)
- escalation reason, human-review flag
- generation source (`qwen` or `safe_fallback`) and any generation error
- review state

## Key design decisions

- **Deterministic classification + model drafting:** intent/priority rules are local and reproducible; Qwen handles natural-language reply drafting. This reduces model variance in routing decisions.
- **Safe fallback over blank UI:** when generation fails, the email is still represented and a conservative draft is shown with a visible failure reason.
- **In-memory review state:** sufficient for a single-server assessment. A production deployment would persist this in a database.
- **Cached batch output:** the UI reads the processed file instead of calling the model 24 times on page load.
- **Gmail-inspired layout:** three-pane triage view adapted for support operations and human approval.

## Risks and known limitations

- Review state is in memory and resets on backend restart.
- Qwen 3.5 2B may produce variable wording; safety checks cover major unsupported claims but are not exhaustive.
- Dataset has no real sender names; the loader assigns `Customer Mxx` labels explicitly.
- No real email send, calendar, CRM, or identity provider integration exists by design.
- The client inbox is a single-day snapshot, not a live feed.
