import axios from 'axios';
import type {
  EmailRecord,
  InboxSummary,
  OllamaStatus,
  ProcessingOutput,
  ReviewRecord,
  ServiceTicket,
  SuggestionResponse,
} from '../types';

const apiClient = axios.create({
  baseURL: '/api',
  timeout: 200_000,
});

export function getApiErrorMessage(error: unknown, fallbackMessage: string): string {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 404) {
      return fallbackMessage;
    }
    const responseMessage = (error.response?.data as { message?: string; error?: string } | undefined)?.message;
    return responseMessage ?? fallbackMessage;
  }
  return error instanceof Error ? error.message : fallbackMessage;
}

export async function fetchEmails(query = ''): Promise<EmailRecord[]> {
  const response = await apiClient.get<{ emails: EmailRecord[] }>('/emails', {
    params: query ? { query } : undefined,
  });
  return response.data.emails;
}

export async function fetchEmailSummary(): Promise<InboxSummary> {
  const response = await apiClient.get<{ summary: InboxSummary }>('/emails/summary');
  return response.data.summary;
}

export async function patchEmail(
  emailId: string,
  updates: Partial<Pick<EmailRecord, 'isRead' | 'isStarred' | 'isImportant' | 'folder' | 'isSnoozed'>>
): Promise<EmailRecord> {
  const response = await apiClient.patch<{ email: EmailRecord }>(`/emails/${emailId}`, updates);
  return response.data.email;
}

export async function fetchTickets(): Promise<ServiceTicket[]> {
  const response = await apiClient.get<{ tickets: ServiceTicket[] }>('/tickets');
  return response.data.tickets;
}

export async function fetchModelStatus(): Promise<OllamaStatus> {
  const response = await apiClient.get<OllamaStatus>('/ai/status');
  return response.data;
}

export async function fetchProcessedEmails(): Promise<ProcessingOutput> {
  const response = await apiClient.get<ProcessingOutput>('/ai/processed');
  return response.data;
}

export async function generateSuggestion(
  emailId: string,
  approvedBusinessContext?: string
): Promise<SuggestionResponse> {
  const response = await apiClient.post<SuggestionResponse>(`/ai/suggestions/${emailId}`, {
    approvedBusinessContext: approvedBusinessContext ?? null,
  });
  return response.data;
}

export async function fetchReviews(): Promise<ReviewRecord[]> {
  const response = await apiClient.get<{ reviews: ReviewRecord[] }>('/reviews');
  return response.data.reviews;
}

export async function approveDraft(emailId: string, suggestedReply: string): Promise<ReviewRecord> {
  const response = await apiClient.post<{ review: ReviewRecord }>(`/reviews/${emailId}/approve`, {
    suggestedReply,
  });
  return response.data.review;
}

export async function rejectSuggestion(emailId: string, reviewerNote?: string): Promise<ReviewRecord> {
  const response = await apiClient.post<{ review: ReviewRecord }>(`/reviews/${emailId}/reject`, {
    reviewerNote: reviewerNote ?? null,
  });
  return response.data.review;
}

export async function markForHumanReview(emailId: string, reviewerNote?: string): Promise<ReviewRecord> {
  const response = await apiClient.post<{ review: ReviewRecord }>(`/reviews/${emailId}/human-review`, {
    reviewerNote: reviewerNote ?? null,
  });
  return response.data.review;
}
