import type { MouseEvent, ReactNode } from 'react';
import { Link } from 'react-router-dom';

export type ButtonVariant = 'primary' | 'secondary' | 'light' | 'ghost' | 'ghost-dark';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  children: ReactNode;
  variant?: ButtonVariant | undefined;
  size?: ButtonSize | undefined;
  /** Internal SPA destination. */
  to?: string | undefined;
  /** External destination. */
  href?: string | undefined;
  onClick?: ((event: MouseEvent<HTMLElement>) => void) | undefined;
  type?: 'button' | 'submit' | 'reset' | undefined;
  disabled?: boolean | undefined;
  className?: string | undefined;
  icon?: ReactNode | undefined;
  arrow?: boolean | undefined;
  fullWidth?: boolean | undefined;
  ariaLabel?: string | undefined;
}

function classesFor({
  variant,
  size,
  fullWidth,
  className,
}: {
  variant: ButtonVariant;
  size: ButtonSize;
  fullWidth: boolean;
  className: string;
}): string {
  return [
    'edv-btn',
    `edv-btn--${variant}`,
    size === 'md' ? '' : `edv-btn--${size}`,
    fullWidth ? 'edv-btn--full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');
}

/**
 * Landing-page button system. Renders `<Link>` for internal routes, `<a>` for
 * external URLs and a native `<button>` otherwise. The primary variant has an
 * animated gradient border and a hover sheen.
 */
export function Button({
  children,
  variant = 'primary',
  size = 'md',
  to,
  href,
  onClick,
  type = 'button',
  disabled = false,
  className = '',
  icon,
  arrow = false,
  fullWidth = false,
  ariaLabel,
}: ButtonProps) {
  const classes = classesFor({ variant, size, fullWidth, className });

  const content = (
    <>
      {icon ? <span className="edv-btn-icon">{icon}</span> : null}
      <span>{children}</span>
      {arrow ? (
        <span className="edv-btn-arrow" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path
              d="M3 8h10M9 4l4 4-4 4"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      ) : null}
    </>
  );

  if (to) {
    return (
      <Link to={to} className={classes} aria-label={ariaLabel} onClick={onClick}>
        {content}
      </Link>
    );
  }

  if (href) {
    return (
      <a href={href} className={classes} aria-label={ariaLabel} onClick={onClick}>
        {content}
      </a>
    );
  }

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled}
      aria-label={ariaLabel}
      onClick={onClick}
    >
      {content}
    </button>
  );
}
