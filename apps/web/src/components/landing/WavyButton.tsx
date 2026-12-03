import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';

type WavyButtonCommon = {
  /** When set, renders an anchor link instead of a button. */
  href?: string | undefined;
  className?: string | undefined;
  children: ReactNode;
};

const BASE_CLASSES = [
  // Base
  'relative inline-flex items-center justify-center overflow-hidden min-h-[48px]',
  // Brand gradient fill
  'bg-gradient-to-r from-[var(--color-brand-accent)] via-[#1d4ed8] to-[var(--color-brand-accent)]',
  'text-white text-sm font-medium px-6 py-3 whitespace-nowrap',
  // Radius + elevation
  'rounded-[var(--radius-xl)] shadow-lg shadow-[var(--color-brand-accent)]/20',
  // Transitions
  'transition-all duration-[var(--transition-base)] ease-out',
  // Hover: glow + elevation
  'hover:shadow-[var(--color-brand-accent)]/35 hover:-translate-y-0.5',
  // Active / pressed
  'active:scale-[0.97] active:shadow-sm',
  // Focus
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2',
  // Disabled
  'disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100',
].join(' ');

const WAVE_CLASSES = [
  'absolute inset-0 -translate-x-full h-full w-full',
  'bg-gradient-to-r from-transparent via-[rgba(255,255,255,0.4)] to-transparent',
  'skew-x-12',
  'transition-transform duration-[var(--transition-base)] ease-out',
  'hover:translate-x-full',
  'pointer-events-none',
].join(' ');

/**
 * Premium CTA button with a liquid-like wavy colour fill on hover.
 * The electric-blue wave travels across the button organically, with a subtle
 * glow, elevation change, pressed state and focus ring for accessibility.
 */
export function WavyButton({
  href,
  className = '',
  children,
  ...rest
}: WavyButtonCommon & Partial<ButtonHTMLAttributes<HTMLButtonElement>> &
  Partial<AnchorHTMLAttributes<HTMLAnchorElement>>) {
  const classes = [BASE_CLASSES, className].filter(Boolean).join(' ');

  if (href) {
    return (
      <a
        href={href}
        className={classes}
        {...(rest as Partial<AnchorHTMLAttributes<HTMLAnchorElement>>)}
      >
        <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
        <span className={WAVE_CLASSES} aria-hidden="true" />
      </a>
    );
  }

  return (
    <button
      type="button"
      className={classes}
      {...(rest as Partial<ButtonHTMLAttributes<HTMLButtonElement>>)}
    >
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
      <span className={WAVE_CLASSES} aria-hidden="true" />
    </button>
  );
}
