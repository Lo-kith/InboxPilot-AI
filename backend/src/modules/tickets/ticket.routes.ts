import { Router } from 'express';
import { getTicket, listTickets } from './ticket.controller.js';

export const ticketRouter = Router();

ticketRouter.get('/', listTickets);
ticketRouter.get('/:ticketId', getTicket);
