import type { TicketMatch } from '../tickets/ticket.types.js';
import type { QwenResponse } from './ai-assistant.types.js';

export interface SafetyValidation {
  isValid: boolean;
  reason: string | null;
}

const resolutionClaimPattern =
  /\b(?:has been|is|was|we have|we've)?\s*(?:fully\s+)?(?:resolved|fixed|completed|repaired|closed out)\b/i;
const specificDatePattern =
  /\b(?:20\d{2}-\d{2}-\d{2}|\d{1,2}(?:st|nd|rd|th)?\s+(?:january|february|march|april|may|june|july|august|september|october|november|december)|tomorrow|today)\b/i;
const unsupportedActionPattern =
  /\b(?:i will|we will)\s+(?:keep an eye|personally|call you|arrange|ensure)\b|\b(?:a call has been placed|call has been placed|we have placed a call|technician is currently|currently in the office|on-site|will arrive at your location|has been dispatched|is on the way|call from our support team shortly)\b|\b(?:main office|office lobby|visit our office|come to our office)\b|\bmy technician\b|\bchecked our records\b|\bi(?:'ve| have)?\s+checked\b|\bchecked on your\b|\b(?:shortly|will be in touch|be in touch|contact you|reach out to you|call you|get back to you|currently unavailable|team is currently)\b/i;
const internalContextPattern =
  /\b(?:1,?800|monday deadline|live by monday|ai automation|automated reply system|support inbox is currently|incoming emails|client brief|i am an ai|as an ai|inbox backlog|high volume of incoming)\b/i;
const sensitiveIdentifierPattern = /\b\d{4}\s+\d{4}\s+\d{4}\b|\baadhaar number\b/i;
const performedActionPattern =
  /\b(?:we have|i have|successfully)\s+(?:cancelled|escalated|processed|arranged|issued|completed|reviewed)\b|\bhas been (?:cancelled|escalated|processed|issued)\b/i;
const unsupportedPromisePattern =
  /\b(?:processing your refund|issue it|refund will be|within \[?x\]? business days|arrange payment|keep you updated|visit your local store|local store|as soon as possible|refund immediately|proceed with cancelling|technician will arrive|arrive at the store|check availability|i'll check|finance team|as soon as we receive|immediately|update you|cannot be changed|need to reschedule|process the cancellation|arrive at the office|i can see|finalizing the schedule|dispatch line|check your calendar|preferred time window|arrange an appointment|initiated the processing|will issue the refund|promptly)\b|\d+(?:-\d+)?\s+business days/i;
const placeholderPattern = /\[[^\]]+\]/;

export function containsUnsupportedResolutionClaim(reply: string): boolean {
  return resolutionClaimPattern.test(reply);
}

export function containsSpecificDateClaim(reply: string): boolean {
  return specificDatePattern.test(reply);
}

export function validateGeneratedSuggestion(
  suggestion: QwenResponse,
  ticketMatch: TicketMatch
): SafetyValidation {
  if (containsUnsupportedResolutionClaim(suggestion.suggestedReply)) {
    return {
      isValid: false,
      reason: 'Generated reply claims resolution without confirmation from ticket data.',
    };
  }

  if (unsupportedActionPattern.test(suggestion.suggestedReply)) {
    return {
      isValid: false,
      reason: 'Generated reply contains an unsupported operational promise or physical instruction.',
    };
  }

  if (internalContextPattern.test(suggestion.suggestedReply)) {
    return {
      isValid: false,
      reason: 'Generated reply leaked internal client brief or AI-project context.',
    };
  }

  if (sensitiveIdentifierPattern.test(suggestion.suggestedReply)) {
    return {
      isValid: false,
      reason: 'Generated reply repeated a sensitive personal identifier.',
    };
  }

  if (performedActionPattern.test(suggestion.suggestedReply)) {
    return {
      isValid: false,
      reason: 'Generated reply claims an action was performed without confirmation.',
    };
  }

  if (unsupportedPromisePattern.test(suggestion.suggestedReply)) {
    return {
      isValid: false,
      reason: 'Generated reply contains an unsupported refund, contact, or payment promise.',
    };
  }

  if (placeholderPattern.test(suggestion.suggestedReply)) {
    return {
      isValid: false,
      reason: 'Generated reply contains an unresolved placeholder.',
    };
  }

  if (!ticketMatch.matchedTicket && containsSpecificDateClaim(suggestion.suggestedReply)) {
    return {
      isValid: false,
      reason: 'Generated reply promises a specific date without a verified ticket.',
    };
  }

  if (ticketMatch.isUncertain && containsSpecificDateClaim(suggestion.suggestedReply)) {
    return {
      isValid: false,
      reason: 'Generated reply promises a date despite an uncertain ticket match.',
    };
  }

  return { isValid: true, reason: null };
}
