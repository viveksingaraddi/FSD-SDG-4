import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router-dom';

export type CardTone = 'light' | 'dark';

export interface CardProps {
  children: ReactNode;
  tone?: CardTone | undefined;
  interactive?: boolean | undefined;
  /** Accent used for hover border, icon tile and highlight. */
  accent?: string | undefined;
  className?: string | undefined;
  style?: CSSProperties | undefined;
  /** Internal SPA destination. Renders the whole card as a link. */
  to?: string | undefined;
  /** External destination. Renders the whole card as an anchor. */
  href?: string | undefined;
  ariaLabel?: string | undefined;
  as?: 'article' | 'div' | 'li' | undefined;
  id?: string | undefined;
}

function buildStyle(
  accent: string | undefined,
  style: CSSProperties | undefined,
): CSSProperties {
  const custom = { ...style } as CSSProperties & Record<string, string>;
  if (accent) {
    custom['--card-accent'] = accent;
    custom['--card-glow'] = `${accent}30`;
    custom['--tile-accent'] = accent;
  }
  return custom;
}

/**
 * Reusable card surface for both light and dark landing sections.
 * Renders as a link when `to`/`href` is supplied, so the whole card remains
 * keyboard accessible without nesting interactive elements.
 */
export function Card({
  children,
  tone = 'light',
  interactive = true,
  accent,
  className = '',
  style,
  to,
  href,
  ariaLabel,
  as = 'div',
  id,
}: CardProps) {
  const classes = [
    'edv-card',
    `edv-card--${tone}`,
    interactive ? 'edv-card--interactive' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      {children}
      <span className="edv-card-sheen" aria-hidden="true" />
    </>
  );

  const resolvedStyle = buildStyle(accent, style);

  if (to) {
    return (
      <Link to={to} className={classes} style={resolvedStyle} aria-label={ariaLabel} id={id}>
        {content}
      </Link>
    );
  }

  if (href) {
    return (
      <a href={href} className={classes} style={resolvedStyle} aria-label={ariaLabel} id={id}>
        {content}
      </a>
    );
  }

  if (as === 'article') {
    return (
      <article className={classes} style={resolvedStyle} id={id}>
        {content}
      </article>
    );
  }

  if (as === 'li') {
    return (
      <li className={classes} style={resolvedStyle} id={id}>
        {content}
      </li>
    );
  }

  return (
    <div className={classes} style={resolvedStyle} id={id}>
      {content}
    </div>
  );
}
