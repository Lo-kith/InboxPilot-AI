import { useState } from 'react';
import { SettingsDialog } from '../components/SettingsDialog';
import { Sidebar } from '../components/Sidebar';
import { TopBar } from '../components/TopBar';
import { ComposeDialog } from '../features/email-actions/ComposeDialog';
import { InboxView } from '../features/inbox/InboxView';

export function MailLayout() {
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  return (
    <div className="flex h-screen flex-col bg-inbox-surface">
      <TopBar onOpenSettings={() => setIsSettingsOpen(true)} />
      <div className="flex min-h-0 flex-1">
        <Sidebar onCompose={() => setIsComposeOpen(true)} />
        <InboxView />
      </div>
      {isComposeOpen && <ComposeDialog onClose={() => setIsComposeOpen(false)} />}
      {isSettingsOpen && <SettingsDialog onClose={() => setIsSettingsOpen(false)} />}
    </div>
  );
}
