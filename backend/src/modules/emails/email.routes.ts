import { Router } from 'express';
import { getEmail, getInboxSummary, listEmails, patchEmail } from './email.controller.js';

export const emailRouter = Router();

emailRouter.get('/', listEmails);
emailRouter.get('/summary', getInboxSummary);
emailRouter.get('/:emailId', getEmail);
emailRouter.patch('/:emailId', patchEmail);
