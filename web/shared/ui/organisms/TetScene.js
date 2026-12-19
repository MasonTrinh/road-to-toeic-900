'use client';

// Tết (Vietnamese Lunar New Year) scene: a hoa đào branch (pink, the north) bottom-left,
// a hoa mai branch (yellow, the south) bottom-right, slow falling petals and a faint
// gold lattice. No fireworks, no animals: it stays calm so it can sit behind study text.
//
// ONE layer at z-index -1, BEHIND all content, like the Ha Giang scene.
// Pure decoration: reads no progress, knows nothing about TOEIC, so it is in `shared/`.
//
// Everything is deterministic (no Math.random at render) so server and browser markup
// match and hydration does not warn.

// Five round petals around a centre. Flat circles, not a character, so inline SVG.
function Blossom({ cx, cy, r, petal, center }) {
  return (
    <>
      {[0, 1, 2, 3, 4].map((i) => {
        const a = ((i * 72 - 90) * Math.PI) / 180;
        return (
          <circle
            key={i}
            className={petal}
            cx={+(cx + Math.cos(a) * r * 0.62).toFixed(2)}
            cy={+(cy + Math.sin(a) * r * 0.62).toFixed(2)}
            r={+(r * 0.55).toFixed(2)}
          />
        );
      })}
      <circle className="ev-tet-center" cx={cx} cy={cy} r={+(r * 0.28).toFixed(2)} />
    </>
  );
}

// [x, y, radius] in the 170 × 230 viewBox of one branch. Every third flower uses the
// lighter tone so the branch does not look stamped.
const FLOWERS = [[40, 150, 9], [78, 118, 11], [112, 92, 9], [60, 70, 10], [100, 40, 8], [140, 66, 8], [26, 108, 7], [150, 110, 7], [128, 14, 7]];

function Branch({ side, dark, light }) {
  return (
    <svg className={`ev-tet-branch is-${side}`} viewBox="0 0 170 230">
      <path className="ev-tet-wood" strokeWidth="5" d="M0 226 C30 200 40 170 60 150 S100 110 112 92 S120 60 128 26" />
      <path className="ev-tet-wood" strokeWidth="3" d="M60 150 C58 120 56 96 60 70" />
      <path className="ev-tet-wood" strokeWidth="3" d="M112 92 C130 90 142 80 150 66" />
      <path className="ev-tet-wood" strokeWidth="2.5" d="M60 150 C40 140 30 124 26 108" />
      <path className="ev-tet-wood" strokeWidth="2.5" d="M112 92 C130 100 144 106 150 110" />
      {FLOWERS.map(([x, y, r], i) => (
        <Blossom key={i} cx={x} cy={y} r={r} petal={i % 3 ? dark : light} center />
      ))}
    </svg>
  );
}

// [left %, size px, duration s, delay s]. Negative delays: frame 1 already has petals
// mid-air instead of an empty sky.
const PETALS = Array.from({ length: 9 }, (_, i) => [(i * 11 + 4) % 96, 9 + (i % 3) * 3, 16 + ((i * 5) % 11), -(i * 3.7)]);

export function TetScene() {
  return (
    <div className="event-overlay" aria-hidden="true">
      <div className="ev-tet-sky" />
      <div className="ev-tet-pattern" />
      {PETALS.map(([x, s, dur, delay], i) => (
        <div
          key={i}
          className="ev-tet-petal"
          style={{ '--x': `${x}%`, '--s': `${s}px`, '--dur': `${dur}s`, '--delay': `${delay}s` }}
        />
      ))}
      <Branch side="l" dark="ev-tet-dao" light="ev-tet-dao2" />
      <Branch side="r" dark="ev-tet-mai" light="ev-tet-mai2" />
      <div className="ev-tet-veil" />
    </div>
  );
}
