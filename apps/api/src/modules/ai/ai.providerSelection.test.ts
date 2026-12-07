import { describe, it, expect, vi, beforeEach } from 'vitest';

const state = vi.hoisted(() => ({
  provider: 'groq' as 'groq' | 'openai-compatible' | 'stub',
  apiKey: 'gsk_test_key',
  baseUrl: 'https://api.groq.com/openai/v1',
  model: 'openai/gpt-oss-120b',
}));

vi.mock('./ai.config.js', () => ({
  get aiConfig() {
    return {
      enabled: true,
      provider: state.provider,
      baseUrl: state.baseUrl,
      apiKey: state.apiKey,
      model: state.model,
      temperature: 0.2,
      maxOutputTokens: 512,
      maxToolIterations: 4,
      maxInputChars: 4000,
      contextMessages: 16,
      retentionDays: 30,
      requestsPerMinute: 20,
      timeoutMs: 1000,
      actionTtlMinutes: 15,
    };
  },
  isAiEnabled: () => true,
}));

import { getLlmProvider, resetLlmProvider } from './ai.provider.js';
import { GroqProvider } from './providers/groq.js';
import { OpenAiCompatibleProvider } from './providers/openaiCompatible.js';

describe('LLM provider selection', () => {
  beforeEach(() => {
    resetLlmProvider();
    state.provider = 'groq';
    state.apiKey = 'gsk_test_key';
    state.baseUrl = 'https://api.groq.com/openai/v1';
    state.model = 'openai/gpt-oss-120b';
  });

  it('selects the Groq provider when AI_PROVIDER=groq', () => {
    const provider = getLlmProvider();
    expect(provider).toBeInstanceOf(GroqProvider);
    expect(provider.name).toBe('groq');
    expect(provider.model).toBe('openai/gpt-oss-120b');
  });

  it('selects the generic adapter when AI_PROVIDER=openai-compatible', () => {
    state.provider = 'openai-compatible';
    state.baseUrl = 'https://api.openai.com/v1';
    state.model = 'gpt-4o-mini';
    const provider = getLlmProvider();
    expect(provider).toBeInstanceOf(OpenAiCompatibleProvider);
    expect(provider.name).toBe('openai-compatible');
  });

  it('caches the provider between calls', () => {
    expect(getLlmProvider()).toBe(getLlmProvider());
  });

  it('fails closed when the provider key is missing', () => {
    state.apiKey = '';
    expect(() => getLlmProvider()).toThrow(/credentials are not configured/i);
  });
});
