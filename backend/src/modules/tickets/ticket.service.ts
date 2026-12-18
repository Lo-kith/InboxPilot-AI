import { loadClientDataset } from '../emails/email.loader.js';
import type { ServiceTicket, TicketMatch } from './ticket.types.js';

interface ExtractedTicketReference {
  candidate: string | null;
  hasPossibleButInvalidReference: boolean;
}

function normalizeTicketId(value: string): string {
  return value.toUpperCase().replace(/\s+/g, '').replace(/^SR-?/, 'SR-');
}

export function extractTicketReference(text: string): ExtractedTicketReference {
  const normalizedText = text.toUpperCase();
  const explicitMatch = normalizedText.match(/SR[\s-]?\d{4,5}/);

  if (explicitMatch) {
    return {
      candidate: normalizeTicketId(explicitMatch[0]),
      hasPossibleButInvalidReference: false,
    };
  }

  const shortFormMatch = normalizedText.match(/\b(?:SR\s*)?(\d{4,5})\b/);
  return {
    candidate: shortFormMatch ? `SR-${shortFormMatch[1]}` : null,
    hasPossibleButInvalidReference: /\b(?:SR\s*)?\d{4,5}\b/.test(normalizedText),
  };
}

export async function getAllTickets(): Promise<ServiceTicket[]> {
  const dataset = await loadClientDataset();
  return dataset.open_tickets_export.tickets;
}

export async function getTicketById(ticketId: string): Promise<ServiceTicket | undefined> {
  const tickets = await getAllTickets();
  const normalizedId = normalizeTicketId(ticketId);
  return tickets.find((ticket) => normalizeTicketId(ticket.ticket) === normalizedId);
}

export function explainMatchConfidence(match: TicketMatch): string {
  if (!match.matchedTicket) {
    return match.matchReason;
  }

  const confidencePercentage = Math.round(match.confidence * 100);
  return `${confidencePercentage}% confidence. ${match.matchReason}`;
}

export async function matchEmailWithTicket(
  emailSubject: string,
  emailBody: string
): Promise<TicketMatch> {
  const reference = extractTicketReference(`${emailSubject} ${emailBody}`);
  const tickets = await getAllTickets();

  if (!reference.candidate) {
    return {
      matchedTicket: null,
      confidence: 0,
      matchReason: 'No service ticket reference was found in the email.',
      isUncertain: false,
    };
  }

  const exactMatch = tickets.find(
    (ticket) => normalizeTicketId(ticket.ticket) === reference.candidate
  );

  if (exactMatch) {
    return {
      matchedTicket: exactMatch,
      confidence: 1,
      matchReason: `Exact ticket reference ${exactMatch.ticket} found in email text.`,
      isUncertain: false,
    };
  }

  return {
    matchedTicket: null,
    confidence: 0,
    matchReason: `Ticket reference ${reference.candidate} does not exist in the supplied ticket export.`,
    isUncertain: true,
  };
}
