import { useState } from 'react';
import type { ElementType } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import {
  LayoutDashboard,
  BookOpen,
  GraduationCap,
  Users,
} from 'lucide-react';
import { SectionReveal } from './SectionReveal';

interface RoleCardData {
  id: string;
  title: string;
  summary: string;
  details: string;
  icon: ElementType;
  portalLabel: string;
}

const ROLES: RoleCardData[] = [
  {
    id: 'school-administrator',
    title: 'School Administrator',
    summary: 'Run admissions, staff, timetables and reporting from one dashboard.',
    details:
      'Full oversight of school operations, academic setup, staff and student directories, user invitations and audit trails.',
    icon: LayoutDashboard,
    portalLabel: 'Enter Administrator Portal',
  },
  {
    id: 'teacher',
    title: 'Teacher',
    summary: 'Manage classes, attendance, assignments and grades in one workspace.',
    details:
      'Lesson planning, attendance recording, coursework publishing, grading and timetables — all connected to student progress.',
    icon: BookOpen,
    portalLabel: 'Enter Teacher Portal',
  },
  {
    id: 'student',
    title: 'Student',
    summary: 'Access courses, submit work and track your academic progress.',
    details:
      'Courses, assignments, grades, timetables and announcements in a dedicated learning portal built for students.',
    icon: GraduationCap,
    portalLabel: 'Enter Student Portal',
  },
  {
    id: 'parent-guardian',
    title: 'Parent / Guardian',
    summary: 'View attendance, progress and messages for your child.',
    details:
      'Family engagement portal with attendance updates, academic reports, assignments and direct teacher messaging.',
    icon: Users,
    portalLabel: 'Enter Parent Portal',
  },
];

function RoleCard({ role }: { role: RoleCardData }) {
  const Icon = role.icon;
  const [expanded, setExpanded] = useState(false);

  return (
    <Link
      to="/login"
      className="block"
      aria-label={`Open ${role.portalLabel.toLowerCase()}`}
    >
      <div
        className={[
          'flex flex-col h-full rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-surface-card)] p-6 sm:p-8',
          'shadow-sm transition-all duration-[var(--transition-base)]',
          'hover:shadow-xl hover:border-[var(--color-brand-accent)]/60 hover:-translate-y-1',
        ]
          .filter(Boolean)
          .join(' ')}
        onMouseEnter={() => setExpanded(true)}
        onMouseLeave={() => setExpanded(false)}
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-brand-accent-subtle)] text-[var(--color-brand-accent)]"
          >
            <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
          </div>
          <span className="inline-flex items-center rounded-[var(--radius-pill)] border border-[var(--color-border-default)] bg-[var(--color-surface-canvas)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--color-text-muted)] uppercase tracking-wider">
            Portal
          </span>
        </div>
        <h3 className="text-lg font-bold text-[var(--color-text-primary)] leading-tight">
          {role.title}
        </h3>
        <p className="mt-2 text-sm text-[var(--color-text-secondary)] leading-relaxed">
          {role.summary}
        </p>

        {/* Hover-revealed details */}
        {expanded && (
          <div className="mt-4 pt-4 border-t border-[var(--color-border-default)] animate-edv-slide-up">
            <p className="text-sm text-[var(--color-text-muted)] leading-relaxed mb-3">
              {role.details}
            </p>
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-brand-accent)]">
              {role.portalLabel} <ChevronRight className="h-3.5 w-3.5 shrink-0" />
            </div>
          </div>
        )}
      </div>
    </Link>
  );
}

/**
 * Role-based experiences — four interactive role cards.
 * Hovering reveals additional details; each card links to the portal login.
 */
export function RoleCards() {
  return (
    <section id="roles" className="px-4 sm:px-6 lg:px-8 py-20 lg:py-32">
      <div className="mx-auto max-w-[1320px]">
        <SectionReveal>
          <div className="text-center mb-16">
            <h2 className="text-[1.75rem] lg:text-[2.75rem] font-bold tracking-[-0.02em] text-[var(--color-text-primary)] mb-3">
              Built for every role in the ecosystem
            </h2>
            <p className="text-lg text-[var(--color-text-muted)] max-w-2xl mx-auto">
              Tailored experiences for administrators, teachers, students and families.
            </p>
          </div>
        </SectionReveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {ROLES.map((role, index) => (
            <SectionReveal key={role.id} delay={index * 0.06}>
              <RoleCard role={role} />
            </SectionReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
