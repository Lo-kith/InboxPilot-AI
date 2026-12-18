export interface EmailRecord {
  id: string;
  received: string;
  subject: string;
  body: string;
  sender: string;
  recipient: string;
  preview: string;
  isRead: boolean;
  isStarred: boolean;
  isImportant: boolean;
  folder: 'inbox' | 'spam' | 'trash' | 'sent';
  isSnoozed: boolean;
}

export interface InboxSummary {
  inbox: number;
  unread: number;
  starred: number;
  snoozed: number;
  sent: number;
  drafts: number;
  important: number;
  allMail: number;
  spam: number;
  trash: number;
}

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

export interface OllamaStatus {
  isAvailable: boolean;
  isModelAvailable: boolean;
  model: string;
  message: string;
  installedModels: string[];
}

export interface SuggestionResult {
  intent: string;
  suggestedReply: string;
  reasoningSummary: string;
  confidence: number;
  requiresHumanReview: boolean;
  escalationReason: string | null;
}

export interface SuggestionResponse {
  emailId: string;
  classification: {
    intent: string;
    priority: string;
    rationale: string;
  };
  ticketMatch: TicketMatch;
  suggestion: {
    result: SuggestionResult;
    generationSource: 'qwen' | 'safe_fallback';
    model: string;
    errorMessage: string | null;
  };
}

export type ProcessingStatus = 'DRAFT_READY' | 'NEEDS_INFORMATION' | 'HUMAN_REVIEW' | 'ESCALATED';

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

export type ReviewStatus = 'pending' | 'approved' | 'rejected' | 'edited';

export interface ReviewRecord {
  emailId: string;
  status: ReviewStatus;
  suggestedReply: string;
  originalSuggestion: string;
  reviewedAt: string | null;
  reviewerNote: string | null;
}

export interface LocalDraft {
  id: string;
  to: string;
  subject: string;
  body: string;
  createdAt?: string;
}
