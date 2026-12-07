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

const ACCENT = SCENE_META.SCHOOL_ADMIN.accent;
const PREFIX = 'edv-admin';

export interface SceneProps {
  reducedMotion: boolean;
}

export function SceneAdmin({ reducedMotion }: SceneProps) {
  return (
    <SceneCanvas>
      {/* Grounding */}
      <ellipse cx="280" cy="430" rx="212" ry="20" fill={ACCENT} opacity="0.09" />
      <ellipse cx="280" cy="424" rx="138" ry="10" fill={P.white} opacity="0.045" />

      {/* Gears sit behind the dashboard */}
      <g id={`${PREFIX}-gears`}>
        <Gear
          x={112}
          y={190}
          radius={25}
          color={P.mint}
          reducedMotion={reducedMotion}
          opacity={0.9}
        />
        <Gear
          x={148}
          y={222}
          radius={15}
          color={P.indigo}
          reversed
          reducedMotion={reducedMotion}
          opacity={0.9}
        />
      </g>

      {/* Focal dashboard */}
      <g className="edv-scene-pop" style={{ animationDelay: '40ms' }}>
        <DeviceFrame x={140} y={58} width={280} height={170} standHeight={150}>
          <circle cx="16" cy="16" r="3" fill={P.coral} />
          <circle cx="27" cy="16" r="3" fill={P.mint} />
          <circle cx="38" cy="16" r="3" fill={P.indigo} />
          <rect x="52" y="12" width="76" height="6" rx="3" fill={P.white} opacity="0.4" />
          <rect x="206" y="9" width="48" height="13" rx="6.5" fill={ACCENT} opacity="0.85" />

          {/* Attendance chart */}
          <rect x="14" y="32" width="128" height="84" rx="8" fill={P.white} opacity="0.08" />
          <rect x="24" y="42" width="42" height="5" rx="2.5" fill={P.white} opacity="0.55" />
          <rect x="106" y="41" width="26" height="7" rx="3.5" fill={ACCENT} opacity="0.28" />
          <g>
            <rect
              className="edv-bar"
              x="26"
              y="74"
              width="14"
              height="28"
              rx="3"
              fill={ACCENT}
              style={{ animationDelay: '420ms' }}
            />
            <rect
              className="edv-bar"
              x="46"
              y="62"
              width="14"
              height="40"
              rx="3"
              fill={ACCENT}
              opacity="0.62"
              style={{ animationDelay: '480ms' }}
            />
            <rect
              className="edv-bar"
              x="66"
              y="70"
              width="14"
              height="32"
              rx="3"
              fill={P.mint}
              style={{ animationDelay: '540ms' }}
            />
            <rect
              className="edv-bar"
              x="86"
              y="54"
              width="14"
              height="48"
              rx="3"
              fill={ACCENT}
              style={{ animationDelay: '600ms' }}
            />
          </g>
          <rect x="24" y="106" width="100" height="3" rx="1.5" fill={P.white} opacity="0.18" />
          <rect x="26" y="112" width="22" height="2.5" rx="1.25" fill={P.white} opacity="0.22" />
          <rect x="66" y="112" width="22" height="2.5" rx="1.25" fill={P.white} opacity="0.22" />
          <rect x="106" y="112" width="18" height="2.5" rx="1.25" fill={P.white} opacity="0.22" />

          {/* Weekly timetable */}
          <rect x="150" y="32" width="112" height="84" rx="8" fill={P.white} opacity="0.06" />
          <rect x="158" y="40" width="34" height="4" rx="2" fill={P.white} opacity="0.45" />
          {Array.from({ length: 9 }, (_, index) => {
            const column = index % 3;
            const row = Math.floor(index / 3);
            const highlighted = index === 4;
            return (
              <rect
                key={index}
                x={158 + column * 32}
                y={50 + row * 20}
                width="24"
                height="14"
                rx="3"
                fill={highlighted ? ACCENT : P.white}
                opacity={highlighted ? 0.9 : 0.2}
              />
            );
          })}
          <rect x="158" y="112" width="62" height="2.5" rx="1.25" fill={P.white} opacity="0.2" />

          {/* Staff row */}
          <rect x="14" y="124" width="248" height="25" rx="7" fill={P.white} opacity="0.06" />
          {[0, 1, 2].map((index) => (
            <g key={index} transform={`translate(${28 + index * 82} 136)`}>
              <circle r="7" fill={[P.indigo, P.coral, P.mint][index]} />
              <circle cy="-1.5" r="2.4" fill={P.white} opacity="0.9" />
              <path
                d="M-4 4.5 C-4 1.5 4 1.5 4 4.5"
                stroke={P.white}
                strokeWidth="1.8"
                strokeLinecap="round"
                opacity="0.9"
              />
              <rect x="12" y="-5" width="36" height="3.5" rx="1.75" fill={P.white} opacity="0.4" />
              <rect x="12" y="1" width="24" height="3" rx="1.5" fill={P.white} opacity="0.2" />
            </g>
          ))}
        </DeviceFrame>
      </g>

      {/* People */}
      <g id={`${PREFIX}-people`} className="edv-parallax-people">
        <Person
          x={84}
          y={412}
          scale={1.02}
          pose="point"
          skin={P.skinTan}
          top={P.coral}
          bottom={P.white}
          hairStyle="bun"
          delayMs={80}
        />
        <Person
          x={284}
          y={404}
          pose="desk"
          skin={P.skinDeep}
          top={P.white}
          bottom={P.navySoft}
          garment="kurta"
          delayMs={160}
        />
        <Person
          x={472}
          y={412}
          scale={1.01}
          facing={-1}
          pose="tablet"
          skin={P.skinWarm}
          top={P.indigo}
          bottom={P.mint}
          hairStyle="long"
          delayMs={240}
        />
      </g>

      {/* Desk in front of the centre administrator */}
      <g id={`${PREFIX}-desk`}>
        <rect x="238" y="354" width="108" height="12" rx="6" fill={P.white} />
        <rect x="248" y="366" width="8" height="39" rx="4" fill={P.white} opacity="0.6" />
        <rect x="328" y="366" width="8" height="39" rx="4" fill={P.white} opacity="0.6" />
        <rect x="258" y="344" width="28" height="9" rx="2" fill={P.white} opacity="0.9" />
        <rect x="262" y="339" width="28" height="6" rx="2" fill={P.mint} opacity="0.9" />
        <rect x="308" y="340" width="15" height="14" rx="3" fill={P.coral} />
        <path
          d="M323 344 C329 344 329 351 323 351"
          stroke={P.coral}
          strokeWidth="2.4"
          fill="none"
        />
      </g>

      {/* Floating cards */}
      <g id={`${PREFIX}-cards`} className="edv-parallax-cards">
        <FloatingCard
          x={426}
          y={76}
          width={100}
          height={68}
          tooltip="School profile — campus, blocks and academic year setup."
          accent={ACCENT}
          highlighted
          delayMs={300}
          floatDelay={-1.4}
        >
          <g transform="translate(14 12)">
            <rect x="0" y="12" width="34" height="26" rx="3" fill={P.navy} />
            <path d="M-4 12 L17 0 L38 12 Z" fill={ACCENT} />
            <rect x="6" y="20" width="6" height="8" rx="1" fill={P.white} opacity="0.9" />
            <rect x="16" y="20" width="6" height="8" rx="1" fill={P.white} opacity="0.9" />
            <rect x="26" y="20" width="6" height="8" rx="1" fill={P.white} opacity="0.9" />
            <rect x="14" y="28" width="8" height="10" rx="1" fill={P.white} opacity="0.55" />
          </g>
          <rect x="58" y="20" width="30" height="5" rx="2.5" fill={P.navy} />
          <rect x="58" y="31" width="24" height="4" rx="2" fill={P.navy} opacity="0.22" />
          <rect x="58" y="40" width="18" height="4" rx="2" fill={P.navy} opacity="0.16" />
          <circle cx="86" cy="52" r="4" fill={ACCENT} opacity="0.9" />
        </FloatingCard>

        <FloatingCard
          x={20}
          y={96}
          width={106}
          height={48}
          tooltip="Attendance snapshot — present, absent and late counts for today."
          accent={ACCENT}
          delayMs={380}
          floatDelay={-3.1}
        >
          <circle cx="20" cy="24" r="12" fill={ACCENT} />
          <path
            d="M14.5 24 L18.5 28 L25.5 20"
            stroke={P.white}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <text
            x="39"
            y="22"
            fill={P.navy}
            fontSize="13"
            fontWeight="700"
            fontFamily="Inter, system-ui, sans-serif"
          >
            94%
          </text>
          <rect x="39" y="28" width="50" height="3.5" rx="1.75" fill={P.navy} opacity="0.2" />
          <rect x="39" y="35" width="34" height="3" rx="1.5" fill={P.navy} opacity="0.14" />
        </FloatingCard>

        <FloatingCard
          x={424}
          y={208}
          width={104}
          height={54}
          tooltip="Staff directory — 38 teachers and coordinators across the campus."
          accent={ACCENT}
          delayMs={460}
          floatDelay={-4.6}
        >
          <rect x="12" y="12" width="42" height="4.5" rx="2.25" fill={P.navy} opacity="0.75" />
          <rect x="12" y="21" width="30" height="3.5" rx="1.75" fill={P.navy} opacity="0.18" />
          {[P.indigo, P.coral, P.mint].map((color, index) => (
            <g key={color} transform={`translate(${18 + index * 22} 39)`}>
              <circle r="7" fill={color} />
              <circle cy="-1.5" r="2.3" fill={P.white} />
              <path
                d="M-4 4.5 C-4 1.8 4 1.8 4 4.5"
                stroke={P.white}
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            </g>
          ))}
          <rect x="78" y="34" width="14" height="3.5" rx="1.75" fill={ACCENT} opacity="0.7" />
        </FloatingCard>
      </g>

      {/* Plants */}
      <g id={`${PREFIX}-leaves`}>
        <Leaf x={30} y={434} rotation={-6} color={P.mint} reducedMotion={reducedMotion} />
        <Leaf
          x={40}
          y={438}
          rotation={22}
          scale={0.72}
          color={P.mint}
          reducedMotion={reducedMotion}
          delaySeconds={0.5}
        />
        <Leaf
          x={500}
          y={438}
          rotation={-12}
          scale={0.72}
          color={P.mint}
          reducedMotion={reducedMotion}
          delaySeconds={0.9}
        />
      </g>

      {/* Sky details */}
      <CloudUpload x={38} y={34} scale={0.92} accent={ACCENT} />
      <PaperPlane
        flightPath="M 128 40 C 250 6 372 14 516 44"
        accent={ACCENT}
        reducedMotion={reducedMotion}
        staticX={516}
        staticY={44}
        staticRotation={4}
      />
      <Sparkle x={356} y={30} size={7} opacity={0.85} />
      <Sparkle x={530} y={166} size={5} color={P.mint} delayMs={600} />
      <Sparkle x={32} y={298} size={5} opacity={0.6} delayMs={1200} />
      <Dot x={402} y={282} r={2.6} color={P.white} />
      <Dot x={520} y={284} r={2} color={P.mint} opacity={0.6} />
      <Dot x={136} y={388} r={2} color={P.white} opacity={0.3} />
    </SceneCanvas>
  );
}
