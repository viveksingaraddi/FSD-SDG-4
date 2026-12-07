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

const ACCENT = SCENE_META.TEACHER.accent;
const PREFIX = 'edv-teacher';

const RUBRIC_ROWS = [
  { width: 60, checked: true },
  { width: 48, checked: true },
  { width: 66, checked: false },
  { width: 42, checked: true },
] as const;

export function SceneTeacher({ reducedMotion }: SceneProps) {
  return (
    <SceneCanvas>
      <ellipse cx="280" cy="430" rx="210" ry="20" fill={ACCENT} opacity="0.09" />
      <ellipse cx="280" cy="424" rx="138" ry="10" fill={P.white} opacity="0.045" />

      <g id={`${PREFIX}-gears`}>
        <Gear
          x={508}
          y={188}
          radius={22}
          color={P.mint}
          reducedMotion={reducedMotion}
          opacity={0.9}
        />
        <Gear
          x={536}
          y={218}
          radius={13}
          color={P.indigo}
          reversed
          reducedMotion={reducedMotion}
          opacity={0.9}
        />
      </g>

      {/* Assignment board */}
      <g className="edv-scene-pop" style={{ animationDelay: '40ms' }}>
        <DeviceFrame x={142} y={50} width={288} height={196} standHeight={112}>
          <rect x="18" y="16" width="92" height="7" rx="3.5" fill={P.white} opacity="0.65" />
          <rect x="200" y="13" width="58" height="14" rx="7" fill={ACCENT} opacity="0.3" />
          <rect x="208" y="18" width="42" height="4" rx="2" fill={ACCENT} />

          {/* Rubric checklist */}
          <rect x="16" y="34" width="154" height="132" rx="8" fill={P.white} opacity="0.06" />
          {RUBRIC_ROWS.map((row, index) => {
            const rowY = 50 + index * 29;
            return (
              <g key={row.width}>
                {index === 0 ? (
                  <rect
                    x="22"
                    y={rowY - 6}
                    width="140"
                    height="24"
                    rx="6"
                    fill={ACCENT}
                    opacity="0.14"
                  />
                ) : null}
                <circle
                  cx="33"
                  cy={rowY + 4}
                  r="6"
                  fill={row.checked ? ACCENT : P.white}
                  opacity={row.checked ? 0.95 : 0.2}
                />
                {row.checked ? (
                  <path
                    d={`M30 ${rowY + 4} L32.5 ${rowY + 6.5} L36.5 ${rowY + 1}`}
                    stroke={P.navy}
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                ) : null}
                <rect
                  x="46"
                  y={rowY}
                  width={row.width}
                  height="4.5"
                  rx="2.25"
                  fill={P.white}
                  opacity={0.45}
                />
                <rect
                  x="46"
                  y={rowY + 8}
                  width={row.width - 14}
                  height="3"
                  rx="1.5"
                  fill={P.white}
                  opacity="0.16"
                />
                <rect
                  x="128"
                  y={rowY}
                  width="26"
                  height="11"
                  rx="3"
                  fill={row.checked ? ACCENT : P.white}
                  opacity={row.checked ? 0.35 : 0.14}
                />
              </g>
            );
          })}
          <rect x="16" y="174" width="248" height="4" rx="2" fill={P.white} opacity="0.16" />
          <rect x="16" y="174" width="152" height="4" rx="2" fill={ACCENT} />

          {/* Grade tick */}
          <rect x="180" y="34" width="82" height="132" rx="8" fill={ACCENT} opacity="0.12" />
          <circle cx="221" cy="78" r="25" fill={ACCENT} />
          <path
            d="M210 78 L217 85 L232 68"
            stroke={P.navy}
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <rect x="196" y="114" width="50" height="5" rx="2.5" fill={P.white} opacity="0.55" />
          <rect x="204" y="125" width="34" height="4" rx="2" fill={P.white} opacity="0.3" />
          <rect x="206" y="137" width="30" height="4" rx="2" fill={P.white} opacity="0.2" />
          <path
            d="M196 154 L214 154 L214 160 L196 160 Z M220 154 L240 154 L240 160 L220 160 Z"
            fill={P.white}
            opacity="0.18"
          />
        </DeviceFrame>
      </g>

      <g id={`${PREFIX}-people`} className="edv-parallax-people">
        <Person
          x={82}
          y={412}
          scale={1.03}
          pose="point"
          skin={P.skinTan}
          top={P.indigo}
          bottom={P.navySoft}
          hairStyle="long"
          delayMs={80}
        />
        <Person
          x={482}
          y={412}
          facing={-1}
          pose="hold"
          skin={P.skinDeep}
          top={P.coral}
          bottom={P.navySoft}
          hairStyle="curly"
          delayMs={200}
        />
      </g>

      {/* Books + pencil */}
      <g id={`${PREFIX}-desk-props`}>
        <rect x="142" y="414" width="60" height="11" rx="3" fill={P.indigo} />
        <rect x="147" y="404" width="52" height="10" rx="3" fill={P.coral} />
        <rect x="153" y="396" width="42" height="8" rx="3" fill={P.white} opacity="0.95" />
        <g transform="translate(226 426) rotate(18)">
          <rect x="0" y="-27" width="8" height="34" rx="2" fill={P.coral} />
          <path d="M0 7 L4 15 L8 7 Z" fill={P.navy} />
          <rect x="0" y="-29" width="8" height="5" rx="1.5" fill={P.mint} />
          <rect x="2.6" y="-22" width="2.8" height="24" rx="1.4" fill={P.white} opacity="0.5" />
        </g>
      </g>

      <g id={`${PREFIX}-cards`} className="edv-parallax-cards">
        <FloatingCard
          x={16}
          y={94}
          width={106}
          height={80}
          tooltip="Class list — 32 students in Grade 8B with today's attendance."
          accent={ACCENT}
          highlighted
          delayMs={280}
          floatDelay={-1.1}
        >
          <rect x="12" y="12" width="48" height="5" rx="2.5" fill={P.navy} />
          <rect x="12" y="22" width="30" height="3.5" rx="1.75" fill={P.navy} opacity="0.18" />
          {[0, 1, 2].map((index) => (
            <g key={index} transform={`translate(16 ${36 + index * 14})`}>
              <circle cx="4" cy="2" r="4" fill={[P.indigo, P.coral, P.mint][index]} />
              <rect x="12" y="0" width="38" height="3.5" rx="1.75" fill={P.navy} opacity="0.3" />
              <rect x="12" y="6" width="22" height="2.5" rx="1.25" fill={P.navy} opacity="0.14" />
              <circle cx="80" cy="2" r="4" fill={ACCENT} opacity={index === 1 ? 0.35 : 0.8} />
            </g>
          ))}
          <rect x="78" y="12" width="16" height="3.5" rx="1.75" fill={ACCENT} opacity="0.6" />
        </FloatingCard>

        <FloatingCard
          x={432}
          y={58}
          width={100}
          height={60}
          tooltip="Graded badge — rubric scores are ready to publish to students."
          accent={ACCENT}
          delayMs={360}
          floatDelay={-3.4}
        >
          <circle cx="22" cy="30" r="13" fill={ACCENT} opacity="0.95" />
          <path
            d="M16 30 L20 34 L28 24"
            stroke={P.navy}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <text
            x="42"
            y="27"
            fill={P.navy}
            fontSize="12"
            fontWeight="700"
            fontFamily="Inter, system-ui, sans-serif"
          >
            Graded
          </text>
          <rect x="42" y="34" width="44" height="3.5" rx="1.75" fill={P.navy} opacity="0.2" />
          <rect x="42" y="41" width="30" height="3" rx="1.5" fill={P.navy} opacity="0.14" />
        </FloatingCard>
      </g>

      <g id={`${PREFIX}-leaves`}>
        <Leaf x={24} y={436} rotation={-4} color={P.mint} reducedMotion={reducedMotion} />
        <Leaf
          x={34}
          y={440}
          rotation={24}
          scale={0.7}
          color={P.mint}
          reducedMotion={reducedMotion}
          delaySeconds={0.6}
        />
        <Leaf
          x={514}
          y={440}
          rotation={-16}
          scale={0.68}
          color={P.mint}
          reducedMotion={reducedMotion}
          delaySeconds={1}
        />
      </g>

      <CloudUpload x={32} y={24} scale={0.86} accent={ACCENT} />
      <PaperPlane
        flightPath="M 134 30 C 260 4 380 8 520 32"
        accent={ACCENT}
        reducedMotion={reducedMotion}
        staticX={520}
        staticY={32}
        staticRotation={3}
      />
      <Sparkle x={358} y={26} size={6} opacity={0.8} />
      <Sparkle x={532} y={330} size={5} color={P.mint} delayMs={700} />
      <Sparkle x={28} y={232} size={5} opacity={0.55} delayMs={1400} />
      <Dot x={404} y={310} r={2.4} color={P.white} />
      <Dot x={530} y={268} r={2} color={P.mint} opacity={0.55} />
      <Dot x={118} y={384} r={2} color={P.white} opacity={0.3} />
    </SceneCanvas>
  );
}
