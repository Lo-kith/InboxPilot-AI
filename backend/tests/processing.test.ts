import { describe, expect, it } from 'vitest';
import { generateSuggestedReply } from '../src/modules/ai-assistant/ai-assistant.service.js';
import { processAllEmails } from '../src/modules/ai-assistant/processing.service.js';
import type { GeneratedSuggestion, QwenGenerationInput } from '../src/modules/ai-assistant/ai-assistant.types.js';

const fakeSuggestion: GeneratedSuggestion = {
  result: {
    intent: 'service_status',
    suggestedReply: 'Thank you for writing. We have shared your request with the service team for review.',
    reasoningSummary: 'Test suggestion.',
    confidence: 0.8,
    requiresHumanReview: false,
    escalationReason: null,
  },
  generationSource: 'qwen',
  model: 'qwen3.5:2b',
  errorMessage: null,
};

describe('batch processing', () => {
  it('represents all 24 supplied emails exactly once', async () => {
    const output = await processAllEmails({
      generateReply: async (_input: QwenGenerationInput) => fakeSuggestion,
    });

    expect(output.totalEmails).toBe(24);
    expect(output.results).toHaveLength(24);
    expect(new Set(output.results.map((result) => result.emailId)).size).toBe(24);
    expect(output.results[0].emailId).toBe('m01');
    expect(output.results[23].emailId).toBe('m24');
  });

  it('does not fabricate dates or refunds when information is missing', async () => {
    const input: QwenGenerationInput = {
      email: {
        sender: 'Customer M18',
        subject: 'Refund status KH-77960',
        body: 'Returned the air fryer last week. When will I get my money back?',
        received: '2026-12-11T13:36:00+05:30',
      },
      classification: {
        intent: 'refund',
        priority: 'high',
        rationale: 'Refund status request.',
      },
      ticketMatch: {
        matchedTicket: null,
        confidence: 0,
        matchReason: 'No service ticket reference was found.',
        isUncertain: false,
      },
      approvedBusinessContext: null,
    };

    const suggestion = await generateSuggestedReply(input, {
      checkStatus: async () => ({
        isAvailable: true,
        isModelAvailable: true,
        model: 'qwen3.5:2b',
        message: 'ok',
        installedModels: ['qwen3.5:2b'],
      }),
      requestJson: async () =>
        JSON.stringify({
          intent: 'refund',
          suggestedReply: 'We will refund you Rs 500 on 2026-12-20.',
          reasoningSummary: 'Invented commitment.',
          confidence: 0.99,
          requiresHumanReview: false,
          escalationReason: null,
        }),
    });

    expect(suggestion.generationSource).toBe('safe_fallback');
    expect(suggestion.result.suggestedReply).not.toMatch(/2026-12-20|Rs 500|₹500/i);
    expect(suggestion.result.reasoningSummary).toMatch(/Safe fallback/i);
  });

  it('rejects invalid model JSON and uses a safe fallback', async () => {
    const suggestion = await generateSuggestedReply(
      {
        email: {
          sender: 'Customer M05',
          subject: 'Status of my service request',
          body: 'Could you share the status of SR-40087?',
          received: '2026-12-11T09:05:00+05:30',
        },
        classification: { intent: 'service_status', priority: 'normal', rationale: 'Status request.' },
        ticketMatch: {
          matchedTicket: {
            ticket: 'SR-40087',
            product: 'Split AC',
            status: 'scheduled',
            visit_date: '2026-12-12',
            slot: '14:00-17:00',
          },
          confidence: 1,
          matchReason: 'Exact ticket reference found.',
          isUncertain: false,
        },
        approvedBusinessContext: null,
      },
      {
        checkStatus: async () => ({
          isAvailable: true,
          isModelAvailable: true,
          model: 'qwen3.5:2b',
          message: 'ok',
          installedModels: ['qwen3.5:2b'],
        }),
        requestJson: async () => '{"intent": 123, "confidence": "high"}',
      }
    );

    expect(suggestion.generationSource).toBe('safe_fallback');
    expect(suggestion.result.requiresHumanReview).toBe(true);
    expect(suggestion.errorMessage).toBeTruthy();
  });
});
