import type { ElementType } from 'react';
import { SectionReveal } from './SectionReveal';
import { LayoutDashboard, Users, GraduationCap, TrendingUp } from 'lucide-react';

interface Stage {
  id: string;
  step: string;
  title: string;
  description: string;
  who: string;
  icon: ElementType;
}

const STAGES: Stage[] = [
  {
    id: 'connect',
    step: '01',
    title: 'Connect',
    description:
      'Schools onboard and unify operations, classrooms, staff and families on a single intelligent platform.',
    who: 'School administrators',
    icon: LayoutDashboard,
  },
  {
    id: 'understand',
    step: '02',
    title: 'Understand',
    description:
      'Teachers and leaders see attendance, progress and performance in real time, across every class.',
    who: 'Teachers & leaders',
    icon: Users,
  },
  {
    id: 'support',
    step: '03',
    title: 'Support',
    description:
      'Students get timely help and parents stay engaged with clear progress updates and messaging.',
    who: 'Students & parents',
    icon: GraduationCap,
  },
  {
    id: 'improve',
    step: '04',
    title: 'Improve',
    description:
      'Leaders act on platform insights to improve outcomes across every class, subject and school.',
    who: 'School leaders',
    icon: TrendingUp,
  },
];

function StageCard({ stage, index, total }: { stage: Stage; index: number; total: number }) {
  const Icon = stage.icon;
  const isLast = index === total - 1;
  return (
    <div
      className={[
        'flex flex-col gap-3 rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-surface-card)] p-6 sm:p-8',
        'shadow-sm transition-all duration-[var(--transition-base)]',
        'hover:shadow-md hover:border-[var(--color-brand-accent)]/50 hover:-translate-y-1',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex items-start gap-4">
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-white text-[var(--color-brand-accent)]"
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--color-brand-primary)] text-[var(--color-text-inverse)] text-[11px] font-bold">
              {stage.step}
            </span>
            <h3 className="text-base font-semibold text-[var(--color-text-primary)]">
              {stage.title}
            </h3>
          </div>
          <p className="mt-1.5 text-sm text-[var(--color-text-muted)] leading-relaxed">
            {stage.description}
          </p>
          <p className="mt-2.5 text-xs font-semibold uppercase tracking-wider text-[var(--color-brand-accent)]">
            {stage.who}
          </p>
        </div>
      </div>
      {!isLast && (
        <div className="mt-2 flex h-[1px] w-full items-center">
          <div className="flex-1 h-[1px] bg-[var(--color-border-default)]" />
          <div className="h-1.5 w-1.5 rounded-full bg-[var(--color-brand-accent)]" />
        </div>
      )}
    </div>
  );
}

/**
 * How Edvarq works — four-stage workflow: CONNECT → UNDERSTAND → SUPPORT → IMPROVE.
 */
export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="px-4 sm:px-6 lg:px-8 py-20 lg:py-32 bg-[var(--color-surface-canvas)]"
    >
      <div className="mx-auto max-w-[1320px]">
        <SectionReveal>
          <div className="text-center mb-16">
            <h2 className="text-[1.75rem] lg:text-[2.75rem] font-bold tracking-[-0.02em] text-[var(--color-text-primary)] mb-3">
              One connected platform, four simple stages
            </h2>
            <p className="text-lg text-[var(--color-text-muted)] max-w-2xl mx-auto">
              How school administrators, teachers, students and parents work together through Edvarq.
            </p>
          </div>
        </SectionReveal>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {STAGES.map((stage, index) => (
            <SectionReveal key={stage.id} delay={index * 0.08}>
              <StageCard stage={stage} index={index} total={STAGES.length} />
            </SectionReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
