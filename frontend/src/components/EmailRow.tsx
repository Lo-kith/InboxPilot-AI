import { Star } from 'lucide-react';
import { useInboxStore } from '../stores/inboxStore';
import type { EmailRecord } from '../types';
import { formatEmailTime, getPriorityColor } from '../utils/format';
import { StatusPill } from './StatusPill';

interface EmailRowProps {
  email: EmailRecord;
}

export function EmailRow({ email }: EmailRowProps) {
  const selectedEmailId = useInboxStore((state) => state.selectedEmailId);
  const checkedEmailIds = useInboxStore((state) => state.checkedEmailIds);
  const processed = useInboxStore((state) => state.processedByEmailId[email.id]);
  const selectEmail = useInboxStore((state) => state.selectEmail);
  const toggleChecked = useInboxStore((state) => state.toggleChecked);
  const toggleStar = useInboxStore((state) => state.toggleStar);

  const isSelected = selectedEmailId === email.id;
  const isChecked = checkedEmailIds.includes(email.id);

  return (
    <div
      onClick={() => void selectEmail(email.id)}
      className={`flex items-center gap-3 border-b border-slate-100 px-4 py-3 transition-colors ${
        isSelected ? 'border-l-4 border-l-blue-600 bg-blue-50' : email.isRead ? 'bg-white' : 'bg-slate-50/70'
      } hover:bg-blue-50/60`}
    >
      <input
        type="checkbox"
        checked={isChecked}
        onClick={(event) => event.stopPropagation()}
        onChange={() => toggleChecked(email.id)}
        className="h-4 w-4 accent-blue-600"
        aria-label={`Select ${email.subject}`}
      />
      <button
        onClick={(event) => {
          event.stopPropagation();
          void toggleStar(email.id);
        }}
        className="text-slate-400 hover:text-amber-500"
        aria-label={email.isStarred ? 'Unstar email' : 'Star email'}
      >
        <Star size={17} fill={email.isStarred ? '#f59e0b' : 'none'} color={email.isStarred ? '#f59e0b' : 'currentColor'} />
      </button>

      <div className="w-36 shrink-0 truncate text-sm font-medium text-slate-800">{email.sender}</div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className={`truncate text-sm ${email.isRead ? 'text-slate-700' : 'font-semibold text-slate-900'}`}>
            {email.subject}
          </span>
          {processed && (
            <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${getPriorityColor(processed.priority)}`}>
              {processed.priority}
            </span>
          )}
        </div>
        <div className="truncate text-xs text-slate-500">{email.preview}</div>
      </div>

      <div className="flex w-44 shrink-0 flex-col items-end gap-1">
        <span className="text-[11px] text-slate-500">{formatEmailTime(email.received)}</span>
        {processed ? (
          <div className="flex items-center gap-1">
            <StatusPill label={processed.processingStatus} />
            <span className="text-[9px] text-slate-400">
              {processed.generationSource === 'qwen' ? 'Qwen' : 'Fallback'}
            </span>
          </div>
        ) : (
          <span className="text-[10px] text-slate-400">Not processed</span>
        )}
      </div>
    </div>
  );
}
