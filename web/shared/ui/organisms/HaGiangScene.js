'use client';

// Ha Giang scene: a travel theme, not tied to any holiday.
//
// Two art sources, each doing its job:
//   - Rocky peaks, the pass road, terraces, buckwheat flowers: SVG drawn here. They are
//     flat shapes, not characters, and lottiefiles.com has no karst peaks, only
//     Alpine snow mountains, which would look wrong.
//   - The girl on a scooter, clouds, birds: artist-made Lottie, recoloured with
//     `node scripts/prep-lottie.mjs ha-giang`.
//
// ONE layer at z-index -1, BEHIND all content, like the 20/10 scene.
// Pure decoration: reads no progress, knows nothing about TOEIC, so it is in `shared/`.

import { MEDIA_BASE } from '@/shared/lib/media';
import { LottiePiece } from '@/shared/ui/molecules/LottiePiece';

const A = `${MEDIA_BASE}event/ha-giang`;

/**
 * Mist drifting across the upper half.
 *
 * [y vh, width px, duration s, delay s, opacity]
 *
 * Each is frozen on one Lottie frame: the source file only pulses in place, so CSS does
 * the drifting. A negative `--delay` fills the sky with clouds from the first frame.
 */
const CLOUDS = [
  [3, 220, 150, -20, 0.95],
  [11, 150, 190, -95, 0.75],
  [19, 260, 170, -140, 0.9],
  [7, 120, 210, -60, 0.6],
  [24, 180, 160, -10, 0.7],
];

// Two mountain ranges, far to near: [center x, peak y, half base width].
// Coordinates in viewBox 1440 × 320, origin at top. Ha Giang peaks are steep rounded
// cones packed together, hence narrow bases and tall summits.
const FAR = [
  [40, 92, 120],
  [210, 60, 130],
  [380, 104, 110],
  [540, 52, 140],
  [720, 96, 120],
  [880, 70, 130],
  [1060, 40, 150],
  [1230, 88, 120],
  [1400, 58, 130],
];
const MID = [
  [110, 150, 120],
  [300, 118, 140],
  [520, 160, 110],
  [690, 128, 130],
  [900, 150, 120],
  [1090, 112, 140],
  [1290, 146, 120],
  [1460, 130, 120],
];
const BASE = 320;

/** Join the peaks into a closed outline. Rounded tops, steep sides: the two control
 *  points pull the sides almost vertical before rounding at the top. */
function ridge(peaks, base) {
  let d = `M-40 ${base} L${peaks[0][0] - peaks[0][2]} ${base}`;
  for (const [x, top, half] of peaks) {
    d += ` C${x - half * 0.45} ${base} ${x - half * 0.42} ${top} ${x} ${top}`;
    d += ` C${x + half * 0.42} ${top} ${x + half * 0.45} ${base} ${x + half} ${base}`;
  }
  return `${d} L1480 ${base} Z`;
}

/** Seeded pseudo-random numbers: server and browser place the flowers identically,
 *  so hydration matches. */
function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Buckwheat (pink) and mustard (yellow) flowers on the near hill. */
const FLOWERS = (() => {
  const rnd = seeded(42);
  return Array.from({ length: 150 }, () => {
    const x = rnd() * 1440;
    // Dense at the foot, thinning up the slope.
    const y = 262 + Math.pow(rnd(), 0.7) * 56;
    return { x: Math.round(x), y: Math.round(y), r: 1.6 + rnd() * 2.2, yellow: rnd() < 0.22 };
  });
})();

/**
 * A Hmong woman, hand-drawn because lottiefiles.com had no Vietnamese ethnic
 * figures (searched hmong, ethnic, vietnam, traditional, tribe, village…).
 *
 * Origin between the feet, up is negative y. About 72 units tall.
 * Dressed as Black Hmong: indigo wrapped headdress, indigo jacket with embroidered
 * trim, flared skirt with red, blue and yellow bands, leg wraps, rattan back basket.
 * Costume colours are fixed (clothing, not UI colours); at night CSS dims the group.
 */
const INK = '#262a45';
const SKIN = '#c58b66';

function skirtBand(y1, y2, fill, top = -36, hem = -14, waist = 7, flare = 15) {
  const half = (y) => waist + ((y - top) / (hem - top)) * (flare - waist);
  return <path d={`M${-half(y1)} ${y1} L${half(y1)} ${y1} L${half(y2)} ${y2} L${-half(y2)} ${y2} Z`} fill={fill} />;
}

/** `hand`: right-hand position in the figure's own coordinates. Hanging by default;
 *  mother and child each reach to one shared point to hold hands. */
function HmongPerson({ x, y, scale = 1, flip = false, basket = false, hand = [11.3, -35] }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`}>
      {/* Back basket: drawn first so the body covers it. */}
      {basket && (
        <g>
          <path d="M-18 -62 L1 -62 L-2 -36 L-14 -36 Z" fill="#b8874c" />
          <path
            d="M-17 -56 L0 -56 M-16 -50 L-0.5 -50 M-15.5 -44 L-1 -44 M-15 -39 L-1.5 -39"
            stroke="#8a6034"
            strokeWidth="1.2"
          />
          <path d="M-18 -62 L1 -62" stroke="#7a522b" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      {/* Legs with wraps. */}
      <rect x="-5" y="-15" width="4" height="15" rx="1.5" fill={INK} />
      <rect x="1" y="-15" width="4" height="15" rx="1.5" fill={INK} />
      {/* Flared skirt: indigo base, embroidered bands, red one at the hem. */}
      {skirtBand(-36, -14, INK)}
      {skirtBand(-30, -26, '#3f6fa8')}
      {skirtBand(-26, -23, '#e2b13c')}
      {skirtBand(-19, -14, '#c0392f')}
      {/* Indigo apron over the skirt. */}
      <path d="M-3.5 -36 L3.5 -36 L4 -17 L-4 -17 Z" fill="#1a1d33" />
      <path d="M-4 -20 L4 -20 L4 -17 L-4 -17 Z" fill="#d9548a" />
      {/* Jacket. */}
      <path d="M-7 -36 L-8.5 -52 Q0 -56 8.5 -52 L7 -36 Z" fill={INK} />
      <path d="M-4 -53.5 L0 -45 L4 -53.5" fill="none" stroke="#d9548a" strokeWidth="2" />
      {/* Arms: one hanging, one reaching out (to hold the child). Red cuff on the hanging one. */}
      <path d="M-8 -51 L-11 -36" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <path d="M-10.4 -40 L-11.2 -37" stroke="#c0392f" strokeWidth="4" />
      <path d={`M8 -51 L${hand[0] - 0.6} ${hand[1] - 1.6}`} stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <circle cx={hand[0]} cy={hand[1]} r="2" fill={SKIN} />
      <circle cx="-11.3" cy="-35" r="2" fill={SKIN} />
      {/* Basket straps over the shoulders. */}
      {basket && <path d="M-6 -53 L-2 -40 M6 -53 L0 -61" stroke="#7a522b" strokeWidth="1.4" />}
      {/* Head and wrapped headdress. */}
      <rect x="-2" y="-57" width="4" height="4" fill={SKIN} />
      <circle cx="0" cy="-61" r="5" fill={SKIN} />
      {/* Headdress: a wide wrap around the crown with fold lines. */}
      <path d="M-9.5 -64 Q-11 -72 0 -72.5 Q11 -72 9.5 -64 Q0 -66.5 -9.5 -64 Z" fill="#1a1d33" />
      <path d="M-9.5 -68 Q0 -71 9.5 -68 M-9.5 -65.8 Q0 -68.8 9.5 -65.8" fill="none" stroke="#3a3f63" strokeWidth="1" />
    </g>
  );
}

const FAR_D = ridge(FAR, BASE);
const MID_D = ridge(MID, BASE);

export function HaGiangScene() {
  return (
    <div className="event-overlay" aria-hidden="true">
      {CLOUDS.map(([y, w, dur, delay, op], i) => (
        <LottiePiece
          key={i}
          src={`${A}/cloud.json`}
          className="ev-hg-cloud"
          style={{ '--y': `${y}vh`, '--w': `${w}px`, '--dur': `${dur}s`, '--delay': `${delay}s`, '--op': op }}
          still
          rest={0.3 + (i % 3) * 0.2}
        />
      ))}

      <LottiePiece src={`${A}/birds.json`} className="ev-hg-birds" speed={0.6} />

      {/* The veil comes BEFORE the mountains: it fades clouds and birds behind the
          text, while the mountains drawn after keep their colour. They are very pale,
          so text over them stays readable. */}
      <div className="ev-veil" />

      <svg className="ev-hg-mountains" viewBox="0 0 1440 320" preserveAspectRatio="xMidYMax slice">
        <path d={FAR_D} className="ev-hg-far" />
        <path d={MID_D} className="ev-hg-mid" />
        {/* Ma Pi Leng pass: a winding road across the hills. */}
        <path
          className="ev-hg-road"
          d="M-20 250 C120 230 180 270 300 236 S470 196 560 228 S760 262 860 220 S1060 196 1160 232 S1360 250 1460 222"
        />
        {/* Near hill with terraces. */}
        <path
          className="ev-hg-near"
          d="M-40 320 L-40 270 C160 252 300 286 480 266 S820 248 1000 270 S1300 256 1480 266 L1480 320 Z"
        />
        <g className="ev-hg-terraces">
          <path d="M-40 284 C160 268 300 300 480 282 S820 266 1000 286 S1300 272 1480 282" />
          <path d="M-40 298 C160 284 300 312 480 296 S820 282 1000 300 S1300 288 1480 296" />
          <path d="M-40 311 C160 298 300 322 480 309 S820 296 1000 312 S1300 302 1480 309" />
        </g>
        <g className="ev-hg-flowers">
          {FLOWERS.map((f, i) => (
            <circle key={i} cx={f.x} cy={f.y} r={f.r} className={f.yellow ? 'is-yellow' : null} />
          ))}
        </g>
        {/* Hmong people on the flower hill: a mother with a basket holding a child's hand,
            and another woman across the hill. Painted after terraces and flowers. */}
        <g className="ev-hg-people">
          <HmongPerson x={1088} y={302} scale={1.25} basket hand={[13, -35]} />
          <HmongPerson x={1120} y={304} scale={0.75} flip hand={[21, -61]} />
          <HmongPerson x={640} y={300} scale={1.1} flip />
        </g>
      </svg>

      {/* Girl on a scooter along the foot of the mountains. Lottie animates her (wheels,
          hair); CSS moves her across. */}
      <LottiePiece src={`${A}/scooter.json`} className="ev-hg-scooter" speed={0.8} />
    </div>
  );
}
