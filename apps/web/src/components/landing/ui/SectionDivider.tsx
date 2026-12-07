import type { CSSProperties } from 'react';

export interface SectionDividerProps {
  /** Colour of the section above the divider. */
  from: string;
  /** Colour of the section below the divider. */
  to: string;
  variant?: 'curve' | 'diagonal' | undefined;
  flip?: boolean | undefined;
}

/**
 * Decorative curved or diagonal seam between light and dark sections.
 * Keeps the page rhythm deliberate without adding layout overlap.
 */
export function SectionDivider({
  from,
  to,
  variant = 'curve',
  flip = false,
}: SectionDividerProps) {
  const path =
    variant === 'curve'
      ? 'M0,80 L0,34 C 360,84 1080,0 1440,32 L1440,80 Z'
      : 'M0,80 L0,66 L1440,8 L1440,80 Z';

  return (
    <div
      className="edv-divider"
      style={{ '--divider-from': from } as CSSProperties}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1440 80"
        preserveAspectRatio="none"
        style={{ transform: flip ? 'scaleX(-1)' : undefined }}
        focusable="false"
      >
        <path d={path} fill={to} />
      </svg>
    </div>
  );
}
