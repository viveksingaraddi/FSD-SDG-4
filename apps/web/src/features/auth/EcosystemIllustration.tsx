import { BookOpen, Building2, GraduationCap, ShieldCheck, Users } from 'lucide-react';
import { EdvarqMark } from '@/components/ui';

const ROLE_NODES = [
  {
    id: 'super-admin',
    label: 'Super Admin',
    icon: ShieldCheck,
    position: 'top-3 left-3',
    accent: 'from-sky-400/25 to-blue-500/15 border-sky-400/35 text-sky-200',
    dot: 'bg-sky-400',
    delay: '0s',
  },
  {
    id: 'school-admin',
    label: 'School Admin',
    icon: Building2,
    position: 'top-3 right-3',
    accent: 'from-indigo-400/25 to-blue-600/15 border-indigo-400/35 text-indigo-200',
    dot: 'bg-indigo-400',
    delay: '-1.4s',
  },
  {
    id: 'teacher',
    label: 'Teacher',
    icon: BookOpen,
    position: 'top-1/2 left-1 -translate-y-1/2',
    accent: 'from-cyan-400/25 to-sky-500/15 border-cyan-400/35 text-cyan-200',
    dot: 'bg-cyan-400',
    delay: '-2.6s',
  },
  {
    id: 'student',
    label: 'Student',
    icon: GraduationCap,
    position: 'bottom-3 left-6',
    accent: 'from-blue-400/25 to-indigo-500/15 border-blue-400/35 text-blue-200',
    dot: 'bg-blue-400',
    delay: '-0.9s',
  },
  {
    id: 'parent',
    label: 'Parent',
    icon: Users,
    position: 'bottom-3 right-5',
    accent: 'from-emerald-400/20 to-teal-500/15 border-emerald-400/30 text-emerald-200',
    dot: 'bg-emerald-400',
    delay: '-3.3s',
  },
] as const;

/**
 * Custom 2D vector illustration representing the connected EDVARQ education
 * ecosystem across all five authorized portal roles.
 */
export function EcosystemIllustration() {
  return (
    <div
      aria-hidden="true"
      className="relative hidden h-[220px] w-full select-none lg:block xl:h-[240px]"
    >
      {/* Subtle layered ambient glow behind vector hub */}
      <div className="pointer-events-none absolute inset-x-10 inset-y-4 rounded-3xl bg-gradient-to-tr from-blue-600/25 via-cyan-400/15 to-indigo-500/25 blur-2xl" />

      {/* Glassmorphic Vector Canvas */}
      <div className="relative h-full w-full overflow-hidden rounded-2xl border border-white/15 bg-slate-950/55 shadow-[0_20px_50px_-15px_rgba(2,6,23,0.75)] backdrop-blur-xl">
        {/* Background Geometric Vector Constellation SVG */}
        <svg
          viewBox="0 0 460 230"
          fill="none"
          className="h-full w-full"
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            <linearGradient id="edv-line-sky" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#6366F1" stopOpacity="0.25" />
            </linearGradient>
            <linearGradient id="edv-line-cyan" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.75" />
              <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.25" />
            </linearGradient>
            <radialGradient id="edv-hub-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.35" />
              <stop offset="65%" stopColor="#2563EB" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#0F172A" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Concentric orbital rings around central Edvarq hub */}
          <circle cx="242" cy="115" r="96" fill="url(#edv-hub-glow)" />
          <circle
            cx="242"
            cy="115"
            r="84"
            stroke="rgba(148, 163, 184, 0.16)"
            strokeWidth="1"
            strokeDasharray="4 5"
          />
          <circle cx="242" cy="115" r="52" stroke="rgba(56, 189, 248, 0.25)" strokeWidth="1.25" />

          {/* Vector connections from central hub (242,115) to each of the 5 role nodes */}
          {/* Super Admin (top-left) */}
          <path
            d="M 212 90 C 170 58, 128 45, 92 40"
            stroke="url(#edv-line-sky)"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          {/* School Admin (top-right) */}
          <path
            d="M 272 90 C 312 58, 344 46, 384 40"
            stroke="url(#edv-line-cyan)"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          {/* Teacher (mid-left) */}
          <path
            d="M 192 115 C 155 115, 126 115, 86 115"
            stroke="url(#edv-line-sky)"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          {/* Student (bottom-left) */}
          <path
            d="M 214 142 C 180 170, 146 184, 112 190"
            stroke="url(#edv-line-cyan)"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          {/* Parent (bottom-right) */}
          <path
            d="M 272 140 C 312 168, 344 182, 382 188"
            stroke="url(#edv-line-sky)"
            strokeWidth="1.75"
            strokeLinecap="round"
          />

          {/* Subtle floating academic sparkline bars inside right orbital arc */}
          <g opacity="0.72">
            <rect
              x="330"
              y="96"
              width="84"
              height="38"
              rx="8"
              fill="rgba(15, 23, 42, 0.78)"
              stroke="rgba(148, 163, 184, 0.22)"
            />
            <rect x="340" y="116" width="7" height="10" rx="2" fill="#38BDF8" opacity="0.55" />
            <rect x="351" y="111" width="7" height="15" rx="2" fill="#38BDF8" opacity="0.75" />
            <rect x="362" y="106" width="7" height="20" rx="2" fill="#22D3EE" />
            <rect x="373" y="109" width="7" height="17" rx="2" fill="#60A5FA" opacity="0.85" />
            <rect x="384" y="103" width="7" height="23" rx="2" fill="#34D399" />
            <circle cx="402" cy="108" r="3" fill="#34D399" />
          </g>
        </svg>

        {/* Central EDVARQ Intelligence Core */}
        <div className="pointer-events-none absolute top-1/2 left-[52.6%] -translate-x-1/2 -translate-y-1/2">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-sky-300/35 bg-gradient-to-br from-slate-900/95 via-blue-950/90 to-indigo-950/95 shadow-[0_0_28px_rgba(56,189,248,0.35)] backdrop-blur-md">
            <EdvarqMark size={30} />
          </div>
        </div>

        {/* 5 Connected Role Nodes */}
        {ROLE_NODES.map((node) => {
          const Icon = node.icon;
          return (
            <div
              key={node.id}
              style={{ animationDelay: node.delay }}
              className={`animate-edv-float-gentle absolute ${node.position} inline-flex items-center gap-1.5 rounded-xl border bg-gradient-to-br px-2.5 py-1.5 shadow-lg backdrop-blur-md ${node.accent}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${node.dot}`} />
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="text-[11px] font-semibold tracking-tight text-white">
                {node.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Compact mobile ecosystem strip showing the 5 connected roles on smaller screens.
 */
export function CompactEcosystemStrip() {
  return (
    <div aria-hidden="true" className="flex flex-wrap items-center gap-1.5 pt-1 md:hidden">
      {ROLE_NODES.map((node) => {
        const Icon = node.icon;
        return (
          <span
            key={node.id}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200/80 bg-slate-50/90 px-2 py-0.5 text-[10px] font-semibold text-slate-700"
          >
            <Icon className="h-3 w-3 text-blue-600" />
            <span>{node.label}</span>
          </span>
        );
      })}
    </div>
  );
}
