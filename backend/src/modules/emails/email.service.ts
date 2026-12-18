import { loadClientDataset, mapDatasetToEmails } from './email.loader.js';
import type { EmailRecord } from './email.types.js';

let cachedEmails: EmailRecord[] | null = null;

export async function getAllEmails(): Promise<EmailRecord[]> {
  if (!cachedEmails) {
    const dataset = await loadClientDataset();
    cachedEmails = mapDatasetToEmails(dataset);
  }
  return cachedEmails;
}

export async function getEmailById(emailId: string): Promise<EmailRecord | undefined> {
  const emails = await getAllEmails();
  return emails.find((email) => email.id === emailId);
}

export async function searchEmails(query: string): Promise<EmailRecord[]> {
  const normalizedQuery = query.trim().toLowerCase();
  const emails = await getAllEmails();

  if (normalizedQuery.length === 0) {
    return emails;
  }

  return emails.filter((email) =>
    [email.sender, email.subject, email.body, email.preview].some((field) =>
      field.toLowerCase().includes(normalizedQuery)
    )
  );
}

export async function updateReadState(emailId: string, isRead: boolean): Promise<EmailRecord | undefined> {
  const email = await getEmailById(emailId);
  if (!email) return undefined;
  email.isRead = isRead;
  return email;
}

export async function updateStarState(emailId: string, isStarred: boolean): Promise<EmailRecord | undefined> {
  const email = await getEmailById(emailId);
  if (!email) return undefined;
  email.isStarred = isStarred;
  return email;
}

export async function updateImportantState(
  emailId: string,
  isImportant: boolean
): Promise<EmailRecord | undefined> {
  const email = await getEmailById(emailId);
  if (!email) return undefined;
  email.isImportant = isImportant;
  return email;
}

export async function updateFolder(emailId: string, folder: EmailRecord['folder']): Promise<EmailRecord | undefined> {
  const email = await getEmailById(emailId);
  if (!email) return undefined;
  email.folder = folder;
  return email;
}

export async function updateSnoozeState(emailId: string, isSnoozed: boolean): Promise<EmailRecord | undefined> {
  const email = await getEmailById(emailId);
  if (!email) return undefined;
  email.isSnoozed = isSnoozed;
  return email;
}

export function resetEmailCacheForTests(): void {
  cachedEmails = null;
}
