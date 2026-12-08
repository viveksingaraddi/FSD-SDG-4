import type {
  LlmAssistantTurn,
  LlmProvider,
  LlmRequest,
  LlmStreamEvent,
  LlmToolCall,
  LlmUsage,
} from '../ai.types.js';

export class AiProviderError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode = 502) {
    super(message);
    this.name = 'AiProviderError';
    this.statusCode = statusCode;
  }
}

export interface OpenAiCompatibleOptions {
  baseUrl: string;
  apiKey: string;
  model: string;
  temperature: number;
  maxOutputTokens: number;
  timeoutMs: number;
}

interface RawToolCallDelta {
  index?: number;
  id?: string;
  function?: { name?: string; arguments?: string };
}

interface RawStreamChunk {
  choices?: Array<{
    delta?: { content?: string | null; tool_calls?: RawToolCallDelta[] };
    finish_reason?: string | null;
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
  model?: string;
}

/**
 * Minimal shape of the fetch `Response` this provider actually consumes.
 * Defined locally so the module does not depend on the (environment-inconsistent)
 * global `Response` type, which is missing under `lib: ES2022` without the DOM
 * lib and is only partially typed by some `@types/node` versions.
 */
interface HttpResponse {
  readonly ok: boolean;
  readonly status: number;
  readonly headers: { get(name: string): string | null };
  readonly body: ReadableStream<Uint8Array> | null;
  text(): Promise<string>;
  json(): Promise<unknown>;
}

function normalizeUsage(raw: RawStreamChunk['usage']): LlmUsage | undefined {
  if (raw === undefined) return undefined;
  const promptTokens = raw.prompt_tokens ?? 0;
  const completionTokens = raw.completion_tokens ?? 0;
  return {
    promptTokens,
    completionTokens,
    totalTokens: raw.total_tokens ?? promptTokens + completionTokens,
  };
}

/**
 * Provider adapter for any OpenAI-compatible `/chat/completions` endpoint.
 * Supports true token streaming plus tool-calling deltas. API keys never leave
 * this module and are never logged.
 */
export class OpenAiCompatibleProvider implements LlmProvider {
  public readonly name = 'openai-compatible';
  public readonly model: string;
  private readonly options: OpenAiCompatibleOptions;

  constructor(options: OpenAiCompatibleOptions) {
    this.options = options;
    this.model = options.model;
  }

  public async *stream(request: LlmRequest): AsyncGenerator<LlmStreamEvent, void, unknown> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.options.timeoutMs);
    const onAbort = (): void => controller.abort();
    request.signal?.addEventListener('abort', onAbort, { once: true });

    try {
      const response = (await fetch(
        `${this.options.baseUrl.replace(/\/+$/, '')}/chat/completions`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'text/event-stream',
            Authorization: `Bearer ${this.options.apiKey}`,
          },
          body: JSON.stringify({
            model: this.options.model,
            messages: request.messages.map((message) =>
              message.role === 'tool'
                ? {
                    role: 'tool',
                    tool_call_id: message.toolCallId,
                    content: message.content,
                  }
                : message.role === 'assistant' && message.toolCalls !== undefined
                  ? {
                      role: 'assistant',
                      content: message.content,
                      tool_calls: message.toolCalls.map((call) => ({
                        id: call.id,
                        type: 'function',
                        function: { name: call.name, arguments: call.arguments },
                      })),
                    }
                  : { role: message.role, content: message.content },
            ),
            tools: request.tools.map((tool) => ({
              type: 'function',
              function: {
                name: tool.name,
                description: tool.description,
                parameters: tool.parameters,
              },
            })),
            tool_choice: request.tools.length > 0 ? 'auto' : 'none',
            temperature: this.options.temperature,
            max_tokens: this.options.maxOutputTokens,
            stream: true,
            stream_options: { include_usage: true },
          }),
          signal: controller.signal,
        },
      )) as unknown as HttpResponse;

      if (!response.ok) {
        const body = await response.text().catch(() => '');
        const safeDetail = body
          .replace(/sk-[A-Za-z0-9_-]+/g, '[REDACTED]')
          .replace(/\s+/g, ' ')
          .slice(0, 240);
        throw new AiProviderError(
          `AI provider rejected the request (HTTP ${response.status}).${safeDetail ? ` ${safeDetail}` : ''}`,
          response.status === 429
            ? 429
            : response.status === 401 || response.status === 403
              ? 503
              : 502,
        );
      }

      const contentType = response.headers.get('content-type') ?? '';
      if (!contentType.includes('text/event-stream')) {
        // Some compatible gateways ignore stream=true and return one JSON body.
        const payload = (await response.json()) as {
          choices?: Array<{ message?: { content?: string; tool_calls?: RawToolCallDelta[] } }>;
          usage?: RawStreamChunk['usage'];
          model?: string;
        };
        const message = payload.choices?.[0]?.message;
        const content = message?.content ?? '';
        const toolCalls = (message?.tool_calls ?? [])
          .filter((call): call is RawToolCallDelta & { id: string; function: { name: string } } =>
            Boolean(call.id && call.function?.name),
          )
          .map((call) => ({
            id: call.id,
            name: call.function.name,
            arguments: call.function.arguments ?? '{}',
          }));
        if (content.length > 0) {
          yield { type: 'text_delta', text: content };
        }
        const normalizedUsage = normalizeUsage(payload.usage);
        yield {
          type: 'done',
          turn: {
            content,
            toolCalls,
            ...(normalizedUsage !== undefined ? { usage: normalizedUsage } : {}),
            ...(payload.model ? { model: payload.model } : {}),
          },
        };
        return;
      }

      if (response.body === null) {
        throw new AiProviderError('AI provider returned an empty stream.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let content = '';
      let model: string | undefined;
      let usage: LlmUsage | undefined;
      const toolCalls = new Map<number, { id: string; name: string; arguments: string }>();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let lineBreak = buffer.indexOf('\n');
        while (lineBreak !== -1) {
          const line = buffer.slice(0, lineBreak).trim();
          buffer = buffer.slice(lineBreak + 1);
          lineBreak = buffer.indexOf('\n');

          if (!line.startsWith('data:')) continue;
          const payloadText = line.slice(5).trim();
          if (payloadText === '[DONE]') continue;

          let chunk: RawStreamChunk;
          try {
            chunk = JSON.parse(payloadText) as RawStreamChunk;
          } catch {
            continue;
          }

          if (chunk.model) model = chunk.model;
          if (chunk.usage) usage = normalizeUsage(chunk.usage) ?? usage;

          const choice = chunk.choices?.[0];
          if (choice === undefined) continue;

          const deltaText = choice.delta?.content;
          if (typeof deltaText === 'string' && deltaText.length > 0) {
            content += deltaText;
            yield { type: 'text_delta', text: deltaText };
          }

          for (const delta of choice.delta?.tool_calls ?? []) {
            const index = delta.index ?? toolCalls.size;
            const existing = toolCalls.get(index) ?? {
              id: '',
              name: '',
              arguments: '',
            };
            if (delta.id) existing.id = delta.id;
            if (delta.function?.name) existing.name += delta.function.name;
            if (delta.function?.arguments) existing.arguments += delta.function.arguments;
            toolCalls.set(index, existing);
          }
        }
      }

      const assembled: LlmToolCall[] = Array.from(toolCalls.values())
        .filter((call) => call.id.length > 0 && call.name.length > 0)
        .map((call) => ({
          id: call.id,
          name: call.name,
          arguments: call.arguments.length > 0 ? call.arguments : '{}',
        }));

      const turn: LlmAssistantTurn = {
        content,
        toolCalls: assembled,
        ...(usage !== undefined ? { usage } : {}),
        ...(model !== undefined ? { model } : {}),
      };
      yield { type: 'done', turn };
    } catch (error) {
      if (error instanceof AiProviderError) throw error;
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new AiProviderError('AI provider request timed out.', 504);
      }
      throw new AiProviderError('Unable to reach the AI provider.');
    } finally {
      clearTimeout(timeout);
      request.signal?.removeEventListener('abort', onAbort);
    }
  }
}
