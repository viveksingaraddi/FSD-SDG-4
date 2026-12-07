import type { LlmProvider, LlmRequest, LlmStreamEvent } from '../ai.types.js';
import { OpenAiCompatibleProvider } from './openaiCompatible.js';

/**
 * Groq exposes an OpenAI-compatible `/chat/completions` API, so this provider
 * reuses the streaming adapter with Groq's base URL and defaults. Keeping the
 * adapter behind a named `GroqProvider` makes the provider explicit in logs,
 * status responses, and tests while allowing future provider swaps.
 */
export const GROQ_DEFAULT_BASE_URL = 'https://api.groq.com/openai/v1';
// Groq decommissioned the previous default (`llama-3.3-70b-versatile`); the
// production catalogue now exposes the `openai/gpt-oss-*` models. Keep this in
// sync with `GROQ_MODEL` in `.env.example` and `config/env.ts`. Model names are
// verified against `GET /openai/v1/models`, so a stale value surfaces as a
// provider 4xx mapped to HTTP 502 by `mapAiError`.
export const GROQ_DEFAULT_MODEL = 'openai/gpt-oss-120b';

export interface GroqProviderOptions {
  apiKey: string;
  model: string;
  temperature: number;
  maxOutputTokens: number;
  timeoutMs: number;
  baseUrl?: string | undefined;
}

export class GroqProvider implements LlmProvider {
  public readonly name = 'groq';
  public readonly model: string;
  private readonly inner: OpenAiCompatibleProvider;

  constructor(options: GroqProviderOptions) {
    this.model = options.model;
    this.inner = new OpenAiCompatibleProvider({
      baseUrl: options.baseUrl ?? GROQ_DEFAULT_BASE_URL,
      apiKey: options.apiKey,
      model: options.model,
      temperature: options.temperature,
      maxOutputTokens: options.maxOutputTokens,
      timeoutMs: options.timeoutMs,
    });
  }

  public stream(request: LlmRequest): AsyncGenerator<LlmStreamEvent, void, unknown> {
    return this.inner.stream(request);
  }
}
