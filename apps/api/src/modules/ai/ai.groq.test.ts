import { describe, it, expect, vi, afterEach } from 'vitest';
import type { LlmStreamEvent } from './ai.types.js';
import { GroqProvider } from './providers/groq.js';
import { AiProviderError } from './providers/openaiCompatible.js';

async function collect(events: AsyncGenerator<LlmStreamEvent>): Promise<LlmStreamEvent[]> {
  const out: LlmStreamEvent[] = [];
  for await (const event of events) out.push(event);
  return out;
}

function buildProvider(timeoutMs = 5000): GroqProvider {
  return new GroqProvider({
    apiKey: 'gsk_test_key',
    model: 'openai/gpt-oss-120b',
    temperature: 0.2,
    maxOutputTokens: 512,
    timeoutMs,
  });
}

function sseStream(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Groq provider', () => {
  it('identifies itself as the groq provider', () => {
    const provider = buildProvider();
    expect(provider.name).toBe('groq');
    expect(provider.model).toBe('openai/gpt-oss-120b');
  });

  it('maps a Groq 429 response to a rate-limit provider error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('rate limited', { status: 429 })),
    );
    await expect(
      collect(buildProvider().stream({ messages: [{ role: 'user', content: 'hi' }], tools: [] })),
    ).rejects.toMatchObject({ statusCode: 429 });
  });

  it('maps a Groq 500 response to a bad-gateway provider error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('upstream failure', { status: 500 })),
    );
    await expect(
      collect(buildProvider().stream({ messages: [{ role: 'user', content: 'hi' }], tools: [] })),
    ).rejects.toMatchObject({ statusCode: 502 });
  });

  it('maps an aborted request to a timeout error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((_url: string, init?: { signal?: AbortSignal }) => {
        return new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
        });
      }),
    );
    await expect(
      collect(buildProvider(10).stream({ messages: [{ role: 'user', content: 'hi' }], tools: [] })),
    ).rejects.toMatchObject({ statusCode: 504 });
  });

  it('reports an empty event stream as a provider error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(null, {
          status: 200,
          headers: { 'content-type': 'text/event-stream' },
        }),
      ),
    );
    await expect(
      collect(buildProvider().stream({ messages: [{ role: 'user', content: 'hi' }], tools: [] })),
    ).rejects.toBeInstanceOf(AiProviderError);
  });

  it('streams content deltas and usage', async () => {
    const stream = sseStream([
      'data: {"choices":[{"delta":{"content":"Hello"}}]}\n\n',
      'data: {"choices":[{"delta":{"content":" world"}}]}\n\n',
      'data: {"choices":[{"delta":{},"finish_reason":"stop"}],"usage":{"prompt_tokens":3,"completion_tokens":2,"total_tokens":5}}\n\n',
      'data: [DONE]\n\n',
    ]);
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(stream, {
          status: 200,
          headers: { 'content-type': 'text/event-stream' },
        }),
      ),
    );

    const events = await collect(
      buildProvider().stream({ messages: [{ role: 'user', content: 'hi' }], tools: [] }),
    );
    const text = events
      .filter((event): event is { type: 'text_delta'; text: string } => event.type === 'text_delta')
      .map((event) => event.text)
      .join('');
    expect(text).toBe('Hello world');

    const done = events.at(-1);
    expect(done?.type).toBe('done');
    if (done?.type === 'done') {
      expect(done.turn.usage).toEqual({ promptTokens: 3, completionTokens: 2, totalTokens: 5 });
      expect(done.turn.toolCalls).toEqual([]);
    }
  });

  it('assembles split tool-call deltas', async () => {
    const stream = sseStream([
      'data: {"choices":[{"delta":{"tool_calls":[{"index":0,"id":"call-1","function":{"name":"get_attendance_summary","arguments":"{\\"from\\":"}}]}}]}\n\n',
      'data: {"choices":[{"delta":{"tool_calls":[{"index":0,"function":{"arguments":"\\"2026-01-01\\"}"}}]}}]}\n\n',
      'data: [DONE]\n\n',
    ]);
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(stream, {
          status: 200,
          headers: { 'content-type': 'text/event-stream' },
        }),
      ),
    );

    const events = await collect(
      buildProvider().stream({ messages: [{ role: 'user', content: 'hi' }], tools: [] }),
    );
    const done = events.at(-1);
    expect(done?.type).toBe('done');
    if (done?.type === 'done') {
      expect(done.turn.toolCalls).toHaveLength(1);
      expect(done.turn.toolCalls[0]?.name).toBe('get_attendance_summary');
      expect(done.turn.toolCalls[0]?.arguments).toBe('{"from":"2026-01-01"}');
    }
  });

  it('handles gateways that return a single JSON body instead of SSE', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ choices: [{ message: { content: 'Hi' } }], model: 'groq' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    );

    const events = await collect(
      buildProvider().stream({ messages: [{ role: 'user', content: 'hi' }], tools: [] }),
    );
    const text = events
      .filter((event): event is { type: 'text_delta'; text: string } => event.type === 'text_delta')
      .map((event) => event.text)
      .join('');
    expect(text).toBe('Hi');
    const done = events.at(-1);
    if (done?.type === 'done') expect(done.turn.model).toBe('groq');
  });
});
