/**
 * Environment configuration — validated at boot time.
 * The server WILL NOT start if required environment variables are missing or malformed.
 * No secrets are logged or exposed in error messages.
 */

import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';

// Automatically load local .env if present and process.loadEnvFile is available
if (process.env['NODE_ENV'] !== 'test' && typeof process.loadEnvFile === 'function') {
  const envCandidates = [
    path.resolve(process.cwd(), '.env'),
    path.resolve(process.cwd(), 'apps/api/.env'),
    path.resolve(import.meta.dirname, '../../../.env'),
    path.resolve(import.meta.dirname, '../../.env'),
  ];
  for (const envPath of envCandidates) {
    if (fs.existsSync(envPath)) {
      try {
        process.loadEnvFile(envPath);
        break;
      } catch {
        // Fall through if file cannot be parsed
      }
    }
  }
}

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3001),
    LOG_LEVEL: z
      .enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal', 'silent'])
      .default('info'),
    DATABASE_URL: z
      .string()
      .url('DATABASE_URL must be a valid PostgreSQL connection URL')
      .optional()
      .or(z.literal('')),
    CORS_ORIGIN: z
      .string()
      .refine(
        (val) => {
          if (val === '*') return true;
          const origins = val
            .split(',')
            .map((s) => s.trim())
            .filter((s) => s.length > 0);
          if (origins.length === 0) return false;
          return origins.every((o) => {
            if (o.startsWith('https://*.') || o.startsWith('http://*.') || o.startsWith('*.')) {
              return true;
            }
            try {
              const parsed = new URL(o);
              return parsed.protocol === 'http:' || parsed.protocol === 'https:';
            } catch {
              return false;
            }
          });
        },
        {
          message:
            'CORS_ORIGIN must be a valid URL, wildcard (*), or comma-separated list of valid URLs',
        },
      )
      .default('http://localhost:5173'),
    API_VERSION: z.string().default('0.0.0'),
    APP_BASE_URL: z
      .string()
      .url('APP_BASE_URL must be a valid URL')
      .default(process.env['WEB_URL'] || 'http://localhost:5173'),
    // Mail configuration (Gmail SMTP)
    MAIL_HOST: z.string().min(1).default('smtp.gmail.com'),
    MAIL_PORT: z.coerce.number().int().min(1).max(65535).default(465),
    MAIL_SECURE: z.preprocess((val) => {
      if (val === undefined || val === '') return true;
      if (typeof val === 'boolean') return val;
      if (typeof val === 'string') return val.toLowerCase() === 'true' || val === '1';
      return Boolean(val);
    }, z.boolean().default(true)),
    MAIL_USER: z.string().trim().default(''),
    MAIL_APP_PASSWORD: z.string().trim().default(''),
    MAIL_FROM_NAME: z.string().default('EDVARQ'),
    // Institution self-registration document storage (local, access-controlled).
    INSTITUTION_DOCUMENT_STORAGE_DIR: z.string().trim().default('storage/institution-documents'),
    INSTITUTION_DOCUMENT_MAX_BYTES: z.coerce
      .number()
      .int()
      .min(1024)
      .max(25 * 1024 * 1024)
      .default(10 * 1024 * 1024),
    // ── Edvarq AI ────────────────────────────────────────────────────────────
    // Provider-agnostic: any OpenAI-compatible chat-completions endpoint
    // (OpenAI, Azure OpenAI, OpenRouter, Groq, vLLM, Ollama). The `stub`
    // provider exists ONLY for deterministic automated tests.
    AI_ENABLED: z.preprocess((val) => {
      if (val === undefined || val === '') return false;
      if (typeof val === 'boolean') return val;
      if (typeof val === 'string') return val.toLowerCase() === 'true' || val === '1';
      return Boolean(val);
    }, z.boolean().default(false)),
    AI_PROVIDER: z.enum(['openai-compatible', 'groq', 'stub']).default('openai-compatible'),
    AI_BASE_URL: z
      .string()
      .url('AI_BASE_URL must be a valid URL')
      .default('https://api.openai.com/v1'),
    AI_API_KEY: z.string().trim().default(''),
    AI_MODEL: z.string().trim().min(1).default('gpt-4o-mini'),
    // ── Groq (first-class provider) ──────────────────────────────────────────
    // Groq exposes an OpenAI-compatible API, so the same adapter is reused with
    // Groq defaults. Keys are read only from the environment and never logged.
    GROQ_API_KEY: z.string().trim().default(''),
    GROQ_BASE_URL: z
      .string()
      .url('GROQ_BASE_URL must be a valid URL')
      .default('https://api.groq.com/openai/v1'),
    GROQ_MODEL: z.string().trim().min(1).default('openai/gpt-oss-120b'),
    AI_TEMPERATURE: z.coerce.number().min(0).max(2).default(0.2),
    AI_MAX_OUTPUT_TOKENS: z.coerce.number().int().min(64).max(8192).default(1200),
    AI_MAX_TOOL_ITERATIONS: z.coerce.number().int().min(1).max(8).default(4),
    AI_MAX_INPUT_CHARS: z.coerce.number().int().min(100).max(20000).default(4000),
    AI_CONTEXT_MESSAGES: z.coerce.number().int().min(2).max(50).default(16),
    AI_RETENTION_DAYS: z.coerce.number().int().min(1).max(365).default(30),
    AI_REQUESTS_PER_MINUTE: z.coerce.number().int().min(1).max(120).default(20),
    AI_TIMEOUT_MS: z.coerce.number().int().min(5000).max(120000).default(45000),
    AI_ACTION_TTL_MINUTES: z.coerce.number().int().min(1).max(1440).default(15),
  })
  .superRefine((value, ctx) => {
    if (value.AI_ENABLED && value.AI_PROVIDER === 'groq' && value.GROQ_API_KEY.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['GROQ_API_KEY'],
        message: 'GROQ_API_KEY is required when AI_ENABLED=true and AI_PROVIDER=groq.',
      });
    }
    if (
      value.AI_ENABLED &&
      value.AI_PROVIDER === 'openai-compatible' &&
      value.AI_API_KEY.length === 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['AI_API_KEY'],
        message: 'AI_API_KEY is required when AI_ENABLED=true and AI_PROVIDER=openai-compatible.',
      });
    }
    if (value.AI_PROVIDER === 'stub' && value.NODE_ENV !== 'test') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['AI_PROVIDER'],
        message: 'The stub AI provider is only permitted when NODE_ENV=test.',
      });
    }
  });

export type AppEnv = z.infer<typeof envSchema>;

/**
 * Parses and validates an environment record against `envSchema`.
 * Throws a descriptive Error if validation fails.
 */
export function parseEnv(rawEnv: Record<string, string | undefined>): AppEnv {
  const result = envSchema.safeParse(rawEnv);
  if (!result.success) {
    throw new Error(`Invalid environment configuration: ${result.error.message}`);
  }
  return result.data;
}

function validateEnv(): AppEnv {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    console.error(
      '❌ Environment validation failed. The server cannot start with invalid configuration.\n',
      result.error.format(),
    );
    process.exit(1);
  }
  return result.data;
}

export const env = validateEnv();
