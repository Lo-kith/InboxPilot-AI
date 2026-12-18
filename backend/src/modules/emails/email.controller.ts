import type { Request, Response } from 'express';
import { getProcessedOutput } from '../ai-assistant/processing.store.js';
import { getAllReviewRecords } from '../review/review.service.js';
import {
  getAllEmails,
  getEmailById,
  searchEmails,
  updateFolder,
  updateImportantState,
  updateReadState,
  updateStarState,
  updateSnoozeState,
} from './email.service.js';

export async function listEmails(request: Request, response: Response): Promise<void> {
  const query = typeof request.query.query === 'string' ? request.query.query : '';
  response.json({ emails: await searchEmails(query) });
}

export async function getEmail(request: Request, response: Response): Promise<void> {
  const email = await getEmailById(request.params.emailId);
  if (!email) {
    response.status(404).json({ error: 'Email not found' });
    return;
  }
  response.json({ email });
}

export async function patchEmail(request: Request, response: Response): Promise<void> {
  const { isRead, isStarred, isImportant, folder, isSnoozed } = request.body ?? {};
  let updatedEmail;

  if (typeof isRead === 'boolean') updatedEmail = await updateReadState(request.params.emailId, isRead);
  if (typeof isStarred === 'boolean') updatedEmail = await updateStarState(request.params.emailId, isStarred);
  if (typeof isImportant === 'boolean') updatedEmail = await updateImportantState(request.params.emailId, isImportant);
  if (typeof folder === 'string') updatedEmail = await updateFolder(request.params.emailId, folder as 'inbox' | 'spam' | 'trash' | 'sent');
  if (typeof isSnoozed === 'boolean') updatedEmail = await updateSnoozeState(request.params.emailId, isSnoozed);

  if (!updatedEmail) {
    response.status(404).json({ error: 'Email not found' });
    return;
  }
  response.json({ email: updatedEmail });
}

export async function getInboxSummary(_request: Request, response: Response): Promise<void> {
  const [emails, processedOutput] = await Promise.all([getAllEmails(), getProcessedOutput()]);
  const processedStatusById = new Map(
    processedOutput.results.map((result) => [result.emailId, result.processingStatus])
  );
  const reviewStatusById = new Map(
    getAllReviewRecords().map((review) => [review.emailId, review.status])
  );
  const countBy = (predicate: (email: (typeof emails)[number]) => boolean) =>
    emails.filter(predicate).length;

  response.json({
    summary: {
      inbox: emails.filter((email) => email.folder === 'inbox' && !email.isSnoozed).length,
      unread: countBy((email) => email.folder === 'inbox' && !email.isSnoozed && !email.isRead),
      starred: countBy((email) => email.isStarred),
      snoozed: countBy((email) => email.isSnoozed),
      sent: countBy((email) => email.folder === 'sent'),
      drafts: countBy((email) => {
        if (email.folder === 'spam' || email.folder === 'trash') return false;
        const reviewStatus = reviewStatusById.get(email.id);
        if (reviewStatus === 'approved' || reviewStatus === 'edited') return true;
        return processedStatusById.get(email.id) === 'DRAFT_READY' && reviewStatus !== 'rejected';
      }),
      important: countBy((email) => email.isImportant),
      allMail: emails.length,
      spam: countBy((email) => email.folder === 'spam'),
      trash: countBy((email) => email.folder === 'trash'),
    },
  });
}
