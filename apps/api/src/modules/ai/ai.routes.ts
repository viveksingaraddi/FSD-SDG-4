import {
  Router,
  type NextFunction,
  type Request,
  type Response,
  type Router as ExpressRouter,
} from 'express';
import { API_ROUTES, type AiStreamEvent } from '@fsd-sdg4/contracts';
import {
  aiActionParamsSchema,
  aiConversationIdParamsSchema,
  aiConversationsQuerySchema,
  aiMessageFeedbackSchema,
  aiMessageParamsSchema,
  aiSuggestionsQuerySchema,
  aiUsageQuerySchema,
  createAiConversationSchema,
  sendAiMessageSchema,
} from '@fsd-sdg4/validation';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';
import { requireCsrfHeader } from '../../middleware/csrf.js';
import { AppError, ServiceUnavailableError } from '../../shared/errors/appError.js';
import { sendSuccess } from '../../shared/http/response.js';
import { logger } from '../../shared/logging/logger.js';
import { validateRequest } from '../../shared/validation/validateRequest.js';
import { PERMISSIONS } from '../identity/permissions.js';
import { aiConfig, isAiEnabled } from './ai.config.js';
import { resolveAiActor } from './ai.context.js';
import { createAiRateLimiter } from './ai.rateLimiter.js';
import {
  confirmAction,
  createConversation,
  deleteConversation,
  getConversation,
  getSuggestedPrompts,
  getUsageSummary,
  listConversations,
  regenerateResponse,
  rejectAction,
  sendMessage,
  submitFeedback,
} from './ai.service.js';
import { AiProviderError } from './ai.provider.js';
import { RateLimitError } from '../../shared/errors/appError.js';

function ensureEnabled(): void {
  if (!isAiEnabled()) {
    throw new ServiceUnavailableError(
      'Edvarq AI is not enabled on this deployment. Contact your platform administrator.',
    );
  }
}

function mapAiError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  if (error instanceof AiProviderError) {
    logger.warn({ err: error }, 'AI provider failure');
    if (error.statusCode === 503) {
      return new ServiceUnavailableError(
        'The AI provider is temporarily unavailable. Please try again later.',
      );
    }
    if (error.statusCode === 504) {
      return new AppError(
        504,
        'Gateway Timeout',
        'The AI provider did not respond in time. Please try again.',
        'https://api.edvarq.vercel.app/errors/ai-timeout',
      );
    }
    if (error.statusCode === 429) {
      return new RateLimitError(
        'The AI provider is rate-limiting requests. Please wait a moment and try again.',
      );
    }
    return new AppError(
      502,
      'Bad Gateway',
      'The AI provider could not complete the request. Please try again.',
      'https://api.edvarq.vercel.app/errors/ai-provider-error',
    );
  }
  return new AppError(
    500,
    'Internal Server Error',
    'The assistant encountered an unexpected error.',
  );
}

function writeStreamEvent(res: Response, event: AiStreamEvent): void {
  if (res.writableEnded) return;
  res.write(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
}

function openStream(res: Response): void {
  res.status(200);
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();
}

export function createAiRouter(): ExpressRouter {
  const router: ExpressRouter = Router();

  router.use(
    '/api/v1/ai',
    authenticate,
    requirePermission(PERMISSIONS.AUTH_SESSIONS_MANAGE_SELF),
    createAiRateLimiter(),
  );

  router.get(API_ROUTES.AI.STATUS, (_req, res) => {
    sendSuccess(res, {
      enabled: isAiEnabled(),
      provider: aiConfig.provider,
      model: isAiEnabled() ? aiConfig.model : null,
      streaming: true,
      retentionDays: aiConfig.retentionDays,
    });
  });

  router.get(
    API_ROUTES.AI.SUGGESTIONS,
    validateRequest({ query: aiSuggestionsQuerySchema }),
    (req, res) => {
      ensureEnabled();
      const { path } = req.validated!.query as { path?: string };
      sendSuccess(
        res,
        path !== undefined
          ? getSuggestedPrompts(req.auth!.role, path)
          : getSuggestedPrompts(req.auth!.role),
      );
    },
  );

  router.get(
    API_ROUTES.AI.USAGE,
    validateRequest({ query: aiUsageQuerySchema }),
    async (req, res) => {
      ensureEnabled();
      const actor = await resolveAiActor(req.auth!);
      const { days } = req.validated!.query as { days: number };
      const usage = await getUsageSummary(actor, days);
      sendSuccess(res, usage);
    },
  );

  router.get(
    API_ROUTES.AI.CONVERSATIONS,
    validateRequest({ query: aiConversationsQuerySchema }),
    async (req, res) => {
      ensureEnabled();
      const actor = await resolveAiActor(req.auth!);
      const query = req.validated!.query as { limit: number; cursor?: string };
      const conversations = await listConversations(actor, {
        limit: query.limit,
        ...(query.cursor !== undefined ? { cursor: query.cursor } : {}),
      });
      sendSuccess(res, conversations);
    },
  );

  router.post(
    API_ROUTES.AI.CONVERSATIONS,
    requireCsrfHeader,
    validateRequest({ body: createAiConversationSchema }),
    async (req, res) => {
      ensureEnabled();
      const actor = await resolveAiActor(req.auth!);
      const body = req.validated!.body as { title?: string };
      const conversation = await createConversation(
        actor,
        body.title !== undefined ? body.title : undefined,
      );
      sendSuccess(res, conversation, 201);
    },
  );

  router.get(
    API_ROUTES.AI.CONVERSATION,
    validateRequest({ params: aiConversationIdParamsSchema }),
    async (req, res) => {
      ensureEnabled();
      const actor = await resolveAiActor(req.auth!);
      const { conversationId } = req.validated!.params as { conversationId: string };
      const conversation = await getConversation(actor, conversationId);
      sendSuccess(res, conversation);
    },
  );

  router.delete(
    API_ROUTES.AI.CONVERSATION,
    requireCsrfHeader,
    validateRequest({ params: aiConversationIdParamsSchema }),
    async (req, res) => {
      ensureEnabled();
      const actor = await resolveAiActor(req.auth!);
      const { conversationId } = req.validated!.params as { conversationId: string };
      await deleteConversation(actor, conversationId, req.ip ?? null);
      sendSuccess(res, { deleted: true });
    },
  );

  router.post(
    API_ROUTES.AI.MESSAGES,
    requireCsrfHeader,
    validateRequest({ params: aiConversationIdParamsSchema, body: sendAiMessageSchema }),
    async (req, res, next) => {
      try {
        ensureEnabled();
        const actor = await resolveAiActor(req.auth!);
        const { conversationId } = req.validated!.params as { conversationId: string };
        const body = req.validated!.body as {
          content: string;
          stream: boolean;
        };
        const wantsStream =
          body.stream || (req.get('accept')?.includes('text/event-stream') ?? false);

        if (!wantsStream) {
          const result = await sendMessage(
            actor,
            { conversationId, content: body.content, stream: false },
            { ipAddress: req.ip ?? null },
          );
          sendSuccess(res, result);
          return;
        }

        openStream(res);
        const controller = new AbortController();
        const heartbeat = setInterval(() => {
          if (!res.writableEnded) res.write(': keep-alive\n\n');
        }, 15_000);
        res.on('close', () => {
          clearInterval(heartbeat);
          if (!res.writableEnded) controller.abort();
        });

        try {
          await sendMessage(
            actor,
            { conversationId, content: body.content, stream: true },
            {
              signal: controller.signal,
              onEvent: (event) => writeStreamEvent(res, event),
              ipAddress: req.ip ?? null,
            },
          );
        } catch (error) {
          const appError = mapAiError(error);
          writeStreamEvent(res, { type: 'error', detail: appError.message });
        } finally {
          clearInterval(heartbeat);
          if (!res.writableEnded) res.end();
        }
      } catch (error) {
        next(mapAiError(error));
      }
    },
  );

  router.post(
    API_ROUTES.AI.REGENERATE,
    requireCsrfHeader,
    validateRequest({ params: aiConversationIdParamsSchema }),
    async (req, res, next) => {
      try {
        ensureEnabled();
        const actor = await resolveAiActor(req.auth!);
        const { conversationId } = req.validated!.params as { conversationId: string };
        const wantsStream = req.get('accept')?.includes('text/event-stream') ?? false;

        if (!wantsStream) {
          const message = await regenerateResponse(actor, conversationId, {
            ipAddress: req.ip ?? null,
          });
          sendSuccess(res, { assistantMessage: message });
          return;
        }

        openStream(res);
        const controller = new AbortController();
        const heartbeat = setInterval(() => {
          if (!res.writableEnded) res.write(': keep-alive\n\n');
        }, 15_000);
        res.on('close', () => {
          clearInterval(heartbeat);
          if (!res.writableEnded) controller.abort();
        });

        try {
          await regenerateResponse(actor, conversationId, {
            signal: controller.signal,
            onEvent: (event) => writeStreamEvent(res, event),
            ipAddress: req.ip ?? null,
          });
        } catch (error) {
          const appError = mapAiError(error);
          writeStreamEvent(res, { type: 'error', detail: appError.message });
        } finally {
          clearInterval(heartbeat);
          if (!res.writableEnded) res.end();
        }
      } catch (error) {
        next(mapAiError(error));
      }
    },
  );

  router.post(
    API_ROUTES.AI.MESSAGE_FEEDBACK,
    requireCsrfHeader,
    validateRequest({ params: aiMessageParamsSchema, body: aiMessageFeedbackSchema }),
    async (req, res) => {
      ensureEnabled();
      const actor = await resolveAiActor(req.auth!);
      const { conversationId, messageId } = req.validated!.params as {
        conversationId: string;
        messageId: string;
      };
      const body = req.validated!.body as { rating: 'UP' | 'DOWN'; note?: string };
      const message = await submitFeedback(
        actor,
        conversationId,
        messageId,
        {
          rating: body.rating,
          ...(body.note !== undefined ? { note: body.note } : {}),
        },
        req.ip ?? null,
      );
      sendSuccess(res, message);
    },
  );

  router.post(
    API_ROUTES.AI.ACTION_CONFIRM,
    requireCsrfHeader,
    validateRequest({ params: aiActionParamsSchema }),
    async (req, res) => {
      ensureEnabled();
      const actor = await resolveAiActor(req.auth!);
      const { conversationId, actionId } = req.validated!.params as {
        conversationId: string;
        actionId: string;
      };
      const outcome = await confirmAction(actor, conversationId, actionId, req.ip ?? null);
      sendSuccess(res, outcome);
    },
  );

  router.post(
    API_ROUTES.AI.ACTION_REJECT,
    requireCsrfHeader,
    validateRequest({ params: aiActionParamsSchema }),
    async (req, res) => {
      ensureEnabled();
      const actor = await resolveAiActor(req.auth!);
      const { conversationId, actionId } = req.validated!.params as {
        conversationId: string;
        actionId: string;
      };
      await rejectAction(actor, conversationId, actionId, req.ip ?? null);
      sendSuccess(res, { rejected: true });
    },
  );

  // Non-streaming handlers surface provider failures as operational HTTP
  // errors (429/502/503/504) instead of a generic 500. Any other error is
  // passed through untouched so the global handler keeps logging it.
  router.use((error: unknown, _req: Request, _res: Response, next: NextFunction): void => {
    next(error instanceof AiProviderError ? mapAiError(error) : error);
  });

  return router;
}
