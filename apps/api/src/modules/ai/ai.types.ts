import type { UserRole } from '@prisma/client';
import type { AiChartDto, AiMetricDto, AiSourceDto, AiTableDto } from '@fsd-sdg4/contracts';
import type { z } from '@fsd-sdg4/validation';
import type { Permission } from '../identity/permissions.js';

/**
 * Authoritative, server-resolved AI actor context.
 * Every field is derived from the authenticated session and database records —
 * never from model output or frontend-supplied identifiers.
 */
export interface AiActor {
  userId: string;
  role: UserRole;
  schoolId: string | null;
  email: string;
  displayName: string;
  schoolName: string | null;
  permissions: readonly Permission[];
  teacherProfileId?: string;
  studentProfileId?: string;
  linkedChildren: readonly AiLinkedChild[];
}

export interface AiLinkedChild {
  id: string;
  firstName: string;
  lastName: string;
  studentIdNumber: string;
}

export interface AiToolResult {
  /** Minimal structured data returned to the model. */
  data: unknown;
  metrics?: readonly AiMetricDto[];
  tables?: readonly AiTableDto[];
  charts?: readonly AiChartDto[];
  sources: readonly AiSourceDto[];
}

export interface AiToolContext {
  actor: AiActor;
  ipAddress: string | null;
  conversationId: string;
}

export interface AiReadToolDefinition {
  kind: 'read';
  name: string;
  description: string;
  roles: readonly UserRole[];
  /** Any-of permission requirement; the role must hold at least one. */
  permissions: readonly Permission[];
  inputSchema: z.ZodTypeAny;
  execute: (actor: AiActor, input: unknown, context: AiToolContext) => Promise<AiToolResult>;
}

export interface AiActionPreview {
  title: string;
  summary: string;
  changes: Array<{ label: string; value: string }>;
}

export interface AiActionToolDefinition {
  kind: 'action';
  name: string;
  description: string;
  roles: readonly UserRole[];
  /** Any-of permission requirement; the role must hold at least one. */
  permissions: readonly Permission[];
  inputSchema: z.ZodTypeAny;
  /** Builds a human-readable preview; MUST NOT mutate data. */
  prepare: (actor: AiActor, input: unknown, context: AiToolContext) => Promise<AiActionPreview>;
  /** Executes only after explicit human confirmation and fresh authorization. */
  execute: (
    actor: AiActor,
    input: unknown,
    context: AiToolContext,
  ) => Promise<{ summary: string; data: unknown }>;
}

export type AiToolDefinition = AiReadToolDefinition | AiActionToolDefinition;

export interface LlmToolSchema {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface LlmToolCall {
  id: string;
  name: string;
  arguments: string;
}

export interface LlmMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  toolCallId?: string;
  toolCalls?: LlmToolCall[];
}

export interface LlmUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface LlmAssistantTurn {
  content: string;
  toolCalls: LlmToolCall[];
  usage?: LlmUsage;
  model?: string;
}

export type LlmStreamEvent =
  { type: 'text_delta'; text: string } | { type: 'done'; turn: LlmAssistantTurn };

export interface LlmRequest {
  messages: LlmMessage[];
  tools: LlmToolSchema[];
  signal?: AbortSignal;
}

export interface LlmProvider {
  readonly name: string;
  readonly model: string;
  stream(request: LlmRequest): AsyncGenerator<LlmStreamEvent, void, unknown>;
}

export interface AiToolTraceEntry {
  name: string;
  kind: 'read' | 'action';
  status: 'completed' | 'denied' | 'failed' | 'proposed';
  durationMs: number;
  errorCode?: string;
}
