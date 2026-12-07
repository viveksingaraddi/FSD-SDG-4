import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import type { AiMessageDto } from '@fsd-sdg4/contracts';
import {
  AlertCircle,
  Check,
  Copy,
  RefreshCw,
  Send,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  User as UserIcon,
} from 'lucide-react';
import { Button } from '@/components/ui';
import {
  AiActionCard,
  AiBarChart,
  AiMetricGrid,
  AiSourcesList,
  AiTableView,
} from './AiMessageBlocks';
import { MarkdownMessage } from './MarkdownMessage';
import type { AiAssistantState } from './useAiAssistant';

interface AiConversationViewProps {
  assistant: AiAssistantState;
  variant?: 'panel' | 'page';
}

const MAX_MESSAGE_CHARS = 4000;

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={copied ? 'Copied' : 'Copy response'}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1500);
        } catch {
          setCopied(false);
        }
      }}
      className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-sunken)] hover:text-[var(--color-text-primary)]"
    >
      {copied ? (
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
      ) : (
        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
      )}
    </button>
  );
}

function AssistantMessage({
  message,
  isLast,
  assistant,
}: {
  message: AiMessageDto;
  isLast: boolean;
  assistant: AiAssistantState;
}) {
  const hasDataBlocks =
    (message.metrics?.length ?? 0) > 0 ||
    (message.tables?.length ?? 0) > 0 ||
    (message.charts?.length ?? 0) > 0;

  return (
    <div className="flex gap-2.5">
      <span
        className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-brand-accent-subtle)] text-[var(--color-brand-accent)]"
        aria-hidden="true"
      >
        <Sparkles className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        {hasDataBlocks && (
          <div className="mb-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
            Database facts
          </div>
        )}
        {message.metrics !== undefined && <AiMetricGrid metrics={message.metrics} />}
        {message.tables !== undefined && <AiTableView tables={message.tables} />}
        {message.charts !== undefined && <AiBarChart charts={message.charts} />}

        <MarkdownMessage content={message.content} />

        {message.action !== undefined && (
          <AiActionCard
            action={message.action}
            onConfirm={assistant.confirmAction}
            onReject={assistant.rejectAction}
          />
        )}

        {message.sources !== undefined && <AiSourcesList sources={message.sources} />}

        <div className="mt-1 flex items-center gap-1">
          <CopyButton text={message.content} />
          {isLast && !assistant.isStreaming && (
            <button
              type="button"
              aria-label="Regenerate response"
              onClick={() => void assistant.regenerate()}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-sunken)] hover:text-[var(--color-text-primary)]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            aria-label="This response was helpful"
            aria-pressed={message.feedbackRating === 'UP'}
            onClick={() => void assistant.submitFeedback(message.id, 'UP')}
            className={`inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] hover:bg-[var(--color-surface-sunken)] ${
              message.feedbackRating === 'UP'
                ? 'text-emerald-600'
                : 'text-[var(--color-text-muted)]'
            }`}
          >
            <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="This response was not helpful"
            aria-pressed={message.feedbackRating === 'DOWN'}
            onClick={() => void assistant.submitFeedback(message.id, 'DOWN')}
            className={`inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] hover:bg-[var(--color-surface-sunken)] ${
              message.feedbackRating === 'DOWN' ? 'text-red-600' : 'text-[var(--color-text-muted)]'
            }`}
          >
            <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

function UserMessage({ message }: { message: AiMessageDto }) {
  return (
    <div className="flex justify-end gap-2.5">
      <div className="max-w-[85%] rounded-[var(--radius-lg)] rounded-tr-sm bg-[var(--color-brand-primary)] px-3 py-2 text-sm text-white">
        <span className="sr-only">You said: </span>
        {message.content}
      </div>
      <span
        className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-sunken)] text-[var(--color-text-secondary)]"
        aria-hidden="true"
      >
        <UserIcon className="h-4 w-4" />
      </span>
    </div>
  );
}

function TypingIndicator({ tool }: { tool: string | null }) {
  return (
    <div
      className="flex items-center gap-2 text-xs text-[var(--color-text-muted)]"
      aria-live="polite"
    >
      <span className="flex gap-1" aria-hidden="true">
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--color-brand-accent)] [animation-delay:-0.3s]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--color-brand-accent)] [animation-delay:-0.15s]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--color-brand-accent)]" />
      </span>
      {tool !== null ? `Reading ${tool.replace(/_/g, ' ')}…` : 'Thinking…'}
    </div>
  );
}

export function AiConversationView({ assistant, variant = 'panel' }: AiConversationViewProps) {
  const [draft, setDraft] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = scrollRef.current;
    if (node !== null) node.scrollTop = node.scrollHeight;
  }, [assistant.messages, assistant.streamingText, assistant.isStreaming]);

  const handleSubmit = (event?: FormEvent) => {
    event?.preventDefault();
    const content = draft.trim();
    if (content.length === 0 || assistant.isStreaming) return;
    setDraft('');
    void assistant.sendMessage(content);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSubmit();
    }
  };

  const hasMessages = assistant.messages.length > 0 || assistant.isStreaming;

  if (assistant.status !== null && !assistant.status.enabled) {
    return (
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
        <Sparkles className="h-8 w-8 text-[var(--color-text-muted)]" aria-hidden="true" />
        <p className="text-sm font-semibold text-[var(--color-text-primary)]">
          Edvarq AI is not available
        </p>
        <p className="max-w-sm text-xs text-[var(--color-text-secondary)]">
          The assistant has not been enabled for this environment. Please contact your
          administrator.
        </p>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        ref={scrollRef}
        className={`min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 ${
          variant === 'page' ? 'mx-auto w-full max-w-3xl' : ''
        }`}
        role="log"
        aria-live="polite"
        aria-label="Assistant conversation"
      >
        {!hasMessages && (
          <div className="space-y-4">
            <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-canvas)] p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-[var(--color-text-primary)]">
                <Sparkles className="h-4 w-4 text-[var(--color-brand-accent)]" aria-hidden="true" />
                Edvarq AI
              </p>
              <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
                I only use data you are authorised to see, and I separate verified database facts
                from my own suggestions. Nothing is changed without your explicit confirmation.
              </p>
            </div>
            {assistant.suggestions.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                  Try asking
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {assistant.suggestions.map((suggestion) => (
                    <button
                      key={suggestion.id}
                      type="button"
                      onClick={() => void assistant.sendMessage(suggestion.prompt)}
                      disabled={assistant.isStreaming}
                      className="rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-white px-3 py-2 text-left text-xs font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-brand-accent)] hover:bg-[var(--color-brand-accent-subtle)] disabled:opacity-50"
                    >
                      {suggestion.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {assistant.messages.map((message, index) =>
          message.role === 'USER' ? (
            <UserMessage key={message.id} message={message} />
          ) : (
            <AssistantMessage
              key={message.id}
              message={message}
              isLast={index === assistant.messages.length - 1}
              assistant={assistant}
            />
          ),
        )}

        {assistant.isStreaming && (
          <div className="flex gap-2.5">
            <span
              className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-brand-accent-subtle)] text-[var(--color-brand-accent)]"
              aria-hidden="true"
            >
              <Sparkles className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              {assistant.streamingText.length > 0 ? (
                <MarkdownMessage content={assistant.streamingText} />
              ) : (
                <TypingIndicator tool={assistant.streamingTool} />
              )}
            </div>
          </div>
        )}
      </div>

      {assistant.error !== null && (
        <div
          role="alert"
          className="mx-4 mb-2 flex items-start gap-2 rounded-[var(--radius-md)] border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="flex-1">{assistant.error}</span>
          <button
            type="button"
            onClick={assistant.clearError}
            className="font-semibold underline underline-offset-2"
          >
            Dismiss
          </button>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className={`border-t border-[var(--color-border-subtle)] bg-white px-3 py-3 ${
          variant === 'page' ? 'mx-auto w-full max-w-3xl' : ''
        }`}
      >
        <label htmlFor={`ai-composer-${variant}`} className="sr-only">
          Message Edvarq AI
        </label>
        <div className="flex items-end gap-2">
          <textarea
            id={`ai-composer-${variant}`}
            value={draft}
            onChange={(event) => setDraft(event.target.value.slice(0, MAX_MESSAGE_CHARS))}
            onKeyDown={handleKeyDown}
            rows={1}
            placeholder="Ask about your authorised data…"
            aria-describedby={`ai-composer-hint-${variant}`}
            className="max-h-32 min-h-[44px] flex-1 resize-y rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
          />
          <Button
            type="submit"
            size="md"
            loading={assistant.isStreaming}
            disabled={draft.trim().length === 0 || assistant.isStreaming}
            aria-label="Send message"
            leftIcon={<Send className="h-4 w-4" />}
          >
            <span className="hidden sm:inline">Send</span>
          </Button>
        </div>
        <p
          id={`ai-composer-hint-${variant}`}
          className="mt-1 flex justify-between text-[10px] text-[var(--color-text-muted)]"
        >
          <span>Enter to send · Shift+Enter for a new line</span>
          <span>
            {draft.length}/{MAX_MESSAGE_CHARS}
          </span>
        </p>
      </form>
    </div>
  );
}
