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
  deleteLocalDraft: (draftId: string) => void;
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

function readLocalDrafts(): LocalDraft[] {
  try {
    const stored = window.localStorage.getItem('inboxpilot-local-drafts');
    if (!stored) return [];
    const parsed = JSON.parse(stored) as LocalDraft[];
    return parsed.map((draft) => ({
      ...draft,
      createdAt: draft.createdAt ?? new Date(0).toISOString(),
    }));
  } catch {
    return [];
  }
}

function persistLocalDrafts(drafts: LocalDraft[]): void {
  window.localStorage.setItem('inboxpilot-local-drafts', JSON.stringify(drafts));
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
  localDrafts: readLocalDrafts(),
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
        localDrafts: readLocalDrafts(),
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
      const [emails, summary, modelStatus, processedOutput, reviews] = await Promise.all([
        api.fetchEmails(query),
        api.fetchEmailSummary(),
        api.fetchModelStatus(),
        api.fetchProcessedEmails(),
        api.fetchReviews(),
      ]);
      set({
        emails,
        summary,
        modelStatus,
        processedOutput,
        processedByEmailId: indexProcessedResults(processedOutput),
        reviews: Object.fromEntries(reviews.map((review) => [review.emailId, review])),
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

  setActiveFolder: (folder) => set({ activeFolder: folder, selectedEmailId: null }),
  setSortOrder: (order) => set({ sortOrder: order }),
  setPriorityFilter: (priority) => set({ priorityFilter: priority }),
  setStatusFilter: (status) => set({ statusFilter: status }),

  selectEmail: async (emailId) => {
    const email = get().emails.find((item) => item.id === emailId);
    set({ selectedEmailId: emailId });

    if (get().localDrafts.some((draft) => draft.id === emailId)) {
      return;
    }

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
    set((state) => {
      const normalizedDraft: LocalDraft = {
        ...draft,
        createdAt: draft.createdAt ?? new Date().toISOString(),
      };
      const localDrafts = [...state.localDrafts, normalizedDraft];
      persistLocalDrafts(localDrafts);
      return {
        localDrafts,
        activeFolder: 'drafts',
        selectedEmailId: null,
      };
    });
  },

  deleteLocalDraft: (draftId) => {
    set((state) => {
      const localDrafts = state.localDrafts.filter((draft) => draft.id !== draftId);
      persistLocalDrafts(localDrafts);
      return {
        localDrafts,
        selectedEmailId: state.selectedEmailId === draftId ? null : state.selectedEmailId,
      };
    });
  },
}));

export function localDraftToEmailRecord(draft: LocalDraft): EmailRecord {
  const trimmedBody = draft.body.trim();
  return {
    id: draft.id,
    received: draft.createdAt ?? new Date(0).toISOString(),
    subject: draft.subject || '(no subject)',
    body: draft.body,
    sender: 'You (local draft)',
    recipient: draft.to || 'No recipient',
    preview: trimmedBody ? trimmedBody.slice(0, 120) : '(empty draft)',
    isRead: true,
    isStarred: false,
    isImportant: false,
    folder: 'inbox',
    isSnoozed: false,
  };
}

type DraftSourceState = Pick<
  InboxState,
  'emails' | 'localDrafts' | 'processedByEmailId' | 'reviews'
>;

export function isEmailDraft(
  email: EmailRecord,
  processedByEmailId: InboxState['processedByEmailId'],
  reviews: InboxState['reviews']
): boolean {
  if (email.folder === 'spam' || email.folder === 'trash') {
    return false;
  }
  const reviewStatus = reviews[email.id]?.status;
  if (reviewStatus === 'approved' || reviewStatus === 'edited') {
    return true;
  }
  return (
    processedByEmailId[email.id]?.processingStatus === 'DRAFT_READY' &&
    reviewStatus !== 'rejected'
  );
}

export function selectDraftEmails(state: DraftSourceState): EmailRecord[] {
  const localRecords = state.localDrafts.map(localDraftToEmailRecord);
  const replyDraftEmails = state.emails.filter((email) =>
    isEmailDraft(email, state.processedByEmailId, state.reviews)
  );
  return [...localRecords, ...replyDraftEmails];
}

export function selectSelectedEmail(
  state: Pick<InboxState, 'emails' | 'localDrafts' | 'selectedEmailId'>
): EmailRecord | undefined {
  if (!state.selectedEmailId) return undefined;
  const email = state.emails.find((item) => item.id === state.selectedEmailId);
  if (email) return email;
  const localDraft = state.localDrafts.find((draft) => draft.id === state.selectedEmailId);
  return localDraft ? localDraftToEmailRecord(localDraft) : undefined;
}

export function selectFolderCounts(state: DraftSourceState): Record<string, number> {
  return {
    inbox: state.emails.filter(
      (email) => email.folder === 'inbox' && !email.isSnoozed && !email.isRead
    ).length,
    starred: state.emails.filter((email) => email.isStarred).length,
    snoozed: state.emails.filter((email) => email.isSnoozed).length,
    sent: state.emails.filter((email) => email.folder === 'sent').length,
    drafts: selectDraftEmails(state).length,
    important: state.emails.filter((email) => email.isImportant).length,
    spam: state.emails.filter((email) => email.folder === 'spam').length,
    trash: state.emails.filter((email) => email.folder === 'trash').length,
  };
}

type VisibleEmailState = Pick<
  InboxState,
  'emails' | 'activeFolder' | 'sortOrder' | 'priorityFilter' | 'statusFilter' | 'processedByEmailId' | 'localDrafts' | 'reviews'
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
      emails = selectDraftEmails(state);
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
