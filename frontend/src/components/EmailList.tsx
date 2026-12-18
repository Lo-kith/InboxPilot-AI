import { useMemo } from 'react';
import { ListFilter } from 'lucide-react';
import { selectVisibleEmails, useInboxStore } from '../stores/inboxStore';
import { EmailRow } from './EmailRow';

const folderLabels: Record<string, string> = {
  inbox: 'Inbox',
  starred: 'Starred',
  snoozed: 'Snoozed',
  sent: 'Sent',
  drafts: 'Drafts',
  important: 'Important',
  allMail: 'All Mail',
  spam: 'Spam',
  trash: 'Trash',
};

export function EmailList() {
  const emailsState = useInboxStore((state) => state.emails);
  const activeFolder = useInboxStore((state) => state.activeFolder);
  const sortOrder = useInboxStore((state) => state.sortOrder);
  const priorityFilter = useInboxStore((state) => state.priorityFilter);
  const statusFilter = useInboxStore((state) => state.statusFilter);
  const processedByEmailId = useInboxStore((state) => state.processedByEmailId);
  const localDrafts = useInboxStore((state) => state.localDrafts);
  const reviews = useInboxStore((state) => state.reviews);
  const emails = useMemo(
    () =>
      selectVisibleEmails({
        emails: emailsState,
        activeFolder,
        sortOrder,
        priorityFilter,
        statusFilter,
        processedByEmailId,
        localDrafts,
        reviews,
      }),
    [emailsState, activeFolder, sortOrder, priorityFilter, statusFilter, processedByEmailId, localDrafts, reviews]
  );
  const setSortOrder = useInboxStore((state) => state.setSortOrder);
  const setPriorityFilter = useInboxStore((state) => state.setPriorityFilter);
  const setStatusFilter = useInboxStore((state) => state.setStatusFilter);
  const isLoading = useInboxStore((state) => state.isLoading);

  return (
    <section className="flex min-w-0 flex-1 flex-col border-r border-slate-200 bg-white lg:min-w-[420px]">
      <div className="flex h-12 items-center gap-3 border-b border-slate-200 px-4">
        <span className="text-sm font-semibold text-slate-700">
          {folderLabels[activeFolder] ?? activeFolder}
        </span>
        <span className="text-xs text-slate-400">{emails.length} messages</span>
        <div className="ml-auto flex items-center gap-2">
          <ListFilter size={15} className="text-slate-400" />
          <select
            value={sortOrder}
            onChange={(event) => setSortOrder(event.target.value as typeof sortOrder)}
            className="rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600"
            aria-label="Sort emails"
          >
            <option value="attention">Needs attention</option>
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="priority">Priority</option>
          </select>
          <select
            value={priorityFilter}
            onChange={(event) => setPriorityFilter(event.target.value)}
            className="rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600"
            aria-label="Filter by priority"
          >
            <option value="all">All priorities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="normal">Normal</option>
            <option value="low">Low</option>
          </select>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600"
            aria-label="Filter by status"
          >
            <option value="all">All statuses</option>
            <option value="DRAFT_READY">Draft ready</option>
            <option value="HUMAN_REVIEW">Human review</option>
            <option value="NEEDS_INFORMATION">Needs info</option>
            <option value="ESCALATED">Escalated</option>
          </select>
        </div>
      </div>

      <div className="scrollbar-thin flex-1 overflow-y-auto">
        {isLoading && emails.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading inbox...</div>
        ) : emails.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No messages in this view.</div>
        ) : (
          emails.map((email) => <EmailRow key={email.id} email={email} />)
        )}
      </div>
    </section>
  );
}
