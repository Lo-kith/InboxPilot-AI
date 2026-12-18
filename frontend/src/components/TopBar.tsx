import { RefreshCw, Search, Settings, UserRound } from 'lucide-react';
import { useInboxStore } from '../stores/inboxStore';

interface TopBarProps {
  onOpenSettings: () => void;
}

export function TopBar({ onOpenSettings }: TopBarProps) {
  const searchQuery = useInboxStore((state) => state.searchQuery);
  const setSearchQuery = useInboxStore((state) => state.setSearchQuery);
  const refresh = useInboxStore((state) => state.refresh);
  const isLoading = useInboxStore((state) => state.isLoading);
  const modelStatus = useInboxStore((state) => state.modelStatus);

  return (
    <header className="flex h-16 items-center gap-4 border-b border-slate-200 bg-white px-5">
      <div className="flex w-64 items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white font-bold">
          IP
        </div>
        <div>
          <div className="text-sm font-semibold text-slate-800">InboxPilot AI</div>
          <div className="text-[11px] text-slate-500">Support copilot · drafts only</div>
        </div>
      </div>

      <label className="flex h-10 max-w-2xl flex-1 items-center gap-3 rounded-full bg-slate-100 px-4 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-500">
        <Search size={17} className="text-slate-500" />
        <input
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder="Search emails, subjects, ticket IDs"
          className="w-full bg-transparent text-sm outline-none"
        />
      </label>

      <div className="ml-auto flex items-center gap-2">
        <div className="mr-2 text-right">
          <div className="text-[11px] font-semibold text-slate-700">
            {modelStatus ? (modelStatus.isModelAvailable ? modelStatus.model : 'Model unavailable') : 'Checking model...'}
          </div>
          <div className="text-[10px] text-slate-500">
            {modelStatus?.isAvailable ? 'Ollama connected' : modelStatus ? 'Ollama offline' : 'verifying Ollama'}
          </div>
        </div>
        <button
          onClick={() => void refresh()}
          title="Refresh"
          className="rounded-full p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-50"
          disabled={isLoading}
        >
          <RefreshCw size={19} className={isLoading ? 'animate-spin' : ''} />
        </button>
        <button onClick={onOpenSettings} title="Settings" className="rounded-full p-2 text-slate-600 hover:bg-slate-100">
          <Settings size={19} />
        </button>
        <button title="User profile" className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500 text-white">
          <UserRound size={17} />
        </button>
      </div>
    </header>
  );
}
