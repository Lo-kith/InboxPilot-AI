export const REVIEW_STATUSES = ['pending', 'approved', 'rejected', 'edited'] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export interface ReviewRecord {
  emailId: string;
  status: ReviewStatus;
  suggestedReply: string;
  originalSuggestion: string;
  reviewedAt: string | null;
  reviewerNote: string | null;
}
