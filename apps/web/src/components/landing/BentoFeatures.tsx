import type { ElementType } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarCheck,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  LifeBuoy,
  Mail,
} from 'lucide-react';
import { Card } from './ui/Card';
import { Reveal } from './ui/Reveal';
import { SectionHeading } from './ui/SectionHeading';

interface BentoTile {
  id: string;
  title: string;
  description: string;
  icon: ElementType;
  accent: string;
  size: 'sm' | 'md';
}

const TILES: BentoTile[] = [
  {
    id: 'student-lifecycle-management',
    title: 'Student lifecycle management',
    description: 'From admission to graduation — enrolment, sections, academic history.',
    icon: GraduationCap,
    accent: '#2F6BFF',
    size: 'sm',
  },
  {
    id: 'attendance-tracking',
    title: 'Attendance tracking',
    description: 'Real-time recording, absence trends and follow-up workflows.',
    icon: CalendarCheck,
    accent: '#10B981',
    size: 'sm',
  },
  {
    id: 'academic-planning',
    title: 'Academic planning',
    description: 'Class offerings, subjects, timetables and academic-year setup.',
    icon: BookOpen,
    accent: '#22D3EE',
    size: 'sm',
  },
  {
    id: 'assessment-management',
    title: 'Assignment & assessment management',
    description: 'Publish with rubrics, due dates, submission tracking and feedback.',
    icon: ClipboardList,
    accent: '#5B8CFF',
    size: 'sm',
  },
  {
    id: 'performance-analytics',
    title: 'Performance analytics',
    description: 'Progress dashboards and cohort insights for better decisions.',
    icon: BarChart3,
    accent: '#A78BFA',
    size: 'md',
  },
  {
    id: 'secure-invitations',
    title: 'Secure user invitations',
    description: 'Invite teachers, staff and parents with role-based access controls.',
    icon: Mail,
    accent: '#22D3EE',
    size: 'md',
  },
  {
    id: 'student-support-workflows',
    title: 'Student support workflows',
    description: 'Support flags and intervention plans with human educator review.',
    icon: LifeBuoy,
    accent: '#F59E0B',
    size: 'md',
  },
];

const CHART_BARS = [42, 68, 55, 82, 64, 92, 74, 88];
const KPI_ROWS = [
  { id: 'kpi-1', label: 'Attendance', value: '94%', width: '86%' },
  { id: 'kpi-2', label: 'Active classes', value: '142', width: '72%' },
  { id: 'kpi-3', label: 'Messages', value: '3.2k', width: '64%' },
];

function RoleDashboardMockup() {
  return (
    <div className="edv-mockup" aria-hidden="true">
      <div className="edv-mockup-bar">
        <span className="edv-mockup-dot" />
        <span className="edv-mockup-dot" />
        <span className="edv-mockup-dot" />
        <span className="edv-mockup-title">School overview</span>
        <span className="edv-mockup-live">Live</span>
      </div>

      <div className="edv-mockup-body">
        <div className="edv-mockup-sidebar">
          <span className="edv-mockup-nav-item" />
          <span className="edv-mockup-nav-item" />
          <span className="edv-mockup-nav-item" />
          <span className="edv-mockup-nav-item" />
          <span className="edv-mockup-nav-item" />
        </div>

        <div className="edv-mockup-content">
          <div className="edv-mockup-kpis">
            {KPI_ROWS.map((kpi) => (
              <div className="edv-mockup-kpi" key={kpi.id}>
                <span>{kpi.label}</span>
                <strong>{kpi.value}</strong>
              </div>
            ))}
          </div>

          <div className="edv-mockup-chart">
            {CHART_BARS.map((height, index) => (
              <span
                key={`${height}-${index}`}
                style={{ height: `${height}%`, ['--i' as string]: `${index}` }}
              />
            ))}
          </div>

          <div className="edv-mockup-rows">
            {KPI_ROWS.map((row) => (
              <div className="edv-mockup-row" key={`row-${row.id}`}>
                <span className="edv-mockup-row-line" style={{ width: row.width }} />
                <span className="edv-mockup-row-pill" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function BentoTileCard({ tile, index }: { tile: BentoTile; index: number }) {
  const Icon = tile.icon;

  return (
    <Reveal
      delay={index * 70}
      className={`edv-bento-card-wrap edv-bento-card--${tile.size}`}
    >
      <Card
        to="/login"
        tone="dark"
        accent={tile.accent}
        className="edv-bento-card"
        ariaLabel={`Explore ${tile.title}`}
      >
        <div className="edv-bento-head">
          <span className="edv-icon-tile">
            <Icon size={20} aria-hidden="true" />
          </span>
          <h3 className="edv-h3">{tile.title}</h3>
        </div>
        <p>{tile.description}</p>
        <span className="edv-arrow-link">
          <span className="edv-arrow-link-text">Explore</span>
          <ArrowRight size={14} aria-hidden="true" />
        </span>
      </Card>
    </Reveal>
  );
}

/**
 * Dark bento grid with one large multi-role dashboard feature and seven
 * supporting capabilities. Each tile has its own hover accent glow.
 */
export function BentoFeatures() {
  return (
    <section
      id="platform-capabilities"
      className="edv-section edv-section--dark"
      aria-labelledby="platform-title"
      data-cursor-glow
    >
      <div className="edv-bento-textured" aria-hidden="true" />
      <div className="edv-container">
        <SectionHeading
          id="platform-title"
          eyebrow="One connected platform"
          title="Everything a school needs, connected"
          description="A unified platform for operations, learning, progress and family engagement — with role-aware dashboards built on one shared source of truth."
          tone="dark"
        />

        <div className="edv-bento">
          <Reveal className="edv-bento-featured-wrap">

            <Card tone="dark" accent="#2F6BFF" className="edv-bento-featured" interactive>
              <div className="edv-bento-featured-copy">
                <div className="edv-bento-head">
                  <span className="edv-icon-tile">
                    <LayoutDashboard size={21} aria-hidden="true" />
                  </span>
                  <h3 className="edv-h3">Multi-role dashboards</h3>
                </div>
                <p>
                  Role-specific views for administrators, teachers, students and parents. Everyone
                  sees the actions that matter to them — without losing the shared school context.
                </p>
                <a href="#roles" className="edv-arrow-link">
                  <span className="edv-arrow-link-text">See the four portals</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </a>
              </div>

              <RoleDashboardMockup />

              <div className="edv-mockup-tabs" aria-hidden="true">
                <span className="edv-mockup-tab edv-mockup-tab--active">Admin</span>
                <span className="edv-mockup-tab">Teacher</span>
                <span className="edv-mockup-tab">Student</span>
                <span className="edv-mockup-tab">Parent</span>
              </div>
            </Card>
          </Reveal>

          {TILES.map((tile, index) => (
            <BentoTileCard key={tile.id} tile={tile} index={index + 1} />
          ))}
        </div>
      </div>
    </section>
  );
}
