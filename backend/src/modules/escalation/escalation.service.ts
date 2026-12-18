import type { ClassificationResult } from '../classification/classification.types.js';
import type { EmailRecord } from '../emails/email.types.js';
import type { TicketMatch } from '../tickets/ticket.types.js';
import type { EscalationDecision } from './escalation.types.js';

interface EscalationInput {
  email: EmailRecord;
  classification: ClassificationResult;
  ticketMatch: TicketMatch;
  aiRequiresHumanReview: boolean;
  aiEscalationReason: string | null;
}

function joinReasons(reasons: string[]): string | null {
  return reasons.length > 0 ? reasons.join('; ') : null;
}

export function evaluateEscalationRequirement(input: EscalationInput): EscalationDecision {
  const reasons: string[] = [];
  const combinedText = `${input.email.subject} ${input.email.body}`;

  if (input.ticketMatch.isUncertain) {
    reasons.push(input.ticketMatch.matchReason);
  }

  if (/aadhaar|pan card|identity|bank account/i.test(combinedText)) {
    reasons.push('Sensitive personal or identity information present.');
  }

  if (/consumer forum|legal|lawyer|complaint|court/i.test(combinedText)) {
    reasons.push('Legal or formal complaint language present.');
  }

  if (
    /rude|behaviour|asked for .*cash|extra .*cash|disappointed|third visit|leaking again|nobody has called|still nobody|following up|took the day off|third mail|no technician/i.test(
      combinedText
    )
  ) {
    reasons.push('Serious service complaint requires human handling.');
  }

  if (/burning|safe to use|safety|smell/i.test(combinedText)) {
    reasons.push('Safety-related product issue requires human verification.');
  }

  if (input.classification.intent === 'refund' && !input.ticketMatch.matchedTicket) {
    reasons.push('Refund request has no matching service ticket for verification.');
  }

  if (input.classification.intent === 'sales_outreach' || input.classification.intent === 'billing') {
    reasons.push('Message is not a customer support ticket; do not send an AI support reply.');
  }

  if (input.aiRequiresHumanReview && input.aiEscalationReason) {
    reasons.push(input.aiEscalationReason);
  }

  const escalationReason = joinReasons(reasons);

  if (
    /consumer forum|legal|rude|asked for .*cash|safety|burning/i.test(combinedText)
  ) {
    return {
      requiresHumanReview: true,
      status: 'ESCALATED',
      reasons,
      escalationReason,
    };
  }

  if (reasons.length > 0) {
    return {
      requiresHumanReview: true,
      status: input.ticketMatch.isUncertain ? 'NEEDS_INFORMATION' : 'HUMAN_REVIEW',
      reasons,
      escalationReason,
    };
  }

  return {
    requiresHumanReview: false,
    status: 'DRAFT_READY',
    reasons: [],
    escalationReason: null,
  };
}
