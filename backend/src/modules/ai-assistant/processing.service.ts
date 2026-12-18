import { env } from '../../config/env.js';
import { classifyCustomerIntent } from '../classification/classification.service.js';
import { loadClientDataset, mapDatasetToEmails } from '../emails/email.loader.js';
import { evaluateEscalationRequirement } from '../escalation/escalation.service.js';
import { recordSuggestion, getReviewRecord } from '../review/review.service.js';
import { matchEmailWithTicket } from '../tickets/ticket.service.js';
import { generateSuggestedReply } from './ai-assistant.service.js';
import type { ProcessingOutput, ProcessedEmailResult } from './processing.types.js';

interface ProcessingDependencies {
  generateReply?: typeof generateSuggestedReply;
}

export async function processAllEmails(
  dependencies: ProcessingDependencies = {}
): Promise<ProcessingOutput> {
  const generateReply = dependencies.generateReply ?? generateSuggestedReply;
  const dataset = await loadClientDataset();
  const emails = mapDatasetToEmails(dataset);
  const results: ProcessedEmailResult[] = [];

  for (const email of emails) {
    const classification = classifyCustomerIntent(email.subject, email.body);
    const ticketMatch = await matchEmailWithTicket(email.subject, email.body);

    const suggestion = await generateReply({
      email: {
        sender: email.sender,
        subject: email.subject,
        body: email.body,
        received: email.received,
      },
      classification: {
        intent: classification.intent,
        priority: classification.priority,
        rationale: classification.rationale,
      },
      ticketMatch: {
        matchedTicket: ticketMatch.matchedTicket,
        confidence: ticketMatch.confidence,
        matchReason: ticketMatch.matchReason,
        isUncertain: ticketMatch.isUncertain,
      },
      // The client brief is internal context, not approved for customer-facing replies.
      approvedBusinessContext: null,
    });

    const escalationDecision = evaluateEscalationRequirement({
      email,
      classification,
      ticketMatch,
      aiRequiresHumanReview: suggestion.result.requiresHumanReview,
      aiEscalationReason: suggestion.result.escalationReason,
    });

    const reviewRecord = recordSuggestion(email.id, suggestion.result.suggestedReply);
    const currentReviewRecord = getReviewRecord(email.id) ?? reviewRecord;

    results.push({
      emailId: email.id,
      sender: email.sender,
      subject: email.subject,
      received: email.received,
      intent: classification.intent,
      priority: classification.priority,
      category: classification.category,
      matchedTicketId: ticketMatch.matchedTicket?.ticket ?? null,
      ticketMatchConfidence: ticketMatch.confidence,
      ticketMatchReason: ticketMatch.matchReason,
      ticketStatus: ticketMatch.matchedTicket?.status ?? null,
      suggestedReply: suggestion.result.suggestedReply,
      aiReasoningSummary: suggestion.result.reasoningSummary,
      confidence: suggestion.result.confidence,
      processingStatus: escalationDecision.status,
      escalationReason: escalationDecision.escalationReason,
      humanReviewRequired: escalationDecision.requiresHumanReview || suggestion.result.requiresHumanReview,
      generationSource: suggestion.generationSource,
      model: suggestion.model,
      generationError: suggestion.errorMessage,
      approvalState: currentReviewRecord.status,
    });
  }

  return {
    generatedAt: new Date().toISOString(),
    model: env.ollamaModel,
    totalEmails: results.length,
    results,
  };
}
