import { create } from 'zustand';
import * as api from '../services/api';
import type {
  EmailRecord,
  InboxSummary,
  LocalDraft,
  OllamaStatus,
  ProcessedEmailResult,
  ProcessingOutput,
  ReviewRecord,
  ServiceTicket,
  SuggestionResponse,
} from '../types';

type SortOrder = 'newest' | 'oldest' | 'priority' | 'attention';

interface InboxState {
  emails: EmailRecord[];
  selectedEmailId: string | null;
  checkedEmailIds: string[];
  activeFolder: string;
  searchQuery: string;
  sortOrder: SortOrder;
  priorityFilter: string;
  statusFilter: string;
  summary: InboxSummary | null;
  tickets: ServiceTicket[];
  modelStatus: OllamaStatus | null;
  processedOutput: ProcessingOutput | null;
  processedByEmailId: Record<string, ProcessedEmailResult>;
  suggestions: Record<string, SuggestionResponse>;
  reviews: Record<string, ReviewRecord>;
  localDrafts: LocalDraft[];
  isLoading: boolean;
  error: string | null;
  actionInProgress: boolean;
  initialize: () => Promise<void>;
  refresh: () => Promise<void>;
  setSearchQuery: (query: string) => void;
  setActiveFolder: (folder: string) => void;
  setSortOrder: (order: SortOrder) => void;
  setPriorityFilter: (priority: string) => void;
  setStatusFilter: (status: string) => void;
  selectEmail: (emailId: string) => Promise<void>;
  clearSelectedEmail: () => void;
  toggleChecked: (emailId: string) => void;
  toggleStar: (emailId: string) => Promise<void>;
  toggleImportant: (emailId: string) => Promise<void>;
  moveToFolder: (emailId: string, folder: EmailRecord['folder']) => Promise<void>;
  toggleSnooze: (emailId: string) => Promise<void>;
  generateSuggestionForEmail: (emailId: string) => Promise<void>;
  setReview: (review: ReviewRecord) => void;
  saveLocalDraft: (draft: LocalDraft) => void;
}

const emptySummary: InboxSummary = {
  inbox: 0,
  unread: 0,
  starred: 0,
  snoozed: 0,
  sent: 0,
  drafts: 0,
  important: 0,
  allMail: 0,
  spam: 0,
  trash: 0,
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unexpected application error.';
}

function indexProcessedResults(output: ProcessingOutput | null): Record<string, ProcessedEmailResult> {
  const indexed: Record<string, ProcessedEmailResult> = {};
  for (const result of output?.results ?? []) {
    indexed[result.emailId] = result;
  }
  return indexed;
}

export const useInboxStore = create<InboxState>((set, get) => ({
  emails: [],
  selectedEmailId: null,
  checkedEmailIds: [],
  activeFolder: 'inbox',
  searchQuery: '',
  sortOrder: 'attention',
  priorityFilter: 'all',
  statusFilter: 'all',
  summary: emptySummary,
  tickets: [],
  modelStatus: null,
  processedOutput: null,
  processedByEmailId: {},
  suggestions: {},
  reviews: {},
  localDrafts: [],
  isLoading: false,
  error: null,
  actionInProgress: false,

  initialize: async () => {
    set({ isLoading: true, error: null });
    try {
      const [emails, summary, tickets, modelStatus, processedOutput, reviews] = await Promise.all([
        api.fetchEmails(),
        api.fetchEmailSummary(),
        api.fetchTickets(),
        api.fetchModelStatus(),
        api.fetchProcessedEmails(),
        api.fetchReviews(),
      ]);

      set({
        emails,
        summary,
        tickets,
        modelStatus,
        processedOutput,
        processedByEmailId: indexProcessedResults(processedOutput),
        reviews: Object.fromEntries(reviews.map((review) => [review.emailId, review])),
        selectedEmailId: emails[0]?.id ?? null,
        isLoading: false,
      });

      if (emails[0] && !emails[0].isRead) {
        await get().selectEmail(emails[0].id);
      }
    } catch (error) {
      set({ error: getErrorMessage(error), isLoading: false });
    }
  },

  refresh: async () => {
    const query = get().searchQuery;
    set({ isLoading: true, error: null });
    try {
      const [emails, summary, modelStatus, processedOutput] = await Promise.all([
        api.fetchEmails(query),
        api.fetchEmailSummary(),
        api.fetchModelStatus(),
        api.fetchProcessedEmails(),
      ]);
      set({
        emails,
        summary,
        modelStatus,
        processedOutput,
        processedByEmailId: indexProcessedResults(processedOutput),
        isLoading: false,
      });
    } catch (error) {
      set({ error: getErrorMessage(error), isLoading: false });
    }
  },

  setSearchQuery: (query) => {
    set({ searchQuery: query });
    void api.fetchEmails(query).then((emails) => set({ emails })).catch((error) => set({ error: getErrorMessage(error) }));
  },

  setActiveFolder: (folder) => set({ activeFolder: folder }),
  setSortOrder: (order) => set({ sortOrder: order }),
  setPriorityFilter: (priority) => set({ priorityFilter: priority }),
  setStatusFilter: (status) => set({ statusFilter: status }),

  selectEmail: async (emailId) => {
    const email = get().emails.find((item) => item.id === emailId);
    set({ selectedEmailId: emailId });

    if (email && !email.isRead) {
      try {
        const updatedEmail = await api.patchEmail(emailId, { isRead: true });
        set((state) => ({
          emails: state.emails.map((item) => (item.id === emailId ? updatedEmail : item)),
        }));
      } catch (error) {
        set({ error: getErrorMessage(error) });
      }
    }
  },

  clearSelectedEmail: () => set({ selectedEmailId: null }),

  toggleChecked: (emailId) => {
    set((state) => ({
      checkedEmailIds: state.checkedEmailIds.includes(emailId)
        ? state.checkedEmailIds.filter((id) => id !== emailId)
        : [...state.checkedEmailIds, emailId],
    }));
  },

  toggleStar: async (emailId) => {
    const email = get().emails.find((item) => item.id === emailId);
    if (!email) return;
    try {
      const updatedEmail = await api.patchEmail(emailId, { isStarred: !email.isStarred });
      set((state) => ({
        emails: state.emails.map((item) => (item.id === emailId ? updatedEmail : item)),
      }));
    } catch (error) {
      set({ error: getErrorMessage(error) });
    }
  },

  toggleImportant: async (emailId) => {
    const email = get().emails.find((item) => item.id === emailId);
    if (!email) return;
    try {
      const updatedEmail = await api.patchEmail(emailId, { isImportant: !email.isImportant });
      set((state) => ({
        emails: state.emails.map((item) => (item.id === emailId ? updatedEmail : item)),
      }));
    } catch (error) {
      set({ error: getErrorMessage(error) });
    }
  },

  moveToFolder: async (emailId, folder) => {
    try {
      const updatedEmail = await api.patchEmail(emailId, { folder });
      set((state) => ({
        emails: state.emails.map((item) => (item.id === emailId ? updatedEmail : item)),
        selectedEmailId: state.selectedEmailId === emailId ? null : state.selectedEmailId,
      }));
    } catch (error) {
      set({ error: getErrorMessage(error) });
    }
  },

  toggleSnooze: async (emailId) => {
    const email = get().emails.find((item) => item.id === emailId);
    if (!email) return;
    try {
      const updatedEmail = await api.patchEmail(emailId, { isSnoozed: !email.isSnoozed });
      set((state) => ({
        emails: state.emails.map((item) => (item.id === emailId ? updatedEmail : item)),
      }));
    } catch (error) {
      set({ error: getErrorMessage(error) });
    }
  },

  generateSuggestionForEmail: async (emailId) => {
    set({ actionInProgress: true, error: null });
    try {
      const suggestion = await api.generateSuggestion(emailId);
      set((state) => ({
        suggestions: { ...state.suggestions, [emailId]: suggestion },
        actionInProgress: false,
      }));
    } catch (error) {
      set({ error: getErrorMessage(error), actionInProgress: false });
    }
  },

  setReview: (review) => {
    set((state) => ({ reviews: { ...state.reviews, [review.emailId]: review } }));
  },

  saveLocalDraft: (draft) => {
    set((state) => ({
      localDrafts: [...state.localDrafts, draft],
      summary: state.summary ? { ...state.summary, drafts: state.localDrafts.length + 1 } : state.summary,
    }));
  },
}));

type VisibleEmailState = Pick<
  InboxState,
  'emails' | 'activeFolder' | 'sortOrder' | 'priorityFilter' | 'statusFilter' | 'processedByEmailId' | 'localDrafts'
>;

export function selectVisibleEmails(state: VisibleEmailState): EmailRecord[] {
  let emails = [...state.emails];

  switch (state.activeFolder) {
    case 'starred':
      emails = emails.filter((email) => email.isStarred);
      break;
    case 'snoozed':
      emails = emails.filter((email) => email.isSnoozed);
      break;
    case 'sent':
      emails = emails.filter((email) => email.folder === 'sent');
      break;
    case 'drafts':
      emails = state.localDrafts.map((draft) => ({
        id: draft.id,
        received: new Date().toISOString(),
        subject: draft.subject || '(no subject)',
        body: draft.body,
        sender: 'You (local draft)',
        recipient: draft.to,
        preview: draft.body.slice(0, 120),
        isRead: true,
        isStarred: false,
        isImportant: false,
        folder: 'inbox' as const,
        isSnoozed: false,
      }));
      break;
    case 'important':
      emails = emails.filter((email) => email.isImportant);
      break;
    case 'allMail':
      break;
    case 'spam':
      emails = emails.filter((email) => email.folder === 'spam');
      break;
    case 'trash':
      emails = emails.filter((email) => email.folder === 'trash');
      break;
    default:
      emails = emails.filter((email) => email.folder === 'inbox' && !email.isSnoozed);
  }

  if (state.priorityFilter !== 'all') {
    emails = emails.filter(
      (email) => state.processedByEmailId[email.id]?.priority === state.priorityFilter
    );
  }

  if (state.statusFilter !== 'all') {
    emails = emails.filter(
      (email) => state.processedByEmailId[email.id]?.processingStatus === state.statusFilter
    );
  }

  const statusOrder: Record<string, number> = {
    ESCALATED: 0,
    HUMAN_REVIEW: 1,
    NEEDS_INFORMATION: 2,
    DRAFT_READY: 3,
  };
  const priorityOrder: Record<string, number> = { critical: 0, high: 1, normal: 2, low: 3 };

  emails.sort((left, right) => {
    if (state.sortOrder === 'newest') {
      return new Date(right.received).getTime() - new Date(left.received).getTime();
    }
    if (state.sortOrder === 'oldest') {
      return new Date(left.received).getTime() - new Date(right.received).getTime();
    }
    if (state.sortOrder === 'priority') {
      return (
        (priorityOrder[state.processedByEmailId[left.id]?.priority ?? 'normal'] ?? 2) -
        (priorityOrder[state.processedByEmailId[right.id]?.priority ?? 'normal'] ?? 2)
      );
    }
    return (
      (statusOrder[state.processedByEmailId[left.id]?.processingStatus ?? 'DRAFT_READY'] ?? 3) -
        (statusOrder[state.processedByEmailId[right.id]?.processingStatus ?? 'DRAFT_READY'] ?? 3) ||
      (priorityOrder[state.processedByEmailId[left.id]?.priority ?? 'normal'] ?? 2) -
        (priorityOrder[state.processedByEmailId[right.id]?.priority ?? 'normal'] ?? 2)
    );
  });

  return emails;
}
