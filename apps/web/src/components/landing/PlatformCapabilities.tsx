import type { ElementType } from 'react';
import { SectionReveal } from './SectionReveal';
import {
  LayoutDashboard,
  GraduationCap,
  CalendarCheck,
  BookOpen,
  ClipboardList,
  BarChart3,
  Mail,
  LifeBuoy,
} from 'lucide-react';

interface Capability {
  id: string;
  title: string;
  description: string;
  icon: ElementType;
}

const CAPABILITIES: Capability[] = [
  {
    id: 'multi-role-dashboards',
    title: 'Multi-role dashboards',
    description:
      'Role-specific views for school administrators, teachers, students and parents — every stakeholder sees what matters most.',
    icon: LayoutDashboard,
  },
  {
    id: 'student-lifecycle-management',
    title: 'Student lifecycle management',
    description:
      'From admission to graduation: enrolment, sections, academic history and permanent records in one place.',
    icon: GraduationCap,
  },
  {
    id: 'attendance-tracking',
    title: 'Attendance tracking',
    description:
      'Real-time attendance recording, absence trends and automated follow-up workflows for teachers and leaders.',
    icon: CalendarCheck,
  },
  {
    id: 'academic-planning',
    title: 'Academic planning',
    description:
      'Class offerings, subjects, timetables and academic-year setup, governed by the school administrator.',
    icon: BookOpen,
  },
  {
    id: 'assessment-management',
    title: 'Assignment & assessment management',
    description:
      'Publish assignments and assessments with rubrics, due dates, submission tracking and rich feedback.',
    icon: ClipboardList,
  },
  {
    id: 'performance-analytics',
    title: 'Performance analytics',
    description:
      'Progress dashboards, subject-level performance and cohort insights that inform better teaching decisions.',
    icon: BarChart3,
  },
  {
    id: 'secure-invitations',
    title: 'Secure user invitations',
    description:
      'Invite teachers, staff and parents with role-based access, delivery tracking and expiry controls.',
    icon: Mail,
  },
  {
    id: 'student-support-workflows',
    title: 'Student support workflows',
    description:
      'Support flags, intervention plans and review cycles that always require human educator review.',
    icon: LifeBuoy,
  },
];

function CapabilityCard({ capability }: { capability: Capability }) {
  const Icon = capability.icon;
  return (
    <div
      className={[
        'flex flex-col gap-4 rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-surface-card)] p-6',
        'shadow-sm transition-all duration-[var(--transition-base)]',
        'hover:shadow-xl hover:border-[var(--color-brand-accent)]/60 hover:-translate-y-1',
        'cursor-pointer group',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div
        className={[
          'flex h-10 w-10 items-center justify-center rounded-[var(--radius-lg)] border',
          'border-[var(--color-border-default)] bg-[var(--color-brand-accent-subtle)] text-[var(--color-brand-accent)]',
          'transition-colors duration-[var(--transition-base)] group-hover:bg-[var(--color-brand-accent)] group-hover:text-white',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-[var(--color-text-primary)]">
        {capability.title}
      </h3>
      <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">
        {capability.description}
      </p>
      <span className="mt-auto inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-brand-accent)] group-hover:underline">
        Explore {capability.title}
      </span>
    </div>
  );
}

/**
 * Platform capabilities — editorial layout with interactive feature cards.
 */
export function PlatformCapabilities() {
  return (
    <section
      id="platform-capabilities"
      className="px-4 sm:px-6 lg:px-8 py-20 lg:py-32"
    >
      <div className="mx-auto max-w-[1320px]">
        <SectionReveal>
          <div className="text-center mb-16">
            <h2 className="text-[1.75rem] lg:text-[2.75rem] font-bold tracking-[-0.02em] text-[var(--color-text-primary)] mb-3">
              Everything a school needs, connected
            </h2>
            <p className="text-lg text-[var(--color-text-muted)] max-w-2xl mx-auto">
              A unified platform for operations, learning, progress and family engagement.
            </p>
          </div>
        </SectionReveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {CAPABILITIES.map((capability, index) => (
            <SectionReveal key={capability.id} delay={index * 0.04}>
              <CapabilityCard capability={capability} />
            </SectionReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
