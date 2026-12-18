import { env } from '../src/config/env.js';
import { processAllEmails } from '../src/modules/ai-assistant/processing.service.js';
import { writeJsonFile } from '../src/utils/fileReader.js';

const output = await processAllEmails();
await writeJsonFile(env.processedOutputPath, output);

const generatedByQwen = output.results.filter((result) => result.generationSource === 'qwen').length;
const fallbackCount = output.results.length - generatedByQwen;

console.log(`Processed ${output.totalEmails} emails using model ${output.model}.`);
console.log(`Qwen generated: ${generatedByQwen}; safe fallbacks: ${fallbackCount}.`);
console.log(`Output written to ${env.processedOutputPath}`);
