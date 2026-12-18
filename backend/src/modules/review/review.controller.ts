import type { Request, Response } from 'express';
import { reviewUpdateSchema } from './review.schema.js';
import {
  approveDraft,
  editDraft,
  getAllReviewRecords,
  getReviewRecord,
  markForHumanReview,
  rejectSuggestion,
} from './review.service.js';

function sendMissingRecord(response: Response): void {
  response.status(404).json({ error: 'No review record found for this email. Generate a suggestion first.' });
}

export function listReviews(_request: Request, response: Response): void {
  response.json({ reviews: getAllReviewRecords() });
}

export function getReview(request: Request, response: Response): void {
  const record = getReviewRecord(request.params.emailId);
  if (!record) {
    sendMissingRecord(response);
    return;
  }
  response.json({ review: record });
}

export function approveEmailDraft(request: Request, response: Response): void {
  const parsedBody = reviewUpdateSchema.safeParse(request.body ?? {});
  if (!parsedBody.success) {
    response.status(400).json({ error: 'Invalid review payload' });
    return;
  }

  if (parsedBody.data.suggestedReply) {
    editDraft(request.params.emailId, parsedBody.data.suggestedReply);
  }

  const record = approveDraft(request.params.emailId);
  if (!record) {
    sendMissingRecord(response);
    return;
  }
  response.json({ review: record, message: 'Draft approved. No email was sent.' });
}

export function rejectEmailSuggestion(request: Request, response: Response): void {
  const parsedBody = reviewUpdateSchema.safeParse(request.body ?? {});
  if (!parsedBody.success) {
    response.status(400).json({ error: 'Invalid review payload', details: parsedBody.error.issues });
    return;
  }

  const record = rejectSuggestion(request.params.emailId, parsedBody.data.reviewerNote);
  if (!record) {
    sendMissingRecord(response);
    return;
  }
  response.json({ review: record, message: 'Suggestion rejected. No email was sent.' });
}

export function editEmailDraft(request: Request, response: Response): void {
  const parsedBody = reviewUpdateSchema.safeParse(request.body ?? {});
  if (!parsedBody.success || !parsedBody.data.suggestedReply) {
    response.status(400).json({ error: 'suggestedReply is required' });
    return;
  }

  const record = editDraft(request.params.emailId, parsedBody.data.suggestedReply);
  if (!record) {
    sendMissingRecord(response);
    return;
  }
  response.json({ review: record });
}

export function markEmailForHumanReview(request: Request, response: Response): void {
  const parsedBody = reviewUpdateSchema.safeParse(request.body ?? {});
  if (!parsedBody.success) {
    response.status(400).json({ error: 'Invalid review payload' });
    return;
  }

  const record = markForHumanReview(request.params.emailId, parsedBody.data.reviewerNote);
  if (!record) {
    sendMissingRecord(response);
    return;
  }
  response.json({ review: record });
}
