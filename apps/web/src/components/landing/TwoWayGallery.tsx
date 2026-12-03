import type { ElementType } from 'react';
import { SectionReveal } from './SectionReveal';
import { useInfiniteMarquee } from './useInfiniteMarquee';
import {
  LayoutDashboard,
  BookOpen,
  GraduationCap,
  Mail,
  CalendarCheck,
  BarChart3,
  ClipboardList,
  LifeBuoy,
} from 'lucide-react';

interface GalleryFeature {
  id: string;
  title: string;
  description: string;
  icon: ElementType;
  accent: string;
}

const FEATURES: GalleryFeature[] = [
  {
    id: 'smart-school-administration',
    title: 'Smart School Administration',
    description:
      'Centralise admissions, timetables, staff and student records in one secure workspace.',
    icon: LayoutDashboard,
    accent: '#2563eb',
  },
  {
    id: 'teacher-workspace',
    title: 'Teacher Workspace',
    description:
      'Plan lessons, take attendance, assign coursework and track class progress from one desk.',
    icon: BookOpen,
    accent: '#0f172a',
  },
  {
    id: 'student-learning-hub',
    title: 'Student Learning Hub',
    description:
      'Access courses, submit assignments, check grades and view timetables in one portal.',
    icon: GraduationCap,
    accent: '#059669',
  },
  {
    id: 'parent-engagement',
    title: 'Parent Engagement',
    description:
      'Stay informed with attendance updates, progress reports, announcements and direct messaging.',
    icon: Mail,
    accent: '#1d4ed8',
  },
  {
    id: 'attendance-intelligence',
    title: 'Attendance Intelligence',
    description:
      'Record, monitor and analyse attendance patterns with real-time alerts and insights.',
    icon: CalendarCheck,
    accent: '#2563eb',
  },
  {
    id: 'academic-performance',
    title: 'Academic Performance',
    description:
      'Visualise assessment results, subject progress and learning trends across the academic year.',
    icon: BarChart3,
    accent: '#0f172a',
  },
  {
    id: 'assessments-assignments',
    title: 'Assessments & Assignments',
    description:
      'Create, publish and grade assignments with rubrics, due dates and rich feedback.',
    icon: ClipboardList,
    accent: '#059669',
  },
  {
    id: 'student-support-progress',
    title: 'Student Support & Progress',
    description:
      'Identify students needing support, build intervention plans and track outcomes with human review.',
    icon: LifeBuoy,
    accent: '#1d4ed8',
  },
];

function GalleryCard({
  feature,
}: {
  feature: GalleryFeature;
  alternating?: boolean;
}) {
  const Icon = feature.icon;

  return (
    <div
      className={[
        'flex min-w-[280px] max-w-[360px] flex-shrink-0 gap-5 rounded-[var(--radius-xl)] border',
        'border-[var(--color-border-default)] bg-white p-5 shadow-sm',
        'transition-all duration-[var(--transition-base)]',
        'hover:shadow-md hover:border-[var(--color-brand-accent)]/50 hover:-translate-y-1',
        'cursor-pointer group',
      ]
        .filter(Boolean)
        .join(' ')}
      style={{ borderTopColor: feature.accent, borderTopWidth: '3px' }}
    >
      <div
        className={[
          'flex shrink-0 items-center justify-center rounded-[var(--radius-lg)] border',
          'border-[var(--color-border-default)] bg-[var(--color-surface-card)] p-2',
          'transition-colors duration-[var(--transition-base)]',
          'group-hover:bg-[var(--color-brand-accent-subtle)] group-hover:text-[var(--color-brand-accent)]',
        ]
          .filter(Boolean)
          .join(' ')}
        style={{ backgroundColor: `${feature.accent}12`, color: feature.accent }}
      >
        <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <h3
          className="text-base font-semibold text-[var(--color-text-primary)] leading-tight group-hover:text-[var(--color-brand-accent)] transition-colors"
        >
          {feature.title}
        </h3>
        <p className="mt-1.5 text-sm text-[var(--color-text-muted)] leading-relaxed">
          {feature.description}
        </p>
      </div>
    </div>
  );
}

/**
 * Two-way sliding gallery.
 * Upper track moves right-to-left; lower track moves left-to-right.
 * Seamless loop, pause on hover, drag/swipe on touch, respects reduced motion.
 */
export function TwoWayGallery() {
  const { ref: upperRef, setPaused: setUpperPausedTrack } = useInfiniteMarquee({
    direction: 'left',
    speed: 9,
  });
  const { ref: lowerRef, setPaused: setLowerPausedTrack } = useInfiniteMarquee({
    direction: 'right',
    speed: 11,
  });

  const renderTrack = (direction: 'upper' | 'lower') => {
    const isUpper = direction === 'upper';
    const setPaused = isUpper ? setUpperPausedTrack : setLowerPausedTrack;
    return (
      <div
        className={[
          'w-full overflow-hidden border-t border-[var(--color-border-default)]',
          'pb-8 group',
        ]
          .filter(Boolean)
          .join(' ')}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <div
          ref={isUpper ? upperRef : lowerRef}
          className="flex gap-8 min-w-[max-content]"
        >
          {FEATURES.map((feature) => (
            <GalleryCard key={feature.id} feature={feature} alternating={false} />
          ))}
          {FEATURES.map((feature) => (
            <GalleryCard key={`${feature.id}-b`} feature={feature} alternating={true} />
          ))}
        </div>
      </div>
    );
  };

  return (
    <section
      id="two-way-gallery"
      className="px-4 sm:px-6 lg:px-8 py-20 lg:py-32 bg-[var(--color-surface-canvas)]"
    >
      <div className="mx-auto max-w-[1320px]">
        <SectionReveal>
          <div className="text-center mb-16">
            <h2 className="text-[1.75rem] lg:text-[2.75rem] font-bold tracking-[-0.02em] text-[var(--color-text-primary)] mb-3">
              Built around how schools actually work
            </h2>
            <p className="text-lg text-[var(--color-text-muted)] max-w-2xl mx-auto">
              Eight connected capabilities, one intelligent platform.
            </p>
          </div>
        </SectionReveal>

        <div className="relative">
          {/* Upper track: right to left */}
          {renderTrack('upper')}
          {/* Lower track: left to right */}
          {renderTrack('lower')}
        </div>

        <p className="mt-12 text-center text-xs text-[var(--color-text-muted)] uppercase tracking-wider">
          Pause on hover &bull; Swipe to browse on touch
        </p>
      </div>
    </section>
  );
}
