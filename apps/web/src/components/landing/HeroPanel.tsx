import type { ElementType } from 'react';
import { CalendarCheck, GraduationCap, LayoutDashboard, MessageSquare } from 'lucide-react';

type HeroChart = 'ring' | 'spark' | 'bars' | 'avatars';

export interface HeroMetric {
  id: 'attendance' | 'performance' | 'classes' | 'messages';
  title: string;
  value: string;
  label: string;
  icon: ElementType;
  accent: string;
  chart: HeroChart;
  progress?: number;
}

export const HERO_METRICS: HeroMetric[] = [
  {
    id: 'attendance',
    title: 'Attendance',
    value: '94%',
    label: 'Average attendance',
    icon: CalendarCheck,
    accent: '#22D3EE',
    chart: 'ring',
    progress: 94,
  },
  {
    id: 'performance',
    title: 'Performance',
    value: '8.7/10',
    label: 'Average score',
    icon: GraduationCap,
    accent: '#5B8CFF',
    chart: 'spark',
  },
  {
    id: 'classes',
    title: 'Active classes',
    value: '142',
    label: 'Across four portals',
    icon: LayoutDashboard,
    accent: '#10B981',
    chart: 'bars',
  },
  {
    id: 'messages',
    title: 'Messages',
    value: '3.2k',
    label: 'This month',
    icon: MessageSquare,
    accent: '#A78BFA',
    chart: 'avatars',
  },
];

const BAR_HEIGHTS = [48, 72, 58, 88, 66, 96];
const SPARK_PATH = 'M2 27 L15 21 L29 24 L43 13 L57 17 L71 8 L85 12 L98 4';

const FLOAT_DELAYS: Record<HeroMetric['id'], string> = {
  attendance: '0s',
  performance: '-2.4s',
  classes: '-4.2s',
  messages: '-1.3s',
};

function HeroChartView({ metric }: { metric: HeroMetric }) {
  if (metric.chart === 'ring') {
    return (
      <div className="edv-hero-ring" aria-hidden="true">
        <span style={{ width: `${metric.progress ?? 0}%` }} />
      </div>
    );
  }

  if (metric.chart === 'spark') {
    return (
      <svg
        className="edv-micro-chart"
        viewBox="0 0 100 34"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="hero-spark-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={metric.accent} stopOpacity="0.35" />
            <stop offset="100%" stopColor={metric.accent} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`${SPARK_PATH} L98 34 L2 34 Z`} fill="url(#hero-spark-fill)" />
        <path
          d={SPARK_PATH}
          fill="none"
          stroke={metric.accent}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (metric.chart === 'bars') {
    return (
      <div className="edv-micro-bars" aria-hidden="true">
        {BAR_HEIGHTS.map((height, index) => (
          <span
            key={height}
            style={{ height: `${height}%`, ['--i' as string]: `${index}` }}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="edv-hero-avatars" aria-hidden="true">
      <span>AM</span>
      <span>RK</span>
      <span>SJ</span>
      <span>+9</span>
    </div>
  );
}

export function HeroPanel({ metric }: { metric: HeroMetric }) {
  const Icon = metric.icon;

  return (
    <div
      className={`edv-hero-panel edv-hero-panel--${metric.id}`}
      style={{
        ['--panel-accent' as string]: metric.accent,
        ['--float-delay' as string]: FLOAT_DELAYS[metric.id],
      }}
    >
      <div className="edv-hero-panel-top">
        <h3 className="edv-hero-panel-title">{metric.title}</h3>
        <span className="edv-hero-panel-icon">
          <Icon size={14} aria-hidden="true" />
        </span>
      </div>
      <div className="edv-hero-panel-value">{metric.value}</div>
      <div className="edv-hero-panel-label">{metric.label}</div>
      <HeroChartView metric={metric} />
    </div>
  );
}
