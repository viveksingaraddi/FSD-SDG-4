import { useId } from 'react';

/**
 * Low-poly glass/metal objects for the final CTA. Pure SVG keeps the shapes
 * crisp, accessible to hide, and free of a WebGL dependency.
 */
export function CtaShapes() {
  // React ids contain colons; strip them so SVG `url(#...)` references stay
  // safe across CSS parsers and browsers.
  const baseId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const bookId = `${baseId}-book`;
  const capId = `${baseId}-cap`;
  const barsId = `${baseId}-bars`;
  const ringId = `${baseId}-ring`;

  return (
    <>
      <div className="edv-shape edv-shape--book" aria-hidden="true">
        <svg viewBox="0 0 140 118" fill="none">
          <defs>
            <linearGradient id={`${bookId}-cover`} x1="22" y1="28" x2="118" y2="96">
              <stop offset="0%" stopColor="#5B8CFF" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#22D3EE" stopOpacity="0.35" />
            </linearGradient>
            <linearGradient id={`${bookId}-page`} x1="32" y1="38" x2="108" y2="90">
              <stop offset="0%" stopColor="#F2F5FF" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#B4C0DC" stopOpacity="0.28" />
            </linearGradient>
          </defs>
          <path d="M24 30 L78 18 L116 40 L62 54 Z" fill={`url(#${bookId}-cover)`} />
          <path d="M62 54 L116 40 L112 92 L58 104 Z" fill={`url(#${bookId}-page)`} />
          <path d="M24 30 L62 54 L58 104 L20 78 Z" fill="#7C5CFF" fillOpacity="0.55" />
          <path d="M30 42 L54 58" stroke="#FFF" strokeOpacity="0.4" />
          <path d="M30 55 L54 71" stroke="#FFF" strokeOpacity="0.25" />
          <path d="M30 68 L54 84" stroke="#FFF" strokeOpacity="0.18" />
        </svg>
      </div>

      <div className="edv-shape edv-shape--cap" aria-hidden="true">
        <svg viewBox="0 0 130 112" fill="none">
          <defs>
            <linearGradient id={`${capId}-top`} x1="20" y1="28" x2="112" y2="58">
              <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#2F6BFF" stopOpacity="0.55" />
            </linearGradient>
          </defs>
          <path d="M64 18 L116 44 L64 70 L12 44 Z" fill={`url(#${capId}-top)`} />
          <path
            d="M34 54 L34 78 C34 78 46 92 64 92 C82 92 94 78 94 78 L94 54 L64 68 Z"
            fill="#5B8CFF"
            fillOpacity="0.32"
          />
          <path d="M64 70 L116 44 L116 48 L64 74 Z" fill="#22D3EE" fillOpacity="0.45" />
          <path d="M104 48 L104 78" stroke="#F2F5FF" strokeOpacity="0.5" strokeWidth="2" />
          <circle cx="104" cy="82" r="4" fill="#22D3EE" />
        </svg>
      </div>

      <div className="edv-shape edv-shape--bars" aria-hidden="true">
        <svg viewBox="0 0 122 112" fill="none">
          <defs>
            <linearGradient id={`${barsId}-bar`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#2F6BFF" stopOpacity="0.4" />
            </linearGradient>
          </defs>
          <path d="M22 46 L42 36 L42 94 L22 104 Z" fill={`url(#${barsId}-bar)`} />
          <path d="M22 46 L42 36 L54 42 L34 52 Z" fill="#F2F5FF" fillOpacity="0.4" />
          <path
            d="M52 32 L72 22 L72 92 L52 102 Z"
            fill={`url(#${barsId}-bar)`}
            fillOpacity="0.82"
          />
          <path d="M52 32 L72 22 L84 28 L64 38 Z" fill="#F2F5FF" fillOpacity="0.4" />
          <path d="M82 18 L102 8 L102 88 L82 98 Z" fill={`url(#${barsId}-bar)`} />
          <path d="M82 18 L102 8 L114 14 L94 24 Z" fill="#F2F5FF" fillOpacity="0.4" />
        </svg>
      </div>

      <div className="edv-shape edv-shape--ring" aria-hidden="true">
        <svg viewBox="0 0 92 92" fill="none">
          <defs>
            <linearGradient id={`${ringId}-ring`} x1="18" y1="12" x2="78" y2="82">
              <stop offset="0%" stopColor="#A78BFA" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#22D3EE" stopOpacity="0.35" />
            </linearGradient>
          </defs>
          <circle cx="46" cy="46" r="28" stroke={`url(#${ringId}-ring)`} strokeWidth="13" />
          <circle cx="46" cy="46" r="28" stroke="#F2F5FF" strokeOpacity="0.25" strokeWidth="1" />
        </svg>
      </div>
    </>
  );
}
