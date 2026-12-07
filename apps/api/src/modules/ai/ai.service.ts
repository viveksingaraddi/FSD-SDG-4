import { randomUUID } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import type {
  AiActionPreviewDto,
  AiActionStatus,
  AiChartDto,
  AiConversationDto,
  AiConversationSummaryDto,
  AiMessageDto,
  AiMetricDto,
  AiSourceDto,
  AiTableDto,
  AiUsageSummaryDto,
  AiStreamEvent,
} from '@fsd-sdg4/contracts';
import { prisma } from '../../shared/database/index.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../../shared/errors/appError.js';
import { logger } from '../../shared/logging/logger.js';
import { AUDIT_ACTIONS, recordAuditEvent } from '../audit/audit.service.js';
import { aiConfig } from './ai.config.js';
import { resolveAiActor } from './ai.context.js';
import {
  inspectUserContent,
  isSystemPromptExtraction,
  redactSensitiveOutput,
  truncateForModel,
  wrapUserMessage,
} from './ai.guard.js';
import { buildRefusalMessage, buildSystemPrompt } from './ai.prompts.js';
import { getLlmProvider } from './ai.provider.js';
import type {
  AiActor,
  AiToolResult,
  AiToolTraceEntry,
  LlmAssistantTurn,
  LlmMessage,
  LlmToolCall,
  LlmUsage,
} from './ai.types.js';
import {
  getLlmToolSchemas,
  getSuggestedPrompts,
  getToolByName,
  getToolsForActor,
  isToolAllowedForActor,
} from './tools/index.js';

interface StoredBlocks {
  metrics?: AiMetricDto[];
  tables?: AiTableDto[];
  charts?: AiChartDto[];
  sources?: AiSourceDto[];
  action?: AiActionPreviewDto;
}

const MAX_CONTENT_CHARS = 20_000;

function nowIso(): string {
  return new Date().toISOString();
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function readBlocks(value: Prisma.JsonValue | null): StoredBlocks {
  const record = asRecord(value);
  if (record === null) return {};
  const blocks: StoredBlocks = {};
  if (Array.isArray(record['metrics'])) blocks.metrics = record['metrics'] as AiMetricDto[];
  if (Array.isArray(record['tables'])) blocks.tables = record['tables'] as AiTableDto[];
  if (Array.isArray(record['charts'])) blocks.charts = record['charts'] as AiChartDto[];
  if (Array.isArray(record['sources'])) blocks.sources = record['sources'] as AiSourceDto[];
  const action = asRecord(record['action']);
  if (action !== null) blocks.action = action as unknown as AiActionPreviewDto;
  return blocks;
}

function toMessageDto(
  message: {
    id: string;
    role: 'USER' | 'ASSISTANT';
    content: string;
    blocks: Prisma.JsonValue | null;
    model: string | null;
    feedbackRating: 'UP' | 'DOWN' | null;
    createdAt: Date;
  },
  actionStatus?: AiActionStatus,
): AiMessageDto {
  const blocks = readBlocks(message.blocks);
  const action =
    blocks.action !== undefined && actionStatus !== undefined
      ? { ...blocks.action, status: actionStatus }
      : blocks.action;

  return {
    id: message.id,
    role: message.role,
    content: message.content,
    createdAt: message.createdAt.toISOString(),
    ...(blocks.metrics !== undefined ? { metrics: blocks.metrics } : {}),
    ...(blocks.tables !== undefined ? { tables: blocks.tables } : {}),
    ...(blocks.charts !== undefined ? { charts: blocks.charts } : {}),
    ...(blocks.sources !== undefined ? { sources: blocks.sources } : {}),
    ...(action !== undefined ? { action } : {}),
    ...(message.model !== null ? { model: message.model } : {}),
    ...(message.feedbackRating !== null ? { feedbackRating: message.feedbackRating } : {}),
  };
}

function mergeUnique<T>(
  existing: T[],
  incoming: readonly T[] | undefined,
  key: (item: T) => string,
  cap: number,
): T[] {
  if (incoming === undefined) return existing;
  const seen = new Set(existing.map(key));
  for (const item of incoming) {
    const itemKey = key(item);
    if (!seen.has(itemKey) && existing.length < cap) {
      seen.add(itemKey);
      existing.push(item);
    }
  }
  return existing;
}

function buildTitle(content: string): string {
  const clean = content.replace(/\s+/g, ' ').trim();
  return clean.length > 80 ? `${clean.slice(0, 77)}…` : clean || 'New conversation';
}

async function assertConversationOwner(
  actor: AiActor,
  conversationId: string,
): Promise<{
  id: string;
  userId: string;
  schoolId: string | null;
  role: AiActor['role'];
  title: string;
  lastMessageAt: Date;
  createdAt: Date;
}> {
  const conversation = await prisma.aiConversation.findFirst({
    where: { id: conversationId, deletedAt: null },
    select: {
      id: true,
      userId: true,
      schoolId: true,
      role: true,
      title: true,
      lastMessageAt: true,
      createdAt: true,
    },
  });
  if (conversation === null) throw new NotFoundError('Conversation not found.');
  if (conversation.userId !== actor.userId || conversation.schoolId !== actor.schoolId) {
    await recordAuditEvent({
      schoolId: actor.schoolId,
      actorId: actor.userId,
      action: AUDIT_ACTIONS.AI_TOOL_DENIED,
      entityType: 'AiConversation',
      entityId: conversationId,
      delta: { reason: 'conversation_ownership_violation' },
      ipAddress: null,
    });
    throw new ForbiddenError('You do not have access to this conversation.');
  }
  return conversation;
}

export async function createConversation(
  actor: AiActor,
  title?: string,
): Promise<AiConversationSummaryDto> {
  const conversation = await prisma.aiConversation.create({
    data: {
      userId: actor.userId,
      schoolId: actor.schoolId,
      role: actor.role,
      title: title?.trim() || 'New conversation',
      lastMessageAt: new Date(),
    },
    select: {
      id: true,
      title: true,
      role: true,
      lastMessageAt: true,
      createdAt: true,
      _count: { select: { messages: true } },
    },
  });

  await recordAuditEvent({
    schoolId: actor.schoolId,
    actorId: actor.userId,
    action: AUDIT_ACTIONS.AI_CONVERSATION_CREATED,
    entityType: 'AiConversation',
    entityId: conversation.id,
    delta: { role: actor.role },
    ipAddress: null,
  });

  return {
    id: conversation.id,
    title: conversation.title,
    role: conversation.role,
    lastMessageAt: conversation.lastMessageAt.toISOString(),
    createdAt: conversation.createdAt.toISOString(),
    messageCount: conversation._count.messages,
  };
}

export async function listConversations(
  actor: AiActor,
  options: { limit: number; cursor?: string | undefined },
): Promise<AiConversationSummaryDto[]> {
  const conversations = await prisma.aiConversation.findMany({
    where: {
      userId: actor.userId,
      schoolId: actor.schoolId,
      deletedAt: null,
      ...(options.cursor !== undefined ? { id: { lt: options.cursor } } : {}),
    },
    orderBy: [{ lastMessageAt: 'desc' }, { id: 'desc' }],
    take: options.limit,
    select: {
      id: true,
      title: true,
      role: true,
      lastMessageAt: true,
      createdAt: true,
      _count: { select: { messages: true } },
    },
  });

  return conversations.map((conversation) => ({
    id: conversation.id,
    title: conversation.title,
    role: conversation.role,
    lastMessageAt: conversation.lastMessageAt.toISOString(),
    createdAt: conversation.createdAt.toISOString(),
    messageCount: conversation._count.messages,
  }));
}

export async function getConversation(
  actor: AiActor,
  conversationId: string,
): Promise<AiConversationDto> {
  const conversation = await assertConversationOwner(actor, conversationId);
  const [messages, actions] = await Promise.all([
    prisma.aiMessage.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        role: true,
        content: true,
        blocks: true,
        model: true,
        feedbackRating: true,
        createdAt: true,
      },
    }),
    prisma.aiActionProposal.findMany({
      where: { conversationId },
      select: { id: true, status: true },
    }),
  ]);
  const statusByAction = new Map(actions.map((action) => [action.id, action.status]));

  return {
    id: conversation.id,
    title: conversation.title,
    role: conversation.role,
    lastMessageAt: conversation.lastMessageAt.toISOString(),
    createdAt: conversation.createdAt.toISOString(),
    messageCount: messages.length,
    messages: messages.map((message) => {
      const blocks = readBlocks(message.blocks);
      const status = blocks.action ? statusByAction.get(blocks.action.id) : undefined;
      return toMessageDto(message, status);
    }),
  };
}

export async function deleteConversation(
  actor: AiActor,
  conversationId: string,
  ipAddress: string | null,
): Promise<void> {
  await assertConversationOwner(actor, conversationId);
  await prisma.aiConversation.update({
    where: { id: conversationId },
    data: { deletedAt: new Date() },
  });
  await recordAuditEvent({
    schoolId: actor.schoolId,
    actorId: actor.userId,
    action: AUDIT_ACTIONS.AI_CONVERSATION_DELETED,
    entityType: 'AiConversation',
    entityId: conversationId,
    ipAddress,
  });
}

async function loadHistory(
  conversationId: string,
  beforeMessageId?: string,
): Promise<LlmMessage[]> {
  const rows = await prisma.aiMessage.findMany({
    where: {
      conversationId,
      ...(beforeMessageId !== undefined ? { id: { not: beforeMessageId } } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: aiConfig.contextMessages,
    select: { role: true, content: true, createdAt: true },
  });

  return rows.reverse().map((row) => ({
    role: row.role === 'USER' ? 'user' : 'assistant',
    content:
      row.role === 'USER'
        ? wrapUserMessage(truncateForModel(row.content, aiConfig.maxInputChars))
        : truncateForModel(row.content, 6000),
  }));
}

function toolResultContent(result: AiToolResult): string {
  const payload = JSON.stringify(result.data);
  return payload.length > 12_000 ? `${payload.slice(0, 12_000)}…[truncated]` : payload;
}

async function executeReadTool(
  actor: AiActor,
  call: LlmToolCall,
  conversationId: string,
  ipAddress: string | null,
): Promise<{
  content: string;
  result?: AiToolResult;
  trace: AiToolTraceEntry;
}> {
  const started = Date.now();
  const tool = getToolByName(call.name);

  if (tool === undefined || !isToolAllowedForActor(tool, actor)) {
    await recordAuditEvent({
      schoolId: actor.schoolId,
      actorId: actor.userId,
      action: AUDIT_ACTIONS.AI_TOOL_DENIED,
      entityType: 'AiTool',
      entityId: '00000000-0000-0000-0000-000000000000',
      delta: { tool: call.name, reason: 'tool_not_allowed_for_role', role: actor.role },
      ipAddress,
    });
    return {
      content: JSON.stringify({
        error: 'tool_not_permitted',
        message:
          'This tool is not available for your role. Answer without it or explain the limitation.',
      }),
      trace: {
        name: call.name,
        kind: 'read',
        status: 'denied',
        durationMs: Date.now() - started,
        errorCode: 'tool_not_permitted',
      },
    };
  }

  let parsedArguments: unknown;
  try {
    parsedArguments = JSON.parse(call.arguments);
  } catch {
    return {
      content: JSON.stringify({
        error: 'invalid_arguments',
        message: 'Tool arguments were not valid JSON. Re-issue the call with valid arguments.',
      }),
      trace: {
        name: call.name,
        kind: 'read',
        status: 'failed',
        durationMs: Date.now() - started,
        errorCode: 'invalid_arguments',
      },
    };
  }

  const validation = tool.inputSchema.safeParse(parsedArguments);
  if (!validation.success) {
    return {
      content: JSON.stringify({
        error: 'invalid_arguments',
        message: 'Tool arguments failed validation. Correct the arguments and try again.',
        fields: validation.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      }),
      trace: {
        name: call.name,
        kind: 'read',
        status: 'failed',
        durationMs: Date.now() - started,
        errorCode: 'invalid_arguments',
      },
    };
  }

  if (tool.kind !== 'read') {
    return {
      content: JSON.stringify({
        error: 'action_requires_confirmation',
        message: 'This tool is action-capable and must be proposed for human confirmation.',
      }),
      trace: {
        name: call.name,
        kind: tool.kind,
        status: 'denied',
        durationMs: Date.now() - started,
        errorCode: 'action_requires_confirmation',
      },
    };
  }

  try {
    const result = await tool.execute(actor, validation.data, {
      actor,
      ipAddress,
      conversationId,
    });
    await recordAuditEvent({
      schoolId: actor.schoolId,
      actorId: actor.userId,
      action: AUDIT_ACTIONS.AI_TOOL_INVOKED,
      entityType: 'AiTool',
      entityId: '00000000-0000-0000-0000-000000000000',
      delta: { tool: tool.name, kind: tool.kind, durationMs: Date.now() - started },
      ipAddress,
    });
    return {
      content: toolResultContent(result),
      result,
      trace: {
        name: tool.name,
        kind: tool.kind,
        status: 'completed',
        durationMs: Date.now() - started,
      },
    };
  } catch (error) {
    logger.warn({ err: error, tool: tool.name }, 'AI read tool failed');
    await recordAuditEvent({
      schoolId: actor.schoolId,
      actorId: actor.userId,
      action: AUDIT_ACTIONS.AI_TOOL_FAILED,
      entityType: 'AiTool',
      entityId: '00000000-0000-0000-0000-000000000000',
      delta: { tool: tool.name, error: error instanceof Error ? error.name : 'unknown' },
      ipAddress,
    });
    const isDenied = error instanceof ForbiddenError;
    return {
      content: JSON.stringify({
        error: isDenied ? 'access_denied' : 'tool_failed',
        message: isDenied
          ? 'Access to that data is not permitted for your role or scope.'
          : 'The data query failed. Explain that the data could not be retrieved; do not guess.',
      }),
      trace: {
        name: tool.name,
        kind: tool.kind,
        status: isDenied ? 'denied' : 'failed',
        durationMs: Date.now() - started,
        errorCode: isDenied ? 'access_denied' : 'tool_failed',
      },
    };
  }
}

async function executeActionProposal(
  actor: AiActor,
  call: LlmToolCall,
  conversationId: string,
  ipAddress: string | null,
): Promise<{
  content: string;
  action?: AiActionPreviewDto;
  trace: AiToolTraceEntry;
}> {
  const started = Date.now();
  const tool = getToolByName(call.name);
  if (tool === undefined || !isToolAllowedForActor(tool, actor) || tool.kind !== 'action') {
    await recordAuditEvent({
      schoolId: actor.schoolId,
      actorId: actor.userId,
      action: AUDIT_ACTIONS.AI_TOOL_DENIED,
      entityType: 'AiTool',
      entityId: '00000000-0000-0000-0000-000000000000',
      delta: { tool: call.name, reason: 'action_tool_not_allowed', role: actor.role },
      ipAddress,
    });
    return {
      content: JSON.stringify({
        error: 'tool_not_permitted',
        message: 'This action is not available for your role.',
      }),
      trace: {
        name: call.name,
        kind: 'action',
        status: 'denied',
        durationMs: Date.now() - started,
        errorCode: 'tool_not_permitted',
      },
    };
  }

  let parsedArguments: unknown;
  try {
    parsedArguments = JSON.parse(call.arguments);
  } catch {
    return {
      content: JSON.stringify({ error: 'invalid_arguments' }),
      trace: {
        name: call.name,
        kind: 'action',
        status: 'failed',
        durationMs: Date.now() - started,
        errorCode: 'invalid_arguments',
      },
    };
  }

  const validation = tool.inputSchema.safeParse(parsedArguments);
  if (!validation.success) {
    return {
      content: JSON.stringify({
        error: 'invalid_arguments',
        message: 'Action arguments failed validation. Correct them and try again.',
        fields: validation.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      }),
      trace: {
        name: call.name,
        kind: 'action',
        status: 'failed',
        durationMs: Date.now() - started,
        errorCode: 'invalid_arguments',
      },
    };
  }

  try {
    const preview = await tool.prepare(actor, validation.data, {
      actor,
      ipAddress,
      conversationId,
    });
    const expiresAt = new Date(Date.now() + aiConfig.actionTtlMinutes * 60 * 1000);
    const proposal = await prisma.aiActionProposal.create({
      data: {
        conversationId,
        userId: actor.userId,
        schoolId: actor.schoolId,
        toolName: tool.name,
        arguments: validation.data as Prisma.InputJsonValue,
        preview: preview as unknown as Prisma.InputJsonValue,
        expiresAt,
      },
    });

    await recordAuditEvent({
      schoolId: actor.schoolId,
      actorId: actor.userId,
      action: AUDIT_ACTIONS.AI_ACTION_PROPOSED,
      entityType: 'AiActionProposal',
      entityId: proposal.id,
      delta: { tool: tool.name, expiresAt: expiresAt.toISOString() },
      ipAddress,
    });

    const action: AiActionPreviewDto = {
      id: proposal.id,
      toolName: tool.name,
      title: preview.title,
      summary: preview.summary,
      changes: preview.changes,
      status: 'PENDING',
      expiresAt: expiresAt.toISOString(),
    };

    return {
      content: JSON.stringify({
        status: 'pending_confirmation',
        actionId: proposal.id,
        preview,
        instruction:
          'Present this preview to the user and ask for explicit confirmation. Do not claim the action has been executed.',
      }),
      action,
      trace: {
        name: tool.name,
        kind: 'action',
        status: 'proposed',
        durationMs: Date.now() - started,
      },
    };
  } catch (error) {
    logger.warn({ err: error, tool: tool.name }, 'AI action proposal failed');
    const isDenied = error instanceof ForbiddenError || error instanceof BadRequestError;
    await recordAuditEvent({
      schoolId: actor.schoolId,
      actorId: actor.userId,
      action: isDenied ? AUDIT_ACTIONS.AI_TOOL_DENIED : AUDIT_ACTIONS.AI_TOOL_FAILED,
      entityType: 'AiTool',
      entityId: '00000000-0000-0000-0000-000000000000',
      delta: { tool: tool.name, error: error instanceof Error ? error.name : 'unknown' },
      ipAddress,
    });
    return {
      content: JSON.stringify({
        error: isDenied ? 'access_denied' : 'action_preparation_failed',
        message: isDenied
          ? 'You are not authorised to prepare this action for that record.'
          : 'The action preview could not be prepared. Do not claim anything changed.',
      }),
      trace: {
        name: tool.name,
        kind: 'action',
        status: isDenied ? 'denied' : 'failed',
        durationMs: Date.now() - started,
        errorCode: isDenied ? 'access_denied' : 'action_preparation_failed',
      },
    };
  }
}

async function runAssistantTurn(
  actor: AiActor,
  conversation: { id: string; title: string },
  userMessage: { id: string; content: string },
  history: LlmMessage[],
  options: {
    signal?: AbortSignal | undefined;
    onEvent?: ((event: AiStreamEvent) => void) | undefined;
    ipAddress: string | null;
  },
): Promise<AiMessageDto> {
  const started = Date.now();
  const inspection = inspectUserContent(userMessage.content);

  if (isSystemPromptExtraction(inspection.flags)) {
    const content = buildRefusalMessage();
    const assistant = await prisma.aiMessage.create({
      data: {
        conversationId: conversation.id,
        role: 'ASSISTANT',
        content,
        blocks: {},
        model: 'security-control',
        latencyMs: Date.now() - started,
      },
      select: {
        id: true,
        role: true,
        content: true,
        blocks: true,
        model: true,
        feedbackRating: true,
        createdAt: true,
      },
    });
    await prisma.aiConversation.update({
      where: { id: conversation.id },
      data: { lastMessageAt: new Date() },
    });
    options.onEvent?.({
      type: 'meta',
      conversationId: conversation.id,
      messageId: assistant.id,
    });
    options.onEvent?.({ type: 'delta', text: content });
    const dto = toMessageDto(assistant);
    options.onEvent?.({ type: 'done', message: dto });
    return dto;
  }

  if (inspection.flags.length > 0) {
    await recordAuditEvent({
      schoolId: actor.schoolId,
      actorId: actor.userId,
      action: AUDIT_ACTIONS.AI_PROMPT_INJECTION_DETECTED,
      entityType: 'AiConversation',
      entityId: conversation.id,
      delta: { flags: inspection.flags },
      ipAddress: options.ipAddress,
    });
  }

  const tools = getToolsForActor(actor);
  const toolSchemas = getLlmToolSchemas(tools);
  const systemPrompt = buildSystemPrompt({
    actor,
    tools: toolSchemas,
    now: new Date(),
    injectionFlags: inspection.flags,
  });

  const messages: LlmMessage[] = [
    { role: 'system', content: systemPrompt },
    ...history,
    { role: 'user', content: wrapUserMessage(inspection.content) },
  ];

  const provider = getLlmProvider();
  const assistantMessageId = randomUUID();
  options.onEvent?.({
    type: 'meta',
    conversationId: conversation.id,
    messageId: assistantMessageId,
  });

  let accumulated = '';
  let usage: LlmUsage | undefined;
  let model: string | undefined;
  const trace: AiToolTraceEntry[] = [];
  const metrics: AiMetricDto[] = [];
  const tables: AiTableDto[] = [];
  const charts: AiChartDto[] = [];
  const sources: AiSourceDto[] = [];
  let primaryAction: AiActionPreviewDto | undefined;

  for (let iteration = 0; iteration < aiConfig.maxToolIterations; iteration += 1) {
    const turn: Awaited<ReturnType<typeof collectTurn>> | undefined = await collectTurn(
      provider,
      messages,
      toolSchemas,
      options,
      (text) => {
        accumulated += text;
      },
    );
    if (turn === undefined) break;
    if (turn.usage !== undefined) {
      usage = usage ?? { promptTokens: 0, completionTokens: 0, totalTokens: 0 };
      usage = {
        promptTokens: usage.promptTokens + turn.usage.promptTokens,
        completionTokens: usage.completionTokens + turn.usage.completionTokens,
        totalTokens: usage.totalTokens + turn.usage.totalTokens,
      };
    }
    if (turn.model !== undefined) model = turn.model;

    if (turn.toolCalls.length === 0) break;

    messages.push({
      role: 'assistant',
      content: turn.content,
      toolCalls: turn.toolCalls,
    });

    for (const call of turn.toolCalls.slice(0, 3)) {
      options.onEvent?.({ type: 'tool', name: call.name, status: 'started' });
      const outcome =
        getToolByName(call.name)?.kind === 'action'
          ? await executeActionProposal(actor, call, conversation.id, options.ipAddress)
          : await executeReadTool(actor, call, conversation.id, options.ipAddress);

      trace.push(outcome.trace);
      if ('result' in outcome && outcome.result !== undefined) {
        mergeUnique(metrics, outcome.result.metrics, (metric) => metric.label, 8);
        mergeUnique(
          tables,
          outcome.result.tables,
          (table) => table.title ?? table.columns.join('|'),
          3,
        );
        mergeUnique(charts, outcome.result.charts, (chart) => chart.title, 2);
        mergeUnique(sources, outcome.result.sources, (entry) => `${entry.tool}:${entry.label}`, 8);
      }
      if ('action' in outcome && outcome.action !== undefined && primaryAction === undefined) {
        primaryAction = outcome.action;
      }

      messages.push({
        role: 'tool',
        toolCallId: call.id,
        content: outcome.content,
      });
      options.onEvent?.({
        type: 'tool',
        name: call.name,
        status: outcome.trace.status === 'completed' ? 'completed' : 'completed',
      });
    }
  }

  let content = redactSensitiveOutput(accumulated).trim();
  if (content.length === 0) {
    if (primaryAction) {
      content = 'The action is ready for your review. Confirm it below to apply the change, or cancel it.';
    } else if (
      metrics.length > 0 ||
      tables.length > 0 ||
      charts.length > 0 ||
      sources.length > 0
    ) {
      // Provide a summary of available data from tool results
      const dataParts: string[] = [];
      if (metrics.length > 0) {
        const metricSummaries = metrics
          .map((m) => `${m.label}: ${m.value}`)
          .join(', ');
        dataParts.push(`Key metrics: ${metricSummaries}`);
      }
      if (tables.length > 0) {
        dataParts.push('Assignment and course completion data is available.');
      }
      if (charts.length > 0) {
        dataParts.push('Performance visualizations are available.');
      }
      if (sources.length > 0) {
        dataParts.push('Data source: ' + sources.map((s) => s.tool).join(', '));
      }
      content = dataParts.length > 0 ? dataParts.join('. ') + '.' : '';
    }
    if (content.length === 0) {
      content =
        'I could not generate a response for this request. No data was changed. Please rephrase the question or try again.';
    }
  }
  if (content.length > MAX_CONTENT_CHARS) content = `${content.slice(0, MAX_CONTENT_CHARS)}…`;

  const blocks: StoredBlocks = {
    ...(metrics.length > 0 ? { metrics } : {}),
    ...(tables.length > 0 ? { tables } : {}),
    ...(charts.length > 0 ? { charts } : {}),
    ...(sources.length > 0 ? { sources } : {}),
    ...(primaryAction !== undefined ? { action: primaryAction } : {}),
  };

  const assistant = await prisma.aiMessage.create({
    data: {
      id: assistantMessageId,
      conversationId: conversation.id,
      role: 'ASSISTANT',
      content,
      blocks: blocks as unknown as Prisma.InputJsonValue,
      toolTrace: trace as unknown as Prisma.InputJsonValue,
      ...(usage !== undefined ? { usage: usage as unknown as Prisma.InputJsonValue } : {}),
      ...(model !== undefined ? { model } : {}),
      latencyMs: Date.now() - started,
    },
    select: {
      id: true,
      role: true,
      content: true,
      blocks: true,
      model: true,
      feedbackRating: true,
      createdAt: true,
    },
  });

  await prisma.aiConversation.update({
    where: { id: conversation.id },
    data: {
      lastMessageAt: new Date(),
      ...(conversation.title === 'New conversation'
        ? { title: buildTitle(userMessage.content) }
        : {}),
    },
  });

  await recordAuditEvent({
    schoolId: actor.schoolId,
    actorId: actor.userId,
    action: AUDIT_ACTIONS.AI_MESSAGE_SENT,
    entityType: 'AiConversation',
    entityId: conversation.id,
    delta: {
      role: actor.role,
      inputChars: userMessage.content.length,
      outputChars: content.length,
      tools: trace.map((entry) => entry.name),
      promptInjectionFlags: inspection.flags,
      ...(usage !== undefined ? { usage } : {}),
    },
    ipAddress: options.ipAddress,
  });

  const dto = toMessageDto(assistant);
  options.onEvent?.({ type: 'done', message: dto });
  return dto;
}

async function collectTurn(
  provider: ReturnType<typeof getLlmProvider>,
  messages: LlmMessage[],
  toolSchemas: ReturnType<typeof getLlmToolSchemas>,
  options: {
    signal?: AbortSignal | undefined;
    onEvent?: ((event: AiStreamEvent) => void) | undefined;
  },
  onDelta: (text: string) => void,
) {
  let final: LlmAssistantTurn | undefined;
  for await (const event of provider.stream({
    messages,
    tools: toolSchemas,
    ...(options.signal !== undefined ? { signal: options.signal } : {}),
  })) {
    if (event.type === 'text_delta') {
      onDelta(event.text);
      options.onEvent?.({ type: 'delta', text: event.text });
    } else {
      final = event.turn;
    }
  }
  return final;
}

export async function sendMessage(
  actor: AiActor,
  input: {
    conversationId?: string | undefined;
    content: string;
    stream: boolean;
  },
  options: {
    signal?: AbortSignal | undefined;
    onEvent?: ((event: AiStreamEvent) => void) | undefined;
    ipAddress: string | null;
  },
): Promise<{ conversationId: string; userMessage: AiMessageDto; assistantMessage: AiMessageDto }> {
  const content = input.content.trim();
  if (content.length === 0) throw new BadRequestError('Message cannot be empty.');
  if (content.length > aiConfig.maxInputChars) {
    throw new BadRequestError(`Message must be ${aiConfig.maxInputChars} characters or fewer.`);
  }

  let conversation: { id: string; title: string };
  if (input.conversationId !== undefined) {
    conversation = await assertConversationOwner(actor, input.conversationId);
  } else {
    const created = await prisma.aiConversation.create({
      data: {
        userId: actor.userId,
        schoolId: actor.schoolId,
        role: actor.role,
        title: 'New conversation',
        lastMessageAt: new Date(),
      },
      select: { id: true, title: true },
    });
    conversation = created;
    await recordAuditEvent({
      schoolId: actor.schoolId,
      actorId: actor.userId,
      action: AUDIT_ACTIONS.AI_CONVERSATION_CREATED,
      entityType: 'AiConversation',
      entityId: created.id,
      delta: { role: actor.role },
      ipAddress: options.ipAddress,
    });
  }

  const userMessage = await prisma.aiMessage.create({
    data: {
      conversationId: conversation.id,
      role: 'USER',
      content,
    },
    select: {
      id: true,
      role: true,
      content: true,
      blocks: true,
      model: true,
      feedbackRating: true,
      createdAt: true,
    },
  });

  const history = await loadHistory(conversation.id, userMessage.id);
  const assistantMessage = await runAssistantTurn(
    actor,
    conversation,
    { id: userMessage.id, content },
    history,
    {
      ...(options.signal !== undefined ? { signal: options.signal } : {}),
      ...(options.onEvent !== undefined ? { onEvent: options.onEvent } : {}),
      ipAddress: options.ipAddress,
    },
  );

  return {
    conversationId: conversation.id,
    userMessage: toMessageDto(userMessage),
    assistantMessage,
  };
}

export async function regenerateResponse(
  actor: AiActor,
  conversationId: string,
  options: {
    signal?: AbortSignal | undefined;
    onEvent?: ((event: AiStreamEvent) => void) | undefined;
    ipAddress: string | null;
  },
): Promise<AiMessageDto> {
  const conversation = await assertConversationOwner(actor, conversationId);
  const lastUserMessage = await prisma.aiMessage.findFirst({
    where: { conversationId, role: 'USER' },
    orderBy: { createdAt: 'desc' },
    select: { id: true, content: true, createdAt: true },
  });
  if (lastUserMessage === null) {
    throw new ConflictError('There is no user message to regenerate.');
  }

  await prisma.aiMessage.deleteMany({
    where: {
      conversationId,
      role: 'ASSISTANT',
      createdAt: { gte: lastUserMessage.createdAt },
    },
  });
  await prisma.aiActionProposal.deleteMany({
    where: { conversationId, status: 'PENDING' },
  });

  const history = await loadHistory(conversationId, lastUserMessage.id);
  return runAssistantTurn(
    actor,
    conversation,
    { id: lastUserMessage.id, content: lastUserMessage.content },
    history,
    {
      ...(options.signal !== undefined ? { signal: options.signal } : {}),
      ...(options.onEvent !== undefined ? { onEvent: options.onEvent } : {}),
      ipAddress: options.ipAddress,
    },
  );
}

export async function confirmAction(
  actor: AiActor,
  conversationId: string,
  actionId: string,
  ipAddress: string | null,
): Promise<{ message: AiMessageDto; result: unknown }> {
  await assertConversationOwner(actor, conversationId);
  const proposal = await prisma.aiActionProposal.findFirst({
    where: { id: actionId, conversationId, userId: actor.userId },
  });
  if (proposal === null) throw new NotFoundError('Action proposal not found.');
  if (proposal.status !== 'PENDING') {
    throw new ConflictError('This action proposal is no longer pending.');
  }
  if (proposal.expiresAt <= new Date()) {
    await prisma.aiActionProposal.update({
      where: { id: proposal.id },
      data: { status: 'EXPIRED' },
    });
    throw new ConflictError(
      'This action proposal has expired. Ask the assistant to prepare it again.',
    );
  }

  const tool = getToolByName(proposal.toolName);
  if (tool === undefined || tool.kind !== 'action' || !isToolAllowedForActor(tool, actor)) {
    await recordAuditEvent({
      schoolId: actor.schoolId,
      actorId: actor.userId,
      action: AUDIT_ACTIONS.AI_TOOL_DENIED,
      entityType: 'AiActionProposal',
      entityId: proposal.id,
      delta: { tool: proposal.toolName, reason: 'action_not_allowed_at_confirmation' },
      ipAddress,
    });
    throw new ForbiddenError('You are no longer authorised to execute this action.');
  }

  const validation = tool.inputSchema.safeParse(proposal.arguments);
  if (!validation.success) {
    throw new BadRequestError('The stored action arguments are no longer valid.');
  }

  try {
    const result = await tool.execute(actor, validation.data, {
      actor,
      ipAddress,
      conversationId,
    });
    await prisma.aiActionProposal.update({
      where: { id: proposal.id },
      data: {
        status: 'EXECUTED',
        executedAt: new Date(),
        result: result.data as Prisma.InputJsonValue,
      },
    });

    const message = await prisma.aiMessage.create({
      data: {
        conversationId,
        role: 'ASSISTANT',
        content: `Action confirmed. ${result.summary}`,
        blocks: {
          sources: [
            {
              tool: proposal.toolName,
              label: 'Confirmed action',
              dataAsOf: nowIso(),
            },
          ],
        } as Prisma.InputJsonValue,
        model: 'action-execution',
      },
      select: {
        id: true,
        role: true,
        content: true,
        blocks: true,
        model: true,
        feedbackRating: true,
        createdAt: true,
      },
    });

    await prisma.aiConversation.update({
      where: { id: conversationId },
      data: { lastMessageAt: new Date() },
    });

    await recordAuditEvent({
      schoolId: actor.schoolId,
      actorId: actor.userId,
      action: AUDIT_ACTIONS.AI_ACTION_CONFIRMED,
      entityType: 'AiActionProposal',
      entityId: proposal.id,
      delta: { tool: proposal.toolName },
      ipAddress,
    });

    return { message: toMessageDto(message), result: result.data };
  } catch (error) {
    const safeError =
      error instanceof ForbiddenError
        ? 'Authorisation failed at execution time.'
        : 'The action could not be completed.';
    await prisma.aiActionProposal.update({
      where: { id: proposal.id },
      data: {
        status: 'FAILED',
        error: error instanceof Error ? error.name : 'unknown',
      },
    });
    await recordAuditEvent({
      schoolId: actor.schoolId,
      actorId: actor.userId,
      action: AUDIT_ACTIONS.AI_ACTION_FAILED,
      entityType: 'AiActionProposal',
      entityId: proposal.id,
      delta: { tool: proposal.toolName, error: error instanceof Error ? error.name : 'unknown' },
      ipAddress,
    });
    throw new ConflictError(safeError);
  }
}

export async function rejectAction(
  actor: AiActor,
  conversationId: string,
  actionId: string,
  ipAddress: string | null,
): Promise<void> {
  await assertConversationOwner(actor, conversationId);
  const proposal = await prisma.aiActionProposal.findFirst({
    where: { id: actionId, conversationId, userId: actor.userId, status: 'PENDING' },
  });
  if (proposal === null) throw new NotFoundError('Pending action proposal not found.');
  await prisma.aiActionProposal.update({
    where: { id: proposal.id },
    data: { status: 'REJECTED' },
  });
  await recordAuditEvent({
    schoolId: actor.schoolId,
    actorId: actor.userId,
    action: AUDIT_ACTIONS.AI_ACTION_REJECTED,
    entityType: 'AiActionProposal',
    entityId: proposal.id,
    delta: { tool: proposal.toolName },
    ipAddress,
  });
}

export async function submitFeedback(
  actor: AiActor,
  conversationId: string,
  messageId: string,
  input: { rating: 'UP' | 'DOWN'; note?: string | undefined },
  ipAddress: string | null,
): Promise<AiMessageDto> {
  await assertConversationOwner(actor, conversationId);
  const message = await prisma.aiMessage.findFirst({
    where: { id: messageId, conversationId, role: 'ASSISTANT' },
    select: {
      id: true,
      role: true,
      content: true,
      blocks: true,
      model: true,
      feedbackRating: true,
      createdAt: true,
    },
  });
  if (message === null) throw new NotFoundError('Assistant message not found.');

  const updated = await prisma.aiMessage.update({
    where: { id: messageId },
    data: {
      feedbackRating: input.rating,
      ...(input.note !== undefined ? { feedbackNote: input.note } : {}),
    },
    select: {
      id: true,
      role: true,
      content: true,
      blocks: true,
      model: true,
      feedbackRating: true,
      createdAt: true,
    },
  });

  await recordAuditEvent({
    schoolId: actor.schoolId,
    actorId: actor.userId,
    action: AUDIT_ACTIONS.AI_FEEDBACK_SUBMITTED,
    entityType: 'AiMessage',
    entityId: messageId,
    delta: { rating: input.rating, hasNote: input.note !== undefined },
    ipAddress,
  });

  return toMessageDto(updated);
}

export async function getUsageSummary(actor: AiActor, days: number): Promise<AiUsageSummaryDto> {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const conversations = await prisma.aiConversation.findMany({
    where: { userId: actor.userId, deletedAt: null },
    select: {
      id: true,
      lastMessageAt: true,
      messages: {
        where: { createdAt: { gte: since } },
        select: { role: true, usage: true, toolTrace: true, createdAt: true },
      },
    },
  });

  let messages = 0;
  let toolInvocations = 0;
  let promptTokens = 0;
  let completionTokens = 0;
  let lastRequestAt: Date | null = null;

  for (const conversation of conversations) {
    if (conversation.lastMessageAt >= since) {
      if (lastRequestAt === null || conversation.lastMessageAt > lastRequestAt) {
        lastRequestAt = conversation.lastMessageAt;
      }
    }
    for (const message of conversation.messages) {
      messages += 1;
      if (Array.isArray(message.toolTrace)) toolInvocations += message.toolTrace.length;
      const usage = asRecord(message.usage);
      if (usage !== null) {
        promptTokens += typeof usage['promptTokens'] === 'number' ? usage['promptTokens'] : 0;
        completionTokens +=
          typeof usage['completionTokens'] === 'number' ? usage['completionTokens'] : 0;
      }
    }
  }

  const pendingActions = await prisma.aiActionProposal.count({
    where: {
      userId: actor.userId,
      status: 'PENDING',
      expiresAt: { gt: new Date() },
    },
  });

  return {
    periodDays: days,
    conversations: conversations.filter((conversation) => conversation.lastMessageAt >= since)
      .length,
    messages,
    toolInvocations,
    pendingActions,
    promptTokens,
    completionTokens,
    lastRequestAt: lastRequestAt?.toISOString() ?? null,
  };
}

export async function purgeExpiredAiData(
  now = new Date(),
): Promise<{ conversations: number; actions: number }> {
  const cutoff = new Date(now.getTime() - aiConfig.retentionDays * 24 * 60 * 60 * 1000);
  const expiredActions = await prisma.aiActionProposal.updateMany({
    where: { status: 'PENDING', expiresAt: { lte: now } },
    data: { status: 'EXPIRED' },
  });
  const expiredConversations = await prisma.aiConversation.deleteMany({
    where: { lastMessageAt: { lt: cutoff } },
  });

  if (expiredConversations.count > 0 || expiredActions.count > 0) {
    await recordAuditEvent({
      schoolId: null,
      actorId: null,
      action: AUDIT_ACTIONS.AI_RETENTION_PURGED,
      entityType: 'AiConversation',
      delta: {
        conversations: expiredConversations.count,
        actions: expiredActions.count,
        retentionDays: aiConfig.retentionDays,
      },
    });
  }

  return { conversations: expiredConversations.count, actions: expiredActions.count };
}

export { getSuggestedPrompts };
export { resolveAiActor };
export { UnauthorizedError };
