import { aiConfig } from './ai.config.js';
import type { LlmProvider } from './ai.types.js';
import { GroqProvider } from './providers/groq.js';
import { AiProviderError, OpenAiCompatibleProvider } from './providers/openaiCompatible.js';
import { stubProvider } from './providers/stub.js';

let cachedProvider: LlmProvider | null = null;

export function getLlmProvider(): LlmProvider {
  if (cachedProvider !== null) return cachedProvider;

  if (aiConfig.provider === 'stub') {
    if (process.env['NODE_ENV'] !== 'test') {
      throw new AiProviderError('Stub AI provider is only available in tests.', 503);
    }
    cachedProvider = stubProvider;
    return cachedProvider;
  }

  if (aiConfig.apiKey.length === 0) {
    throw new AiProviderError('AI provider credentials are not configured.', 503);
  }

  if (aiConfig.provider === 'groq') {
    cachedProvider = new GroqProvider({
      apiKey: aiConfig.apiKey,
      model: aiConfig.model,
      temperature: aiConfig.temperature,
      maxOutputTokens: aiConfig.maxOutputTokens,
      timeoutMs: aiConfig.timeoutMs,
      baseUrl: aiConfig.baseUrl,
    });
    return cachedProvider;
  }

  cachedProvider = new OpenAiCompatibleProvider({
    baseUrl: aiConfig.baseUrl,
    apiKey: aiConfig.apiKey,
    model: aiConfig.model,
    temperature: aiConfig.temperature,
    maxOutputTokens: aiConfig.maxOutputTokens,
    timeoutMs: aiConfig.timeoutMs,
  });
  return cachedProvider;
}

/** Test helper: clears the cached adapter between environment changes. */
export function resetLlmProvider(): void {
  cachedProvider = null;
}

export { AiProviderError };
