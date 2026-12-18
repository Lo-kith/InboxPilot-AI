import { useState } from 'react';
import { Save, X } from 'lucide-react';
import { useInboxStore } from '../../stores/inboxStore';

interface ComposeDialogProps {
  onClose: () => void;
}

export function ComposeDialog({ onClose }: ComposeDialogProps) {
  const saveLocalDraft = useInboxStore((state) => state.saveLocalDraft);
  const [to, setTo] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  function handleSave(): void {
    if (!to && !subject && !body) return;
    saveLocalDraft({
      id: `local-${Date.now()}`,
      to,
      subject,
      body,
      createdAt: new Date().toISOString(),
    });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30">
      <div className="w-[560px] rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <h2 className="text-sm font-semibold text-slate-800">New draft</h2>
          <button onClick={onClose} className="rounded p-1 text-slate-500 hover:bg-slate-100">
            <X size={18} />
          </button>
        </div>
        <div className="space-y-3 p-5 text-sm">
          <input
            value={to}
            onChange={(event) => setTo(event.target.value)}
            placeholder="To"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-blue-400"
          />
          <input
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            placeholder="Subject"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-blue-400"
          />
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={8}
            placeholder="Write your draft"
            className="w-full resize-none rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-blue-400"
          />
          <p className="text-[11px] text-slate-500">Drafts are stored locally in this session. Nothing is sent.</p>
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-3">
          <button onClick={onClose} className="rounded-full px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100">
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Save size={14} /> Save draft
          </button>
        </div>
      </div>
    </div>
  );
}
