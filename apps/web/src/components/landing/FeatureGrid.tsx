import type { ElementType } from 'react';
import {
  ArrowRight,
  BarChart3,
  Calendar,
  CalendarCheck,
  ClipboardList,
  CreditCard,
  GraduationCap,
  Mail,
  Truck,
} from 'lucide-react';
import { Card } from './ui/Card';
import { Reveal } from './ui/Reveal';
import { SectionHeading } from './ui/SectionHeading';

interface Feature {
  id: string;
  title: string;
  description: string;
  icon: ElementType;
  accent: string;
}

const FEATURES: Feature[] = [
  {
    id: 'parent-engagement',
    title: 'Parent Engagement',
    description: 'Stay informed with attendance, progress and direct messaging.',
    icon: Mail,
    accent: '#2F6BFF',
  },
  {
    id: 'attendance-intelligence',
    title: 'Attendance Intelligence',
    description: 'Record, monitor and analyse attendance patterns in real time.',
    icon: CalendarCheck,
    accent: '#22D3EE',
  },
  {
    id: 'academic-performance',
    title: 'Academic Performance',
    description: 'Visualise results, subject progress and learning trends.',
    icon: BarChart3,
    accent: '#2F6BFF',
  },
  {
    id: 'assessments-assignments',
    title: 'Assessments & Assignments',
    description: 'Create, publish and grade with rubrics and rich feedback.',
    icon: ClipboardList,
    accent: '#22D3EE',
  },
  {
    id: 'fee-finance-management',
    title: 'Fee & Finance Management',
    description: 'Track invoices, payments and outstanding balances in one place.',
    icon: CreditCard,
    accent: '#2F6BFF',
  },
  {
    id: 'timetable-scheduling',
    title: 'Timetable & Scheduling',
    description: 'Build and share class timetables and exam schedules effortlessly.',
    icon: Calendar,
    accent: '#22D3EE',
  },
];

const MORE_FEATURES: Feature[] = [
  {
    id: 'transport-fleet-tracking',
    title: 'Transport & Fleet Tracking',
    description: 'Monitor school buses and fleet routes with live location updates.',
    icon: Truck,
    accent: '#2F6BFF',
  },
  {
    id: 'admissions-enrollment',
    title: 'Admissions & Enrollment',
    description: 'Manage applications, enquiries and student onboarding from start to finish.',
    icon: GraduationCap,
    accent: '#22D3EE',
  },
];

function FeatureCard({ feature, index }: { feature: Feature; index: number }) {
  const Icon = feature.icon;

  return (
    <Reveal delay={index * 80} className="edv-feature-card-wrap">
      <Card
        to="/login"
        tone="light"
        accent={feature.accent}
        className="edv-feature-card"
        ariaLabel={`Explore ${feature.title}`}
      >
        <div className="edv-feature-card-top">
          <span className="edv-icon-tile">
            <Icon size={21} aria-hidden="true" />
          </span>
        </div>
        <h3 className="edv-h3">{feature.title}</h3>
        <p>{feature.description}</p>
        <span className="edv-arrow-link">
          <span className="edv-arrow-link-text">Explore</span>
          <ArrowRight size={15} aria-hidden="true" />
        </span>
      </Card>
    </Reveal>
  );
}

function MoreFeatureCard({ feature, index }: { feature: Feature; index: number }) {
  const Icon = feature.icon;

  return (
    <Reveal delay={index * 80}>
      <Card
        to="/login"
        tone="light"
        accent={feature.accent}
        className="edv-more-card"
        ariaLabel={`Explore ${feature.title}`}
      >
        <span className="edv-icon-tile">
          <Icon size={20} aria-hidden="true" />
        </span>
        <div>
          <h3>{feature.title}</h3>
          <p>{feature.description}</p>
          <span className="edv-arrow-link">
            <span className="edv-arrow-link-text">Explore</span>
            <ArrowRight size={14} aria-hidden="true" />
          </span>
        </div>
      </Card>
    </Reveal>
  );
}

/**
 * Light feature section: six core capability cards in a 3×2 grid plus two
 * supporting capabilities. Rendered as plain grids — no marquee — so every
 * capability is visible, readable and reachable without waiting for motion.
 */
export function FeatureGrid() {
  return (
    <section
      id="two-way-gallery"
      className="edv-section edv-section--light"
      aria-labelledby="features-title"
    >
      <div className="edv-container">
        <SectionHeading
          id="features-title"
          eyebrow="Connected capabilities"
          title="Built around how schools actually work"
          description="Eight connected capabilities, one intelligent platform. Every workflow shares the same school-scoped data, so teams stop reconciling spreadsheets and start acting on the same picture."
          tone="light"
        />

        <div className="edv-feature-grid">
          {FEATURES.map((feature, index) => (
            <FeatureCard key={feature.id} feature={feature} index={index} />
          ))}
        </div>

        <div className="edv-more-grid">
          {MORE_FEATURES.map((feature, index) => (
            <MoreFeatureCard key={feature.id} feature={feature} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}
