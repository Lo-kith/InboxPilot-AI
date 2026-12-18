# Data Analysis — Client Inbox Export

Source: `data/client-inbox.json` (copied from the client-provided `client-inbox.json`). The file states that all names, numbers, and tickets are invented for the assessment.

## Dataset structure

The JSON has four top-level sections:

| Section | Contents |
| --- | --- |
| `about` | Note that the data is made up for the take-home |
| `client_brief` | Client request, sender, receipt timestamp |
| `inbox` | 24 email objects: `id`, `received`, `subject`, `body` |
| `open_tickets_export` | Export timestamp, note, and 12 ticket objects |

Email object:

```json
{
  "id": "m01",
  "received": "2026-12-11T08:02:00+05:30",
  "subject": "Where is my technician?",
  "body": "My AC service was booked for today ... SR-40112."
}
```

Ticket object:

```json
{
  "ticket": "SR-40112",
  "product": "Split AC",
  "status": "scheduled",
  "visit_date": "2026-12-11",
  "slot": "10:00-13:00"
}
```

All timestamps in the inbox are on `2026-12-11` with a `+05:30` offset. The ticket export was taken at `2026-12-11T07:00:00+05:30`, before most emails arrived, so the export is a point-in-time snapshot rather than a live system view.

## Email categories

Deterministic classification applied by `modules/classification` produced:

| Intent | Count |
| --- | ---: |
| `technician_visit` | 8 |
| `service_status` | 5 |
| `complaint` | 3 |
| `refund` | 2 |
| `billing` | 1 |
| `document_submission` | 1 |
| `safety` | 1 |
| `cancellation` | 1 |
| `sales_outreach` | 1 |
| `general_inquiry` | 1 |

Priority distribution: `high` 11, `critical` 4, `normal` 8, `low` 1.

Representative examples:

- `m01`, `m07`, `m15` are the same technician complaint thread (SR-40112), escalating in tone.
- `m03` is a repeated leak with a consumer-forum threat and a phone number (SR-39877, closed).
- `m08` submits an Aadhaar number and invoice image (SR-40141, awaiting documents).
- `m11` reports burning plastic smell from a microwave; no ticket ID.
- `m20` alleges rude technician behaviour and an extra ₹1,500 cash demand (SR-40093, closed).
- `m06` is a vendor payment reminder, not a customer support issue.
- `m16` is sales outreach from another AI support vendor.
- `m04` and `m24` are in Hinglish/Hindi romanisation, so matching must not rely on English-only phrasing.

## Ticket structure and status distribution

12 tickets are supplied:

| Status | Count |
| --- | ---: |
| `scheduled` | 8 |
| `closed` | 2 |
| `awaiting_part` | 1 |
| `unassigned` | 1 |
| `awaiting_documents` | 1 |

Notable records:

- SR-40112: scheduled for 2026-12-11, 10:00–13:00, but three customers complain no technician arrived.
- SR-40130: unassigned, no visit date or slot.
- SR-40141: awaiting documents; the customer has now submitted sensitive identity data.
- SR-40093 and SR-39877: closed tickets, but both have active complaints. A closed status is not proof the customer problem was resolved.
- SR-40160 is referenced by `m21` but is absent from the export.

## Email-to-ticket matching

The matcher extracts `SR-####`/`SR #####` references and short numeric references, normalises them, then checks the supplied export.

Outcome across 24 emails:

- 16 exact matches to a supplied ticket.
- 5 ambiguous/invalid references: `m02` (KH-77821), `m06` (invoice 2291), `m14` (SR-4011), `m18` (KH-77960), `m21` (SR-40160).
- 3 emails with no ticket reference at all: `m11` (safety), `m16` (sales outreach), `m23` (installation inquiry).

Ambiguous matches are never treated as verified. They are marked `NEEDS_INFORMATION` and require human review.

## Data quality observations

- No sender name, email address, or recipient is supplied. The loader labels senders `Customer M01` ... `Customer M24` and uses a placeholder recipient so the UI does not invent personal data.
- No prior conversation thread objects are supplied. The UI explicitly says no earlier messages were provided, even where subjects contain `Re:`.
- Some text contains replacement characters (for example, the ₹ symbol appears as `?` in the JSON). The application preserves the source text rather than guessing the intended character.
- Customer references mix service ticket IDs (`SR-...`) and order/invoice numbers (`KH-...`, invoice 2291). Treating every number as a service ticket creates false matches; the exporter flags these as ambiguous.
- Ticket status values are not a clean resolution taxonomy. `closed` appears in active complaints, and `awaiting_part`/`unassigned` have no confirmed visit date.
- Several emails request exact technician timing, but the export contains only a date range and slot, not technician identity, live location, or arrival time.
- Refund emails have order IDs but no payment/refund system export, so no refund date or amount can be supported.

## Operational observations

- The inbox is small, but the client brief describes roughly 1,800 emails per week handled by three people. A triage-first workflow is therefore more useful than a chat-style assistant.
- Repeated emails about the same ticket (`m01`, `m07`, `m15`) need thread-aware handling and escalation, not three independent auto-replies.
- High-risk categories in this single snapshot are safety (`m11`), identity documents (`m08`), legal threat (`m03`), and behavioural/cash complaint (`m20`).
- Because the ticket export predates most emails, any model reply must be grounded only in the supplied snapshot and must clearly ask for missing information rather than promise an update.
