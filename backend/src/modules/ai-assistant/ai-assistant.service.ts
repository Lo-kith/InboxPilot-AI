import { env } from '../../config/env.js';
import { getOllamaStatus, requestStructuredJson } from '../../integrations/ollama/ollama.service.js';
import { buildGenerationPrompt, SUPPORT_SYSTEM_PROMPT } from './ai-assistant.prompts.js';
import { validateGeneratedSuggestion } from './safety.service.js';
import { qwenResponseSchema } from './ai-assistant.types.js';
import type { GeneratedSuggestion, QwenGenerationInput, QwenResponse } from './ai-assistant.types.js';

type ChatRequester = (systemPrompt: string, userPrompt: string) => Promise<string>;

interface GenerationDependencies {
  requestJson?: ChatRequester;
  checkStatus?: typeof getOllamaStatus;
}

export function createSafeFallback(input: QwenGenerationInput, errorMessage: string): GeneratedSuggestion {
  const ticket = input.ticketMatch.matchedTicket;

  const reply = ticket
    ? `Dear customer,\n\nThank you for writing to us about ${ticket.ticket}. Our records show the service request is currently ${ticket.status}${ticket.visit_date ? `, with a visit date of ${ticket.visit_date}${ticket.slot ? ` (${ticket.slot})` : ''}` : ''}. We have shared your message with the service team for review.\n\nRegards,\nKelvin Home Appliances Support`
    : `Dear customer,\n\nThank you for writing to us. We have received your message and need a little more information before we can confirm the correct next step. A support colleague will review your request and get back to you.\n\nRegards,\nKelvin Home Appliances Support`;

  const fallbackResponse: QwenResponse = {
    intent: input.classification.intent,
    suggestedReply: reply,
    reasoningSummary: 'Safe fallback used: no AI-generated reply was available.',
    confidence: 0,
    requiresHumanReview: true,
    escalationReason: errorMessage,
  };

  return {
    result: fallbackResponse,
    generationSource: 'safe_fallback',
    model: env.ollamaModel,
    errorMessage,
  };
}

export async function generateSuggestedReply(
  input: QwenGenerationInput,
  dependencies: GenerationDependencies = {}
): Promise<GeneratedSuggestion> {
  const requestJson = dependencies.requestJson ?? requestStructuredJson;
  const checkStatus = dependencies.checkStatus ?? getOllamaStatus;

  try {
    if (input.classification.intent === 'sales_outreach' || input.classification.intent === 'billing') {
      return createSafeFallback(
        input,
        'Non-support messages do not receive AI-generated customer replies.'
      );
    }

    const status = await checkStatus();
    if (!status.isAvailable || !status.isModelAvailable) {
      throw new Error(status.message);
    }

    const rawResponse = await requestJson(SUPPORT_SYSTEM_PROMPT, buildGenerationPrompt(input));
    const parsedJson = JSON.parse(rawResponse) as unknown;
    const validatedResult = qwenResponseSchema.parse(parsedJson);

    const safetyValidation = validateGeneratedSuggestion(validatedResult, {
      matchedTicket: input.ticketMatch.matchedTicket,
      confidence: input.ticketMatch.confidence,
      matchReason: input.ticketMatch.matchReason,
      isUncertain: input.ticketMatch.isUncertain,
    });

    if (!safetyValidation.isValid) {
      console.warn('[AI safety fallback]', safetyValidation.reason);
      throw new Error(safetyValidation.reason ?? 'Generated reply failed safety validation.');
    }

    return {
      result: validatedResult,
      generationSource: 'qwen',
      model: env.ollamaModel,
      errorMessage: null,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown AI generation error.';
    console.warn('[AI generation fallback]', { email: input.email.subject, errorMessage });
    return createSafeFallback(input, errorMessage);
  }
}

export async function regenerateSuggestedReply(
  input: QwenGenerationInput,
  dependencies: GenerationDependencies = {}
): Promise<GeneratedSuggestion> {
  return generateSuggestedReply(input, dependencies);
}
