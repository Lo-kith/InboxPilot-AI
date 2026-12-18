export interface OllamaChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface OllamaChatRequest {
  model: string;
  messages: OllamaChatMessage[];
  stream: false;
  format: 'json';
  think: false;
  keep_alive?: string;
  options: {
    num_predict: number;
    temperature: number;
    num_ctx?: number;
  };
}

export interface OllamaChatResponse {
  model: string;
  message: {
    role: string;
    content: string;
  };
  done: boolean;
}

export interface OllamaModelInfo {
  name: string;
  modified_at?: string;
  size?: number;
}

export interface OllamaTagsResponse {
  models: OllamaModelInfo[];
}
