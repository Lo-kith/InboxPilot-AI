export interface ServiceTicket {
  ticket: string;
  product: string;
  status: string;
  visit_date: string | null;
  slot: string | null;
}

export interface TicketMatch {
  matchedTicket: ServiceTicket | null;
  confidence: number;
  matchReason: string;
  isUncertain: boolean;
}

export const TICKET_STATUSES = [
  'scheduled',
  'closed',
  'awaiting_part',
  'unassigned',
  'awaiting_documents',
] as const;
