import type { Ref } from 'react';
import { useCallback, useEffect, useRef } from 'react';

interface PointerState {
  x: number;
  baseOffset: number;
}

/**
 * Seamless infinite horizontal marquee track.
 *
 * The track element must contain the card set duplicated twice (so the second
 * set is visually identical to the first). The track animates within
 * translateX [-50%, 0%] of its own width: because the content is duplicated,
 * -50% looks identical to 0%, making the reset invisible.
 *
 * Supports:
 * - continuous auto-motion in either direction (paused on hover)
 * - touch / pointer drag-swipe (follows the finger, resumes on release)
 * - prefers-reduced-motion (no auto-motion)
 */
export interface UseInfiniteMarqueeReturn {
  ref: Ref<HTMLDivElement>;
  setPaused: (paused: boolean) => void;
}

export function useInfiniteMarquee({
  direction = 'left',
  speed = 10, // percent of track width per second
}: {
  direction?: 'left' | 'right';
  speed?: number;
} = {}): UseInfiniteMarqueeReturn {
  const trackRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const offsetRef = useRef(0);
  const draggingRef = useRef(false);
  const pointerRef = useRef<PointerState>({ x: 0, baseOffset: 0 });
  const pausedRef = useRef(false);

  const setPaused = useCallback((paused: boolean) => {
    pausedRef.current = paused;
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el || typeof window === 'undefined') return;
    const reduceMotion =
      typeof matchMedia !== 'undefined' &&
      matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      el.style.transform = 'translateX(0%)';
      return;
    }

    const range = 50; // percent — one full duplicated card set
    const sign = direction === 'left' ? -1 : 1;
    offsetRef.current = direction === 'left' ? 0 : -range;
    el.style.transform = `translateX(${offsetRef.current}%)`;
    el.style.willChange = 'transform';

    let last = performance.now();

    const step = (now: number) => {
      if (draggingRef.current || pausedRef.current) {
        last = now;
        rafRef.current = requestAnimationFrame(step);
        return;
      }
      const dt = (now - last) / 1000;
      last = now;

      let next = offsetRef.current + sign * speed * dt;
      while (next <= -range) next += range;
      while (next >= 0) next -= range;

      offsetRef.current = next;
      el.style.transform = `translateX(${next}%)`;
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);

    const getRangePx = () => el.offsetWidth || 1;

    const onDown = (e: PointerEvent) => {
      draggingRef.current = true;
      pointerRef.current.x = e.clientX;
      pointerRef.current.baseOffset = offsetRef.current;
      el.style.transition = 'none';
      el.style.willChange = 'transform';
      e.preventDefault();
    };

    const onMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      const rangePx = getRangePx();
      const dxPercent = ((e.clientX - pointerRef.current.x) / rangePx) * 100;
      let next = pointerRef.current.baseOffset + dxPercent;
      while (next <= -range) next += range;
      while (next >= 0) next -= range;
      offsetRef.current = next;
      el.style.transform = `translateX(${next}%)`;
    };

    const onUp = () => {
      draggingRef.current = false;
      el.style.transition = '';
      last = performance.now();
    };

    el.addEventListener('pointerdown', onDown, { passive: false });
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      el.removeEventListener('pointerdown', onDown);
      el.style.transform = '';
      el.style.willChange = '';
    };
  }, [direction, speed]);

  return { ref: trackRef, setPaused };
}
