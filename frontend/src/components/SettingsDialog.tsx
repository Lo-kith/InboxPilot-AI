import { X } from 'lucide-react';
import { useInboxStore } from '../stores/inboxStore';

interface SettingsDialogProps {
  onClose: () => void;
}

export function SettingsDialog({ onClose }: SettingsDialogProps) {
  const modelStatus = useInboxStore((state) => state.modelStatus);
  const processedOutput = useInboxStore((state) => state.processedOutput);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30">
      <div className="w-[480px] rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <h2 className="text-sm font-semibold text-slate-800">Settings</h2>
          <button onClick={onClose} className="rounded p-1 text-slate-500 hover:bg-slate-100">
            <X size={18} />
          </button>
        </div>
        <div className="space-y-3 p-5 text-xs text-slate-600">
          <div className="rounded-lg bg-slate-50 p-3">
            <div className="font-semibold text-slate-800">AI model</div>
            <div className="mt-1">Configured: {modelStatus?.model ?? 'Loading...'}</div>
            <div className="mt-1">
              Ollama:{' '}
              {modelStatus
                ? modelStatus.isAvailable
                  ? 'Connected'
                  : 'Unavailable'
                : 'Checking...'}
            </div>
            <div className="mt-1">{modelStatus?.message ?? ''}</div>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <div className="font-semibold text-slate-800">Batch processing</div>
            <div className="mt-1">Emails processed: {processedOutput?.totalEmails ?? 0}</div>
            <div className="mt-1">
              Generated at:{' '}
              {processedOutput ? new Date(processedOutput.generatedAt).toLocaleString() : 'Not generated'}
            </div>
          </div>
          <p className="text-[11px] text-slate-500">
            Model configuration is read from backend environment variables. The frontend never talks to Ollama directly.
          </p>
        </div>
      </div>
    </div>
  );
}
