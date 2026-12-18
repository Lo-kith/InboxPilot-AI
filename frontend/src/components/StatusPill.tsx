import { getStatusColor } from '../utils/format';

interface StatusPillProps {
  label: string;
  className?: string;
}

export function StatusPill({ label, className = '' }: StatusPillProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${getStatusColor(label)} ${className}`}
    >
      {label.replaceAll('_', ' ')}
    </span>
  );
}
