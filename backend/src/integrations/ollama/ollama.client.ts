import { env } from '../../config/env.js';
import type {
  OllamaChatRequest,
  OllamaChatResponse,
  OllamaModelInfo,
  OllamaTagsResponse,
} from './ollama.types.js';

export class OllamaConnectionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OllamaConnectionError';
  }
}

function createTimeoutSignal(timeoutMs: number): { signal: AbortSignal; clear: () => void } {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return {
    signal: controller.signal,
    clear: () => clearTimeout(timer),
  };
}

async function describeFetchFailure(error: unknown): Promise<string> {
  if (error instanceof Error && error.name === 'AbortError') {
    return `Ollama request timed out after ${env.ollamaTimeoutMs}ms.`;
  }

  return `Cannot reach Ollama at ${env.ollamaBaseUrl}. Start it with 'ollama serve' or check OLLAMA_BASE_URL.`;
}

export async function checkOllamaAvailability(): Promise<boolean> {
  const timeout = createTimeoutSignal(5000);

  try {
    const response = await fetch(`${env.ollamaBaseUrl}/api/tags`, { signal: timeout.signal });
    return response.ok;
  } catch {
    return false;
  } finally {
    timeout.clear();
  }
}

export async function listInstalledModels(): Promise<OllamaModelInfo[]> {
  const timeout = createTimeoutSignal(5000);

  try {
    const response = await fetch(`${env.ollamaBaseUrl}/api/tags`, { signal: timeout.signal });
    if (!response.ok) {
      throw new OllamaConnectionError(`Ollama returned HTTP ${response.status} for /api/tags.`);
    }
    const body = (await response.json()) as OllamaTagsResponse;
    return body.models ?? [];
  } catch (error) {
    if (error instanceof OllamaConnectionError) throw error;
    throw new OllamaConnectionError(await describeFetchFailure(error));
  } finally {
    timeout.clear();
  }
}

export async function verifyConfiguredModel(): Promise<{
  isAvailable: boolean;
  message: string;
  installedModels: string[];
}> {
  const models = await listInstalledModels();
  const installedNames = models.map((model) => model.name);
  const isAvailable = installedNames.some(
    (name) => name === env.ollamaModel || name.split(':')[0] === env.ollamaModel.split(':')[0]
  );

  return {
    isAvailable,
    message: isAvailable
      ? `Configured model ${env.ollamaModel} is installed.`
      : `Configured model ${env.ollamaModel} is not installed. Installed: ${installedNames.join(', ') || 'none'}.`,
    installedModels: installedNames,
  };
}

export async function sendChatRequest(request: OllamaChatRequest): Promise<OllamaChatResponse> {
  const timeout = createTimeoutSignal(env.ollamaTimeoutMs);

  try {
    const response = await fetch(`${env.ollamaBaseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal: timeout.signal,
    });

    if (!response.ok) {
      throw new OllamaConnectionError(`Ollama /api/chat returned HTTP ${response.status}.`);
    }

    return (await response.json()) as OllamaChatResponse;
  } catch (error) {
    if (error instanceof OllamaConnectionError) throw error;
    throw new OllamaConnectionError(await describeFetchFailure(error));
  } finally {
    timeout.clear();
  }
}
