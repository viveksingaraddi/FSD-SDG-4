import type { LlmAssistantTurn, LlmProvider, LlmRequest, LlmStreamEvent } from '../ai.types.js';

/**
 * Deterministic provider used exclusively by automated tests. It never
 * contacts an external service and is refused outside NODE_ENV=test by the
 * environment validator.
 */
class StubProvider implements LlmProvider {
  public readonly name = 'stub';
  public readonly model = 'stub-model';
  private turns: LlmAssistantTurn[] = [];
  private requests: LlmRequest[] = [];

  public enqueue(...turns: LlmAssistantTurn[]): void {
    this.turns.push(...turns);
  }

  public reset(): void {
    this.turns = [];
    this.requests = [];
  }

  public getRequests(): readonly LlmRequest[] {
    return this.requests;
  }

  public async *stream(request: LlmRequest): AsyncGenerator<LlmStreamEvent, void, unknown> {
    this.requests.push(request);
    const turn =
      this.turns.shift() ??
      ({
        content: 'No scripted stub response was configured.',
        toolCalls: [],
      } satisfies LlmAssistantTurn);

    if (turn.content.length > 0) {
      const chunks = turn.content.match(/[\s\S]{1,24}/g) ?? [turn.content];
      for (const text of chunks) {
        yield { type: 'text_delta', text };
      }
    }

    yield { type: 'done', turn };
  }
}

export const stubProvider = new StubProvider();

export function setStubTurns(...turns: LlmAssistantTurn[]): void {
  stubProvider.reset();
  stubProvider.enqueue(...turns);
}

export function resetStubProvider(): void {
  stubProvider.reset();
}
