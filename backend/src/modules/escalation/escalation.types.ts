export interface EscalationDecision {
  requiresHumanReview: boolean;
  status: 'DRAFT_READY' | 'NEEDS_INFORMATION' | 'HUMAN_REVIEW' | 'ESCALATED';
  reasons: string[];
  escalationReason: string | null;
}
