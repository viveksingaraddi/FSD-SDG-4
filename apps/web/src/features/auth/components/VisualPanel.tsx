import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';
import { EdvarqLogo } from '@/components/ui';
import '@/styles/login-visuals.css';
import { LOGIN_MOTION, LOGIN_ROLES, ROLE_CONFIG_MAP, type LoginRoleId } from '../loginTokens';
import { RoleScene } from '../visuals/RoleScene';

interface VisualPanelProps {
  selectedRole: LoginRoleId;
  /** Kept for API compatibility with LoginPage; role changes happen on the form side. */
  onSelectRole?: (role: LoginRoleId) => void;
}

export function VisualPanel({ selectedRole }: VisualPanelProps) {
  const prefersReducedMotion = useReducedMotion();
  const roleConfig = ROLE_CONFIG_MAP[selectedRole];

  return (
    <aside
      aria-label="Edvarq connected learning preview"
      className="relative flex min-h-0 flex-col overflow-hidden bg-[var(--navy-950)] text-white"
    >
      {/* Ambient texture: one dot grid and two soft brand glows. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage: 'radial-gradient(rgba(180, 192, 220, 0.4) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-24 h-80 w-80 rounded-full bg-[var(--blue-500)] opacity-20 blur-[100px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -bottom-28 h-80 w-80 rounded-full bg-[var(--cyan-400)] opacity-15 blur-[100px]"
      />

      <div className="relative z-10 flex flex-1 flex-col px-5 py-3 sm:px-8 sm:py-5 lg:h-full lg:justify-between lg:px-7 lg:py-7 xl:px-9 xl:py-9">
        {/* Brand + security chip */}
        <div className="flex shrink-0 items-center justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <EdvarqLogo theme="dark" size="sm" />
            <p className="hidden text-[11px] font-medium text-[var(--ink-on-dark)] sm:block lg:hidden lg:text-xs xl:block">
              One institution. One connected platform.
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-[#E0F2FE] sm:px-3 sm:text-xs">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--cyan-400)]" aria-hidden="true" />
            <span>Secure role-based access</span>
          </span>
        </div>

        {/* Headline + role scene. Row on tablet, column on desktop and mobile. */}
        <div className="my-auto flex w-full flex-1 flex-row items-center justify-between gap-4 py-2 lg:my-0 lg:flex-none lg:flex-col lg:justify-center lg:gap-4 lg:py-3">
          <h2 className="font-heading-jakarta min-w-0 text-[21px] leading-[1.12] font-extrabold tracking-[-0.02em] text-white sm:max-w-[54%] sm:text-[26px] lg:max-w-none lg:text-[clamp(34px,3vw,40px)] lg:leading-[1.06]">
            <span className="block">One Connected Platform.</span>
            <span className="block bg-gradient-to-r from-[var(--cyan-400)] to-[var(--blue-500)] bg-clip-text text-transparent">
              Every Learning Journey.
            </span>
          </h2>

          <div className="edv-stage-shell relative hidden w-full max-w-[224px] shrink-0 sm:block sm:max-w-[196px] lg:max-w-[460px]">
            <RoleScene role={selectedRole} />
          </div>
        </div>

        {/* Role-synced caption. Reserved height prevents layout shift. */}
        <div className="mt-2 hidden min-h-[22px] shrink-0 items-center justify-center text-center sm:flex lg:mt-0">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={selectedRole}
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -3 }}
              transition={{
                duration: prefersReducedMotion ? 0.16 : LOGIN_MOTION.crossFadeDuration,
                ease: LOGIN_MOTION.ease,
              }}
              className="text-[12px] leading-snug font-medium text-[#B4C0DC] sm:text-[13px]"
            >
              <span className="font-semibold text-white">{roleConfig.label}:</span>{' '}
              {roleConfig.diagramCaption}
            </motion.p>
          </AnimatePresence>
        </div>

        {/* Desktop footer: role names + SDG badge */}
        <div className="mt-3 hidden shrink-0 items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs text-[#B4C0DC] lg:flex">
          <span className="truncate">{LOGIN_ROLES.map((role) => role.label).join(' · ')}</span>
          <span className="inline-flex shrink-0 items-center rounded-full border border-white/20 bg-white/[0.06] px-2.5 py-1 text-[11px] font-semibold tracking-[0.02em] text-[#B4C0DC]">
            UN SDG 4
          </span>
        </div>
      </div>
    </aside>
  );
}
