import { useEffect, useRef, useState } from 'react';
import type { ElementType } from 'react';
import { SectionReveal } from './SectionReveal';
import { TrendingUp, Users, GraduationCap, CalendarCheck } from 'lucide-react';

interface Stat {
  id: string;
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  icon: ElementType;
  accent: string;
}

/**
 * Animated number that counts up from zero when the element enters the viewport.
 * Respects prefers-reduced-motion (snaps to final value).
 */
function CountUp({
  target,
  duration = 1,
  prefix = '',
  suffix = '',
}: {
  target: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined') return;

    const reduceMotion =
      typeof matchMedia !== 'undefined' &&
      matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      setDisplay(target);
      return;
    }

    const start = performance.now();
    let raf: number;

    const step = (now: number) => {
      const elapsed = (now - start) / 1000;
      const progress = Math.min(elapsed / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.floor(ease * target));
      if (progress < 1) {
        raf = requestAnimationFrame(step);
      } else {
        setDisplay(target);
      }
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return (
    <span ref={ref} className="text-[var(--color-text-primary)]">
      {prefix}{display}{suffix}
    </span>
  );
}

const STATS: Stat[] = [
  {
    id: 'schools',
    label: 'Schools connected',
    value: 120,
    suffix: '+',
    icon: GraduationCap,
    accent: '#2563eb',
  },
  {
    id: 'students',
    label: 'Students supported',
    value: 45,
    suffix: 'k+',
    icon: Users,
    accent: '#0f172a',
  },
  {
    id: 'teachers',
    label: 'Teachers empowered',
    value: 3,
    suffix: 'k+',
    icon: CalendarCheck,
    accent: '#059669',
  },
  {
    id: 'attendance',
    label: 'Average attendance rate',
    value: 96,
    suffix: '%',
    icon: TrendingUp,
    accent: '#1d4ed8',
  },
];

/**
 * Impact section — animated illustrative statistics.
 * Metrics are clearly identified as illustrative demo figures, not live customer data.
 */
export function ImpactSection() {
  return (
    <section
      id="impact"
      className="px-4 sm:px-6 lg:px-8 py-20 lg:py-32 bg-[var(--color-surface-canvas)]"
    >
      <div className="mx-auto max-w-[1320px]">
        <SectionReveal>
          <div className="text-center mb-16">
            <h2 className="text-[1.75rem] lg:text-[2.75rem] font-bold tracking-[-0.02em] text-[var(--color-text-primary)] mb-3">
              Better Insights. Better Decisions. Better Learning.
            </h2>
            <p className="text-lg text-[var(--color-text-muted)] max-w-2xl mx-auto">
              Connected data across operations, classrooms and families helps schools act sooner
              and improve outcomes.
            </p>
          </div>
        </SectionReveal>

        <SectionReveal className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {STATS.map((stat) => (
            <StatCard key={stat.id} stat={stat} />
          ))}
        </SectionReveal>

        <p className="mt-12 text-center text-xs text-[var(--color-text-muted)]">
          Metrics shown are illustrative demo figures for demonstration purposes only — not live
          customer data or adoption claims.
        </p>
      </div>
    </section>
  );
}

function StatCard({ stat }: { stat: Stat }) {
  const Icon = stat.icon;

  return (
    <div
      className={[
        'flex flex-col items-start gap-3 rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-surface-card)] p-6 sm:p-8',
        'shadow-sm transition-all duration-[var(--transition-base)] hover:shadow-md',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div
        className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-lg)] border border-[var(--color-border-default)]"
        style={{ backgroundColor: `${stat.accent}12`, color: stat.accent }}
      >
        <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
      </div>
      <div className="flex items-baseline gap-1">
        <CountUp target={stat.value} duration={1} suffix={stat.suffix ?? ''} />
      </div>
      <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
        {stat.label}
      </p>
      <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
        Illustrative
      </span>
    </div>
  );
}
