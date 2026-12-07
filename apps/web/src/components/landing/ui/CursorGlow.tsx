import { useEffect, useRef, useState } from 'react';

/**
 * Soft cursor follower that is only visible over dark landing sections marked
 * with `data-cursor-glow`. Hover-capable desktops only; entirely skipped for
 * touch and reduced-motion users.
 */
export function CursorGlow() {
  const [enabled, setEnabled] = useState(false);
  const glowRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!finePointer || reducedMotion) {
      return;
    }

    setEnabled(true);
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const glow = glowRef.current;
    if (!glow) return;

    let frame = 0;
    let x = 0;
    let y = 0;

    const paint = () => {
      frame = 0;
      glow.style.setProperty('--x', `${x}px`);
      glow.style.setProperty('--y', `${y}px`);
    };

    const onPointerMove = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;

      const target = event.target;
      const isDark =
        target instanceof Element && target.closest('[data-cursor-glow]') !== null;
      glow.dataset['active'] = isDark ? 'true' : 'false';

      if (frame === 0) {
        frame = requestAnimationFrame(paint);
      }
    };

    const onLeave = () => {
      glow.dataset['active'] = 'false';
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onLeave);
      if (frame !== 0) cancelAnimationFrame(frame);
    };
  }, [enabled]);

  if (!enabled) return null;

  return <div ref={glowRef} className="edv-cursor-glow" aria-hidden="true" />;
}
