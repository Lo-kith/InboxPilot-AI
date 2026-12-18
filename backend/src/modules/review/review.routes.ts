import { Router } from 'express';
import {
  approveEmailDraft,
  editEmailDraft,
  getReview,
  listReviews,
  markEmailForHumanReview,
  rejectEmailSuggestion,
} from './review.controller.js';

export const reviewRouter = Router();

reviewRouter.get('/', listReviews);
reviewRouter.get('/:emailId', getReview);
reviewRouter.post('/:emailId/approve', approveEmailDraft);
reviewRouter.post('/:emailId/reject', rejectEmailSuggestion);
reviewRouter.post('/:emailId/edit', editEmailDraft);
reviewRouter.post('/:emailId/human-review', markEmailForHumanReview);
