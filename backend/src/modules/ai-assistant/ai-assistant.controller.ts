import type { Request, Response } from 'express';
import { getOllamaStatus } from '../../integrations/ollama/ollama.service.js';
import { classifyCustomerIntent } from '../classification/classification.service.js';
import { getEmailById } from '../emails/email.service.js';
import { matchEmailWithTicket } from '../tickets/ticket.service.js';
import { generateSuggestedReply } from './ai-assistant.service.js';
import { getProcessedOutput } from './processing.store.js';

export async function getModelStatus(_request: Request, response: Response): Promise<void> {
  response.json(await getOllamaStatus());
}

export async function generateSuggestion(request: Request, response: Response): Promise<void> {
  const email = await getEmailById(request.params.emailId);
  if (!email) {
    response.status(404).json({ error: 'Email not found' });
    return;
  }

  const classification = classifyCustomerIntent(email.subject, email.body);
  const ticketMatch = await matchEmailWithTicket(email.subject, email.body);
  const approvedBusinessContext =
    typeof request.body?.approvedBusinessContext === 'string'
      ? request.body.approvedBusinessContext
      : null;

  const suggestion = await generateSuggestedReply({
    email: {
      sender: email.sender,
      subject: email.subject,
      body: email.body,
      received: email.received,
    },
    classification,
    ticketMatch: {
      matchedTicket: ticketMatch.matchedTicket,
      confidence: ticketMatch.confidence,
      matchReason: ticketMatch.matchReason,
      isUncertain: ticketMatch.isUncertain,
    },
    approvedBusinessContext,
  });

  response.json({
    emailId: email.id,
    classification,
    ticketMatch,
    suggestion,
  });
}

export async function listProcessedEmails(_request: Request, response: Response): Promise<void> {
  response.json(await getProcessedOutput());
}
