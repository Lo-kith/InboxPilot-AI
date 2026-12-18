import { describe, expect, it } from 'vitest';
import { classifyCustomerIntent } from '../src/modules/classification/classification.service.js';
import type { EmailRecord } from '../src/modules/emails/email.types.js';
import { evaluateEscalationRequirement } from '../src/modules/escalation/escalation.service.js';
import { extractTicketReference } from '../src/modules/tickets/ticket.service.js';

function buildEmail(body: string): EmailRecord {
  return {
    id: 'm14',
    received: '2026-12-11T12:05:00+05:30',
    subject: 'Status update needed',
    body,
    sender: 'Customer M14',
    recipient: 'support@kelvinhome.example',
    preview: body,
    isRead: false,
    isStarred: false,
    isImportant: false,
    folder: 'inbox',
    isSnoozed: false,
  };
}

describe('escalation rules', () => {
  it('requires human review when the ticket reference is uncertain', () => {
    const reference = extractTicketReference('SR-4011 status please, booked on Monday.');
    expect(reference.candidate).toBe('SR-4011');

    const decision = evaluateEscalationRequirement({
      email: buildEmail('SR-4011 status please, booked on Monday.'),
      classification: classifyCustomerIntent('Status update needed', 'SR-4011 status please.'),
      ticketMatch: {
        matchedTicket: null,
        confidence: 0,
        matchReason: 'Ticket reference SR-4011 does not exist in the supplied ticket export.',
        isUncertain: true,
      },
      aiRequiresHumanReview: false,
      aiEscalationReason: null,
    });

    expect(decision.requiresHumanReview).toBe(true);
    expect(decision.status).toBe('NEEDS_INFORMATION');
    expect(decision.escalationReason).toMatch(/does not exist/i);
  });

  it('escalates sensitive identity information', () => {
    const body = 'Attaching my Aadhaar for the warranty claim. Ticket SR-40141.';
    const decision = evaluateEscalationRequirement({
      email: buildEmail(body),
      classification: classifyCustomerIntent('Warranty claim documents', body),
      ticketMatch: {
        matchedTicket: {
          ticket: 'SR-40141',
          product: 'Front-load washer',
          status: 'awaiting_documents',
          visit_date: null,
          slot: null,
        },
        confidence: 1,
        matchReason: 'Exact ticket reference found.',
        isUncertain: false,
      },
      aiRequiresHumanReview: false,
      aiEscalationReason: null,
    });

    expect(decision.status).toBe('HUMAN_REVIEW');
    expect(decision.escalationReason).toMatch(/identity/i);
  });
});
