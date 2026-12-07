import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import '@/styles/login.css';
import { LOGIN_MOTION } from '../loginTokens';

interface LoginLayoutProps {
  visualPanel: ReactNode;
  formPanel: ReactNode;
}

export function LoginLayout({ visualPanel, formPanel }: LoginLayoutProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="flex h-dvh w-full flex-col justify-between overflow-hidden bg-[var(--surface-50)] p-4 sm:p-6 lg:px-10 lg:py-6">
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex min-h-0 w-full max-w-[1200px] flex-1 items-center justify-center outline-none"
      >
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: LOGIN_MOTION.revealDuration, ease: LOGIN_MOTION.ease }}
          className="grid max-h-full w-full overflow-hidden rounded-[28px] border border-[var(--border)] bg-[var(--surface-0)] shadow-[0_24px_60px_-20px_rgba(11,21,48,0.14)] lg:h-full lg:max-h-[720px] lg:grid-cols-[52fr_48fr]"
        >
          {visualPanel}
          <section
            aria-labelledby="login-heading"
            className="flex min-h-0 flex-col justify-center overflow-y-auto bg-[var(--surface-0)] px-5 py-5 sm:px-8 sm:py-6 lg:overflow-hidden lg:px-12 lg:py-7"
          >
            {formPanel}
          </section>
        </motion.div>
      </main>

      <footer className="mx-auto mt-3 flex w-full max-w-[1200px] shrink-0 flex-col items-center justify-between gap-1 px-2 text-center text-[12px] text-[var(--ink-500)] sm:flex-row sm:text-left sm:text-[13px]">
        <p>The Edvarq name is a working brand pending trademark and domain clearance.</p>
        <Link
          to="/staff/login"
          className="edv-link-underline shrink-0 font-medium text-[var(--ink-500)] transition-colors hover:text-[var(--blue-600)]"
        >
          Platform staff sign in
        </Link>
      </footer>
    </div>
  );
}
