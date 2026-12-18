import { useEffect } from 'react';
import { MailLayout } from './layouts/MailLayout';
import { useInboxStore } from './stores/inboxStore';

export default function App() {
  const initialize = useInboxStore((state) => state.initialize);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  return <MailLayout />;
}
