import { createApp } from './app.js';
import { env } from './config/env.js';
import { getOllamaStatus } from './integrations/ollama/ollama.service.js';

const app = createApp();

app.listen(env.port, () => {
  console.log(`[backend] InboxPilot AI API listening on http://localhost:${env.port}`);
  console.log(`[backend] Configured model: ${env.ollamaModel}`);

  getOllamaStatus()
    .then((status) => {
      if (status.isAvailable && status.isModelAvailable) {
        console.log(`[Ollama] ready: ${status.message}`);
      } else {
        console.warn(`[Ollama] WARNING: ${status.message}`);
        console.warn('[Ollama] The app will start, but AI generation will use safe fallbacks until Ollama is fixed.');
      }
    })
    .catch((error: unknown) => {
      console.warn('[Ollama] WARNING: could not check Ollama:', error instanceof Error ? error.message : error);
    });
});
