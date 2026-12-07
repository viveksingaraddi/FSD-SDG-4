import { env } from '../../config/env.js';

/**
 * Central AI runtime configuration. Values are validated at process boot by
 * `config/env.ts`; this module only exposes derived, immutable settings.
 *
 * Groq is a first-class provider: when `AI_PROVIDER=groq`, the effective
 * base URL, key and model come from the `GROQ_*` variables. Any other
 * OpenAI-compatible endpoint uses the generic `AI_*` variables. Consumers
 * (routes, provider selection) only read the effective fields below, so the
 * rest of the system stays provider-agnostic.
 */
const useGroq = env.AI_PROVIDER === 'groq';

export const aiConfig = {
  enabled: env.AI_ENABLED,
  provider: useGroq ? 'groq' : env.AI_PROVIDER,
  baseUrl: useGroq ? env.GROQ_BASE_URL : env.AI_BASE_URL,
  apiKey: useGroq ? env.GROQ_API_KEY : env.AI_API_KEY,
  model: useGroq ? env.GROQ_MODEL : env.AI_MODEL,
  temperature: env.AI_TEMPERATURE,
  maxOutputTokens: env.AI_MAX_OUTPUT_TOKENS,
  maxToolIterations: env.AI_MAX_TOOL_ITERATIONS,
  maxInputChars: env.AI_MAX_INPUT_CHARS,
  contextMessages: env.AI_CONTEXT_MESSAGES,
  retentionDays: env.AI_RETENTION_DAYS,
  requestsPerMinute: env.AI_REQUESTS_PER_MINUTE,
  timeoutMs: env.AI_TIMEOUT_MS,
  actionTtlMinutes: env.AI_ACTION_TTL_MINUTES,
} as const;

export function isAiEnabled(): boolean {
  return aiConfig.enabled;
}
