import { useCallback, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { AssistantPanel } from './AssistantPanel';
import { useAiAssistant } from './useAiAssistant';

/**
 * Global floating assistant entry point. Mounted once at the application root
 * so every role dashboard gets the same permission-aware experience. It never
 * renders on the dedicated full-screen route or for unauthenticated visitors.
 *
 * The launcher is always present for signed-in users — including deployments
 * where the assistant is not yet configured — so the entry point is consistent
 * across every dashboard. The panel itself explains when AI is unavailable.
 *
 * Launcher placement: bottom-right, sitting above page content (pages reserve
 * pb-24) but below the drawer (500) and modal (700) layers.
 */
export function AssistantHost() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const assistant = useAiAssistant(isAuthenticated, location.pathname);
  const close = useCallback(() => setOpen(false), []);

  const onAssistantPage = location.pathname.startsWith('/assistant');
  if (!isAuthenticated || onAssistantPage) return null;

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Edvarq AI assistant"
          title="Ask Edvarq AI"
          className="fixed right-4 bottom-20 z-[var(--z-header)] inline-flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-accent-solid)] text-white shadow-xl transition-transform duration-150 hover:scale-105 focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2 focus-visible:outline-none sm:right-6 sm:bottom-6"
        >
          <Sparkles className="h-6 w-6" aria-hidden="true" />
        </button>
      )}
      <AssistantPanel assistant={assistant} open={open} onClose={close} />
    </>
  );
}
