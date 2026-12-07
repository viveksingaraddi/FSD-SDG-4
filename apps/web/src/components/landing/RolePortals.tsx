import type { ElementType } from 'react';
import { BookOpen, GraduationCap, LayoutDashboard, Users } from 'lucide-react';
import { useReducedMotion } from './hooks/useReducedMotion';
import { useTilt } from './hooks/useTilt';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { Reveal } from './ui/Reveal';
import { SectionHeading } from './ui/SectionHeading';

interface RolePortal {
  id: string;
  title: string;
  summary: string;
  details: string;
  icon: ElementType;
  portalLabel: string;
  accent: string;
  previewLabel: string;
  previewRows: Array<{ initials: string; width: string }>;
  previewBars: number[];
}

const ROLES: RolePortal[] = [
  {
    id: 'school-administrator',
    title: 'School Administrator',
    summary: 'Run admissions, staff, timetables and reporting from one dashboard.',
    details:
      'Full oversight of school operations, academic setup, staff and student directories, user invitations and audit trails.',
    icon: LayoutDashboard,
    portalLabel: 'Enter Administrator Portal',
    accent: '#2F6BFF',
    previewLabel: 'School overview',
    previewRows: [
      { initials: 'AR', width: '72%' },
      { initials: 'MK', width: '58%' },
      { initials: 'SP', width: '66%' },
    ],
    previewBars: [44, 68, 52, 84, 62, 90],
  },
  {
    id: 'teacher',
    title: 'Teacher',
    summary: 'Manage classes, attendance, assignments and grades in one workspace.',
    details:
      'Lesson planning, attendance recording, coursework publishing, grading and timetables — all connected to student progress.',
    icon: BookOpen,
    portalLabel: 'Enter Teacher Portal',
    accent: '#22D3EE',
    previewLabel: 'Class workspace',
    previewRows: [
      { initials: '8B', width: '78%' },
      { initials: '9A', width: '62%' },
      { initials: '7C', width: '70%' },
    ],
    previewBars: [58, 46, 74, 60, 88, 72],
  },
  {
    id: 'student',
    title: 'Student',
    summary: 'Access courses, submit work and track your academic progress.',
    details:
      'Courses, assignments, grades, timetables and announcements in a dedicated learning portal built for students.',
    icon: GraduationCap,
    portalLabel: 'Enter Student Portal',
    accent: '#10B981',
    previewLabel: 'My progress',
    previewRows: [
      { initials: 'MA', width: '68%' },
      { initials: 'SC', width: '74%' },
      { initials: 'EN', width: '56%' },
    ],
    previewBars: [40, 54, 48, 70, 78, 86],
  },
  {
    id: 'parent-guardian',
    title: 'Parent / Guardian',
    summary: 'View attendance, progress and messages for your child.',
    details:
      'Family engagement portal with attendance updates, academic reports, assignments and direct teacher messaging.',
    icon: Users,
    portalLabel: 'Enter Parent Portal',
    accent: '#A78BFA',
    previewLabel: 'Family view',
    previewRows: [
      { initials: 'AS', width: '64%' },
      { initials: 'RT', width: '70%' },
      { initials: 'NK', width: '52%' },
    ],
    previewBars: [52, 60, 56, 72, 66, 82],
  },
];

function RolePreview({ role }: { role: RolePortal }) {
  return (
    <div className="edv-role-preview" aria-hidden="true">
      <div className="edv-role-preview-bar">
        <span className="edv-role-preview-dot" />
        <span className="edv-role-preview-dot" />
        <span className="edv-role-preview-dot" />
        <span className="edv-role-preview-heading">{role.previewLabel}</span>
      </div>
      <div className="edv-role-preview-grid">
        {role.previewRows.map((row) => (
          <div className="edv-role-preview-row" key={`${role.id}-${row.initials}`}>
            <span className="edv-role-preview-avatar">{row.initials}</span>
            <span className="edv-role-preview-line" style={{ width: row.width }} />
            <span className="edv-role-preview-line edv-role-preview-line--short" />
          </div>
        ))}
      </div>
      <div className="edv-role-preview-bars">
        {role.previewBars.map((height, index) => (
          <span key={`${role.id}-bar-${index}`} style={{ height: `${height}%` }} />
        ))}
      </div>
    </div>
  );
}

function RoleCard({ role }: { role: RolePortal }) {
  const reducedMotion = useReducedMotion();
  const tiltRef = useTilt<HTMLDivElement>({ max: 10, disabled: reducedMotion });
  const Icon = role.icon;

  return (
    <div ref={tiltRef} className="edv-tilt">
      <Card
        as="article"
        tone="dark"
        accent={role.accent}
        className="edv-role-card"
        interactive
      >
        <div className="edv-role-card-head">
          <span className="edv-icon-tile">
            <Icon size={21} aria-hidden="true" />
          </span>
          <span className="edv-role-chip">Portal</span>
        </div>

        <h3 className="edv-h3">{role.title}</h3>
        <p>{role.summary}</p>
        <p className="edv-role-details">{role.details}</p>

        <RolePreview role={role} />

        <div className="edv-role-card-footer">
          <Button to="/login" variant="secondary" size="sm" arrow ariaLabel={role.portalLabel}>
            Enter Portal
          </Button>
        </div>
      </Card>
    </div>
  );
}

/**
 * Dark role-portal section. Cards tilt in CSS 3D (max 10°), show a cursor
 * specular highlight and a role-coloured mini preview.
 */
export function RolePortals() {
  return (
    <section
      id="roles"
      className="edv-section edv-section--navy"
      aria-labelledby="roles-title"
      data-cursor-glow
    >
      <div className="edv-container">
        <SectionHeading
          id="roles-title"
          eyebrow="Four portals"
          title="Built for every role in the ecosystem"
          description="Tailored experiences for administrators, teachers, students and families — each portal shares the same school context while surfacing only the actions that role can take."
          tone="dark"
        />

        <div className="edv-roles-grid">
          {ROLES.map((role, index) => (
            <Reveal key={role.id} delay={index * 80} className="edv-role-card-wrap">
              <RoleCard role={role} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
