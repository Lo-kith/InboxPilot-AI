export const EMAIL_CATEGORIES = [
  'service_status',
  'technician_visit',
  'refund',
  'cancellation',
  'complaint',
  'safety',
  'billing',
  'document_submission',
  'sales_outreach',
  'general_inquiry',
] as const;

export type EmailCategory = (typeof EMAIL_CATEGORIES)[number];

export const EMAIL_PRIORITIES = ['critical', 'high', 'normal', 'low'] as const;
export type EmailPriority = (typeof EMAIL_PRIORITIES)[number];

export interface ClientEmail {
  id: string;
  received: string;
  subject: string;
  body: string;
  sender: string;
  recipient: string;
}

export interface ClientDataset {
  about: string;
  client_brief: {
    from: string;
    received: string;
    message: string;
  };
  inbox: Array<{
    id: string;
    received: string;
    subject: string;
    body: string;
  }>;
  open_tickets_export: {
    exported_at: string;
    note: string;
    tickets: Array<{
      ticket: string;
      product: string;
      status: string;
      visit_date: string | null;
      slot: string | null;
    }>;
  };
}

export interface EmailRecord extends ClientEmail {
  preview: string;
  isRead: boolean;
  isStarred: boolean;
  isImportant: boolean;
  folder: 'inbox' | 'spam' | 'trash' | 'sent';
  isSnoozed: boolean;
}
