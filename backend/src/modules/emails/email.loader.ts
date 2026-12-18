import { env } from '../../config/env.js';
import { readJsonFile } from '../../utils/fileReader.js';
import type { ClientDataset, EmailRecord } from './email.types.js';
import { clientDatasetSchema } from './email.schema.js';

function buildPreview(body: string): string {
  const normalized = body.replace(/\s+/g, ' ').trim();
  return normalized.length > 120 ? `${normalized.slice(0, 117)}...` : normalized;
}

export function mapDatasetToEmails(dataset: ClientDataset): EmailRecord[] {
  return dataset.inbox.map((email, index) => ({
    ...email,
    sender: `Customer ${email.id.toUpperCase()}`,
    recipient: 'Kelvin Home Appliances <support@kelvinhome.example>',
    preview: buildPreview(email.body),
    isRead: index > 4,
    isStarred: false,
    isImportant: false,
    folder: 'inbox',
    isSnoozed: false,
  }));
}

export async function loadClientDataset(): Promise<ClientDataset> {
  const rawDataset = await readJsonFile<unknown>(env.clientDatasetPath);
  return clientDatasetSchema.parse(rawDataset);
}
