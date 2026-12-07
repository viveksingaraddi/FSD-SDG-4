import { useId, type ElementType } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarCheck,
  GraduationCap,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useCountUp } from './hooks/useCountUp';
import { useInView } from './hooks/useInView';
import { Card } from './ui/Card';
import { Reveal } from './ui/Reveal';
import { SectionHeading } from './ui/SectionHeading';

type ChartKind = 'spark' | 'bars';
type TrendDirection = 'up' | 'down';

interface InsightStat {
  id: string;
  label: string;
  value: number;
  suffix: string;
  description: string;
  icon: ElementType;
  accent: string;
  trend: string;
  trendDirection: TrendDirection;
  chart: ChartKind;
  data: number[];
}

const STATS: InsightStat[] = [
  {
    id: 'schools',
    label: 'Schools connected',
    value: 120,
    suffix: '+',
    description: 'Institutions running operations, learning and family engagement on one platform.',
    icon: GraduationCap,
    accent: '#2F6BFF',
    trend: '12.4%',
    trendDirection: 'up',
    chart: 'spark',
    data: [24, 30, 28, 38, 44, 52, 60, 72, 84, 96, 108, 120],
  },
  {
    id: 'students',
    label: 'Students supported',
    value: 45,
    suffix: 'k+',
    description: 'Learners with a single place for courses, assignments, progress and support.',
    icon: Users,
    accent: '#22D3EE',
    trend: '8.6%',
    trendDirection: 'up',
    chart: 'bars',
    data: [42, 58, 50, 68, 62, 76, 72, 88],
  },
  {
    id: 'teachers',
    label: 'Teachers empowered',
    value: 3,
    suffix: 'k+',
    description: 'Educators saving time on attendance, planning, grading and family updates.',
    icon: CalendarCheck,
    accent: '#5B8CFF',
    trend: '6.1%',
    trendDirection: 'up',
    chart: 'spark',
    data: [18, 26, 24, 34, 38, 44, 41, 52, 58, 64, 70, 78],
  },
  {
    id: 'attendance',
    label: 'Average attendance rate',
    value: 96,
    suffix: '%',
    description: 'A clearer attendance signal helps teams follow up earlier and more humanely.',
    icon: TrendingUp,
    accent: '#10B981',
    trend: '1.8%',
    trendDirection: 'down',
    chart: 'bars',
    data: [82, 88, 84, 90, 86, 92, 89, 96],
  },
];

function Sparkline({ data, color }: { data: number[]; color: string }) {
  // React ids contain colons; strip them so `url(#...)` references are safe.
  const gradientId = `spark-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const width = 120;
  const height = 56;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;

  const points = data
    .map((value, index) => {
      const x = (index / (data.length - 1)) * width;
      const y = height - 4 - ((value - min) / range) * (height - 12);
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(' ');

  return (
    <svg
      className="edv-sparkline"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      role="img"
      aria-label="Trend chart"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <line x1="0" y1="18" x2={width} y2="18" stroke="#E3E9F6" strokeWidth="1" />
      <line x1="0" y1="37" x2={width} y2="37" stroke="#E3E9F6" strokeWidth="1" />
      <polygon points={`0,${height} ${points} ${width},${height}`} fill={`url(#${gradientId})`} />
      <polyline
        className="edv-sparkline-line"
        points={points}
        stroke={color}
        pathLength={1}
      />
    </svg>
  );
}

function MiniBars({ data, color }: { data: number[]; color: string }) {
  const max = Math.max(...data);

  return (
    <div
      className="edv-mini-bars"
      style={{ ['--stat-accent' as string]: color }}
      role="img"
      aria-label="Trend chart"
    >
      {data.map((value, index) => (
        <span
          key={`${value}-${index}`}
          style={{
            height: `${Math.round((value / max) * 100)}%`,
            ['--i' as string]: `${index}`,
          }}
        />
      ))}
    </div>
  );
}

function StatCard({ stat, index }: { stat: InsightStat; index: number }) {
  const { ref, inView } = useInView<HTMLDivElement>({ threshold: 0.3, once: true });
  const value = useCountUp(stat.value, { start: inView });
  const Icon = stat.icon;
  const TrendIcon = stat.trendDirection === 'up' ? ArrowUpRight : ArrowDownRight;

  return (
    <Reveal delay={index * 80} className="edv-stat-card-wrap">
      <div ref={ref} className="edv-stat-card-inner">
        <Card tone="light" accent={stat.accent} className="edv-stat-card" interactive>
          <div className="edv-stat-top">
            <span className="edv-icon-tile">
              <Icon size={21} aria-hidden="true" />
            </span>
            <span className={`edv-trend edv-trend--${stat.trendDirection}`}>
              <TrendIcon size={13} aria-hidden="true" />
              {stat.trend}
            </span>
          </div>

          <p className="edv-metric">
            {value}
            {stat.suffix}
          </p>
          <h3 className="edv-stat-label">{stat.label}</h3>
          <p className="edv-stat-description">{stat.description}</p>

          <div className="edv-stat-chart">
            {stat.chart === 'spark' ? (
              <Sparkline data={stat.data} color={stat.accent} />
            ) : (
              <MiniBars data={stat.data} color={stat.accent} />
            )}
          </div>
        </Card>
      </div>
    </Reveal>
  );
}

/**
 * Light insights section with four complete stat cards: animated metric,
 * title, description, trend badge and a mini chart.
 */
export function InsightStats() {
  return (
    <section
      id="impact"
      className="edv-section edv-section--light"
      aria-labelledby="insights-title"
    >
      <div className="edv-container">
        <SectionHeading
          id="insights-title"
          eyebrow="Better decisions"
          title="Better Insights. Better Decisions. Better Learning."
          description="Connected data across operations, classrooms and families helps schools act sooner and improve outcomes."
          tone="light"
        />

        <div className="edv-stats-grid">
          {STATS.map((stat, index) => (
            <StatCard key={stat.id} stat={stat} index={index} />
          ))}
        </div>

        <p className="edv-stat-disclaimer">
          Metrics shown are illustrative demo figures for demonstration purposes only — not live
          customer data or adoption claims.
        </p>
      </div>
    </section>
  );
}
