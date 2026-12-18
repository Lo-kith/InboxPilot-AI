# Client Note — InboxPilot AI

**To:** Head of Customer Operations, Kelvin Home Appliances
**Re:** AI-assisted support inbox prototype

## What we built

We built a working support-inbox application around your supplied dataset. It reads all 24 emails from last Thursday, matches them against the 12-ticket service export, identifies the customer's intent and priority, and prepares a suggested reply using your locally installed Qwen 3.5 model. The interface follows a familiar email layout, with a conversation view and a dedicated AI assistant panel.

Every draft is visible, editable, and subject to a human decision.

## What happens to the 24 emails

Each email is processed once and recorded in `outputs/processed-emails.json` with:

- its intent, priority, and category
- the matched ticket, match confidence, and ticket status
- a suggested reply where it is safe to provide one
- a short explanation of why the reply was suggested
- a review status and any escalation reason
- whether the text came from Qwen or from a safe fallback

Emails with a clear ticket match and no special risk can reach `DRAFT_READY`. Emails with ambiguous references, missing information, identity documents, safety concerns, legal threats, or serious complaints are marked `NEEDS_INFORMATION`, `HUMAN_REVIEW`, or `ESCALATED`. No email is dropped if the model fails.

## How human review works

The AI never sends email. An agent can:

- generate or regenerate a suggestion
- edit the reply in the assistant panel
- approve the draft
- reject the suggestion
- copy the text for use in another system
- mark the case for human review

Approval only records the decision in the review state. It does not contact a mail provider or customer. The UI states this clearly.

## Why universal automatic replies are not safe yet

Your brief asked for AI to reply to every email automatically. With the supplied data, that would create real operational and reputational risk:

- Several emails reference ticket IDs that do not exist in the export. The system cannot know whether the number is wrong, mistyped, or from another system.
- Closed tickets still have active complaints. A closed status is not evidence the customer's problem was resolved.
- Customers ask for exact technician arrival times, but the export only contains broad visit slots and no technician identity or live status.
- Refund requests contain order numbers but no refund ledger, so any date or amount would be invented.
- One email includes Aadhaar details, another threatens the consumer forum, one reports a burning smell, and another alleges rude behaviour and a cash demand. These need trained human handling.
- The export is a snapshot from 07:00 on the email day and is already stale relative to later messages.

For these reasons, the safe production-minded version is **AI drafts + human approval**, not unattended sends.

## What we recommend before Monday

1. Keep approval mandatory. Do not enable sending until the risky categories are measured on a larger sample.
2. Confirm the intended ticket system of record and provide a live status feed, including technician assignment and arrival state.
3. Provide a refund/payment lookup so refund questions can be answered with verified data only.
4. Decide a policy for sensitive documents: where Aadhaar/invoice attachments should be stored, who may view them, and retention rules.
5. Assign an owner for escalation categories: safety, legal threat, behavioural complaint, and identity documents.
6. Run a supervised pilot on a few hundred historical emails and measure unsafe claims, unnecessary escalations, and agent edit distance.

## What we would implement next

- Persistent review database and audit trail instead of in-memory review state.
- Thread grouping so repeated emails about the same ticket are handled as one conversation.
- Live connectors for ticketing, refund status, and technician assignment, with read-only scopes.
- A stricter allow-list of facts the model may mention, with retrieval from verified systems.
- Richer routing rules and dashboards for approved, rejected, edited, and escalated drafts.
- Controlled send integration only after a signed-off policy, monitoring, and rollback process exist.

The current application is ready to demonstrate the safe workflow end to end with your actual 24 emails.
