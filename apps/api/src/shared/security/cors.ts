import cors from 'cors';
import type { RequestHandler } from 'express';
import { env } from '../../config/env.js';
import { ForbiddenError } from '../errors/appError.js';

export function parseAllowedOrigins(corsOriginEnv: string): string[] {
  return corsOriginEnv
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

function matchesWildcardPattern(pattern: string, origin: string): boolean {
  if (pattern === '*') return true;
  if (!pattern.includes('*')) return false;

  const escaped = pattern
    .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '.*');
  const regex = new RegExp(`^${escaped}$`, 'i');
  return regex.test(origin);
}

export function getAllowedOrigins(): string[] {
  const dynamicOrigins: string[] = [];
  if (process.env['WEB_URL']) dynamicOrigins.push(process.env['WEB_URL']);
  if (process.env['APP_BASE_URL']) dynamicOrigins.push(process.env['APP_BASE_URL']);
  if (process.env['FRONTEND_URL']) dynamicOrigins.push(process.env['FRONTEND_URL']);
  if (process.env['VERCEL_URL']) {
    dynamicOrigins.push(`https://${process.env['VERCEL_URL']}`);
    dynamicOrigins.push(`http://${process.env['VERCEL_URL']}`);
  }
  if (process.env['VERCEL_BRANCH_URL']) {
    dynamicOrigins.push(`https://${process.env['VERCEL_BRANCH_URL']}`);
  }
  if (process.env['VERCEL_PROJECT_PRODUCTION_URL']) {
    dynamicOrigins.push(`https://${process.env['VERCEL_PROJECT_PRODUCTION_URL']}`);
  }

  const baseOrigins = parseAllowedOrigins(env.CORS_ORIGIN);
  return [...new Set([...baseOrigins, ...dynamicOrigins])];
}

export function isOriginAllowed(origin: string | undefined, allowedOrigins: string[]): boolean {
  // Allow non-browser / same-origin requests without an Origin header
  if (origin === undefined) {
    return true;
  }

  const allowSet = new Set(allowedOrigins.map((o) => o.replace(/\/+$/, '')));
  const normalizedOrigin = origin.replace(/\/+$/, '');

  // 1. Wildcard allow all
  if (allowSet.has('*')) {
    return true;
  }

  // 2. Exact match
  if (allowSet.has(normalizedOrigin)) {
    return true;
  }

  // 3. Pattern / Wildcard match (e.g. https://*.vercel.app)
  for (const pattern of allowSet) {
    if (matchesWildcardPattern(pattern, normalizedOrigin)) {
      return true;
    }
  }

  let parsed: URL;
  try {
    parsed = new URL(normalizedOrigin);
  } catch {
    return false;
  }

  // 4. Any Vercel deployment preview / project URL
  if (parsed.hostname === 'vercel.app' || parsed.hostname.endsWith('.vercel.app')) {
    return true;
  }

  // 5. Localhost / Loopback / LAN origins on any port
  if (
    parsed.hostname === 'localhost' ||
    parsed.hostname === '127.0.0.1' ||
    parsed.hostname === '::1' ||
    parsed.hostname === '0.0.0.0' ||
    parsed.hostname.endsWith('.localhost') ||
    parsed.hostname.startsWith('192.168.') ||
    parsed.hostname.startsWith('10.') ||
    /^172\.(1[6-9]|2[0-9]|3[01])\./.test(parsed.hostname)
  ) {
    return true;
  }

  return false;
}

export function createCorsMiddleware(
  allowedOrigins = getAllowedOrigins(),
): RequestHandler {
  return cors({
    origin: (origin, callback) => {
      if (isOriginAllowed(origin, allowedOrigins)) {
        callback(null, true);
        return;
      }

      callback(new ForbiddenError('Origin not allowed by CORS policy.'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id', 'X-Requested-With', 'Accept'],
    exposedHeaders: ['X-Request-Id', 'RateLimit', 'RateLimit-Policy'],
    maxAge: 600,
  });
}
