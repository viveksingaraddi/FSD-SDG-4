import { useEffect, useRef, useState, type RefObject } from 'react';

export interface UseInViewOptions {
  threshold?: number | undefined;
  rootMargin?: string | undefined;
  once?: boolean | undefined;
  disabled?: boolean | undefined;
}

export interface UseInViewResult<T extends Element> {
  ref: RefObject<T | null>;
  inView: boolean;
}

/**
 * IntersectionObserver helper used by reveals, counters, the stepper and the
 * hero scene. Returns `inView: true` when observers are unavailable so content
 * is never hidden permanently in tests or older browsers.
 */
export function useInView<T extends Element = HTMLElement>({
  threshold = 0.15,
  rootMargin = '0px 0px -70px 0px',
  once = true,
  disabled = false,
}: UseInViewOptions = {}): UseInViewResult<T> {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const element = ref.current;

    if (!element || disabled) {
      setInView(true);
      return;
    }

    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setInView(true);
            if (once) {
              observer.unobserve(entry.target);
            }
          } else if (!once) {
            setInView(false);
          }
        });
      },
      { threshold, rootMargin },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [disabled, once, rootMargin, threshold]);

  return { ref, inView };
}
