import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from './useReducedMotion';

export interface UseCountUpOptions {
  /** Start the animation once the parent is in view. */
  start: boolean;
  duration?: number | undefined;
}

/**
 * Animated integer counter. Snaps to the target when reduced motion is on or
 * when the element has not entered the viewport yet.
 */
export function useCountUp(target: number, { start, duration = 1500 }: UseCountUpOptions): number {
  const reducedMotion = useReducedMotion();
  const [value, setValue] = useState(0);
  const frameRef = useRef<number>(0);

  useEffect(() => {
    if (!start) {
      setValue(0);
      return;
    }

    if (reducedMotion || typeof requestAnimationFrame === 'undefined') {
      setValue(target);
      return;
    }

    const startedAt = performance.now();

    const tick = (now: number) => {
      const progress = Math.min((now - startedAt) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(eased * target));

      if (progress < 1) {
        frameRef.current = requestAnimationFrame(tick);
      }
    };

    frameRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameRef.current);
  }, [duration, reducedMotion, start, target]);

  return value;
}
