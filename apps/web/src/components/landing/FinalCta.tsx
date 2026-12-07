import { Check } from 'lucide-react';
import { CtaShapes } from './CtaShapes';
import { Button } from './ui/Button';
import { Reveal } from './ui/Reveal';

const TRUST_POINTS = ['Secure by design', 'Human-reviewed student support', 'WCAG 2.2 AA'];

/**
 * Final CTA — its own padded section with clear top/bottom boundaries, a
 * navy-to-blue gradient and slow-floating low-poly glass objects.
 */
export function FinalCTA() {
  return (
    <section
      id="final-cta"
      className="edv-cta"
      aria-labelledby="final-cta-title"
      data-cursor-glow
    >
      <CtaShapes />

      <div className="edv-container">
        <div className="edv-cta-inner">
          <Reveal>
            <p className="edv-eyebrow edv-eyebrow--dark">
              <span className="edv-eyebrow-dot" aria-hidden="true" />
              Ready when you are
            </p>
            <h2 id="final-cta-title">Build a Better Connected Learning Experience.</h2>
          </Reveal>

          <Reveal delay={90}>
            <p>
              Bring your entire educational ecosystem together with Edvarq — one intelligent
              platform for operations, learning, progress and family engagement.
            </p>
          </Reveal>

          <Reveal delay={160}>
            <div className="edv-cta-actions">
              <Button to="/login" size="lg" arrow>
                Get Started
              </Button>
              <Button href="#platform-capabilities" variant="secondary" size="lg">
                Explore the Platform
              </Button>
            </div>
          </Reveal>

          <Reveal delay={220}>
            <ul className="edv-cta-trust">
              {TRUST_POINTS.map((point) => (
                <li key={point}>
                  <Check size={14} aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
