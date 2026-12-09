import React, { useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';

export interface GaugeRadialProps {
  label: string;
  value: number; // 0–100 percentage
  max?: number;
  className?: string;
}

/** Radial gauge using inline SVG (no external dep). */
export function GaugeRadial({
  label,
  value,
  max = 100,
  className,
}: GaugeRadialProps) {
  const clamped = Math.max(0, Math.min(max, value));
  const percent = clamped / max;
  const radius = 36;
  const innerRadius = radius * 0.6;

  const totalArc = 270; // degrees, from -135 to +135
  const startAngle = -135 * (Math.PI / 180);
  const endAngle = startAngle + totalArc * percent * (Math.PI / 180);

  // Build the foreground path string
  const endX = radius + radius * Math.cos(endAngle);
  const endY = radius + radius * Math.sin(endAngle);
  const startXForInner = radius + innerRadius * Math.cos(endAngle);
  const startYForInner = radius + innerRadius * Math.sin(endAngle);
  const startXForBg = radius + innerRadius * Math.cos(
    startAngle + totalArc * (Math.PI / 180),
  );
  const startYForBg = radius + innerRadius * Math.sin(
    startAngle + totalArc * (Math.PI / 180),
  );
  const startXInner = radius + innerRadius * Math.cos(startAngle);
  const startYInner = radius + innerRadius * Math.sin(startAngle);

  const gaugeColor =
    clamped < 70
      ? 'emerald-500'
      : clamped < 85
        ? 'amber-500'
        : 'red-500';

  const foregroundPath = `
    M ${radius},${radius}
    A ${radius},${radius} 0 ${percent > 0.5 ? 1 : 0},1 ${endX},${endY}
    L ${startXForInner},${startYForInner}
    A ${innerRadius},${innerRadius} 0 ${percent > 0.5 ? 1 : 0},1 ${startXInner},${startYInner}
    Z
  `;

  const backgroundPath = `
    M ${radius},${radius}
    A ${radius},${radius} 0 1 1 ${radius + radius * Math.cos(
      startAngle + totalArc * (Math.PI / 180),
    )},${radius + radius * Math.sin(startAngle + totalArc * (Math.PI / 180))}
    L ${startXForBg},${startYForBg}
    A ${innerRadius},${innerRadius} 0 1 0 ${radius + innerRadius * Math.cos(startAngle)},${radius + innerRadius * Math.sin(startAngle)}
    Z
  `;

  return (
    <svg
      className={cn('relative w-14 h-14', className)}
      viewBox="0 0 72 72"
      aria-label={`${label}: ${clamped}%`}
    >
      {/* Background track */}
      <path
        className="fill-none stroke-white/10 strokeWidth={8}"
        d={backgroundPath}
      />

      {/* Foreground gauge */}
      <path
        fill="none"
        stroke={gaugeColor}
        strokeWidth={8}
        strokeLinecap="round"
        d={foregroundPath}
      />

      {/* Inner circle */}
      <circle
        cx={radius}
        cy={radius}
        r={innerRadius}
        fill="none"
        stroke={gaugeColor}
        strokeWidth={2}
      />

      <text
        x={radius}
        y={radius + 4}
        textAnchor="middle"
        fontSize={10}
        fill="white"
      >
        {clamped}%
      </text>

      <text
        x={radius}
        y={radius - 8}
        textAnchor="middle"
        fontSize={8}
        fill="white/70"
      >
        {label}
      </text>
    </svg>
  );
}
