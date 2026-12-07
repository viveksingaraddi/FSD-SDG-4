import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, MessageSquarePlus, Sparkles, Trash2 } from 'lucide-react';
import { useAuth, getRoleHomePath } from '@/features/auth/AuthContext';
import { AiConversationView } from './AiConversationView';
import { useAiAssistant } from './useAiAssistant';

export function AssistantPage() {
  const { user } = useAuth();
  const location = useLocation();
  const assistant = useAiAssistant(true, location.pathname);
  const [historyOpen, setHistoryOpen] = useState(false);
  const homePath = user !== null ? getRoleHomePath(user.role) : '/';

  return (
    <div className="flex h-dvh flex-col bg-[var(--color-surface-canvas)]">
      <header className="flex items-center gap-3 border-b border-[var(--color-border-default)] bg-white px-4 py-3">
        <Link
          to={homePath}
          className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] px-2 py-1.5 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-sunken)] hover:text-[var(--color-text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </Link>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-brand-accent-subtle)] text-[var(--color-brand-accent)]"
            aria-hidden="true"
          >
            <Sparkles className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold text-[var(--color-text-primary)]">
              Edvarq AI
            </h1>
            <p className="truncate text-[11px] text-[var(--color-text-muted)]">
              Facts come from your authorised data. Suggestions are clearly marked.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setHistoryOpen((value) => !value)}
          aria-pressed={historyOpen}
          className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-sunken)] md:hidden"
        >
          History
        </button>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside
          className={`${
            historyOpen ? 'block' : 'hidden'
          } w-full shrink-0 border-r border-[var(--color-border-default)] bg-white md:block md:w-72`}
        >
          <div className="flex items-center justify-between px-3 py-3">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
              Conversations
            </span>
            <button
              type="button"
              onClick={() => {
                assistant.startNewChat();
                setHistoryOpen(false);
              }}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--color-brand-accent)] hover:underline"
            >
              <MessageSquarePlus className="h-3 w-3" aria-hidden="true" />
              New
            </button>
          </div>
          <ul className="max-h-[calc(100dvh-8rem)] space-y-1 overflow-y-auto px-2 pb-3">
            {assistant.conversations.length === 0 ? (
              <li className="px-2 py-2 text-xs text-[var(--color-text-muted)]">
                No conversations yet.
              </li>
            ) : (
              assistant.conversations.map((conversation) => (
                <li key={conversation.id} className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      void assistant.openConversation(conversation.id);
                      setHistoryOpen(false);
                    }}
                    aria-current={
                      assistant.activeConversationId === conversation.id ? 'true' : undefined
                    }
                    className={`min-w-0 flex-1 truncate rounded-[var(--radius-sm)] px-2 py-1.5 text-left text-xs ${
                      assistant.activeConversationId === conversation.id
                        ? 'bg-[var(--color-brand-accent-subtle)] font-medium text-[var(--color-brand-accent)]'
                        : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-sunken)]'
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
              ))
            )}
          </ul>
        </aside>

        <main id="main-content" className="flex min-w-0 flex-1 flex-col bg-white">
          <AiConversationView assistant={assistant} variant="page" />
        </main>
      </div>
    </div>
  );
}

export default AssistantPage;
