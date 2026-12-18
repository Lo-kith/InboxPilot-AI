import { Router } from 'express';
import { generateSuggestion, getModelStatus, listProcessedEmails } from './ai-assistant.controller.js';

export const aiAssistantRouter = Router();

aiAssistantRouter.get('/status', getModelStatus);
aiAssistantRouter.get('/processed', listProcessedEmails);
aiAssistantRouter.post('/suggestions/:emailId', generateSuggestion);
