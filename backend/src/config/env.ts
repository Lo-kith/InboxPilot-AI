import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(currentDirectory, '..', '..');

dotenv.config({ path: path.join(backendRoot, '.env') });

function parsePositiveInteger(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
}

export const env = {
  port: parsePositiveInteger(process.env.PORT, 3001),
  ollamaBaseUrl: (process.env.OLLAMA_BASE_URL ?? 'http://localhost:11434').replace(/\/$/, ''),
  ollamaModel: process.env.OLLAMA_MODEL ?? 'qwen3.5:2b',
  ollamaTimeoutMs: parsePositiveInteger(process.env.OLLAMA_TIMEOUT_MS, 180_000),
  clientDatasetPath: path.resolve(
    backendRoot,
    '..',
    'data',
    'client-inbox.json'
  ),
  processedOutputPath: path.resolve(
    backendRoot,
    '..',
    'outputs',
    'processed-emails.json'
  ),
} as const;
