import { env } from '../../config/env.js';
import { checkOllamaAvailability, sendChatRequest, verifyConfiguredModel } from './ollama.client.js';
import type { OllamaChatMessage } from './ollama.types.js';

export interface OllamaStatus {
  isAvailable: boolean;
  isModelAvailable: boolean;
  model: string;
  message: string;
  installedModels: string[];
}

export async function getOllamaStatus(): Promise<OllamaStatus> {
  const isAvailable = await checkOllamaAvailability();

  if (!isAvailable) {
    return {
      isAvailable: false,
      isModelAvailable: false,
      model: env.ollamaModel,
      message: `Ollama is not reachable at ${env.ollamaBaseUrl}. Start it with 'ollama serve'.`,
      installedModels: [],
    };
  }

  const modelVerification = await verifyConfiguredModel();
  return {
    isAvailable: true,
    isModelAvailable: modelVerification.isAvailable,
    model: env.ollamaModel,
    message: modelVerification.message,
    installedModels: modelVerification.installedModels,
  };
}

export async function requestStructuredJson(
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const messages: OllamaChatMessage[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ];

  const response = await sendChatRequest({
    model: env.ollamaModel,
    messages,
    stream: false,
    format: 'json',
    think: false,
    keep_alive: '10m',
    options: {
      num_predict: 320,
      temperature: 0.1,
      num_ctx: 2048,
    },
  });

  if (!response.message?.content) {
    throw new Error('Ollama returned an empty response.');
  }

  return response.message.content;
}
