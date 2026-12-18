import type { ProcessedEmailResult, TicketMatch } from '../../types';

interface TicketDetailsProps {
  processed: ProcessedEmailResult | undefined;
  ticketMatch: TicketMatch | undefined;
}

export function TicketDetails({ processed, ticketMatch }: TicketDetailsProps) {
  const ticket = ticketMatch?.matchedTicket;

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">Service ticket</h3>
        <span className="text-[11px] text-slate-500">
          {ticket ? `${Math.round((processed?.ticketMatchConfidence ?? ticketMatch?.confidence ?? 0) * 100)}% match` : 'No verified match'}
        </span>
      </div>

      {ticket ? (
        <dl className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <dt className="text-slate-500">Ticket ID</dt>
            <dd className="font-semibold text-slate-800">{ticket.ticket}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Status</dt>
            <dd className="font-semibold text-slate-800 capitalize">{ticket.status.replaceAll('_', ' ')}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Product</dt>
            <dd className="text-slate-800">{ticket.product}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Visit</dt>
            <dd className="text-slate-800">
              {ticket.visit_date ?? 'Not scheduled'}
              {ticket.slot ? ` · ${ticket.slot}` : ''}
            </dd>
          </div>
        </dl>
      ) : (
        <p className="text-xs text-slate-600">
          {ticketMatch?.matchReason ?? 'No ticket information available for this email.'}
        </p>
      )}

      {processed?.ticketMatchReason && (
        <p className="mt-3 border-t border-slate-200 pt-2 text-[11px] text-slate-500">
          {processed.ticketMatchReason}
        </p>
      )}
    </div>
  );
}
