import { z } from 'zod';
import { REVIEW_STATUSES } from './review.types.js';

export const reviewUpdateSchema = z.object({
  suggestedReply: z.string().min(1).max(4000).optional(),
  reviewerNote: z.string().max(1000).nullable().optional(),
});

export const reviewStatusSchema = z.enum(REVIEW_STATUSES);
