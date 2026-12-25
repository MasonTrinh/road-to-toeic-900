import { SCREEN_LINES } from '@road-to-toeic/shared/angryChicken/lines.js';
import { ChickScene } from '@/shared/ui/atoms/ChickScene';
import paint from '@/public/brand/chick-scenes/painter-paint.webp';

/**
 * The chicken painting with the palette in use: the paint in the picture is a hole, and a layer in that colour
 * shows through it.
 * @param {{color: string}} props - The paint: the chosen palette's colour, as on its bucket.
 * @returns {JSX.Element} The chicken with its line; decoration only.
 */
export function PainterChick({ color }) {
  return (
    <div className="chick-with-line is-right painter" aria-hidden="true">
      <span className="painter-picture">
        <span className="painter-paint" style={{ background: color, maskImage: `url(${paint.src})` }} />
        <ChickScene pose="painter" />
      </span>
      <p className="chick-line" lang="vi">
        {SCREEN_LINES.appearance}
      </p>
    </div>
  );
}
