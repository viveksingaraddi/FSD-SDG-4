import type { ElementType } from 'react';
import { GraduationCap, LayoutDashboard, TrendingUp, Users } from 'lucide-react';
import { useInView } from './hooks/useInView';
import { SectionHeading } from './ui/SectionHeading';

interface Stage {
  id: string;
  step: string;
  title: string;
  description: string;
  roles: string[];
  icon: ElementType;
}

const STAGES: Stage[] = [
  {
    id: 'connect',
    step: '01',
    title: 'Connect',
    description: 'Schools unify operations, classrooms, staff and families on one platform.',
    roles: ['School administrators'],
    icon: LayoutDashboard,
  },
  {
    id: 'understand',
    step: '02',
    title: 'Understand',
    description: 'Teachers and leaders see attendance, progress and performance in real time.',
    roles: ['Teachers', 'Leaders'],
    icon: Users,
  },
  {
    id: 'support',
    step: '03',
    title: 'Support',
    description: 'Students get timely help and parents stay engaged with clear progress updates.',
    roles: ['Students', 'Parents'],
    icon: GraduationCap,
  },
  {
    id: 'improve',
    step: '04',
    title: 'Improve',
    description: 'Leaders act on platform insights to improve outcomes across every class.',
    roles: ['School leaders'],
    icon: TrendingUp,
  },
];

/**
 * Light stepper section. The connecting line draws itself once the stepper
 * enters the viewport and becomes a vertical line on narrow screens.
 */
export function Stepper() {
  const { ref, inView } = useInView<HTMLDivElement>({ threshold: 0.2, once: true });

  return (
    <section
      id="how-it-works"
      className="edv-section edv-section--light"
      aria-labelledby="stepper-title"
    >
      <div className="edv-container">
        <SectionHeading
          id="stepper-title"
          eyebrow="How it works"
          title="One connected platform, four simple stages"
          description="How school administrators, teachers, students and parents work together through Edvarq — from a single connected record to shared, human-reviewed action."
          tone="light"
        />

        <div ref={ref} className="edv-stepper" data-drawn={inView ? 'true' : 'false'}>
          <div className="edv-stepper-line" aria-hidden="true" />
          <ol className="edv-stepper-list">
            {STAGES.map((stage, index) => {
              const Icon = stage.icon;
              return (
                <li
                  className="edv-step"
                  key={stage.id}
                  style={{ ['--i' as string]: `${index}` }}
                >
                  <div className="edv-step-node">
                    <Icon size={24} aria-hidden="true" />
                    <span className="edv-step-node-number" aria-hidden="true">
                      {stage.step}
                    </span>
                  </div>
                  <div className="edv-step-copy">
                    <h3 className="edv-h3">
                      <span className="sr-only">Stage {stage.step}: </span>
                      {stage.title}
                    </h3>
                    <p>{stage.description}</p>
                    <ul className="edv-chip-row" aria-label={`Roles involved in ${stage.title}`}>
                      {stage.roles.map((role) => (
                        <li className="edv-chip" key={role}>
                          {role}
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
