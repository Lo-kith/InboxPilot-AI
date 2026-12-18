import { AlertCircle } from 'lucide-react';
import { EmailList } from '../../components/EmailList';
import { useInboxStore } from '../../stores/inboxStore';
import { AiAssistantPanel } from '../ai-assistant/AiAssistantPanel';
import { EmailConversation } from '../email-details/EmailConversation';

export function InboxView() {
  const emails = useInboxStore((state) => state.emails);
  const selectedEmailId = useInboxStore((state) => state.selectedEmailId);
  const error = useInboxStore((state) => state.error);
  const selectedEmail = emails.find((email) => email.id === selectedEmailId);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {error && (
        <div className="flex items-center gap-2 border-b border-red-200 bg-red-50 px-5 py-2 text-xs text-red-700">
          <AlertCircle size={15} /> {error}
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col xl:flex-row">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col lg:flex-row">
          <EmailList />
          {selectedEmail ? (
            <EmailConversation email={selectedEmail} />
          ) : (
            <div className="flex flex-1 items-center justify-center bg-white text-sm text-slate-400">
              Select an email to view the conversation and AI suggestions.
            </div>
          )}
        </div>
        {selectedEmail && <AiAssistantPanel email={selectedEmail} />}
      </div>
    </div>
  );
}
