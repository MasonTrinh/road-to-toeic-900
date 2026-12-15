'use client';

// Mid-Autumn scene: several layered Lottie pieces, not one packaged file.
//
// Layered rather than one ready-made scene so each piece has its own position, size
// and speed, and one can be replaced without redoing the picture. Artwork from
// lottiefiles.com, passed through scripts/prep-lottie.mjs to drop extra layers and
// recolour to the festive palette.
//
// TWO layers, split on purpose:
//   .event-overlay  z-index -1  — sky, clouds, lanterns: BEHIND all content
//   .ev-front       z-index 20  — rabbit on a kick scooter: IN FRONT of content
//
// Pure decoration: reads no progress, fetches no lesson content, knows nothing about
// TOEIC, hence `shared/`.

import { MEDIA_BASE } from '@/shared/lib/media';
import { LottiePiece } from '@/shared/ui/molecules/LottiePiece';

const A = `${MEDIA_BASE}event/mid-autumn`;

/**
 * Lanterns filling the sky.
 *
 * [x%, width px, duration s, delay s, opacity, runs Lottie?]
 *
 * Why MOST do not run Lottie: each running player is a redraw loop every frame.
 * Twenty-two at once would strain a weak machine, and the eye cannot tell which
 * one sways by itself. A lamp held with `goToAndStop` stops Lottie drawing (a
 * static SVG), while rising and tilting are left to CSS on the compositor. Result:
 * 22 lanterns, only 4 draw loops.
 *
 * The NEGATIVE `--delay` matters: on the very FIRST frame the sky is already full of
 * lanterns at every height instead of them crawling up from the bottom.
 *
 * Small and faint reads as "far", big and clear as "near": the only depth available
 * when everything is on one plane.
 */
const LAMPS = [
  [2, 104, 44, -12, 0.95, true],
  [7, 58, 62, -38, 0.6],
  [11, 132, 39, -25, 1, true],
  [16, 46, 71, -8, 0.5],
  [21, 84, 52, -44, 0.8],
  [25, 62, 66, -19, 0.58],
  [30, 44, 74, -55, 0.46],
  [34, 96, 47, -30, 0.85],
  [39, 50, 68, -6, 0.48],
  [43, 70, 58, -31, 0.62],
  [48, 40, 76, -50, 0.42],
  [52, 88, 51, -17, 0.72],
  [57, 54, 64, -22, 0.56],
  [61, 46, 72, -41, 0.44],
  [66, 92, 49, -40, 0.8],
  [70, 120, 42, -33, 1, true],
  [75, 64, 60, -14, 0.66],
  [79, 48, 70, -49, 0.48],
  [84, 108, 45, -21, 0.9],
  [88, 56, 66, -36, 0.58],
  [92, 110, 46, -27, 1, true],
  [97, 72, 56, -3, 0.7],
];

export function MidAutumnScene() {
  return (
    <>
      <div className="event-overlay" aria-hidden="true">
        <LottiePiece src={`${A}/moon-girl.json`} className="ev-moon" speed={0.55} />

        {/* Clouds HOLD one frame: the original file scales in a loop, like breathing.
            Real clouds drift, so CSS does the drift and Lottie is just the drawing. */}
        {[
          ['ev-cloud-1', 0.55],
          ['ev-cloud-2', 0.7],
          ['ev-cloud-3', 0.4],
        ].map(([cls, hold]) => (
          <LottiePiece
            key={cls}
            src={`${A}/cloud.json`}
            className={`ev-cloud ${cls}`}
            still
            rest={hold}
          />
        ))}

        {LAMPS.map(([x, w, dur, delay, op, live], i) => (
          <LottiePiece
            key={i}
            // Alternate two lantern types so they repeat less.
            src={`${A}/${i % 3 === 1 ? 'lantern-small' : 'lantern'}.json`}
            className={`ev-lamp${live ? '' : ' is-held'}`}
            style={{
              '--x': `${x}%`,
              '--w': `${w}px`,
              '--dur': `${dur}s`,
              '--delay': `${delay}s`,
              '--op': op,
            }}
            still={!live}
            rest={0.45}
            speed={0.6}
          />
        ))}

        <LottiePiece src={`${A}/rabbit.json`} className="ev-bunny" speed={0.5} />
        <LottiePiece src={`${A}/rabbit-wave.json`} className="ev-bunny-wave" speed={0.5} />

        {/* The scene lives in the top half; the bottom fades into flat --bg, where
            the lesson list, vocabulary table and dictation input are. */}
        <div className="ev-veil" />
      </div>

      {/* IN FRONT of content, separate from the overlay because that is at a
          negative z-index. z-index 20 is deliberate: above page content but BELOW
          the drawer (40) and dialogs (60), since a rabbit crossing an open answer
          would block reading. `pointer-events: none` so it swallows no clicks. */}
      <div className="ev-front" aria-hidden="true">
        <LottiePiece src={`${A}/rabbit-scooter.json`} className="ev-scooter" />
      </div>
    </>
  );
}
