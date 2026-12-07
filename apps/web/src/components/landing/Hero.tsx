import { lazy, Suspense } from 'react';
import { Check, Play } from 'lucide-react';
import { useMediaQuery } from './hooks/useMediaQuery';
import { useReducedMotion } from './hooks/useReducedMotion';
import { Button } from './ui/Button';
import { HeroSceneFallback } from './HeroSceneFallback';

const HeroScene = lazy(() => import('./HeroScene'));

const HEADLINE_WORDS = [
  { text: 'Education,', gradient: false },
  { text: 'Connected.', gradient: false },
  { text: 'Every', gradient: true },
  { text: 'Student,', gradient: true },
  { text: 'Empowered.', gradient: true },
];

const HERO_META = ['Four connected portals', 'One source of truth', 'WCAG 2.2 AA'];

/**
 * Hero — navy environment with a faint animated grid, blue/cyan radial glow,
 * word-by-word headline reveal and a lazy-loaded CSS-3D dashboard stack.
 */
export function Hero() {
  const reducedMotion = useReducedMotion();
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const showInteractiveScene = isDesktop && !reducedMotion;

  return (
    <section
      id="hero"
      className="edv-hero"
      aria-labelledby="hero-title"
      data-cursor-glow
    >
      <div className="edv-hero-glow edv-hero-glow--blue" aria-hidden="true" />
      <div className="edv-hero-glow edv-hero-glow--cyan" aria-hidden="true" />
      <div className="edv-hero-glow edv-hero-glow--violet" aria-hidden="true" />
      <div className="edv-hero-grid" aria-hidden="true" />

      <div className="edv-container edv-hero-layout">
        <div className="edv-hero-copy">
          <p className="edv-hero-pill">
            <span className="edv-hero-pill-dot" aria-hidden="true" />
            Intelligent Education Management
          </p>

          <h1
            id="hero-title"
            className="edv-hero-title"
            aria-label="Education, Connected. Every Student, Empowered."
          >
            {HEADLINE_WORDS.map((word, index) => (
              <span key={word.text}>
                <span
                  className={`edv-word ${word.gradient ? 'edv-gradient-text' : ''}`}
                  style={{ ['--i' as string]: `${index}` }}
                >
                  {word.text}
                </span>
                {index < HEADLINE_WORDS.length - 1 ? ' ' : null}
              </span>
            ))}
          </h1>

          <p className="edv-hero-subtext">
            One intelligent platform connecting school operations, classroom learning, student
            progress and family engagement.
          </p>

          <div className="edv-hero-actions">
            <Button to="/login" size="lg" arrow>
              Explore Edvarq
            </Button>
            <Button
              href="#how-it-works"
              variant="secondary"
              size="lg"
              icon={<Play size={16} aria-hidden="true" />}
            >
              See How It Works
            </Button>
          </div>

          <ul className="edv-hero-meta" aria-label="Platform qualities">
            {HERO_META.map((item) => (
              <li key={item}>
                <Check size={14} aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="edv-hero-visual">
          <p className="sr-only">
            Dashboard preview showing 94% attendance, 8.7 out of 10 average performance, 142
            active classes and 3.2k messages this month.
          </p>
          {showInteractiveScene ? (
            <Suspense fallback={<HeroSceneFallback />}>
              <HeroScene />
            </Suspense>
          ) : (
            <HeroSceneFallback />
          )}
        </div>
      </div>
    </section>
  );
}
