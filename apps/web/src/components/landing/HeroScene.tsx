import { HERO_METRICS, HeroPanel } from './HeroPanel';
import { useInView } from './hooks/useInView';
import { useTilt } from './hooks/useTilt';

/**
 * Code-split CSS-3D hero composition.
 *
 * Chosen deliberately over a WebGL canvas: the glass stack is entirely CSS
 * 3D, which keeps the hero bundle tiny, avoids a GPU context on low-end
 * devices and still supports mouse parallax (max ±8°) and floating panels.
 * Rendering is paused when the scene scrolls out of view.
 */
export default function HeroScene() {
  const { ref: viewportRef, inView } = useInView<HTMLDivElement>({
    threshold: 0.05,
    rootMargin: '120px',
    once: false,
  });
  const tiltRef = useTilt<HTMLDivElement>({ max: 8 });

  return (
    <div ref={viewportRef} className="edv-hero-scene-wrap">
      <div
        ref={tiltRef}
        className="edv-hero-scene"
        data-paused={inView ? 'false' : 'true'}
        aria-hidden="true"
      >
        <div className="edv-hero-stack">
          {HERO_METRICS.map((metric) => (
            <HeroPanel key={metric.id} metric={metric} />
          ))}
        </div>
      </div>
    </div>
  );
}
