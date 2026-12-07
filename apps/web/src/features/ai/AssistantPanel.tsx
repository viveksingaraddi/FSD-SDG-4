import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { History, Maximize2, MessageSquarePlus, Sparkles, Trash2, X } from 'lucide-react';
import { AiConversationView } from './AiConversationView';
import type { AiAssistantState } from './useAiAssistant';

interface AssistantPanelProps {
  assistant: AiAssistantState;
  open: boolean;
  onClose: () => void;
}

export function AssistantPanel({ assistant, open, onClose }: AssistantPanelProps) {
  const [showHistory, setShowHistory] = useState(false);
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    closeButtonRef.current?.focus();
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      className="fixed inset-0 z-[var(--z-drawer)] flex h-dvh flex-col overflow-hidden bg-white shadow-2xl sm:inset-auto sm:bottom-24 sm:right-6 sm:h-[min(640px,80dvh)] sm:w-[420px] sm:rounded-[var(--radius-xl)] sm:border sm:border-[var(--color-border-default)]"
    >
      <div className="flex items-center gap-2 border-b border-[var(--color-border-subtle)] px-3 py-2.5">
        <span
          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-brand-accent-subtle)] text-[var(--color-brand-accent)]"
          aria-hidden="true"
        >
          <Sparkles className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <h2
            id={titleId}
            className="truncate text-sm font-semibold text-[var(--color-text-primary)]"
          >
            Edvarq AI
          </h2>
          <p className="truncate text-[11px] text-[var(--color-text-muted)]">
            Permission-aware assistant
          </p>
        </div>
        <button
          type="button"
          aria-label="Conversation history"
          aria-pressed={showHistory}
          onClick={() => setShowHistory((value) => !value)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-sunken)] hover:text-[var(--color-text-primary)]"
        >
          <History className="h-4 w-4" aria-hidden="true" />
        </button>
        <Link
          to="/assistant"
          aria-label="Open full-screen assistant"
          className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-sunken)] hover:text-[var(--color-text-primary)]"
        >
          <Maximize2 className="h-4 w-4" aria-hidden="true" />
        </Link>
        <button
          ref={closeButtonRef}
          type="button"
          aria-label="Close assistant"
          onClick={onClose}
          className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-sunken)] hover:text-[var(--color-text-primary)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {showHistory && (
        <div className="max-h-44 shrink-0 overflow-y-auto border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-canvas)] px-2 py-2">
          <div className="mb-1 flex items-center justify-between px-1">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
              Recent conversations
            </span>
            <button
              type="button"
              onClick={() => {
                assistant.startNewChat();
                setShowHistory(false);
              }}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--color-brand-accent)] hover:underline"
            >
              <MessageSquarePlus className="h-3 w-3" aria-hidden="true" />
              New
            </button>
          </div>
          {assistant.conversations.length === 0 ? (
            <p className="px-1 py-2 text-[11px] text-[var(--color-text-muted)]">
              No conversations yet.
            </p>
          ) : (
            <ul className="space-y-1">
              {assistant.conversations.map((conversation) => (
                <li key={conversation.id} className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      void assistant.openConversation(conversation.id);
                      setShowHistory(false);
                    }}
                    aria-current={
                      assistant.activeConversationId === conversation.id ? 'true' : undefined
                    }
                    className={`min-w-0 flex-1 truncate rounded-[var(--radius-sm)] px-2 py-1 text-left text-xs ${
                      assistant.activeConversationId === conversation.id
                        ? 'bg-white font-medium text-[var(--color-text-primary)]'
                        : 'text-[var(--color-text-secondary)] hover:bg-white'
                    }`}
                  >
                    {conversation.title}
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete conversation ${conversation.title}`}
                    onClick={() => void assistant.deleteConversation(conversation.id)}
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <AiConversationView assistant={assistant} variant="panel" />
    </div>
  );
}
