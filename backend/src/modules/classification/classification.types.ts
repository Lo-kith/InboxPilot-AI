import type { EmailCategory, EmailPriority } from '../emails/email.types.js';

export interface ClassificationResult {
  intent: EmailCategory;
  priority: EmailPriority;
  category: EmailCategory;
  rationale: string;
}
