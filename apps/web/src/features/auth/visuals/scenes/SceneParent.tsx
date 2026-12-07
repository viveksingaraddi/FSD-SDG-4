import { SCENE_META, SCENE_PALETTE as P } from '../sceneTokens';
import {
  CloudUpload,
  DeviceFrame,
  Dot,
  FloatingCard,
  Gear,
  Leaf,
  PaperPlane,
  Person,
  SceneCanvas,
  Sparkle,
} from './parts';
import type { SceneProps } from './SceneAdmin';

const ACCENT = SCENE_META.PARENT.accent;
const PREFIX = 'edv-parent';

const WEEK_DAYS = [
  { state: 'present' },
  { state: 'present' },
  { state: 'absent' },
  { state: 'present' },
  { state: 'present' },
  { state: 'present' },
  { state: 'future' },
] as const;

export function SceneParent({ reducedMotion }: SceneProps) {
  return (
    <SceneCanvas>
      <ellipse cx="280" cy="430" rx="208" ry="20" fill={ACCENT} opacity="0.1" />
      <ellipse cx="280" cy="424" rx="136" ry="10" fill={P.white} opacity="0.045" />

      <g id={`${PREFIX}-gears`}>
        <Gear
          x={184}
          y={134}
          radius={21}
          color={P.mint}
          reducedMotion={reducedMotion}
          opacity={0.9}
        />
        <Gear
          x={212}
          y={164}
          radius={12}
          color={P.indigo}
          reversed
          reducedMotion={reducedMotion}
          opacity={0.9}
        />
      </g>

      {/* Shared family tablet */}
      <g className="edv-scene-pop" style={{ animationDelay: '40ms' }}>
        <DeviceFrame x={196} y={148} width={200} height={160} standHeight={62}>
          <g transform="scale(1.24)">
            <rect x="12" y="12" width="52" height="6" rx="3" fill={P.white} opacity="0.6" />
            <rect x="112" y="8" width="30" height="13" rx="6.5" fill={ACCENT} opacity="0.9" />

            {/* Week register */}
            <rect x="10" y="26" width="134" height="42" rx="7" fill={P.white} opacity="0.06" />
            {WEEK_DAYS.map((day, index) => {
              const x = 18 + index * 17.5;
              const isPresent = day.state === 'present';
              const isAbsent = day.state === 'absent';
              return (
                <g key={index}>
                  <rect
                    x={x}
                    y="32"
                    width="13"
                    height="18"
                    rx="3"
                    fill={isPresent ? ACCENT : isAbsent ? P.coral : P.white}
                    opacity={isPresent ? 0.85 : isAbsent ? 0.9 : 0.14}
                  />
                  {isPresent ? (
                    <path
                      d={`M${x + 3} 41 L${x + 5.5} 43.5 L${x + 10} 37`}
                      stroke={P.navy}
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      fill="none"
                    />
                  ) : null}
                  {isAbsent ? <circle cx={x + 6.5} cy="41" r="2.2" fill={P.white} /> : null}
                  <rect
                    x={x + 1}
                    y="55"
                    width="11"
                    height="2.5"
                    rx="1.25"
                    fill={P.white}
                    opacity="0.22"
                  />
                </g>
              );
            })}

            {/* Summary */}
            <rect x="10" y="76" width="66" height="26" rx="6" fill={P.white} opacity="0.07" />
            <rect x="17" y="82" width="30" height="3.5" rx="1.75" fill={P.white} opacity="0.5" />
            <rect x="17" y="89" width="20" height="3" rx="1.5" fill={P.white} opacity="0.2" />
            <rect x="84" y="76" width="60" height="26" rx="6" fill={ACCENT} opacity="0.16" />
            <circle cx="97" cy="89" r="6" fill={ACCENT} />
            <path
              d="M94 89 L96.5 91.5 L100.5 86.5"
              stroke={P.navy}
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <rect x="108" y="84" width="28" height="3.5" rx="1.75" fill={P.white} opacity="0.55" />
            <rect x="108" y="91" width="18" height="3" rx="1.5" fill={P.white} opacity="0.24" />

            <rect x="10" y="112" width="134" height="4" rx="2" fill={P.white} opacity="0.14" />
            <rect x="10" y="112" width="118" height="4" rx="2" fill={ACCENT} />
          </g>
        </DeviceFrame>
      </g>

      <g id={`${PREFIX}-people`} className="edv-parallax-people">
        <Person
          x={116}
          y={412}
          scale={1.03}
          pose="point"
          skin={P.skinTan}
          top={P.coral}
          bottom={P.white}
          garment="kurta"
          hairStyle="long"
          delayMs={80}
        />
        <Person
          x={436}
          y={412}
          scale={0.76}
          facing={-1}
          pose="point"
          skin={P.skinDeep}
          top={P.mint}
          bottom={P.navySoft}
          hairStyle="curly"
          delayMs={200}
        />
      </g>

      <g id={`${PREFIX}-cards`} className="edv-parallax-cards">
        {/* Message from teacher bubble */}
        <FloatingCard
          x={22}
          y={84}
          width={122}
          height={72}
          tooltip="Message from teacher — a short note about this week's reading progress."
          accent={ACCENT}
          delayMs={300}
          floatDelay={-1.5}
        >
          <rect x="12" y="14" width="4" height="44" rx="2" fill={ACCENT} />
          <circle cx="30" cy="24" r="8" fill={P.indigo} />
          <circle cx="30" cy="22" r="2.6" fill={P.white} />
          <path
            d="M25 29 C25 25.5 35 25.5 35 29"
            stroke={P.white}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <rect x="44" y="18" width="52" height="4" rx="2" fill={P.navy} opacity="0.65" />
          <rect x="44" y="26" width="64" height="3.5" rx="1.75" fill={P.navy} opacity="0.18" />
          <rect x="44" y="33" width="48" height="3.5" rx="1.75" fill={P.navy} opacity="0.14" />
          <rect x="22" y="52" width="74" height="3.5" rx="1.75" fill={P.navy} opacity="0.14" />
          <path d="M30 72 L38 72 L30 80 Z" fill={P.white} />
        </FloatingCard>

        {/* Notification bell */}
        <FloatingCard
          x={426}
          y={80}
          width={102}
          height={72}
          tooltip="Attendance alert — a same-day notification whenever your child is marked absent."
          accent={ACCENT}
          highlighted
          delayMs={380}
          floatDelay={-3.3}
        >
          <circle cx="22" cy="26" r="13" fill={ACCENT} opacity="0.16" />
          <path d="M14 30 C16 28 16 24 16 21 A6 6 0 0 1 28 21 C28 24 28 28 30 30 Z" fill={ACCENT} />
          <path
            d="M20 33 A2 2 0 0 0 24 33"
            stroke={ACCENT}
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
          />
          <circle className="edv-pulse" cx="33" cy="15" r="4" fill={P.coral} />
          <rect x="42" y="20" width="48" height="4.5" rx="2.25" fill={P.navy} />
          <rect x="42" y="29" width="38" height="3.5" rx="1.75" fill={P.navy} opacity="0.2" />
          <rect x="42" y="36" width="28" height="3.5" rx="1.75" fill={P.navy} opacity="0.14" />
          <rect x="14" y="52" width="74" height="3.5" rx="1.75" fill={P.navy} opacity="0.12" />
        </FloatingCard>

        {/* Wellbeing badge */}
        <FloatingCard
          x={426}
          y={192}
          width={102}
          height={58}
          tooltip="Wellbeing check — a heart badge for positive behaviour and weekly check-ins."
          accent={ACCENT}
          delayMs={460}
          floatDelay={-4.9}
        >
          <path
            d="M22 30 C11 22 15 12 24 18 C27 20 28 21 28 21 C28 21 29 20 32 18 C41 12 45 22 34 30 L28 35 Z"
            fill={ACCENT}
          />
          <path
            d="M23 24 L26 27 L31 21"
            stroke={P.white}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <rect x="46" y="19" width="42" height="4.5" rx="2.25" fill={P.navy} />
          <rect x="46" y="28" width="32" height="3.5" rx="1.75" fill={P.navy} opacity="0.2" />
          <rect x="14" y="44" width="72" height="3" rx="1.5" fill={P.navy} opacity="0.12" />
        </FloatingCard>
      </g>

      <g id={`${PREFIX}-leaves`}>
        <Leaf x={24} y={436} rotation={-5} color={P.mint} reducedMotion={reducedMotion} />
        <Leaf
          x={34}
          y={440}
          rotation={25}
          scale={0.7}
          color={P.mint}
          reducedMotion={reducedMotion}
          delaySeconds={0.55}
        />
        <Leaf
          x={512}
          y={440}
          rotation={-14}
          scale={0.68}
          color={P.mint}
          reducedMotion={reducedMotion}
          delaySeconds={0.9}
        />
      </g>

      <CloudUpload x={34} y={26} scale={0.86} accent={ACCENT} />
      <PaperPlane
        flightPath="M 138 32 C 260 6 382 10 522 34"
        accent={ACCENT}
        reducedMotion={reducedMotion}
        staticX={522}
        staticY={34}
        staticRotation={3}
      />
      <Sparkle x={364} y={26} size={6} opacity={0.8} />
      <Sparkle x={532} y={300} size={5} color={P.mint} delayMs={700} />
      <Sparkle x={30} y={208} size={4.5} opacity={0.55} delayMs={1350} />
      <Dot x={400} y={302} r={2.2} color={P.white} />
      <Dot x={170} y={330} r={2} color={P.mint} opacity={0.55} />
      <Dot x={528} y={262} r={2} color={P.white} opacity={0.3} />
    </SceneCanvas>
  );
}
