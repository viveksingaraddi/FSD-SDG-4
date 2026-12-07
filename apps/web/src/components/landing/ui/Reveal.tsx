import type { CSSProperties, ReactNode } from 'react';
import { useInView } from '../hooks/useInView';
import { useReducedMotion } from '../hooks/useReducedMotion';

export interface RevealProps {
  children: ReactNode;
  className?: string | undefined;
  /** Delay in milliseconds (cards use 80ms increments). */
  delay?: number | undefined;
  /** Distance in pixels the content travels upward. */
  y?: number | undefined;
  once?: boolean | undefined;
  threshold?: number | undefined;
  style?: CSSProperties | undefined;
  id?: string | undefined;
}

/**
 * Fade-up on scroll, once. Uses IntersectionObserver + CSS transitions rather
 * than a runtime animation library, keeping the landing bundle lean.
 */
export function Reveal({
  children,
  className = '',
  delay = 0,
  y = 24,
  once = true,
  threshold = 0.14,
  style,
  id,
}: RevealProps) {
  const reducedMotion = useReducedMotion();
  const { ref, inView } = useInView<HTMLDivElement>({
    once,
    threshold,
    disabled: reducedMotion,
  });

  const customProperties = {
    ...style,
    '--reveal-delay': `${delay}ms`,
    '--reveal-y': `${y}px`,
  } as CSSProperties;

  return (
    <div
      ref={ref}
      id={id}
      className={`edv-reveal ${className}`.trim()}
      data-visible={inView || reducedMotion ? 'true' : 'false'}
      style={customProperties}
    >
      {children}
    </div>
  );
}
