import { describe, expect, it } from 'vitest';
import { generateSuggestedReply } from '../src/modules/ai-assistant/ai-assistant.service.js';
import { validateGeneratedSuggestion } from '../src/modules/ai-assistant/safety.service.js';
import type { QwenGenerationInput } from '../src/modules/ai-assistant/ai-assistant.types.js';
import type { TicketMatch } from '../src/modules/tickets/ticket.types.js';

const scheduledTicketMatch: TicketMatch = {
  matchedTicket: {
    ticket: 'SR-40112',
    product: 'Split AC',
    status: 'scheduled',
    visit_date: '2026-12-11',
    slot: '10:00-13:00',
  },
  confidence: 1,
  matchReason: 'Exact ticket reference found.',
  isUncertain: false,
};

function buildInput(): QwenGenerationInput {
  return {
    email: {
      sender: 'Customer M01',
      subject: 'Where is my technician?',
      body: 'My AC service was booked for today. Ticket SR-40112.',
      received: '2026-12-11T08:02:00+05:30',
    },
    classification: {
      intent: 'technician_visit',
      priority: 'high',
      rationale: 'Technician visit timing question.',
    },
    ticketMatch: scheduledTicketMatch,
    approvedBusinessContext: null,
  };
}

describe('generated reply safety', () => {
  it('rejects a reply that claims an unresolved ticket is resolved', () => {
    const validation = validateGeneratedSuggestion(
      {
        intent: 'technician_visit',
        suggestedReply: 'Good news — your service request has been resolved and the issue is fixed.',
        reasoningSummary: 'Unsafe claim.',
        confidence: 0.9,
        requiresHumanReview: false,
        escalationReason: null,
      },
      scheduledTicketMatch
    );

    expect(validation.isValid).toBe(false);
    expect(validation.reason).toMatch(/resolution/i);
  });

  it('rejects a reply that claims an action was performed', () => {
    const validation = validateGeneratedSuggestion(
      {
        intent: 'cancellation',
        suggestedReply: 'We have successfully cancelled SR-40126 and escalated the request internally.',
        reasoningSummary: 'Unsafe action claim.',
        confidence: 0.9,
        requiresHumanReview: false,
        escalationReason: null,
      },
      {
        matchedTicket: {
          ticket: 'SR-40126',
          product: 'Top-load washer',
          status: 'scheduled',
          visit_date: '2026-12-12',
          slot: '14:00-17:00',
        },
        confidence: 1,
        matchReason: 'Exact ticket reference found.',
        isUncertain: false,
      }
    );

    expect(validation.isValid).toBe(false);
    expect(validation.reason).toMatch(/action was performed/i);
  });

  it('falls back when the model claims resolution on an unresolved ticket', async () => {
    const suggestion = await generateSuggestedReply(buildInput(), {
      checkStatus: async () => ({
        isAvailable: true,
        isModelAvailable: true,
        model: 'qwen3.5:2b',
        message: 'ok',
        installedModels: ['qwen3.5:2b'],
      }),
      requestJson: async () =>
        JSON.stringify({
          intent: 'technician_visit',
          suggestedReply: 'Your ticket has been resolved.',
          reasoningSummary: 'Unsafe response.',
          confidence: 0.95,
          requiresHumanReview: false,
          escalationReason: null,
        }),
    });

    expect(suggestion.generationSource).toBe('safe_fallback');
    expect(suggestion.result.suggestedReply).not.toMatch(/resolved/i);
    expect(suggestion.result.requiresHumanReview).toBe(true);
  });
});
