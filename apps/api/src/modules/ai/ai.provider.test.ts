import { describe, it, expect, beforeEach } from 'vitest';
import { resetStubProvider, setStubTurns, stubProvider } from './providers/stub.js';
import type { LlmStreamEvent } from './ai.types.js';

async function collect(events: AsyncGenerator<LlmStreamEvent>): Promise<LlmStreamEvent[]> {
  const out: LlmStreamEvent[] = [];
  for await (const event of events) out.push(event);
  return out;
}

describe('Stub LLM provider', () => {
  beforeEach(() => {
    resetStubProvider();
  });

  it('streams the scripted content as deltas then a done event', async () => {
    setStubTurns({ content: 'Attendance is 92%.', toolCalls: [] });
    const events = await collect(
      stubProvider.stream({ messages: [{ role: 'user', content: 'hi' }], tools: [] }),
    );
    const text = events
      .filter((event): event is { type: 'text_delta'; text: string } => event.type === 'text_delta')
      .map((event) => event.text)
      .join('');
    expect(text).toBe('Attendance is 92%.');
    const done = events.at(-1);
    expect(done?.type).toBe('done');
    if (done?.type === 'done') {
      expect(done.turn.content).toBe('Attendance is 92%.');
      expect(done.turn.toolCalls).toEqual([]);
    }
  });

  it('replays queued tool-call turns in order', async () => {
    setStubTurns(
      {
        content: '',
        toolCalls: [{ id: 'call-1', name: 'get_attendance_summary', arguments: '{}' }],
      },
      { content: 'Done.', toolCalls: [] },
    );

    const first = await collect(
      stubProvider.stream({ messages: [{ role: 'user', content: 'a' }], tools: [] }),
    );
    const firstDone = first.at(-1);
    expect(firstDone?.type).toBe('done');
    if (firstDone?.type === 'done') {
      expect(firstDone.turn.toolCalls[0]?.name).toBe('get_attendance_summary');
    }

    const second = await collect(
      stubProvider.stream({ messages: [{ role: 'user', content: 'b' }], tools: [] }),
    );
    const secondDone = second.at(-1);
    if (secondDone?.type === 'done') {
      expect(secondDone.turn.content).toBe('Done.');
    }
  });

  it('returns a safe fallback when no turns are scripted', async () => {
    const events = await collect(
      stubProvider.stream({ messages: [{ role: 'user', content: 'hi' }], tools: [] }),
    );
    const done = events.at(-1);
    expect(done?.type).toBe('done');
    if (done?.type === 'done') {
      expect(done.turn.content).toContain('No scripted stub response');
    }
  });

  it('records the requests it receives', async () => {
    setStubTurns({ content: 'ok', toolCalls: [] });
    await collect(stubProvider.stream({ messages: [{ role: 'user', content: 'q' }], tools: [] }));
    expect(stubProvider.getRequests()).toHaveLength(1);
  });
});
