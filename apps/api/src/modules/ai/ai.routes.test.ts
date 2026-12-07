import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import type { NextFunction, Request, Response } from 'express';
import { API_ROUTES } from '@fsd-sdg4/contracts';
import { ForbiddenError, UnauthorizedError } from '../../shared/errors/appError.js';
import { AiProviderError } from './ai.provider.js';
import { getPermissionsForRole } from '../identity/permissions.js';

const aiState = vi.hoisted(() => ({ enabled: true }));

vi.mock('./ai.config.js', () => ({
  aiConfig: {
    enabled: true,
    provider: 'stub',
    baseUrl: 'http://localhost',
    apiKey: '',
    model: 'stub-model',
    temperature: 0.2,
    maxOutputTokens: 1000,
    maxToolIterations: 4,
    maxInputChars: 4000,
    contextMessages: 16,
    retentionDays: 30,
    requestsPerMinute: 1000,
    timeoutMs: 1000,
    actionTtlMinutes: 15,
  },
  isAiEnabled: () => aiState.enabled,
}));

vi.mock('../../middleware/authenticate.js', () => ({
  authenticate: (req: Request, _res: Response, next: NextFunction): void => {
    const roleHeader = req.get('x-test-role');
    if (!roleHeader) {
      next(new UnauthorizedError('Authentication required.'));
      return;
    }
    const role = roleHeader as 'SUPER_ADMIN' | 'SCHOOL_ADMIN' | 'TEACHER' | 'STUDENT' | 'PARENT';
    req.auth = {
      userId: '10000000-0000-4000-8000-000000000021',
      sessionId: '22222222-2222-4222-8222-222222222222',
      role,
      email: 'user@greenfield.example.invalid',
      schoolId: role === 'SUPER_ADMIN' ? null : '10000000-0000-4000-8000-000000000001',
      permissions: getPermissionsForRole(role),
    };
    next();
  },
}));

const mockActor = vi.hoisted(() => ({
  userId: '10000000-0000-4000-8000-000000000021',
  role: 'TEACHER',
  schoolId: '10000000-0000-4000-8000-000000000001',
  email: 'teacher@greenfield.example.invalid',
  displayName: 'Elena Coach',
  schoolName: 'Greenfield Primary School',
  permissions: [] as string[],
  teacherProfileId: '10000000-0000-4000-8000-000000000131',
  linkedChildren: [] as unknown[],
}));

vi.mock('./ai.context.js', () => ({
  resolveAiActor: vi.fn().mockResolvedValue(mockActor),
}));

vi.mock('../audit/audit.service.js', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return { ...actual, recordAuditEvent: vi.fn().mockResolvedValue(undefined) };
});

const mockService = vi.hoisted(() => ({
  getSuggestedPrompts: vi.fn(),
  getUsageSummary: vi.fn(),
  listConversations: vi.fn(),
  createConversation: vi.fn(),
  getConversation: vi.fn(),
  deleteConversation: vi.fn(),
  sendMessage: vi.fn(),
  regenerateResponse: vi.fn(),
  submitFeedback: vi.fn(),
  confirmAction: vi.fn(),
  rejectAction: vi.fn(),
}));

vi.mock('./ai.service.js', () => mockService);

import { createApp } from '../../app.js';

const app = createApp({ enableRateLimit: false });

const CONVERSATION_ID = '10000000-0000-4000-8000-000000000501';
const MESSAGE_ID = '10000000-0000-4000-8000-000000000601';
const ACTION_ID = '10000000-0000-4000-8000-000000000701';

const sampleMessage = {
  id: MESSAGE_ID,
  role: 'ASSISTANT' as const,
  content: 'Attendance was 92%.',
  createdAt: new Date().toISOString(),
};

describe('AI assistant API routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    aiState.enabled = true;
  });

  it('rejects unauthenticated requests with 401', async () => {
    const res = await request(app).get(API_ROUTES.AI.SUGGESTIONS);
    expect(res.status).toBe(401);
  });

  it('returns role-based suggestions for an authenticated user', async () => {
    mockService.getSuggestedPrompts.mockReturnValue([
      { id: 'teacher-performance', label: 'Class performance', prompt: 'Summarise my classes' },
    ]);
    const res = await request(app).get(API_ROUTES.AI.SUGGESTIONS).set('x-test-role', 'TEACHER');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(mockService.getSuggestedPrompts).toHaveBeenCalledWith('TEACHER');
  });

  it('passes the current page path to suggestion resolution', async () => {
    mockService.getSuggestedPrompts.mockReturnValue([]);
    const res = await request(app)
      .get(`${API_ROUTES.AI.SUGGESTIONS}?path=%2Fteacher%2Fassignments`)
      .set('x-test-role', 'TEACHER');
    expect(res.status).toBe(200);
    expect(mockService.getSuggestedPrompts).toHaveBeenCalledWith('TEACHER', '/teacher/assignments');
  });

  it('rejects an oversized suggestion path with a validation error', async () => {
    const res = await request(app)
      .get(`${API_ROUTES.AI.SUGGESTIONS}?path=${'a'.repeat(300)}`)
      .set('x-test-role', 'TEACHER');
    expect(res.status).toBe(422);
  });

  it('maps a provider rate limit to a 429 response', async () => {
    mockService.listConversations.mockRejectedValueOnce(new AiProviderError('rate limited', 429));
    const res = await request(app).get(API_ROUTES.AI.CONVERSATIONS).set('x-test-role', 'TEACHER');
    expect(res.status).toBe(429);
  });

  it('returns 503 when the assistant is disabled', async () => {
    aiState.enabled = false;
    const res = await request(app).get(API_ROUTES.AI.SUGGESTIONS).set('x-test-role', 'TEACHER');
    expect(res.status).toBe(503);
  });

  it('reports AI status', async () => {
    const res = await request(app).get(API_ROUTES.AI.STATUS).set('x-test-role', 'TEACHER');
    expect(res.status).toBe(200);
    expect(res.body.data.enabled).toBe(true);
    expect(res.body.data.streaming).toBe(true);
  });

  it('creates a conversation with a JSON request', async () => {
    mockService.createConversation.mockResolvedValue({
      id: CONVERSATION_ID,
      title: 'New conversation',
      role: 'TEACHER',
      lastMessageAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      messageCount: 0,
    });
    const res = await request(app)
      .post(API_ROUTES.AI.CONVERSATIONS)
      .set('x-test-role', 'TEACHER')
      .send({ title: 'Fractions' });
    expect(res.status).toBe(201);
    expect(res.body.data.id).toBe(CONVERSATION_ID);
  });

  it('blocks a state-changing request that fails CSRF checks', async () => {
    const res = await request(app)
      .post(API_ROUTES.AI.CONVERSATIONS)
      .set('x-test-role', 'TEACHER')
      .set('Content-Type', 'text/plain')
      .send('not json');
    expect(res.status).toBe(403);
  });

  it('returns 403 when a conversation is not owned by the user', async () => {
    mockService.getConversation.mockRejectedValueOnce(
      new ForbiddenError('You do not have access to this conversation.'),
    );
    const res = await request(app)
      .get(`/api/v1/ai/conversations/${CONVERSATION_ID}`)
      .set('x-test-role', 'TEACHER');
    expect(res.status).toBe(403);
  });

  it('rejects an empty message with a validation error', async () => {
    const res = await request(app)
      .post(`/api/v1/ai/conversations/${CONVERSATION_ID}/messages`)
      .set('x-test-role', 'TEACHER')
      .send({ content: '   ', stream: false });
    expect(res.status).toBe(422);
  });

  it('streams assistant output as Server-Sent Events', async () => {
    mockService.sendMessage.mockImplementation(async (_actor, _input, options) => {
      options.onEvent?.({ type: 'meta', conversationId: CONVERSATION_ID, messageId: MESSAGE_ID });
      options.onEvent?.({ type: 'delta', text: 'Hello' });
      options.onEvent?.({ type: 'done', message: sampleMessage });
      return {
        conversationId: CONVERSATION_ID,
        userMessage: { ...sampleMessage, role: 'USER' },
        assistantMessage: sampleMessage,
      };
    });

    const res = await request(app)
      .post(`/api/v1/ai/conversations/${CONVERSATION_ID}/messages`)
      .set('x-test-role', 'TEACHER')
      .set('Accept', 'text/event-stream')
      .send({ content: 'How is attendance?', stream: true });

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/event-stream');
    expect(res.text).toContain('event: delta');
    expect(res.text).toContain('event: done');
    expect(res.text).toContain('Hello');
  });

  it('emits an SSE error event when the provider fails mid-stream', async () => {
    mockService.sendMessage.mockRejectedValueOnce(new Error('provider down'));
    const res = await request(app)
      .post(`/api/v1/ai/conversations/${CONVERSATION_ID}/messages`)
      .set('x-test-role', 'TEACHER')
      .set('Accept', 'text/event-stream')
      .send({ content: 'How is attendance?', stream: true });
    expect(res.status).toBe(200);
    expect(res.text).toContain('event: error');
  });

  it('confirms a proposed action through the service', async () => {
    mockService.confirmAction.mockResolvedValue({
      message: { ...sampleMessage, content: 'Action confirmed.' },
      result: { assignmentId: 'a1' },
    });
    const res = await request(app)
      .post(`/api/v1/ai/conversations/${CONVERSATION_ID}/actions/${ACTION_ID}/confirm`)
      .set('x-test-role', 'TEACHER')
      .send({});
    expect(res.status).toBe(200);
    expect(mockService.confirmAction).toHaveBeenCalledOnce();
  });

  it('rejects a proposed action through the service', async () => {
    mockService.rejectAction.mockResolvedValue(undefined);
    const res = await request(app)
      .post(`/api/v1/ai/conversations/${CONVERSATION_ID}/actions/${ACTION_ID}/reject`)
      .set('x-test-role', 'TEACHER')
      .send({});
    expect(res.status).toBe(200);
    expect(mockService.rejectAction).toHaveBeenCalledOnce();
  });

  it('submits message feedback', async () => {
    mockService.submitFeedback.mockResolvedValue({ ...sampleMessage, feedbackRating: 'UP' });
    const res = await request(app)
      .post(`/api/v1/ai/conversations/${CONVERSATION_ID}/messages/${MESSAGE_ID}/feedback`)
      .set('x-test-role', 'TEACHER')
      .send({ rating: 'UP' });
    expect(res.status).toBe(200);
    expect(mockService.submitFeedback).toHaveBeenCalledOnce();
  });
});
