import { z } from 'zod';

export const clientDatasetSchema = z.object({
  about: z.string(),
  client_brief: z.object({
    from: z.string(),
    received: z.string(),
    message: z.string(),
  }),
  inbox: z.array(
    z.object({
      id: z.string().min(1),
      received: z.iso.datetime({ offset: true }),
      subject: z.string(),
      body: z.string(),
    })
  ),
  open_tickets_export: z.object({
    exported_at: z.iso.datetime({ offset: true }),
    note: z.string(),
    tickets: z.array(
      z.object({
        ticket: z.string().min(1),
        product: z.string(),
        status: z.string(),
        visit_date: z.string().nullable(),
        slot: z.string().nullable(),
      })
    ),
  }),
});
