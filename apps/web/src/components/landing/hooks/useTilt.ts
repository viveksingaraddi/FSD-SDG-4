import { useEffect, useRef } from 'react';

export interface UseTiltOptions {
  /** Maximum rotation in degrees on either axis. */
  max?: number | undefined;
  disabled?: boolean | undefined;
}

/**
 * Pointer-driven CSS 3D tilt. Writes `--tilt-x`, `--tilt-y`, `--mx` and `--my`
 * custom properties so cards can show a specular highlight that follows the
 * cursor. Disabled for touch, reduced motion and non-hover devices.
 */
export function useTilt<T extends HTMLElement = HTMLDivElement>({
  max = 10,
  disabled = false,
}: UseTiltOptions = {}) {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const element = ref.current;

    if (!element || disabled || typeof window === 'undefined') {
      return;
    }

    if (typeof window.matchMedia !== 'function') {
      return;
    }

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!finePointer || reducedMotion) {
      return;
    }

    let frame = 0;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let running = false;

    const render = () => {
      currentX += (targetX - currentX) * 0.14;
      currentY += (targetY - currentY) * 0.14;

      element.style.setProperty('--tilt-x', `${currentX.toFixed(2)}deg`);
      element.style.setProperty('--tilt-y', `${currentY.toFixed(2)}deg`);

      const settled = Math.abs(targetX - currentX) < 0.02 && Math.abs(targetY - currentY) < 0.02;

      if (settled && targetX === 0 && targetY === 0) {
        element.style.setProperty('--tilt-x', '0deg');
        element.style.setProperty('--tilt-y', '0deg');
        running = false;
        return;
      }

      frame = requestAnimationFrame(render);
    };

    const start = () => {
      if (running) return;
      running = true;
      frame = requestAnimationFrame(render);
    };

    const onPointerMove = (event: PointerEvent) => {
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;

      targetX = py * -2 * max;
      targetY = px * 2 * max;

      element.style.setProperty('--mx', `${((px + 0.5) * 100).toFixed(1)}%`);
      element.style.setProperty('--my', `${((py + 0.5) * 100).toFixed(1)}%`);

      start();
    };

    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
      start();
    };

    element.addEventListener('pointermove', onPointerMove);
    element.addEventListener('pointerleave', onPointerLeave);

    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener('pointermove', onPointerMove);
      element.removeEventListener('pointerleave', onPointerLeave);
      element.style.removeProperty('--tilt-x');
      element.style.removeProperty('--tilt-y');
      element.style.removeProperty('--mx');
      element.style.removeProperty('--my');
    };
  }, [disabled, max]);

  return ref;
}
