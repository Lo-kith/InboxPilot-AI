export function formatEmailTime(isoDate: string): string {
  const date = new Date(isoDate);
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();

  if (sameDay) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  return date.toLocaleDateString([], { day: '2-digit', month: 'short' });
}

export function formatConfidence(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export function getPriorityColor(priority: string): string {
  switch (priority) {
    case 'critical':
      return 'bg-red-100 text-red-700';
    case 'high':
      return 'bg-orange-100 text-orange-700';
    case 'low':
      return 'bg-slate-100 text-slate-600';
    default:
      return 'bg-blue-100 text-blue-700';
  }
}

export function getStatusColor(status: string): string {
  switch (status) {
    case 'ESCALATED':
      return 'bg-red-100 text-red-700';
    case 'HUMAN_REVIEW':
      return 'bg-amber-100 text-amber-800';
    case 'NEEDS_INFORMATION':
      return 'bg-yellow-100 text-yellow-800';
    case 'DRAFT_READY':
      return 'bg-emerald-100 text-emerald-700';
    case 'approved':
      return 'bg-emerald-100 text-emerald-700';
    case 'rejected':
      return 'bg-red-100 text-red-700';
    case 'edited':
      return 'bg-indigo-100 text-indigo-700';
    default:
      return 'bg-slate-100 text-slate-700';
  }
}
