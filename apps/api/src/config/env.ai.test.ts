import { describe, it, expect } from 'vitest';
import { parseEnv } from './env.js';

describe('AI environment validation', () => {
  it('requires GROQ_API_KEY when Groq is enabled', () => {
    expect(() => parseEnv({ NODE_ENV: 'test', AI_ENABLED: 'true', AI_PROVIDER: 'groq' })).toThrow(
      /GROQ_API_KEY/,
    );
  });

  it('accepts a Groq configuration and applies safe defaults', () => {
    const env = parseEnv({
      NODE_ENV: 'test',
      AI_ENABLED: 'true',
      AI_PROVIDER: 'groq',
      GROQ_API_KEY: 'gsk_test_key',
    });
    expect(env.AI_PROVIDER).toBe('groq');
    expect(env.GROQ_MODEL).toBe('openai/gpt-oss-120b');
    expect(env.GROQ_BASE_URL).toBe('https://api.groq.com/openai/v1');
  });

  it('allows a configurable Groq model and base URL', () => {
    const env = parseEnv({
      NODE_ENV: 'test',
      AI_ENABLED: 'true',
      AI_PROVIDER: 'groq',
      GROQ_API_KEY: 'gsk_test_key',
      GROQ_MODEL: 'llama-3.1-8b-instant',
      GROQ_BASE_URL: 'https://groq.example.invalid/openai/v1',
    });
    expect(env.GROQ_MODEL).toBe('llama-3.1-8b-instant');
    expect(env.GROQ_BASE_URL).toBe('https://groq.example.invalid/openai/v1');
  });

  it('requires AI_API_KEY for the generic OpenAI-compatible provider', () => {
    expect(() =>
      parseEnv({ NODE_ENV: 'test', AI_ENABLED: 'true', AI_PROVIDER: 'openai-compatible' }),
    ).toThrow(/AI_API_KEY/);
  });

  it('rejects the stub provider outside the test environment', () => {
    expect(() => parseEnv({ NODE_ENV: 'development', AI_PROVIDER: 'stub' })).toThrow(/stub/i);
  });

  it('permits the assistant to remain disabled without any keys', () => {
    const env = parseEnv({ NODE_ENV: 'test', AI_ENABLED: 'false' });
    expect(env.AI_ENABLED).toBe(false);
  });
});
