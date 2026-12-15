'use client';

// The 20/10 scene (Vietnamese Women's Day): several layered Lottie pieces, not one
// all-in-one file.
//
// Layered rather than one ready-made scene so each piece has its own position, size and
// speed, and one can be replaced without redoing the picture. The art is by illustrators,
// from lottiefiles.com, run through `node scripts/prep-lottie.mjs women-day` to recolour
// it to a cream-card and rose tone.
//
// A SINGLE layer at z-index -1, BEHIND all content. Nothing runs in front of the content:
// a piece there covers the text at whatever height it flies.
//
// Pure decoration: reads no progress, fetches no lesson content, knows nothing about
// TOEIC, which is why it lives in `shared/`.

import { MEDIA_BASE } from '@/shared/lib/media';
import { LottiePiece } from '@/shared/ui/molecules/LottiePiece';

const A = `${MEDIA_BASE}event/women-day`;

/**
 * Petals falling across the whole screen.
 *
 * [x%, width px, duration s, delay s, opacity, runs Lottie]
 *
 * Why MOST do not run Lottie: each running player is a redraw loop on every frame.
 * Twenty-two at once would make a weak machine struggle, and the eye cannot tell which
 * petal is moving anyway. A petal held with `goToAndStop` is no longer redrawn (it is a
 * static SVG), and CSS does the falling and spinning on the compositor. Result: 22 petals
 * but only 3 draw loops; the bouquet, rose and gifts are still.
 *
 * The NEGATIVE `--delay` is the key: on the very first frame petals already fill the
 * screen at every height instead of arriving one by one from the top.
 *
 * Small + faint reads as "far", large + clear as "near": the only way to get depth when
 * everything is on one plane.
 */
const PETALS = [
  [1, 64, 41, -14, 0.8],
  [6, 38, 58, -33, 0.5],
  [10, 86, 34, -22, 0.95, true],
  [15, 30, 66, -7, 0.42],
  [19, 54, 47, -40, 0.68],
  [24, 42, 61, -18, 0.5],
  [28, 28, 70, -51, 0.38],
  [33, 72, 38, -27, 0.86],
  [37, 34, 63, -5, 0.44],
  [42, 48, 52, -29, 0.6],
  [46, 26, 72, -46, 0.36],
  [51, 68, 40, -16, 0.78],
  [55, 36, 59, -21, 0.48],
  [60, 30, 67, -38, 0.4],
  [64, 60, 44, -36, 0.72],
  [69, 90, 33, -30, 1, true],
  [73, 44, 55, -12, 0.58],
  [78, 32, 65, -45, 0.42],
  [82, 76, 37, -19, 0.88],
  [87, 38, 60, -32, 0.5],
  [91, 80, 36, -25, 0.92, true],
  [96, 50, 50, -3, 0.62],
];

export function WomenDayScene() {
  return (
    <>
      <div className="event-overlay" aria-hidden="true">
        {PETALS.map(([x, w, dur, delay, op, live], i) => (
          <LottiePiece
            key={i}
            src={`${A}/petal.json`}
            className="ev-wd-petal"
            style={{
              '--x': `${x}%`,
              '--w': `${w}px`,
              '--dur': `${dur}s`,
              '--delay': `${delay}s`,
              '--op': op,
            }}
            still={!live}
            // Rest frames differ by position: 22 petals frozen on the same frame are
            // 22 identical copies, obviously machine-scattered.
            rest={0.2 + (i % 5) * 0.15}
            speed={0.5}
          />
        ))}


        {/* The veil sits RIGHT AFTER the petals, not at the end: later elements paint over
            earlier ones, so a veil at the end would also wash out the bouquet and rose
            at the bottom. Here it only dims what crosses the text (the petals), while
            pieces outside the text column keep their colour. */}
        <div className="ev-veil" />

        {/* Bouquet and rose stay STILL on one frame: the source files are "bloom then
            vanish" animations, and looping them makes two screen corners blink through
            the whole lesson. Lottie only draws; CSS does the gentle sway. */}
        <LottiePiece src={`${A}/bouquet.json`} className="ev-wd-bouquet" still rest={0.45} />
        <LottiePiece src={`${A}/rose.json`} className="ev-wd-rose" still rest={0.8} />

        {/* The gifts are STILL too, for the same reason: the source file bounces in a
            loop, and playing it makes two corners jump through the whole lesson. */}
        <LottiePiece src={`${A}/gift.json`} className="ev-wd-gift-1" still rest={0.5} />
        <LottiePiece src={`${A}/gift.json`} className="ev-wd-gift-2" still rest={0.5} />
      </div>
    </>
  );
}
