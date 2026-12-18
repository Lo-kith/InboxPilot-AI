import type { ReviewRecord, ReviewStatus } from './review.types.js';

const reviewRecords = new Map<string, ReviewRecord>();

export function recordSuggestion(emailId: string, suggestedReply: string): ReviewRecord {
  const existingRecord = reviewRecords.get(emailId);
  const record: ReviewRecord = {
    emailId,
    status: 'pending',
    suggestedReply,
    originalSuggestion: existingRecord?.originalSuggestion ?? suggestedReply,
    reviewedAt: null,
    reviewerNote: null,
  };
  reviewRecords.set(emailId, record);
  return record;
}

function updateReviewStatus(
  emailId: string,
  status: ReviewStatus,
  editedReply?: string,
  reviewerNote?: string | null
): ReviewRecord | undefined {
  const record = reviewRecords.get(emailId);
  if (!record) return undefined;

  record.status = status;
  record.reviewedAt = new Date().toISOString();
  if (editedReply !== undefined) record.suggestedReply = editedReply;
  if (reviewerNote !== undefined) record.reviewerNote = reviewerNote;
  return record;
}

export function approveDraft(emailId: string): ReviewRecord | undefined {
  return updateReviewStatus(emailId, 'approved');
}

export function rejectSuggestion(emailId: string, reviewerNote?: string | null): ReviewRecord | undefined {
  return updateReviewStatus(emailId, 'rejected', undefined, reviewerNote ?? null);
}

export function editDraft(emailId: string, editedReply: string): ReviewRecord | undefined {
  return updateReviewStatus(emailId, 'edited', editedReply);
}

export function markForHumanReview(emailId: string, reviewerNote?: string | null): ReviewRecord | undefined {
  return updateReviewStatus(emailId, 'pending', undefined, reviewerNote ?? null);
}

export function getReviewRecord(emailId: string): ReviewRecord | undefined {
  return reviewRecords.get(emailId);
}

export function getAllReviewRecords(): ReviewRecord[] {
  return [...reviewRecords.values()];
}

export function resetReviewsForTests(): void {
  reviewRecords.clear();
}
