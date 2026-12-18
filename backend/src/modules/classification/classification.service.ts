import type { EmailPriority } from '../emails/email.types.js';
import type { ClassificationResult } from './classification.types.js';

interface ClassificationRule {
  patterns: RegExp[];
  intent: ClassificationResult['intent'];
  priority: EmailPriority;
  rationale: string;
}

const classificationRules: ClassificationRule[] = [
  {
    patterns: [/consumer forum|legal|complaint|rude|extra in cash|disappointed|third visit|leaking again/i],
    intent: 'complaint',
    priority: 'critical',
    rationale: 'Escalated complaint language or repeated unresolved service failure detected.',
  },
  {
    patterns: [/burning|smell|safe to use|safety|unplug/i],
    intent: 'safety',
    priority: 'critical',
    rationale: 'Possible electrical or safety hazard mentioned.',
  },
  {
    patterns: [/aadhaar|pan card|invoice attached|warranty claim documents/i],
    intent: 'document_submission',
    priority: 'high',
    rationale: 'Sensitive identity or warranty documents were submitted.',
  },
  {
    patterns: [/refund|money back|returned|courier picked/i],
    intent: 'refund',
    priority: 'high',
    rationale: 'Refund or return status request detected.',
  },
  {
    patterns: [/cancel my service|cancel sr/i],
    intent: 'cancellation',
    priority: 'normal',
    rationale: 'Cancellation request detected.',
  },
  {
    patterns: [/partnership|200\+ brands|cut your ticket volume|15 minutes/i],
    intent: 'sales_outreach',
    priority: 'low',
    rationale: 'Vendor or sales outreach detected.',
  },
  {
    patterns: [/invoice .*overdue|accounts|payment reminder/i],
    intent: 'billing',
    priority: 'normal',
    rationale: 'Accounts or billing reminder detected.',
  },
  {
    patterns: [/technician|visit|scheduled|when will my service|confirm the date|kab aayega|kab hoga/i],
    intent: 'technician_visit',
    priority: 'high',
    rationale: 'Technician visit timing question detected.',
  },
  {
    patterns: [/status|update|where is my technician/i],
    intent: 'service_status',
    priority: 'normal',
    rationale: 'Service status request detected.',
  },
  {
    patterns: [/installation|book|how do i/i],
    intent: 'general_inquiry',
    priority: 'normal',
    rationale: 'General service inquiry detected.',
  },
];

export function classifyCustomerIntent(emailSubject: string, emailBody: string): ClassificationResult {
  const combinedText = `${emailSubject} ${emailBody}`;

  for (const rule of classificationRules) {
    if (rule.patterns.some((pattern) => pattern.test(combinedText))) {
      return {
        intent: rule.intent,
        priority: rule.priority,
        category: rule.intent,
        rationale: rule.rationale,
      };
    }
  }

  return {
    intent: 'general_inquiry',
    priority: 'normal',
    category: 'general_inquiry',
    rationale: 'No specific intent markers found; treated as a general inquiry.',
  };
}
