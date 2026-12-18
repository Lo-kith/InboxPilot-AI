import { useInboxStore } from '../../stores/inboxStore';
import type { EmailRecord } from '../../types';
import { StatusPill } from '../../components/StatusPill';
import { TicketDetails } from '../ticket-details/TicketDetails';
import { EmailActionBar } from '../email-actions/EmailActionBar';
import { getStatusColor } from '../../utils/format';

interface EmailConversationProps {
  email: EmailRecord;
}

export function EmailConversation({ email }: EmailConversationProps) {
  const processed = useInboxStore((state) => state.processedByEmailId[email.id]);
  const suggestion = useInboxStore((state) => state.suggestions[email.id]);
  const review = useInboxStore((state) => state.reviews[email.id]);

  const isLocalDraft = email.id.startsWith('local-');
  const suggestedReply =
    review?.suggestedReply ?? suggestion?.suggestion.result.suggestedReply ?? processed?.suggestedReply ?? '';
  const approvalLabel = review?.status ?? 'pending';

  return (
    <section className="scrollbar-thin flex min-w-0 flex-1 flex-col overflow-y-auto bg-white lg:min-w-[360px]">
      <EmailActionBar email={email} />

      <div className="px-6 py-5">
        <div className="mb-3 flex items-start justify-between gap-4">
          <h1 className="text-xl font-semibold text-slate-900">{email.subject}</h1>
          {processed && <StatusPill label={processed.processingStatus} />}
        </div>

        <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
            {email.sender.slice(-2)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-slate-800">{email.sender}</div>
            <div className="text-xs text-slate-500">to {email.recipient}</div>
          </div>
          <div className="text-xs text-slate-500">{new Date(email.received).toLocaleString()}</div>
        </div>

        <article className="whitespace-pre-wrap text-sm leading-6 text-slate-700">{email.body}</article>

        {isLocalDraft ? (
          <div className="mt-6 rounded-xl border border-blue-200 bg-blue-50/40 p-4 text-xs text-slate-600">
            This draft is stored locally in this session. No email is sent.
          </div>
        ) : (
          <>
            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between">
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Suggested reply for this problem
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${getStatusColor(approvalLabel)}`}>
                    {approvalLabel === 'pending' ? 'Needs approval' : approvalLabel}
                  </span>
                </div>
              </div>

              {suggestedReply ? (
                <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4">
                  <div className="mb-2 flex items-center gap-2 text-[11px] text-slate-500">
                    <span className="font-semibold text-slate-700">InboxPilot AI draft</span>
                    <span>→ {email.sender}</span>
                    <span className="ml-auto rounded bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">
                      Human approval required before sending
                    </span>
                  </div>
                  <div className="whitespace-pre-wrap text-sm leading-6 text-slate-700">{suggestedReply}</div>
                  <p className="mt-3 text-[11px] text-slate-500">
                    This is only a suggested reply. Review/edit it in the AI assistant panel, then approve or reject. Approval does not send an email.
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
                  No suggested reply yet. Click <span className="font-semibold">Generate</span> in the AI assistant panel to draft a response for this issue.
                </div>
              )}

              <p className="mt-2 text-[10px] text-slate-400">
                No earlier conversation messages were supplied for this email.
              </p>
            </div>

            <div className="mt-6">
              <TicketDetails
                processed={processed}
                ticketMatch={suggestion?.ticketMatch}
              />
            </div>

            {processed?.escalationReason && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                <div className="font-semibold">Why this needs a human</div>
                <div className="mt-1">{processed.escalationReason}</div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}

