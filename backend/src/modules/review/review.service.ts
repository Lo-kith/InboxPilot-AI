import type { ReviewRecord, ReviewStatus } from './review.types.js';

const reviewRecords = new Map<string, ReviewRecord>();

function createReviewRecord(emailId: string, suggestedReply: string): ReviewRecord {
  const record: ReviewRecord = {
    emailId,
    status: 'pending',
    suggestedReply,
    originalSuggestion: suggestedReply,
    reviewedAt: null,
    reviewerNote: null,
  };
  reviewRecords.set(emailId, record);
  return record;
}

export function ensureReviewRecord(emailId: string, suggestedReply = ''): ReviewRecord {
  return reviewRecords.get(emailId) ?? createReviewRecord(emailId, suggestedReply);
}

export function recordSuggestion(emailId: string, suggestedReply: string): ReviewRecord {
  const existingRecord = reviewRecords.get(emailId);
  if (existingRecord) {
    existingRecord.status = 'pending';
    existingRecord.suggestedReply = suggestedReply;
    existingRecord.reviewedAt = null;
    return existingRecord;
  }
  return createReviewRecord(emailId, suggestedReply);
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

export function approveDraft(emailId: string, suggestedReply?: string): ReviewRecord {
  ensureReviewRecord(emailId, suggestedReply);
  return updateReviewStatus(emailId, 'approved', suggestedReply)!;
}

export function rejectSuggestion(emailId: string, reviewerNote?: string | null): ReviewRecord {
  ensureReviewRecord(emailId);
  return updateReviewStatus(emailId, 'rejected', undefined, reviewerNote ?? null)!;
}

export function editDraft(emailId: string, editedReply: string): ReviewRecord {
  ensureReviewRecord(emailId, editedReply);
  return updateReviewStatus(emailId, 'edited', editedReply)!;
}

export function markForHumanReview(emailId: string, reviewerNote?: string | null): ReviewRecord {
  ensureReviewRecord(emailId);
  return updateReviewStatus(emailId, 'pending', undefined, reviewerNote ?? null)!;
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
