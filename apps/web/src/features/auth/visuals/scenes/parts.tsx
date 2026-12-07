import type { ReactNode } from 'react';
import { SCENE_MOTION, SCENE_PALETTE as P } from '../sceneTokens';

/* ------------------------------------------------------------------ */
/* Canvas                                                              */
/* ------------------------------------------------------------------ */

export function SceneCanvas({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 560 460"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      className="edv-scene-svg h-full w-full"
      preserveAspectRatio="xMidYMid meet"
    >
      {children}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* People                                                              */
/* ------------------------------------------------------------------ */

type Pose = 'stand' | 'point' | 'tablet' | 'hold' | 'wave' | 'desk';
type HairStyle = 'short' | 'bun' | 'long' | 'curly';

interface ArmSpec {
  d: string;
  hand: readonly [number, number];
}

const ARMS: Record<Pose, readonly [ArmSpec, ArmSpec]> = {
  stand: [
    { d: 'M-17 -80 C-25 -70 -28 -60 -27 -48', hand: [-27, -46] },
    { d: 'M17 -80 C25 -70 28 -60 27 -48', hand: [27, -46] },
  ],
  point: [
    { d: 'M-17 -80 C-25 -70 -27 -60 -26 -48', hand: [-26, -46] },
    { d: 'M17 -79 C30 -83 42 -92 50 -100', hand: [52, -102] },
  ],
  tablet: [
    { d: 'M-17 -78 C-27 -70 -25 -58 -15 -52', hand: [-14, -50] },
    { d: 'M17 -78 C27 -70 25 -58 15 -52', hand: [14, -50] },
  ],
  hold: [
    { d: 'M-16 -76 C-25 -66 -24 -55 -14 -49', hand: [-13, -47] },
    { d: 'M16 -76 C25 -66 24 -55 14 -49', hand: [13, -47] },
  ],
  wave: [
    { d: 'M-17 -80 C-25 -70 -27 -60 -26 -48', hand: [-26, -46] },
    { d: 'M17 -79 C27 -94 30 -108 27 -118', hand: [26, -120] },
  ],
  desk: [
    { d: 'M-17 -78 C-29 -72 -34 -62 -32 -50', hand: [-32, -48] },
    { d: 'M17 -78 C29 -72 34 -62 32 -50', hand: [32, -48] },
  ],
};

export interface PersonProps {
  x: number;
  y: number;
  scale?: number;
  facing?: 1 | -1;
  skin: string;
  top: string;
  bottom: string;
  hair?: string;
  hairStyle?: HairStyle;
  pose?: Pose;
  garment?: 'shirt' | 'kurta';
  backpack?: string;
  delayMs?: number;
  children?: ReactNode;
}

function Hair({ style, color }: { style: HairStyle; color: string }) {
  const cap = (
    <path
      d="M-16.5 -107 A16.5 16.5 0 0 1 16.5 -107 C11 -116 5 -117 -1 -116 C-8 -115 -13 -112 -16.5 -107 Z"
      fill={color}
    />
  );

  if (style === 'bun') {
    return (
      <g>
        {cap}
        <circle cx="0" cy="-125" r="6" fill={color} />
      </g>
    );
  }

  if (style === 'long') {
    return (
      <g>
        {cap}
        <path d="M-17 -108 C-21 -95 -20 -85 -16 -79 C-11 -81 -11 -90 -12 -104 Z" fill={color} />
        <path d="M17 -108 C21 -95 20 -85 16 -79 C11 -81 11 -90 12 -104 Z" fill={color} />
      </g>
    );
  }

  if (style === 'curly') {
    return (
      <g>
        {cap}
        <circle cx="-10" cy="-120" r="4" fill={color} />
        <circle cx="0" cy="-124" r="4.5" fill={color} />
        <circle cx="10" cy="-120" r="4" fill={color} />
      </g>
    );
  }

  return cap;
}

/**
 * Friendly, flat 2D character with rounded limbs and no outlines.
 * Local origin is the floor point between the feet. Height ≈ 122 units.
 */
export function Person({
  x,
  y,
  scale = 1,
  facing = 1,
  skin,
  top,
  bottom,
  hair = P.navy,
  hairStyle = 'short',
  pose = 'stand',
  garment = 'shirt',
  backpack,
  delayMs = 0,
  children,
}: PersonProps) {
  const arms = ARMS[pose];
  const torso =
    garment === 'kurta'
      ? 'M-18 -84 Q0 -90 18 -84 L22 -24 Q0 -16 -22 -24 Z'
      : 'M-18 -84 Q0 -90 18 -84 L22 -42 Q0 -35 -22 -42 Z';

  return (
    <g transform={`translate(${x} ${y}) scale(${scale * facing} ${scale})`}>
      <ellipse cx="0" cy="4" rx="29" ry="7" fill={P.navyDeep} opacity="0.42" />

      {backpack ? (
        <g>
          <rect x="11" y="-84" width="30" height="46" rx="12" fill={backpack} />
          <rect x="16" y="-72" width="20" height="20" rx="6" fill={P.mint} opacity="0.8" />
        </g>
      ) : null}

      <g className="edv-scene-rise" style={{ animationDelay: `${delayMs}ms` }}>
        {pose !== 'desk' ? (
          <g>
            <rect x="-13" y="-45" width="10" height="42" rx="5" fill={bottom} />
            <rect x="3" y="-45" width="10" height="42" rx="5" fill={bottom} />
            <ellipse cx="-8" cy="-3" rx="8.5" ry="4.5" fill={P.navy} />
            <ellipse cx="8" cy="-3" rx="8.5" ry="4.5" fill={P.navy} />
          </g>
        ) : null}

        <path d={torso} fill={top} />
        {garment === 'kurta' ? (
          <path
            d="M0 -22 V-38"
            stroke={P.navy}
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.3"
          />
        ) : null}

        {arms.map((arm) => (
          <g key={arm.d}>
            <path d={arm.d} stroke={top} strokeWidth="9" strokeLinecap="round" fill="none" />
            <circle cx={arm.hand[0]} cy={arm.hand[1]} r="4.6" fill={skin} />
          </g>
        ))}

        {pose === 'tablet' ? (
          <g>
            <rect x="-19" y="-75" width="38" height="29" rx="4" fill={P.navy} />
            <rect x="-16" y="-72" width="32" height="23" rx="2.5" fill={P.white} opacity="0.92" />
            <rect x="-12" y="-67" width="16" height="3" rx="1.5" fill={top} />
            <rect x="-12" y="-61" width="24" height="2.5" rx="1.25" fill={P.navy} opacity="0.28" />
          </g>
        ) : null}

        {pose === 'hold' ? (
          <g>
            <rect x="-13" y="-63" width="26" height="19" rx="2.5" fill={P.white} />
            <rect x="-13" y="-63" width="4" height="19" rx="2" fill={top} />
            <rect x="-6" y="-57" width="14" height="2.4" rx="1.2" fill={P.navy} opacity="0.3" />
            <rect x="-6" y="-52" width="10" height="2.4" rx="1.2" fill={P.navy} opacity="0.2" />
          </g>
        ) : null}

        {backpack ? (
          <path
            d="M-14 -82 C-20 -70 -18 -56 -12 -46"
            stroke={backpack}
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
          />
        ) : null}

        <rect x="-5" y="-94" width="10" height="10" rx="3" fill={skin} />
        <circle cx="0" cy="-106" r="16.5" fill={skin} />
        <Hair style={hairStyle} color={hair} />
        <circle cx="-5.5" cy="-107" r="1.6" fill={P.navy} />
        <circle cx="5.5" cy="-107" r="1.6" fill={P.navy} />
        <path
          d="M-4 -99 Q0 -95.5 4 -99"
          stroke={P.navy}
          strokeWidth="1.6"
          strokeLinecap="round"
          fill="none"
        />
        <circle cx="-9.5" cy="-101" r="2.4" fill={P.coral} opacity="0.28" />
        <circle cx="9.5" cy="-101" r="2.4" fill={P.coral} opacity="0.28" />

        {children}
      </g>
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Device / screen frame                                               */
/* ------------------------------------------------------------------ */

interface DeviceFrameProps {
  x: number;
  y: number;
  width: number;
  height: number;
  standHeight?: number;
  frameColor?: string;
  screenColor?: string;
  children: ReactNode;
}

export function DeviceFrame({
  x,
  y,
  width,
  height,
  standHeight = 0,
  frameColor = P.white,
  screenColor = P.navy,
  children,
}: DeviceFrameProps) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {standHeight > 0 ? (
        <g>
          <rect
            x={width / 2 - 7}
            y={height - 4}
            width="14"
            height={standHeight}
            rx="7"
            fill={frameColor}
            opacity="0.8"
          />
          <ellipse
            cx={width / 2}
            cy={height + standHeight}
            rx="46"
            ry="8"
            fill={frameColor}
            opacity="0.55"
          />
        </g>
      ) : null}
      <rect width={width} height={height} rx="14" fill={frameColor} />
      <rect x="7" y="7" width={width - 14} height={height - 14} rx="9" fill={screenColor} />
      <g transform="translate(7 7)">{children}</g>
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Floating UI cards                                                   */
/* ------------------------------------------------------------------ */

interface FloatingCardProps {
  x: number;
  y: number;
  width: number;
  height: number;
  tooltip: string;
  accent: string;
  highlighted?: boolean;
  delayMs?: number;
  floatDelay?: number;
  children: ReactNode;
}

export function FloatingCard({
  x,
  y,
  width,
  height,
  tooltip,
  accent,
  highlighted = false,
  delayMs = 260,
  floatDelay = 0,
  children,
}: FloatingCardProps) {
  return (
    <g transform={`translate(${x} ${y})`} data-edv-tooltip={tooltip}>
      <g
        className="edv-float"
        style={{
          animationDelay: `${floatDelay}s`,
          animationDuration: `${SCENE_MOTION.floatSeconds}s`,
        }}
      >
        <g className="edv-scene-pop" style={{ animationDelay: `${delayMs}ms` }}>
          {highlighted ? (
            <rect
              x="-3"
              y="-3"
              width={width + 6}
              height={height + 6}
              rx="13"
              fill={accent}
              opacity="0.2"
            />
          ) : null}
          <rect
            x="0"
            y="4"
            width={width}
            height={height}
            rx="10"
            fill={P.navyDeep}
            opacity="0.32"
          />
          <rect
            width={width}
            height={height}
            rx="10"
            fill={P.white}
            stroke={highlighted ? accent : P.white}
            strokeOpacity={highlighted ? 1 : 0.45}
            strokeWidth={highlighted ? 1.6 : 1}
          />
          {children}
        </g>
      </g>
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Environmental decoration                                            */
/* ------------------------------------------------------------------ */

interface GearProps {
  x: number;
  y: number;
  radius: number;
  color: string;
  holeColor?: string;
  reversed?: boolean;
  teeth?: number;
  reducedMotion: boolean;
  opacity?: number;
}

export function Gear({
  x,
  y,
  radius,
  color,
  holeColor = P.navy,
  reversed = false,
  teeth = 8,
  reducedMotion,
  opacity = 1,
}: GearProps) {
  return (
    <g transform={`translate(${x} ${y})`} opacity={opacity}>
      <g>
        {reducedMotion ? null : (
          <animateTransform
            attributeName="transform"
            type="rotate"
            from={reversed ? '360 0 0' : '0 0 0'}
            to={reversed ? '0 0 0' : '360 0 0'}
            dur={`${SCENE_MOTION.gearSeconds}s`}
            repeatCount="indefinite"
          />
        )}
        <circle r={radius} fill={color} />
        {Array.from({ length: teeth }, (_, index) => (
          <rect
            key={index}
            x={-radius * 0.16}
            y={-radius - radius * 0.25}
            width={radius * 0.32}
            height={radius * 0.3}
            rx={radius * 0.07}
            fill={color}
            transform={`rotate(${(360 / teeth) * index})`}
          />
        ))}
        <circle r={radius * 0.36} fill={holeColor} />
        <circle r={radius * 0.17} fill={color} opacity="0.7" />
      </g>
    </g>
  );
}

interface LeafProps {
  x: number;
  y: number;
  rotation?: number;
  scale?: number;
  color: string;
  veinColor?: string;
  reducedMotion: boolean;
  delaySeconds?: number;
}

export function Leaf({
  x,
  y,
  rotation = 0,
  scale = 1,
  color,
  veinColor = P.navy,
  reducedMotion,
  delaySeconds = 0,
}: LeafProps) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotation}) scale(${scale})`}>
      <g>
        {reducedMotion ? null : (
          <animateTransform
            attributeName="transform"
            type="rotate"
            values="-3 0 0;3 0 0;-3 0 0"
            keyTimes="0;0.5;1"
            calcMode="spline"
            keySplines="0.45 0 0.55 1;0.45 0 0.55 1"
            dur={`${SCENE_MOTION.leafSeconds}s`}
            begin={`${delaySeconds}s`}
            repeatCount="indefinite"
          />
        )}
        <path d="M0 0 C2 -16 14 -28 32 -30 C32 -12 18 -2 0 0 Z" fill={color} />
        <path
          d="M1 -1 C10 -10 20 -19 29 -26"
          stroke={veinColor}
          strokeWidth="1.2"
          strokeLinecap="round"
          fill="none"
          opacity="0.5"
        />
      </g>
    </g>
  );
}

interface CloudUploadProps {
  x: number;
  y: number;
  scale?: number;
  accent: string;
  delayMs?: number;
}

export function CloudUpload({ x, y, scale = 1, accent, delayMs = 180 }: CloudUploadProps) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="edv-scene-pop" style={{ animationDelay: `${delayMs}ms` }}>
        <path
          d="M2 2 C2 -7 10 -13 18 -11 C21 -21 37 -23 41 -12 C51 -15 59 -8 57 1 C56 6 51 8 45 8 H14 C7 8 2 6 2 2 Z"
          fill={P.white}
          opacity="0.92"
        />
        <path d="M29 3 V-8" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
        <path
          d="M24 -3 L29 -9 L34 -3"
          stroke={accent}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </g>
  );
}

interface PaperPlaneProps {
  flightPath: string;
  accent: string;
  reducedMotion: boolean;
  staticX: number;
  staticY: number;
  staticRotation?: number;
}

function PlaneShape({ accent }: { accent: string }) {
  return (
    <g>
      <path d="M-10 -7 L13 0 L-10 7 L-6 0 Z" fill={P.white} />
      <path d="M-10 -7 L-6 0 L-10 7 Z" fill={accent} opacity="0.8" />
      <path d="M-6 0 L13 0" stroke={P.navy} strokeWidth="0.8" opacity="0.35" />
    </g>
  );
}

export function PaperPlane({
  flightPath,
  accent,
  reducedMotion,
  staticX,
  staticY,
  staticRotation = -8,
}: PaperPlaneProps) {
  return (
    <g>
      <path
        d={flightPath}
        stroke={accent}
        strokeWidth="1.3"
        strokeDasharray="1 9"
        strokeLinecap="round"
        fill="none"
        opacity="0.45"
      />
      {reducedMotion ? (
        <g transform={`translate(${staticX} ${staticY}) rotate(${staticRotation})`}>
          <PlaneShape accent={accent} />
        </g>
      ) : (
        <g>
          <animateMotion
            dur={`${SCENE_MOTION.planeSeconds}s`}
            repeatCount="indefinite"
            rotate="auto"
            path={flightPath}
          />
          <PlaneShape accent={accent} />
        </g>
      )}
    </g>
  );
}

interface SparkleProps {
  x: number;
  y: number;
  size?: number;
  color?: string;
  opacity?: number;
  delayMs?: number;
}

export function Sparkle({
  x,
  y,
  size = 6,
  color = P.white,
  opacity = 0.8,
  delayMs = 0,
}: SparkleProps) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 6})`}>
      <g className="edv-twinkle" style={{ animationDelay: `${delayMs}ms` }}>
        <path
          d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6 Z"
          fill={color}
          opacity={opacity}
        />
      </g>
    </g>
  );
}

export function Dot({
  x,
  y,
  r = 2.4,
  color = P.white,
  opacity = 0.4,
}: {
  x: number;
  y: number;
  r?: number;
  color?: string;
  opacity?: number;
}) {
  return <circle cx={x} cy={y} r={r} fill={color} opacity={opacity} />;
}
