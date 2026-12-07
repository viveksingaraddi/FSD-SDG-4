import type { CSSProperties } from 'react';

interface StageBackdropProps {
  accent: string;
}

/**
 * Soft blob "stage" behind the illustration. The base radial glow uses the
 * brand navy-blue ramp at low opacity; the role accent adds a tinted bloom so
 * every scene keeps its own temperature without breaking the dark panel.
 */
export function StageBackdrop({ accent }: StageBackdropProps) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <div className="edv-stage-blob-scale absolute inset-[2%]">
        <div
          className="edv-stage-blob edv-parallax-backdrop absolute inset-0"
          style={{ '--edv-accent': accent } as CSSProperties}
        >
          <div className="edv-stage-blob-base absolute inset-0" />
          <div className="edv-stage-blob-tint absolute inset-0" />
          <div className="edv-stage-blob-ring absolute inset-[5%]" />
        </div>
      </div>
    </div>
  );
}
