'use client';

// Christmas scene: snow, a fairy-light garland and two fir trees, all inline SVG / CSS.
//
// Flat decoration, so no Lottie: nothing here needs an artist-made file. ONE layer at
// z-index -1, BEHIND all content, like the Ha Giang scene. The garland sits in this
// layer too (just below the header) so it can never cover a text or a control.
// Pure decoration: reads no progress, knows nothing about TOEIC, so it is in `shared/`.
//
// Everything is computed from constants, no Math.random: server and browser render
// the same markup, so hydration matches.

// Garland: one 64px tile of sagging wire with three bulbs, repeated across 4000px.
const GARLAND_W = 4000;
const TILE = 64;
const BULB_COLORS = ['#f2b705', '#e0364a', '#6cc4ee', '#fff3c4'];
const BULBS = [
  [0.2, 9.1],
  [0.5, 12],
  [0.8, 9.1],
];

// Fir tiers, top to bottom: [top y, bottom y, half width] in viewBox 120 × 210.
const TIERS = [
  [14, 54, 20],
  [34, 84, 31],
  [56, 116, 41],
  [82, 148, 50],
  [108, 182, 58],
];
// Baubles: [x, y, 'r' red | 'g' gold].
const BAUBLES = [
  [50, 74, 'r'],
  [70, 104, 'g'],
  [44, 136, 'g'],
  [78, 140, 'r'],
  [60, 166, 'r'],
  [32, 174, 'g'],
  [90, 172, 'g'],
];

export function ChristmasScene() {
  return (
    <div className="event-overlay" aria-hidden="true">
      <div className="ev-xm-sky" />
      <div className="ev-xm-snow is-a" />
      <div className="ev-xm-snow is-b" />
      <Garland />

      {/* The veil comes BEFORE the trees: it fades snow and garland behind the text,
          while the trees drawn after keep their colour. */}
      <div className="ev-veil" />

      <FirTree id="l" className="is-left" />
      <FirTree id="r" className="is-right" />
    </div>
  );
}

const f = (n) => n.toFixed(1);

function Garland() {
  const parts = [];
  for (let i = 0; i < GARLAND_W / TILE; i++) {
    const x0 = i * TILE;
    parts.push(<path key={`w${i}`} className="ev-xm-wire" d={`M${x0} 4 Q${x0 + 32} 20 ${x0 + 64} 4`} />);
    BULBS.forEach(([t, y], k) => {
      const x = x0 + TILE * t;
      parts.push(
        <g key={`b${i}-${k}`} className="ev-xm-bulb" style={{ animationDelay: `${((i * 3 + k) % 5) * -0.6}s` }}>
          <line x1={x} y1={y} x2={x} y2={y + 2} />
          <ellipse cx={x} cy={y + 6} rx="3" ry="4" fill={BULB_COLORS[(i * 3 + k) % 4]} />
        </g>,
      );
    });
  }
  return (
    <div className="ev-xm-garland">
      <svg preserveAspectRatio="xMinYMin slice" viewBox={`0 0 ${GARLAND_W} 26`} width={GARLAND_W} height="26">
        {parts}
      </svg>
    </div>
  );
}

/**
 * Fir drawn as 5 overlapping tiers. Concave sides and rounded, drooping scallops on
 * each tier's lower edge read as branches, not triangles. A horizontal gradient is
 * light from the left; a darker copy shifted down gives depth under each tier; snow
 * sits on some scallops.
 *
 * `id` makes the gradient id unique per tree: two SVGs on one page share one id space.
 */
function FirTree({ id, className }) {
  const body = [];
  const under = [];
  const snow = [];

  TIERS.forEach(([top, bot, w], t) => {
    const L = 60 - w;
    const R = 60 + w;
    const n = 4 + t;
    const step = (2 * w) / n;
    const my = top + (bot - top) * 0.62;
    let edge = '';
    for (let i = n - 1; i >= 0; i--) {
      const x0 = L + (i + 1) * step;
      const x1 = L + i * step;
      const mx = (x0 + x1) / 2;
      const dip = 5 + ((i * 5 + t * 2) % 3);
      edge += ` Q${f(mx)} ${f(bot + dip)} ${f(x1)} ${f(bot - 1.5)}`;
      if ((i + t) % 2) {
        snow.push(
          <path
            key={`s${t}-${i}`}
            d={`M${f(x0 - step * 0.2)} ${f(bot + 1)} Q${f(mx)} ${f(bot - 3.5 + dip * 0.3)} ${f(x1 + step * 0.2)} ${f(bot + 1)} Q${f(mx)} ${f(bot + 2 + dip * 0.5)} ${f(x0 - step * 0.2)} ${f(bot + 1)}Z`}
          />,
        );
      }
    }
    const d = `M60 ${top} Q${f(60 + w * 0.38)} ${f(my)} ${R} ${f(bot - 1.5)}${edge} Q${f(60 - w * 0.38)} ${f(my)} 60 ${top}Z`;
    under.push(<path key={`u${t}`} d={d} transform="translate(0 4)" />);
    body.push(<path key={`t${t}`} d={d} />);
  });

  const gradId = `ev-xm-fir-${id}`;
  return (
    <svg className={`ev-xm-tree ${className}`} viewBox="0 0 120 210">
      <defs>
        <linearGradient id={gradId} x1="0" x2="1">
          <stop offset="0" stopColor="var(--ev-tree-b)" />
          <stop offset="0.55" stopColor="var(--ev-tree-a)" />
          <stop offset="1" stopColor="var(--ev-tree-c)" />
        </linearGradient>
      </defs>
      <path className="ev-xm-trunk" d="M56 178 L64 178 L66 210 L54 210Z" />
      <g className="ev-xm-under">{under}</g>
      <g fill={`url(#${gradId})`}>{body}</g>
      <g className="ev-xm-snowcap">{snow}</g>
      {BAUBLES.map(([x, y, c]) => (
        <g key={`${x}-${y}`}>
          <circle className={`ev-xm-bauble-${c}`} cx={x} cy={y} r="3" />
          <circle cx={x - 1} cy={y - 1} r="0.8" fill="#fff" opacity="0.75" />
        </g>
      ))}
      <path
        className="ev-xm-star"
        d="M60 2 L62.2 8.4 L68.8 8.4 L63.5 12.3 L65.5 18.6 L60 14.7 L54.5 18.6 L56.5 12.3 L51.2 8.4 L57.8 8.4Z"
      />
    </svg>
  );
}
