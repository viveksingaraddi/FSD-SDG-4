import { SCENE_META, SCENE_PALETTE as P } from '../sceneTokens';
import {
  CloudUpload,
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

const ACCENT = SCENE_META.STUDENT.accent;
const PREFIX = 'edv-student';

const LESSON_ROWS = [
  { width: 44, done: true },
  { width: 36, done: true },
  { width: 40, done: false },
] as const;

export function SceneStudent({ reducedMotion }: SceneProps) {
  return (
    <SceneCanvas>
      <ellipse cx="280" cy="430" rx="210" ry="20" fill={ACCENT} opacity="0.1" />
      <ellipse cx="280" cy="424" rx="138" ry="10" fill={P.white} opacity="0.045" />

      <g id={`${PREFIX}-gears`}>
        <Gear
          x={512}
          y={204}
          radius={22}
          color={P.mint}
          reducedMotion={reducedMotion}
          opacity={0.9}
        />
        <Gear
          x={538}
          y={234}
          radius={13}
          color={P.indigo}
          reversed
          reducedMotion={reducedMotion}
          opacity={0.9}
        />
      </g>

      {/* Desk */}
      <g id={`${PREFIX}-desk`}>
        <rect x="154" y="330" width="246" height="13" rx="6.5" fill={P.white} />
        <rect x="170" y="343" width="9" height="70" rx="4.5" fill={P.white} opacity="0.62" />
        <rect x="376" y="343" width="9" height="70" rx="4.5" fill={P.white} opacity="0.62" />
        <rect x="338" y="318" width="18" height="12" rx="3" fill={P.coral} />
        <path
          d="M356 321 C362 321 362 327 356 327"
          stroke={P.coral}
          strokeWidth="2.2"
          fill="none"
        />
      </g>

      {/* Laptop */}
      <g className="edv-scene-pop" style={{ animationDelay: '60ms' }}>
        <g transform="translate(196 178)">
          <rect width="154" height="137" rx="9" fill={P.white} />
          <rect x="6" y="6" width="142" height="125" rx="5" fill={P.navy} />

          <circle cx="16" cy="17" r="2.6" fill={P.coral} />
          <circle cx="26" cy="17" r="2.6" fill={P.mint} />
          <circle cx="36" cy="17" r="2.6" fill={P.indigo} />
          <rect x="48" y="13" width="58" height="5" rx="2.5" fill={P.white} opacity="0.35" />
          <rect x="110" y="10" width="30" height="12" rx="6" fill={ACCENT} opacity="0.85" />

          {/* Lesson player */}
          <rect x="12" y="30" width="74" height="50" rx="6" fill={P.white} opacity="0.1" />
          <circle cx="49" cy="55" r="13" fill={ACCENT} />
          <path d="M45 49 L56 55 L45 61 Z" fill={P.navy} />
          <rect x="18" y="70" width="44" height="3" rx="1.5" fill={P.white} opacity="0.28" />

          {/* Task list */}
          {LESSON_ROWS.map((row, index) => {
            const rowY = 34 + index * 16;
            return (
              <g key={row.width}>
                <circle
                  cx="100"
                  cy={rowY}
                  r="5.5"
                  fill={row.done ? P.mint : P.white}
                  opacity={row.done ? 0.95 : 0.18}
                />
                {row.done ? (
                  <path
                    d={`M97.5 ${rowY} L99.5 ${rowY + 2} L102.8 ${rowY - 2}`}
                    stroke={P.navy}
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                ) : null}
                <rect
                  x="111"
                  y={rowY - 4}
                  width={row.width}
                  height="4"
                  rx="2"
                  fill={P.white}
                  opacity="0.4"
                />
                <rect
                  x="111"
                  y={rowY + 3}
                  width={row.width - 12}
                  height="2.6"
                  rx="1.3"
                  fill={P.white}
                  opacity="0.15"
                />
              </g>
            );
          })}

          {/* Progress */}
          <rect x="12" y="102" width="130" height="6" rx="3" fill={P.white} opacity="0.14" />
          <rect x="12" y="102" width="96" height="6" rx="3" fill={ACCENT} />
          <rect x="12" y="114" width="58" height="3" rx="1.5" fill={P.white} opacity="0.22" />
          <rect x="118" y="114" width="24" height="3" rx="1.5" fill={P.white} opacity="0.14" />

          {/* Lid base */}
          <path d="M-12 137 L166 137 L178 151 L-24 151 Z" fill={P.white} />
          <path d="M58 141 H104 L108 147 H54 Z" fill={P.navy} opacity="0.14" />
        </g>
      </g>

      <g id={`${PREFIX}-people`} className="edv-parallax-people">
        <Person
          x={456}
          y={412}
          scale={1.02}
          facing={-1}
          pose="point"
          skin={P.skinDeep}
          top={P.coral}
          bottom={P.navySoft}
          hairStyle="short"
          backpack={P.indigo}
          delayMs={160}
        />
      </g>

      {/* Books */}
      <g id={`${PREFIX}-books`}>
        <rect x="146" y="414" width="62" height="11" rx="3" fill={P.indigo} />
        <rect x="151" y="404" width="54" height="10" rx="3" fill={P.coral} />
        <rect x="157" y="396" width="44" height="8" rx="3" fill={P.white} opacity="0.95" />
        <rect x="161" y="390" width="30" height="6" rx="3" fill={P.mint} opacity="0.9" />
      </g>

      {/* Lightbulb */}
      <g id={`${PREFIX}-idea`} className="edv-float" style={{ animationDelay: '-2s' }}>
        <circle cx="376" cy="138" r="24" fill={ACCENT} opacity="0.14" />
        <circle cx="376" cy="138" r="12" fill={ACCENT} />
        <path
          d="M371 150 H381 V154 A3 3 0 0 1 378 157 H374 A3 3 0 0 1 371 154 Z"
          fill={P.white}
          opacity="0.9"
        />
        <path
          d="M376 112 V104 M398 120 L404 115 M354 120 L348 115 M402 150 L408 154 M350 150 L344 154"
          stroke={ACCENT}
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.8"
        />
      </g>

      <g id={`${PREFIX}-cards`} className="edv-parallax-cards">
        <FloatingCard
          x={424}
          y={80}
          width={102}
          height={88}
          tooltip="Progress ring — 82% of this term's learning goals are complete."
          accent={ACCENT}
          highlighted
          delayMs={300}
          floatDelay={-1.2}
        >
          <circle
            cx="32"
            cy="40"
            r="18"
            stroke={P.navy}
            strokeWidth="6"
            opacity="0.12"
            fill="none"
          />
          <circle
            cx="32"
            cy="40"
            r="18"
            stroke={ACCENT}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray="93 21"
            fill="none"
            transform="rotate(-90 32 40)"
          />
          <text
            x="56"
            y="36"
            fill={P.navy}
            fontSize="14"
            fontWeight="700"
            fontFamily="Inter, system-ui, sans-serif"
          >
            82%
          </text>
          <rect x="56" y="42" width="34" height="3.5" rx="1.75" fill={P.navy} opacity="0.2" />
          <rect x="14" y="67" width="46" height="3.5" rx="1.75" fill={P.navy} opacity="0.2" />
          <rect x="66" y="67" width="22" height="3.5" rx="1.75" fill={ACCENT} opacity="0.6" />
        </FloatingCard>

        <FloatingCard
          x={24}
          y={90}
          width={100}
          height={68}
          tooltip="Graduation cap — course credits and this year's learning goals."
          accent={ACCENT}
          delayMs={380}
          floatDelay={-3.2}
        >
          <path d="M50 20 L78 32 L50 44 L22 32 Z" fill={P.navy} />
          <path d="M36 39 V50 C36 55 44 58 50 58 C56 58 64 55 64 50 V39 L50 46 Z" fill={P.indigo} />
          <path d="M76 33 V46" stroke={ACCENT} strokeWidth="2" strokeLinecap="round" />
          <circle cx="76" cy="49" r="3" fill={ACCENT} />
          <rect x="30" y="62" width="40" height="3.5" rx="1.75" fill={P.navy} opacity="0.2" />
        </FloatingCard>

        <FloatingCard
          x={26}
          y={244}
          width={104}
          height={58}
          tooltip="Lesson plan — today's tasks, with finished items ticked off."
          accent={ACCENT}
          delayMs={460}
          floatDelay={-4.8}
        >
          <rect x="12" y="12" width="48" height="4.5" rx="2.25" fill={P.navy} opacity="0.75" />
          {[0, 1].map((index) => (
            <g key={index} transform={`translate(14 ${26 + index * 14})`}>
              <circle
                cx="4"
                cy="2"
                r="4"
                fill={index === 0 ? P.mint : ACCENT}
                opacity={index === 0 ? 0.9 : 0.45}
              />
              <rect
                x="13"
                y="0"
                width={index === 0 ? 46 : 36}
                height="3.5"
                rx="1.75"
                fill={P.navy}
                opacity="0.24"
              />
            </g>
          ))}
          <rect x="76" y="12" width="18" height="4.5" rx="2.25" fill={ACCENT} opacity="0.6" />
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
          rotation={-15}
          scale={0.68}
          color={P.mint}
          reducedMotion={reducedMotion}
          delaySeconds={0.9}
        />
      </g>

      <CloudUpload x={32} y={26} scale={0.86} accent={ACCENT} />
      <PaperPlane
        flightPath="M 136 32 C 260 6 382 10 522 34"
        accent={ACCENT}
        reducedMotion={reducedMotion}
        staticX={522}
        staticY={34}
        staticRotation={3}
      />
      <Sparkle x={360} y={28} size={6} opacity={0.8} />
      <Sparkle x={530} y={318} size={5} color={P.mint} delayMs={650} />
      <Sparkle x={30} y={206} size={4.5} opacity={0.55} delayMs={1300} />
      <Dot x={406} y={336} r={2.4} color={P.white} />
      <Dot x={92} y={372} r={2} color={P.mint} opacity={0.55} />
      <Dot x={534} y={300} r={2} color={P.white} opacity={0.3} />
    </SceneCanvas>
  );
}
