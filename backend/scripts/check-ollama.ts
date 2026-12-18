import { getOllamaStatus } from '../src/integrations/ollama/ollama.service.js';

const status = await getOllamaStatus();
console.log(JSON.stringify(status, null, 2));
process.exit(status.isAvailable && status.isModelAvailable ? 0 : 1);
