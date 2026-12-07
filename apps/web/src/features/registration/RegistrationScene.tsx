import type { ReactNode } from 'react';

interface SceneProps {
  className?: string;
}

const NAVY = '#0B1530';
const BLUE = '#2F6BFF';
const BLUE_DARK = '#2457E6';
const CYAN = '#22D3EE';
const SKY = '#DCEBFF';
const WHITE = '#FFFFFF';
const CORAL = '#FF8A65';
const MINT = '#5FE3B5';
const AMBER = '#FFC857';

function Defs({ prefix }: { prefix: string }) {
  return (
    <defs>
      <linearGradient id={`${prefix}-sky`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#F4F8FF" />
        <stop offset="100%" stopColor="#E4EEFF" />
      </linearGradient>
      <linearGradient id={`${prefix}-panel`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor={WHITE} />
        <stop offset="100%" stopColor="#F2F7FF" />
      </linearGradient>
      <linearGradient id={`${prefix}-blue`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor={BLUE} />
        <stop offset="100%" stopColor={CYAN} />
      </linearGradient>
    </defs>
  );
}

function SceneFrame({ prefix, children }: { prefix: string; children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 480 420"
      role="img"
      aria-hidden="true"
      className="h-full w-full"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <Defs prefix={prefix} />
      <rect width="480" height="420" rx="28" fill={`url(#${prefix}-sky)`} />
      <circle cx="86" cy="74" r="46" fill={WHITE} opacity="0.65" />
      <circle cx="404" cy="96" r="62" fill={WHITE} opacity="0.5" />
      <path
        d="M0 344C64 318 110 352 176 334C250 314 296 336 360 322C408 311 446 318 480 306V420H0V344Z"
        fill="#D7E6FF"
      />
      {children}
    </svg>
  );
}

export function ProfileScene(_props: SceneProps) {
  return (
    <SceneFrame prefix="reg-profile">
      <g className="edv-reg-float-slow">
        <rect
          x="116"
          y="154"
          width="248"
          height="156"
          rx="18"
          fill={`url(#reg-profile-panel)`}
          stroke="#C9D9F6"
        />
        <rect x="116" y="154" width="248" height="38" rx="18" fill={NAVY} />
        <rect x="116" y="182" width="248" height="10" fill={NAVY} />
        <circle cx="138" cy="173" r="5" fill={CORAL} />
        <circle cx="154" cy="173" r="5" fill={AMBER} />
        <circle cx="170" cy="173" r="5" fill={MINT} />
        <rect x="138" y="212" width="88" height="76" rx="10" fill={SKY} />
        <rect x="152" y="226" width="18" height="18" rx="4" fill={BLUE} />
        <rect x="180" y="226" width="18" height="18" rx="4" fill={BLUE} opacity="0.65" />
        <rect x="152" y="252" width="18" height="18" rx="4" fill={BLUE} opacity="0.65" />
        <rect x="180" y="252" width="18" height="18" rx="4" fill={BLUE} />
        <rect x="246" y="212" width="94" height="12" rx="6" fill={NAVY} opacity="0.85" />
        <rect x="246" y="234" width="76" height="9" rx="4.5" fill="#A9BEE4" />
        <rect x="246" y="252" width="84" height="9" rx="4.5" fill="#A9BEE4" />
        <rect x="246" y="276" width="62" height="12" rx="6" fill={`url(#reg-profile-blue)`} />
      </g>
      <g className="edv-reg-float">
        <rect x="320" y="96" width="92" height="92" rx="20" fill={WHITE} stroke="#C9D9F6" />
        <path
          d="M342 148L366 122L390 148"
          stroke={BLUE}
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="350" y="146" width="32" height="26" rx="6" fill={SKY} />
        <path d="M338 112H394" stroke={NAVY} strokeWidth="7" strokeLinecap="round" />
      </g>
      <g className="edv-reg-float-delayed">
        <circle cx="98" cy="268" r="34" fill={WHITE} />
        <path
          d="M84 270C90 260 104 258 112 266C118 272 116 282 108 286H90C82 282 80 276 84 270Z"
          fill={MINT}
        />
        <rect x="90" y="286" width="18" height="22" rx="6" fill={NAVY} />
      </g>
      <rect x="62" y="330" width="356" height="12" rx="6" fill="#BED2F3" />
    </SceneFrame>
  );
}

export function LocationScene(_props: SceneProps) {
  return (
    <SceneFrame prefix="reg-location">
      <g className="edv-reg-float-slow">
        <rect
          x="92"
          y="136"
          width="296"
          height="190"
          rx="20"
          fill={`url(#reg-location-panel)`}
          stroke="#C9D9F6"
        />
        <path
          d="M108 292L182 224L246 260L320 190L372 220"
          stroke="#C9D9F6"
          strokeWidth="10"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M120 176H260" stroke={NAVY} strokeWidth="10" strokeLinecap="round" />
        <path d="M120 198H214" stroke="#A9BEE4" strokeWidth="8" strokeLinecap="round" />
        <rect x="120" y="232" width="54" height="12" rx="6" fill={SKY} />
        <rect x="120" y="252" width="38" height="12" rx="6" fill={SKY} />
        <circle cx="320" cy="252" r="14" fill={BLUE} opacity="0.2" />
        <circle cx="320" cy="252" r="7" fill={BLUE} />
      </g>
      <g className="edv-reg-float">
        <path
          d="M292 84C292 62 310 44 332 44C354 44 372 62 372 84C372 114 332 150 332 150C332 150 292 114 292 84Z"
          fill={BLUE_DARK}
        />
        <circle cx="332" cy="84" r="16" fill={WHITE} />
        <circle cx="332" cy="84" r="7" fill={CYAN} />
      </g>
      <g className="edv-reg-float-delayed">
        <rect x="64" y="106" width="72" height="58" rx="14" fill={WHITE} stroke="#C9D9F6" />
        <path d="M78 134H122" stroke={NAVY} strokeWidth="7" strokeLinecap="round" />
        <path d="M78 148H108" stroke="#A9BEE4" strokeWidth="6" strokeLinecap="round" />
        <circle cx="120" cy="118" r="8" fill={CORAL} />
      </g>
      <rect x="58" y="330" width="364" height="12" rx="6" fill="#BED2F3" />
    </SceneFrame>
  );
}

export function AdministratorScene(_props: SceneProps) {
  return (
    <SceneFrame prefix="reg-admin">
      <g className="edv-reg-float-slow">
        <rect
          x="104"
          y="122"
          width="272"
          height="204"
          rx="22"
          fill={`url(#reg-admin-panel)`}
          stroke="#C9D9F6"
        />
        <circle cx="172" cy="194" r="34" fill={SKY} />
        <circle cx="172" cy="186" r="16" fill={NAVY} />
        <path
          d="M142 238C142 218 158 208 172 208C186 208 202 218 202 238V252H142V238Z"
          fill={BLUE}
        />
        <rect x="226" y="166" width="112" height="13" rx="6.5" fill={NAVY} />
        <rect x="226" y="190" width="88" height="10" rx="5" fill="#A9BEE4" />
        <rect x="226" y="210" width="98" height="10" rx="5" fill="#A9BEE4" />
        <rect x="226" y="238" width="76" height="26" rx="13" fill={`url(#reg-admin-blue)`} />
        <rect x="226" y="278" width="54" height="9" rx="4.5" fill="#C9D9F6" />
      </g>
      <g className="edv-reg-float">
        <rect x="318" y="86" width="96" height="104" rx="20" fill={WHITE} stroke="#C9D9F6" />
        <path
          d="M366 106L392 118V140C392 158 380 170 366 176C352 170 340 158 340 140V118L366 106Z"
          fill={BLUE}
        />
        <path
          d="M354 140L363 149L379 131"
          stroke={WHITE}
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <g className="edv-reg-float-delayed">
        <rect x="58" y="246" width="78" height="70" rx="16" fill={WHITE} stroke="#C9D9F6" />
        <circle cx="84" cy="272" r="9" fill={MINT} />
        <rect x="100" y="266" width="24" height="7" rx="3.5" fill={NAVY} />
        <rect x="74" y="290" width="46" height="7" rx="3.5" fill="#A9BEE4" />
      </g>
      <rect x="58" y="330" width="364" height="12" rx="6" fill="#BED2F3" />
    </SceneFrame>
  );
}

export function VerificationScene(_props: SceneProps) {
  return (
    <SceneFrame prefix="reg-verify">
      <g className="edv-reg-float-slow">
        <rect
          x="134"
          y="106"
          width="212"
          height="230"
          rx="20"
          fill={`url(#reg-verify-panel)`}
          stroke="#C9D9F6"
        />
        <rect x="154" y="130" width="82" height="12" rx="6" fill={NAVY} />
        <rect x="154" y="154" width="172" height="84" rx="12" fill={SKY} />
        <rect x="170" y="172" width="52" height="10" rx="5" fill={BLUE} />
        <rect x="170" y="192" width="104" height="8" rx="4" fill="#A9BEE4" />
        <rect x="170" y="210" width="86" height="8" rx="4" fill="#A9BEE4" />
        <rect x="154" y="258" width="74" height="28" rx="10" fill={WHITE} stroke="#C9D9F6" />
        <path
          d="M168 272L176 280L194 262"
          stroke={MINT}
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="240" y="258" width="86" height="10" rx="5" fill="#A9BEE4" />
        <rect x="240" y="278" width="62" height="10" rx="5" fill="#A9BEE4" />
      </g>
      <g className="edv-reg-float">
        <rect x="316" y="84" width="110" height="120" rx="22" fill={WHITE} stroke="#C9D9F6" />
        <rect x="338" y="104" width="66" height="12" rx="6" fill={NAVY} />
        <rect x="338" y="128" width="66" height="48" rx="10" fill={SKY} />
        <path
          d="M352 150L366 164L386 138"
          stroke={BLUE}
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="338" y="186" width="46" height="8" rx="4" fill="#A9BEE4" />
      </g>
      <g className="edv-reg-float-delayed">
        <circle cx="94" cy="262" r="36" fill={WHITE} />
        <path
          d="M82 262L90 270L108 250"
          stroke={BLUE}
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <rect x="58" y="344" width="364" height="12" rx="6" fill="#BED2F3" />
    </SceneFrame>
  );
}

export function ReviewScene(_props: SceneProps) {
  return (
    <SceneFrame prefix="reg-review">
      <g className="edv-reg-float-slow">
        <rect
          x="92"
          y="128"
          width="296"
          height="196"
          rx="22"
          fill={`url(#reg-review-panel)`}
          stroke="#C9D9F6"
        />
        <rect x="114" y="150" width="92" height="12" rx="6" fill={NAVY} />
        <rect x="114" y="176" width="252" height="1" fill="#DDE8FA" />
        <rect x="114" y="194" width="118" height="9" rx="4.5" fill="#A9BEE4" />
        <rect x="114" y="214" width="96" height="9" rx="4.5" fill="#A9BEE4" />
        <rect x="248" y="192" width="118" height="34" rx="10" fill={SKY} />
        <rect x="262" y="204" width="56" height="9" rx="4.5" fill={BLUE} />
        <rect x="114" y="248" width="148" height="9" rx="4.5" fill="#A9BEE4" />
        <rect x="114" y="268" width="120" height="9" rx="4.5" fill="#A9BEE4" />
        <rect x="248" y="246" width="118" height="34" rx="10" fill={SKY} />
        <rect x="262" y="258" width="42" height="9" rx="4.5" fill={MINT} />
        <rect x="114" y="294" width="252" height="1" fill="#DDE8FA" />
      </g>
      <g className="edv-reg-float">
        <circle cx="370" cy="96" r="42" fill={BLUE} />
        <path
          d="M352 96L365 109L389 82"
          stroke={WHITE}
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <g className="edv-reg-float-delayed">
        <rect x="58" y="92" width="86" height="66" rx="16" fill={WHITE} stroke="#C9D9F6" />
        <circle cx="84" cy="118" r="10" fill={AMBER} />
        <rect x="100" y="112" width="28" height="8" rx="4" fill={NAVY} />
        <rect x="74" y="136" width="54" height="7" rx="3.5" fill="#A9BEE4" />
      </g>
      <rect x="58" y="344" width="364" height="12" rx="6" fill="#BED2F3" />
    </SceneFrame>
  );
}

export const REGISTRATION_SCENES = [
  ProfileScene,
  LocationScene,
  AdministratorScene,
  VerificationScene,
  ReviewScene,
] as const;
