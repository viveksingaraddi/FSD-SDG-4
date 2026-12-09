import rateLimit from 'express-rate-limit';
import type { Request, RequestHandler, Response } from 'express';
import type { ApiErrorResponse } from '@fsd-sdg4/contracts';
import { aiConfig } from './ai.config.js';

function handler(req: Request, res: Response): void {
  const response: ApiErrorResponse = {
    success: false,
    type: 'https://api.edvarq.vercel.app/errors/rate-limit-exceeded',
    title: 'Too Many Requests',
    status: 429,
    detail: 'Too many AI requests. Please wait a minute and try again.',
    instance: req.originalUrl,
    requestId: req.requestId,
  };
  res.status(429).json(response);
}

/**
 * Per-authenticated-user AI rate limit. Never keyed only by IP, so one user
 * cannot exhaust another user's quota behind a shared NAT.
 */
export function createAiRateLimiter(): RequestHandler {
  return rateLimit({
    windowMs: 60 * 1000,
    limit: aiConfig.requestsPerMinute,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator: (req) => req.auth?.userId ?? 'unauthenticated',
    handler,
  });
}
