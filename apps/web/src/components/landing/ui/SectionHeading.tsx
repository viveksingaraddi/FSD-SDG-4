import type { ReactNode } from 'react';
import { Reveal } from './Reveal';

export interface SectionHeadingProps {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode | undefined;
  tone: 'light' | 'dark';
  align?: 'left' | 'center' | undefined;
  id?: string | undefined;
}

/** Consistent eyebrow + H2 + supporting copy across landing sections. */
export function SectionHeading({
  eyebrow,
  title,
  description,
  tone,
  align = 'center',
  id,
}: SectionHeadingProps) {
  return (
    <Reveal>
      <div className={`edv-heading-block ${align === 'center' ? 'edv-heading-block--center' : ''}`}>
        <p
          className={`edv-eyebrow ${tone === 'dark' ? 'edv-eyebrow--dark' : 'edv-eyebrow--light'}`}
        >
          <span className="edv-eyebrow-dot" aria-hidden="true" />
          {eyebrow}
        </p>
        <h2 id={id} className="edv-h2">
          {title}
        </h2>
        {description ? <p className="edv-body">{description}</p> : null}
      </div>
    </Reveal>
  );
}
