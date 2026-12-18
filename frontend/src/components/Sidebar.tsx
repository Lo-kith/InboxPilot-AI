import { useMemo } from 'react';
import {
  AlertCircle,
  Archive,
  Clock,
  FileText,
  Inbox,
  PenSquare,
  Send,
  ShieldAlert,
  Star,
  Trash2,
} from 'lucide-react';
import { useInboxStore, selectFolderCounts, selectVisibleEmails } from '../stores/inboxStore';

interface SidebarProps {
  onCompose: () => void;
}

const folderItems = [
  { key: 'inbox', label: 'Inbox', icon: Inbox },
  { key: 'starred', label: 'Starred', icon: Star },
  { key: 'snoozed', label: 'Snoozed', icon: Clock },
  { key: 'sent', label: 'Sent', icon: Send },
  { key: 'drafts', label: 'Drafts', icon: FileText },
  { key: 'important', label: 'Important', icon: AlertCircle },
  { key: 'allMail', label: 'All Mail', icon: Archive },
  { key: 'spam', label: 'Spam', icon: ShieldAlert },
  { key: 'trash', label: 'Trash', icon: Trash2 },
] as const;

export function Sidebar({ onCompose }: SidebarProps) {
  const activeFolder = useInboxStore((state) => state.activeFolder);
  const setActiveFolder = useInboxStore((state) => state.setActiveFolder);
  const emails = useInboxStore((state) => state.emails);
  const localDrafts = useInboxStore((state) => state.localDrafts);
  const processedByEmailId = useInboxStore((state) => state.processedByEmailId);
  const reviews = useInboxStore((state) => state.reviews);
  const visibleCount = useInboxStore((state) => selectVisibleEmails(state).length);

  const folderCounts = useMemo(
    () => selectFolderCounts({ emails, localDrafts, processedByEmailId, reviews }),
    [emails, localDrafts, processedByEmailId, reviews]
  );

  const countForFolder = (key: string): number | undefined => {
    if (key === 'allMail') return undefined;
    return folderCounts[key];
  };

  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-slate-200 bg-white px-3 py-4">
      <button
        onClick={onCompose}
        className="mb-5 flex h-11 items-center gap-3 rounded-2xl bg-blue-50 px-4 text-sm font-semibold text-blue-700 shadow-sm hover:bg-blue-100"
      >
        <PenSquare size={18} />
        Compose
      </button>

      <nav className="space-y-1">
        {folderItems.map(({ key, label, icon: Icon }) => {
          const count = countForFolder(key);
          const isActive = activeFolder === key;
          return (
            <button
              key={key}
              onClick={() => setActiveFolder(key)}
              className={`flex w-full items-center gap-3 rounded-full px-4 py-2 text-sm transition-colors ${
                isActive
                  ? 'bg-blue-100 font-semibold text-blue-800'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Icon size={18} />
              <span className="flex-1 text-left">{label}</span>
              {count !== undefined && count > 0 && (
                <span className={`text-xs ${isActive ? 'text-blue-800' : 'text-slate-500'}`}>{count}</span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="mt-auto rounded-xl bg-slate-50 p-3 text-[11px] text-slate-600">
        <div className="font-semibold text-slate-700">Current view</div>
        <div className="mt-1">{visibleCount} messages</div>
        <div className="mt-2 text-slate-500">Approvals never send email.</div>
      </div>
    </aside>
  );
}
