import type { ElementType } from 'react';
import { LayoutDashboard, GraduationCap, CalendarCheck, Mail } from 'lucide-react';

interface DashboardPanel {
  title: string;
  stat: string;
  label: string;
  icon: ElementType;
  color: string;
  top: string;
  left?: string;
  right?: string;
  width: string;
  progress: number;
  duration: number;
  delay: number;
  zIndex: number;
}

const PANELS: DashboardPanel[] = [
  {
    title: 'School Overview',
    stat: '94%',
    label: 'Average attendance',
    icon: LayoutDashboard,
    color: '#2563eb',
    top: '6%',
    left: '2%',
    width: '44%',
    progress: 70,
    duration: 6,
    delay: 0,
    zIndex: 3,
  },
  {
    title: 'Student Performance',
    stat: '8.7 / 10',
    label: 'Average score',
    icon: GraduationCap,
    color: '#0f172a',
    top: '4%',
    right: '4%',
    width: '40%',
    progress: 62,
    duration: 7,
    delay: 0.4,
    zIndex: 2,
  },
  {
    title: 'Attendance Analytics',
    stat: '+12 pts',
    label: 'vs. last term',
    icon: CalendarCheck,
    color: '#059669',
    top: '44%',
    left: '2%',
    width: '46%',
    progress: 80,
    duration: 6.5,
    delay: 0.8,
    zIndex: 3,
  },
  {
    title: 'Teacher Workspace',
    stat: '142',
    label: 'Active classes',
    icon: LayoutDashboard,
    color: '#2563eb',
    top: '48%',
    right: '4%',
    width: '44%',
    progress: 55,
    duration: 7.5,
    delay: 1.2,
    zIndex: 2,
  },
  {
    title: 'Parent Engagement',
    stat: '3.2k',
    label: 'Messages this month',
    icon: Mail,
    color: '#1d4ed8',
    top: '78%',
    left: '22%',
    width: '56%',
    progress: 68,
    duration: 8,
    delay: 1.6,
    zIndex: 3,
  },
];

function Panel({
  title,
  stat,
  label,
  icon: Icon,
  color,
  top,
  left,
  right,
  width,
  progress,
  duration,
  delay,
  zIndex,
}: DashboardPanel) {
  return (
    <div
      className={[
        'absolute rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-white/70 backdrop-blur-md',
        'shadow-lg p-4 transition-all duration-[var(--transition-base)]',
        'hover:shadow-xl hover:-translate-y-1 hover:border-[var(--color-brand-accent)]/60',
      ]
        .filter(Boolean)
        .join(' ')}
      style={{
        top,
        left,
        right,
        width,
        zIndex,
        animation: `edv-float ${duration}s ease-in-out infinite`,
        animationDelay: `${delay}s`,
      }}
    >
      <div className="flex items-center justify-between mb-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
          {title}
        </h3>
        <div
          className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)]"
          style={{
            backgroundColor: `${color}12`,
            color,
          }}
        >
          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        </div>
      </div>
      <div className="text-2xl font-bold text-[var(--color-text-primary)] leading-none">{stat}</div>
      <div className="mt-1 text-xs text-[var(--color-text-muted)]">{label}</div>
      <div className="mt-3.5 h-1.5 w-full rounded-full bg-[var(--color-surface-sunken)] overflow-hidden">
        <div className="h-full bg-[var(--color-brand-accent)]" style={{ width: `${progress}%` }} />
      </div>
      <div className="mt-2 flex gap-1">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-1 w-1.5 rounded-full"
            style={{
              backgroundColor:
                i % 2 === 0 ? 'var(--color-brand-accent)' : 'var(--color-border-default)',
              opacity: i % 3 === 0 ? 1 : 0.5,
            }}
            aria-hidden="true"
          />
        ))}
      </div>
    </div>
  );
}

/**
 * Animated product-dashboard composition for the hero section.
 * Five floating interface panels (school overview, student performance,
 * attendance analytics, teacher workspace, parent engagement) with subtle
 * independent float motion, depth and gradient lighting.
 */
export function DashboardPreview() {
  return (
    <div className="relative w-full h-full min-h-[400px]">
      {/* Ambient gradient lighting behind the composition */}
      <div
        className="absolute inset-0 -z-10 rounded-[var(--radius-2xl)] bg-gradient-to-tr from-[var(--color-brand-accent-subtle)] to-transparent opacity-50 blur-[60px]"
      />

      <div className="relative w-full h-full">
        {PANELS.map((panel) => (
          <Panel key={panel.title} {...panel} />
        ))}
      </div>
    </div>
  );
}
