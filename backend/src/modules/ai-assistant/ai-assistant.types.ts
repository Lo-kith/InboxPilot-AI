import { z } from 'zod';

export const qwenResponseSchema = z.object({
  intent: z.string().min(1),
  suggestedReply: z.string().min(1).max(4000),
  reasoningSummary: z.string().min(1).max(1000),
  confidence: z.number().min(0).max(1),
  requiresHumanReview: z.boolean(),
  escalationReason: z.string().nullable(),
});

export type QwenResponse = z.infer<typeof qwenResponseSchema>;

export interface QwenGenerationInput {
  email: {
    sender: string;
    subject: string;
    body: string;
    received: string;
  };
  classification: {
    intent: string;
    priority: string;
    rationale: string;
  };
  ticketMatch: {
    matchedTicket: {
      ticket: string;
      product: string;
      status: string;
      visit_date: string | null;
      slot: string | null;
    } | null;
    confidence: number;
    matchReason: string;
    isUncertain: boolean;
  };
  approvedBusinessContext: string | null;
}

export interface GeneratedSuggestion {
  result: QwenResponse;
  generationSource: 'qwen' | 'safe_fallback';
  model: string;
  errorMessage: string | null;
}
