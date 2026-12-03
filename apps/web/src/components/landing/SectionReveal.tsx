import { useEffect, useRef, type ReactNode } from 'react';

/**
 * Scroll-triggered section reveal.
 * Animates children into view when they enter the viewport.
 * Fully respects prefers-reduced-motion (animation is skipped).
 */
export interface SectionRevealProps {
  children: ReactNode;
  className?: string | undefined;
  delay?: number | undefined;
  once?: boolean | undefined;
  threshold?: number | undefined;
}

export function SectionReveal({
  children,
  className = '',
  delay = 0,
  once = true,
  threshold = 0.12,
}: SectionRevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined') return;

    const reduceMotion =
      typeof matchMedia !== 'undefined' &&
      matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion || typeof IntersectionObserver === 'undefined') {
      el.style.opacity = '1';
      el.style.transform = 'none';
      el.style.transition = 'none';
      return;
    }

    el.style.opacity = '0';
    el.style.transform = 'translateY(24px)';
    el.style.transition = `opacity 700ms cubic-bezier(0.16, 1, 0.3, 1), transform 700ms cubic-bezier(0.16, 1, 0.3, 1)`;
    el.style.transitionDelay = `${delay}s`;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            el.style.opacity = '1';
            el.style.transform = 'none';
            if (once) {
              observer.unobserve(el);
            }
          } else if (!once) {
            el.style.opacity = '0';
            el.style.transform = 'translateY(24px)';
          }
        });
      },
      { threshold, rootMargin: '0px 0px -80px 0px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [delay, once, threshold]);

  return <div ref={ref} className={className}>{children}</div>;
}
