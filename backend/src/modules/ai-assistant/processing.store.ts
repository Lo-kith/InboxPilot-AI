import { env } from '../../config/env.js';
import { readJsonFile, writeJsonFile } from '../../utils/fileReader.js';
import { processAllEmails } from './processing.service.js';
import type { ProcessingOutput } from './processing.types.js';

let cachedOutput: ProcessingOutput | null = null;

export async function getProcessedOutput(): Promise<ProcessingOutput> {
  if (cachedOutput) return cachedOutput;

  try {
    cachedOutput = await readJsonFile<ProcessingOutput>(env.processedOutputPath);
    return cachedOutput;
  } catch {
    cachedOutput = await processAllEmails();
    await writeJsonFile(env.processedOutputPath, cachedOutput);
    return cachedOutput;
  }
}

export function setProcessedOutput(output: ProcessingOutput): void {
  cachedOutput = output;
}
