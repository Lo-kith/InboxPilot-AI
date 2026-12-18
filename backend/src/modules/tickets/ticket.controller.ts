import type { Request, Response } from 'express';
import { getAllTickets, getTicketById } from './ticket.service.js';

export async function listTickets(_request: Request, response: Response): Promise<void> {
  response.json({ tickets: await getAllTickets() });
}

export async function getTicket(request: Request, response: Response): Promise<void> {
  const ticket = await getTicketById(request.params.ticketId);
  if (!ticket) {
    response.status(404).json({ error: 'Ticket not found' });
    return;
  }
  response.json({ ticket });
}
