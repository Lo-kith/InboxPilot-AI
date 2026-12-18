import type { QwenGenerationInput } from './ai-assistant.types.js';

export const SUPPORT_SYSTEM_PROMPT = `Draft a support email reply as JSON only.
Rules: use only provided email/ticket context; never invent facts, refunds, dates, promises, policies, names, IDs, or technician actions; never claim resolved unless ticket data confirms; do not promise contact/calls/dispatch; if info missing or case sensitive/ambiguous, ask to reply and set requiresHumanReview true; keep reply professional, empathetic, concise.
Return exact JSON: {"intent":"string","suggestedReply":"string","reasoningSummary":"string","confidence":0.0,"requiresHumanReview":false,"escalationReason":null}`;

export function buildGenerationPrompt(input: QwenGenerationInput): string {
  return JSON.stringify(
    {
      originalEmail: input.email,
      classification: input.classification,
      matchedServiceTicket: input.ticketMatch.matchedTicket,
      ticketMatchConfidence: input.ticketMatch.confidence,
      ticketMatchReason: input.ticketMatch.matchReason,
      approvedBusinessContext: input.approvedBusinessContext,
    },
    null,
    2
  );
}
