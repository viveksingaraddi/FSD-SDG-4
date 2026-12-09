import React from 'react';

export interface StatusDotProps {
  status: 'healthy' | 'degraded' | 'down';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/** Dark-theme status dot with pulse animation when not green. */
export function StatusDot({
  status,
  size = 'md',
  className,
}: StatusDotProps) {
  const sizeMap = { sm: 'h-4 w-4', md: 'h-5 w-5', lg: 'h-6 w-6' };
  const animate = status !== 'healthy';

  let bg, fg, label;
  switch (status) {
    case 'healthy':
      bg = 'bg-emerald-500';
      fg = 'bg-emerald-500';
      label = '✓ Healthy';
      break;
    case 'degraded':
      bg = 'bg-amber-500';
      fg = 'bg-amber-500';
      label = '▲ Degraded';
      break;
    case 'down':
      bg = 'bg-red-500';
      fg = 'bg-red-500';
      label = '✗ Down';
      break;
    default:
      bg = 'bg-gray-500';
      fg = 'bg-gray-500';
      label = '?';
  }

  return (
    <span
      className={[
        'inline-flex items-center justify-center rounded-full',
        sizeMap[size],
        bg,
        fg,
        'text-white font-medium text-xs',
        'transition-colors duration-200',
        animate && 'animate-pulse',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      aria-hidden="true"
    >
      {label}
    </span>
  );
}
