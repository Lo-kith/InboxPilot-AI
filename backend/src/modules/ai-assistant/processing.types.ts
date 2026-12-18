export const PROCESSING_STATUSES = [
  'DRAFT_READY',
  'NEEDS_INFORMATION',
  'HUMAN_REVIEW',
  'ESCALATED',
] as const;
export type ProcessingStatus = (typeof PROCESSING_STATUSES)[number];

export interface ProcessedEmailResult {
  emailId: string;
  sender: string;
  subject: string;
  received: string;
  intent: string;
  priority: string;
  category: string;
  matchedTicketId: string | null;
  ticketMatchConfidence: number;
  ticketMatchReason: string;
  ticketStatus: string | null;
  suggestedReply: string | null;
  aiReasoningSummary: string;
  confidence: number;
  processingStatus: ProcessingStatus;
  escalationReason: string | null;
  humanReviewRequired: boolean;
  generationSource: 'qwen' | 'safe_fallback';
  model: string;
  generationError: string | null;
  approvalState: string;
}

export interface ProcessingOutput {
  generatedAt: string;
  model: string;
  totalEmails: number;
  results: ProcessedEmailResult[];
}
