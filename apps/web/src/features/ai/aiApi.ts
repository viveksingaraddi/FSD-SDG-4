import type {
  AiConversationDto,
  AiConversationSummaryDto,
  AiMessageDto,
  AiStatusDto,
  AiStreamEvent,
  AiSuggestedPromptDto,
  AiUsageSummaryDto,
} from '@fsd-sdg4/contracts';
import { API_ROUTES } from '@fsd-sdg4/contracts';
import { apiDelete, apiGet, apiPost, ApiClientError } from '@/lib/apiClient';

function getApiBaseUrl(): string {
  const configured = import.meta.env['VITE_API_BASE_URL'] as string | undefined;
  if (configured !== undefined && configured.trim().length > 0) {
    return configured.replace(/\/+$/, '');
  }
  return '';
}

export async function fetchAiStatus(): Promise<AiStatusDto> {
  return apiGet<AiStatusDto>(API_ROUTES.AI.STATUS);
}

export async function fetchAiSuggestions(path?: string): Promise<AiSuggestedPromptDto[]> {
  const suffix = path !== undefined && path.length > 0 ? `?path=${encodeURIComponent(path)}` : '';
  return apiGet<AiSuggestedPromptDto[]>(`${API_ROUTES.AI.SUGGESTIONS}${suffix}`);
}

export async function fetchAiConversations(limit = 20): Promise<AiConversationSummaryDto[]> {
  return apiGet<AiConversationSummaryDto[]>(
    `${API_ROUTES.AI.CONVERSATIONS}?limit=${encodeURIComponent(String(limit))}`,
  );
}

export async function fetchAiConversation(conversationId: string): Promise<AiConversationDto> {
  return apiGet<AiConversationDto>(
    API_ROUTES.AI.CONVERSATION.replace(':conversationId', conversationId),
  );
}

export async function createAiConversation(title?: string): Promise<AiConversationSummaryDto> {
  return apiPost<AiConversationSummaryDto>(
    API_ROUTES.AI.CONVERSATIONS,
    title !== undefined ? { title } : {},
  );
}

export async function deleteAiConversation(conversationId: string): Promise<void> {
  await apiDelete<{ deleted: boolean }>(
    API_ROUTES.AI.CONVERSATION.replace(':conversationId', conversationId),
  );
}

export async function fetchAiUsage(days = 30): Promise<AiUsageSummaryDto> {
  return apiGet<AiUsageSummaryDto>(
    `${API_ROUTES.AI.USAGE}?days=${encodeURIComponent(String(days))}`,
  );
}

export async function submitAiFeedback(
  conversationId: string,
  messageId: string,
  rating: 'UP' | 'DOWN',
): Promise<AiMessageDto> {
  return apiPost<AiMessageDto>(
    API_ROUTES.AI.MESSAGE_FEEDBACK.replace(':conversationId', conversationId).replace(
      ':messageId',
      messageId,
    ),
    { rating },
  );
}

export async function confirmAiAction(
  conversationId: string,
  actionId: string,
): Promise<{ message: AiMessageDto; result: unknown }> {
  return apiPost<{ message: AiMessageDto; result: unknown }>(
    API_ROUTES.AI.ACTION_CONFIRM.replace(':conversationId', conversationId).replace(
      ':actionId',
      actionId,
    ),
    {},
  );
}

export async function rejectAiAction(conversationId: string, actionId: string): Promise<void> {
  await apiPost<{ rejected: boolean }>(
    API_ROUTES.AI.ACTION_REJECT.replace(':conversationId', conversationId).replace(
      ':actionId',
      actionId,
    ),
    {},
  );
}

interface StreamHandlers {
  onEvent: (event: AiStreamEvent) => void;
  signal?: AbortSignal | undefined;
}

/**
 * Streams assistant events from the API as Server-Sent Events.
 * Uses `fetch` because the shared JSON client buffers the whole body.
 */
export async function streamAiMessage(
  conversationId: string,
  content: string,
  handlers: StreamHandlers,
): Promise<void> {
  const response = await fetch(
    `${getApiBaseUrl()}${API_ROUTES.AI.MESSAGES.replace(':conversationId', conversationId)}`,
    {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({ content, stream: true }),
      ...(handlers.signal !== undefined ? { signal: handlers.signal } : {}),
    },
  );

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as {
      detail?: string;
      title?: string;
      status?: number;
    } | null;
    throw new ApiClientError({
      success: false,
      type: 'about:blank',
      title: payload?.title ?? 'Request Failed',
      status: payload?.status ?? response.status,
      detail:
        payload?.detail ??
        `The assistant request failed with HTTP ${response.status}. Please try again.`,
    });
  }

  if (response.body === null) {
    throw new ApiClientError({
      success: false,
      type: 'about:blank',
      title: 'Stream Unavailable',
      status: 502,
      detail: 'The assistant response stream was empty. Please try again.',
    });
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let boundary = buffer.indexOf('\n\n');
    while (boundary !== -1) {
      const rawBlock = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);
      boundary = buffer.indexOf('\n\n');

      let eventName = 'message';
      const dataLines: string[] = [];
      for (const line of rawBlock.split('\n')) {
        if (line.startsWith('event:')) eventName = line.slice(6).trim();
        else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
      }
      if (dataLines.length === 0) continue;

      let parsed: unknown;
      try {
        parsed = JSON.parse(dataLines.join('\n'));
      } catch {
        continue;
      }
      if (parsed !== null && typeof parsed === 'object' && 'type' in parsed) {
        handlers.onEvent(parsed as AiStreamEvent);
      } else if (eventName !== 'message') {
        handlers.onEvent({ type: eventName, ...(parsed as object) } as AiStreamEvent);
      }
    }
  }
}

export async function regenerateAiResponse(
  conversationId: string,
  handlers: StreamHandlers,
): Promise<void> {
  const response = await fetch(
    `${getApiBaseUrl()}${API_ROUTES.AI.REGENERATE.replace(':conversationId', conversationId)}`,
    {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: '{}',
      ...(handlers.signal !== undefined ? { signal: handlers.signal } : {}),
    },
  );

  if (!response.ok || response.body === null) {
    throw new ApiClientError({
      success: false,
      type: 'about:blank',
      title: 'Regeneration Failed',
      status: response.status,
      detail: 'The assistant could not regenerate a response. Please try again.',
    });
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let boundary = buffer.indexOf('\n\n');
    while (boundary !== -1) {
      const rawBlock = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);
      boundary = buffer.indexOf('\n\n');
      const dataLines: string[] = [];
      for (const line of rawBlock.split('\n')) {
        if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
      }
      if (dataLines.length === 0) continue;
      try {
        const parsed = JSON.parse(dataLines.join('\n')) as AiStreamEvent;
        if (parsed !== null && typeof parsed === 'object' && 'type' in parsed) {
          handlers.onEvent(parsed);
        }
      } catch {
        continue;
      }
    }
  }
}
