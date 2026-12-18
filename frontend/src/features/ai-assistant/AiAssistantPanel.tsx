import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clipboard,
  Pencil,
  RefreshCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { StatusPill } from '../../components/StatusPill';
import * as api from '../../services/api';
import { useInboxStore } from '../../stores/inboxStore';
import type { EmailRecord } from '../../types';
import { formatConfidence, getStatusColor } from '../../utils/format';

interface AiAssistantPanelProps {
  email: EmailRecord;
}

export function AiAssistantPanel({ email }: AiAssistantPanelProps) {
  const processed = useInboxStore((state) => state.processedByEmailId[email.id]);
  const suggestion = useInboxStore((state) => state.suggestions[email.id]);
  const review = useInboxStore((state) => state.reviews[email.id]);
  const modelStatus = useInboxStore((state) => state.modelStatus);
  const isProcessing = useInboxStore((state) => state.actionInProgress);
  const generateSuggestionForEmail = useInboxStore((state) => state.generateSuggestionForEmail);
  const setReview = useInboxStore((state) => state.setReview);

  const modelReply = suggestion?.suggestion.result.suggestedReply ?? processed?.suggestedReply ?? '';
  const [editedReply, setEditedReply] = useState(modelReply);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setEditedReply(modelReply);
    setNotice(null);
  }, [email.id, modelReply]);

  const intent = suggestion?.suggestion.result.intent ?? processed?.intent ?? 'Not classified';
  const reasoning =
    suggestion?.suggestion.result.reasoningSummary ??
    processed?.aiReasoningSummary ??
    'No reasoning available yet.';
  const confidence =
    suggestion?.suggestion.result.confidence ?? processed?.confidence ?? 0;
  const generationSource =
    suggestion?.suggestion.generationSource ?? processed?.generationSource ?? null;
  const generationError = suggestion?.suggestion.errorMessage ?? processed?.generationError ?? null;
  const escalationReason =
    suggestion?.suggestion.result.escalationReason ?? processed?.escalationReason ?? null;
  const requiresHumanReview =
    suggestion?.suggestion.result.requiresHumanReview ?? processed?.humanReviewRequired ?? false;

  async function handleApprove(): Promise<void> {
    if (!editedReply.trim()) return;
    try {
      const updatedReview = await api.approveDraft(email.id, editedReply);
      setReview(updatedReview);
      setNotice('Draft approved in the review workflow. No email was sent.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Approval failed.');
    }
  }

  async function handleReject(): Promise<void> {
    try {
      const updatedReview = await api.rejectSuggestion(email.id, 'Rejected by support agent.');
      setReview(updatedReview);
      setNotice('Suggestion rejected. No email was sent.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Rejection failed.');
    }
  }

  async function handleHumanReview(): Promise<void> {
    try {
      const updatedReview = await api.markForHumanReview(email.id, 'Marked by support agent.');
      setReview(updatedReview);
      setNotice('Marked for human review. No email was sent.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not mark for human review.');
    }
  }

  async function handleCopy(): Promise<void> {
    await navigator.clipboard.writeText(editedReply);
    setNotice('Suggested reply copied to clipboard.');
  }

  const modelReady = Boolean(modelStatus?.isAvailable && modelStatus?.isModelAvailable);

  return (
    <aside className="scrollbar-thin flex w-full shrink-0 flex-col overflow-y-auto border-t border-slate-200 bg-[#fbfcfe] max-h-[45vh] xl:max-h-none xl:w-[400px] xl:border-l xl:border-t-0">
      <div className="flex h-12 items-center gap-2 border-b border-slate-200 bg-white px-4">
        <Sparkles size={17} className="text-violet-600" />
        <h2 className="text-sm font-semibold text-slate-800">AI assistant</h2>
        <div className="ml-auto flex items-center gap-1.5 text-[11px]">
          <span className={`h-2 w-2 rounded-full ${modelReady ? 'bg-emerald-500' : modelStatus ? 'bg-red-500' : 'bg-slate-400'}`} />
          <span className="text-slate-600">
            {modelStatus
              ? modelReady
                ? `${modelStatus.model} ready`
                : `Ollama ${modelStatus.isAvailable ? 'model missing' : 'offline'}`
              : 'Checking model...'}
          </span>
        </div>
      </div>

      <div className="space-y-4 p-4">
        <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-700">Processing status</span>
            {processed && <StatusPill label={processed.processingStatus} />}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-slate-600">
            <div>
              <div className="text-[10px] uppercase text-slate-400">Intent</div>
              <div className="font-semibold capitalize">{intent.replaceAll('_', ' ')}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-slate-400">Priority</div>
              <div className={`font-semibold ${processed ? getStatusColor(processed.priority) : ''}`}>
                {processed?.priority ?? 'Unknown'}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-slate-400">Matched ticket</div>
              <div className="font-semibold">{processed?.matchedTicketId ?? 'None'}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-slate-400">Ticket status</div>
              <div className="font-semibold capitalize">
                {processed?.ticketStatus?.replaceAll('_', ' ') ?? 'Unknown'}
              </div>
            </div>
          </div>
          <div className="mt-3">
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>Confidence</span>
              <span>{formatConfidence(confidence)}</span>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-slate-100">
              <div
                className="h-1.5 rounded-full bg-blue-500"
                style={{ width: `${Math.round(confidence * 100)}%` }}
              />
            </div>
          </div>
          <div className="mt-2 text-[10px] text-slate-400">
            Source: {generationSource === 'qwen' ? `Qwen (${processed?.model ?? 'configured model'})` : generationSource === 'safe_fallback' ? 'Safe fallback' : 'Not generated yet'}
          </div>
        </div>

        {(requiresHumanReview || escalationReason) && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle size={15} />
              Human review required
            </div>
            <p className="mt-1 leading-5">{escalationReason ?? 'This case was flagged by the AI or escalation rules.'}</p>
          </div>
        )}

        {generationError && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
            <div className="font-semibold">Generation problem</div>
            <div className="mt-1">{generationError}</div>
            <div className="mt-1 text-red-700">A safe fallback draft is shown instead.</div>
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">Suggested reply</span>
            <span className="flex items-center gap-1 text-[10px] text-slate-400">
              <Pencil size={11} /> editable
            </span>
          </div>
          <textarea
            value={editedReply}
            onChange={(event) => setEditedReply(event.target.value)}
            rows={10}
            className="scrollbar-thin w-full resize-y rounded-lg border border-slate-200 bg-white p-3 text-xs leading-5 text-slate-700 outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400"
            placeholder="Generate or edit a suggested reply before approval."
          />
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              onClick={() => void generateSuggestionForEmail(email.id)}
              disabled={isProcessing}
              className="flex items-center gap-1.5 rounded-full bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {suggestion ? <RefreshCcw size={13} /> : <Sparkles size={13} />}
              {suggestion ? 'Regenerate' : 'Generate'}
            </button>
            <button
              onClick={() => void handleCopy()}
              disabled={!editedReply}
              className="flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              <Clipboard size={13} /> Copy
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs">
          <div className="font-semibold text-slate-700">Why this reply</div>
          <p className="mt-1 leading-5 text-slate-600">{reasoning}</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="mb-2 text-xs font-semibold text-slate-700">Review actions</div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => void handleApprove()}
              disabled={!editedReply || review?.status === 'approved'}
              className="flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              <Check size={13} /> Approve draft
            </button>
            <button
              onClick={() => void handleReject()}
              className="flex items-center gap-1.5 rounded-full border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
            >
              <XCircle size={13} /> Reject
            </button>
            <button
              onClick={() => void handleHumanReview()}
              className="flex items-center gap-1.5 rounded-full border border-amber-200 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-50"
            >
              <AlertTriangle size={13} /> Human review
            </button>
          </div>

          {review && (
            <div className={`mt-3 rounded-lg px-2 py-2 text-[11px] ${getStatusColor(review.status)}`}>
              Review state: <strong className="uppercase">{review.status}</strong>
              {review.reviewedAt ? ` · ${new Date(review.reviewedAt).toLocaleString()}` : ''}
            </div>
          )}

          {notice && (
            <div className="mt-3 flex items-start gap-2 rounded-lg bg-slate-50 p-2 text-[11px] text-slate-700">
              <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-600" />
              <span>{notice}</span>
            </div>
          )}

          <p className="mt-3 text-[10px] leading-4 text-slate-400">
            Approval records a decision in this application only. No email is sent by this system.
          </p>
        </div>
      </div>
    </aside>
  );
}
