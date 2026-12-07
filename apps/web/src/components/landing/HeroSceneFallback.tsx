import { HERO_METRICS, HeroPanel } from './HeroPanel';

/**
 * Static hero composition used on mobile, with reduced motion, and while the
 * interactive scene chunk is loading. It preserves the same information and
 * visual hierarchy without any continuous animation.
 */
export function HeroSceneFallback() {
  return (
    <div className="edv-hero-scene-wrap">
      <div className="edv-hero-scene edv-hero-scene--static" aria-hidden="true">
        <div className="edv-hero-stack">
          {HERO_METRICS.map((metric) => (
            <HeroPanel key={metric.id} metric={metric} />
          ))}
        </div>
      </div>
    </div>
  );
}
