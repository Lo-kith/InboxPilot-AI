import { Archive, ArrowLeft, Clock, Mail, ShieldAlert, Star, Trash2 } from 'lucide-react';
import { useInboxStore } from '../../stores/inboxStore';
import type { EmailRecord } from '../../types';

interface EmailActionBarProps {
  email: EmailRecord;
}

export function EmailActionBar({ email }: EmailActionBarProps) {
  const toggleStar = useInboxStore((state) => state.toggleStar);
  const toggleSnooze = useInboxStore((state) => state.toggleSnooze);
  const moveToFolder = useInboxStore((state) => state.moveToFolder);
  const clearSelectedEmail = useInboxStore((state) => state.clearSelectedEmail);
  const deleteLocalDraft = useInboxStore((state) => state.deleteLocalDraft);
  const isLocalDraft = email.id.startsWith('local-');

  return (
    <div className="flex items-center gap-1 border-b border-slate-200 px-5 py-2 text-slate-500">
      <button
        onClick={clearSelectedEmail}
        title="Back"
        className="mr-1 rounded p-2 hover:bg-slate-100"
      >
        <ArrowLeft size={17} />
      </button>

      {isLocalDraft ? (
        <>
          <span className="ml-2 rounded-full bg-blue-50 px-3 py-1 text-[11px] font-semibold text-blue-700">
            Local draft · not sent
          </span>
          <button
            onClick={() => deleteLocalDraft(email.id)}
            title="Delete draft"
            className="ml-1 rounded p-2 hover:bg-slate-100"
          >
            <Trash2 size={17} />
          </button>
        </>
      ) : (
        <>
          <button
            onClick={() => void moveToFolder(email.id, 'inbox')}
            title="Move to inbox"
            className="rounded p-2 hover:bg-slate-100"
          >
            <Mail size={17} />
          </button>
          <button
            onClick={() => void toggleStar(email.id)}
            title={email.isStarred ? 'Unstar' : 'Star'}
            className="rounded p-2 hover:bg-slate-100"
          >
            <Star size={17} color={email.isStarred ? '#f59e0b' : 'currentColor'} fill={email.isStarred ? '#f59e0b' : 'none'} />
          </button>
          <button
            onClick={() => void toggleSnooze(email.id)}
            title={email.isSnoozed ? 'Unsnooze' : 'Snooze'}
            className="rounded p-2 hover:bg-slate-100"
          >
            <Clock size={17} />
          </button>
          <button
            onClick={() => void moveToFolder(email.id, 'spam')}
            title="Mark as spam"
            className="rounded p-2 hover:bg-slate-100"
          >
            <ShieldAlert size={17} />
          </button>
          <button
            onClick={() => void moveToFolder(email.id, 'trash')}
            title="Move to trash"
            className="rounded p-2 hover:bg-slate-100"
          >
            <Trash2 size={17} />
          </button>
          <button
            onClick={() => void moveToFolder(email.id, 'inbox')}
            title="Restore to inbox"
            className="rounded p-2 hover:bg-slate-100"
          >
            <Archive size={17} />
          </button>
        </>
      )}

      <span className="ml-auto text-[11px] text-slate-400">
        {email.isRead ? 'Read' : 'Unread'} · local state only
      </span>
    </div>
  );
}
