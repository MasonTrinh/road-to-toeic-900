import { SCREEN_LINES } from '@road-to-toeic/shared/angryChicken/lines.js';
import climb from '@/public/brand/chick-scenes/climb.webp';

const CHICK = { width: 102, height: 118 };

/** Where the chicken's feet stand (the milestone of each Phase; at 2 it faces left) and the box of its words. */
const MILESTONES = [
  { x: 62, y: 346, words: { x: 118, y: 278, width: 120 } }, // clean-code-ok: coordinates in the drawing
  { x: 178, y: 244, isFacingLeft: true, words: { x: 0, y: 190, width: 120 } }, // clean-code-ok: coordinates in the drawing
  { x: 74, y: 154, words: { x: 130, y: 112, width: 110 } }, // clean-code-ok: coordinates in the drawing
];

/**
 * Original vector illustration, tall: a winding road climbing from the bottom to a
 * "900" summit, with a milestone for each phase and the chicken standing on the open one. Fills the left home card,
 * which is as tall as the page. (Narrow screens show the chicken alone.)
 * @param {{phase?: number, className?: string}} props - `phase` is the open Phase, 1 to 3.
 * @returns {JSX.Element} The drawing.
 */
export function RoadArt({ phase = 1, className = '' }) {
  const step = Math.min(phase, MILESTONES.length);
  const { x, y, isFacingLeft, words } = MILESTONES[step - 1];
  const half = CHICK.width / 2;
  const place = `translate(${isFacingLeft ? x + half : x - half} ${y - CHICK.height}) scale(${isFacingLeft ? -1 : 1} 1)`;
  return (
    <svg
      className={`road-art ${className}`}
      viewBox="0 0 240 440"
      fill="none"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      {/* ground */}
      <ellipse cx="120" cy="424" rx="112" ry="12" fill="currentColor" opacity=".08" />
      <ellipse cx="200" cy="404" rx="40" ry="8" fill="currentColor" opacity=".06" />

      {/* road: wide soft band, then a dashed centre line */}
      <path
        d="M120 424C44 388 36 330 118 296S206 230 124 190 72 132 132 100"
        stroke="currentColor"
        strokeWidth="38"
        strokeLinecap="round"
        opacity=".14"
      />
      <path
        d="M120 424C44 388 36 330 118 296S206 230 124 190 72 132 132 100"
        stroke="var(--surface)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="2 11"
      />

      {/* milestones: phase 1, 2, 3 */}
      <g>
        <circle cx="62" cy="352" r="15" fill="var(--surface)" stroke="currentColor" strokeWidth="4" />
        <text
          x="62"
          y="358"
          textAnchor="middle"
          fontSize="16"
          fontWeight="700"
          fill="currentColor"
          fontFamily="inherit"
        >
          1
        </text>
        <circle cx="178" cy="250" r="15" fill="var(--surface)" stroke="currentColor" strokeWidth="4" />
        <text
          x="178"
          y="256"
          textAnchor="middle"
          fontSize="16"
          fontWeight="700"
          fill="currentColor"
          fontFamily="inherit"
        >
          2
        </text>
        <circle cx="74" cy="160" r="15" fill="var(--surface)" stroke="currentColor" strokeWidth="4" />
        <text
          x="74"
          y="166"
          textAnchor="middle"
          fontSize="16"
          fontWeight="700"
          fill="currentColor"
          fontFamily="inherit"
        >
          3
        </text>
      </g>

      {/* summit flag with the target score */}
      <path d="M134 100V44" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <path d="M134 44h58l-12 17 12 17h-58Z" fill="var(--brand)" />
      <text
        x="158"
        y="68"
        textAnchor="middle"
        fontSize="19"
        fontWeight="800"
        fill="var(--text-on-brand)"
        fontFamily="inherit"
      >
        900
      </text>

      {/* sparkles */}
      <path d="m196 120 3-9 3 9 9 3-9 3-3 9-3-9-9-3 9-3Z" fill="var(--warning)" />
      <circle cx="40" cy="244" r="4" fill="var(--warning)" />
      <circle cx="206" cy="180" r="3" fill="var(--warning)" />
      <path d="m28 300 2-6 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="var(--warning)" />

      <image href={climb.src} {...CHICK} transform={place} />
      <foreignObject {...words} height="70" className="road-words">
        <p className={`chick-line is-${isFacingLeft ? 'left' : 'right'}`} lang="vi">
          {SCREEN_LINES[`phase${step}`]}
        </p>
      </foreignObject>
    </svg>
  );
}
