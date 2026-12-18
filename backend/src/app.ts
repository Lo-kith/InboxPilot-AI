import cors from 'cors';
import express from 'express';
import { aiAssistantRouter } from './modules/ai-assistant/ai-assistant.routes.js';
import { emailRouter } from './modules/emails/email.routes.js';
import { reviewRouter } from './modules/review/review.routes.js';
import { ticketRouter } from './modules/tickets/ticket.routes.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_request, response) => {
    response.json({ status: 'ok', service: 'inboxpilot-ai-backend' });
  });

  app.use('/api/emails', emailRouter);
  app.use('/api/tickets', ticketRouter);
  app.use('/api/ai', aiAssistantRouter);
  app.use('/api/reviews', reviewRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
