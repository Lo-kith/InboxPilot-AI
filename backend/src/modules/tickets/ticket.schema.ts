import { z } from 'zod';

export const serviceTicketSchema = z.object({
  ticket: z.string().min(1),
  product: z.string(),
  status: z.string(),
  visit_date: z.string().nullable(),
  slot: z.string().nullable(),
});

export const ticketMatchSchema = z.object({
  matchedTicket: serviceTicketSchema.nullable(),
  confidence: z.number().min(0).max(1),
  matchReason: z.string(),
  isUncertain: z.boolean(),
});
