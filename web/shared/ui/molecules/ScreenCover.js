import { ChickArt } from './ChickArt';

/**
 * A cover over the whole window while the screen changes: the brand colour grows out of a point and the chick runs in.
 * It stays in the page, hidden, because the media host forbids caching: the chick must be loaded before it is needed.
 * Decoration only; the reader of a screen reader hears the new page title from Next.
 * @param {{from?: {x: number, y: number}, leaving?: boolean}} props - The pressed point in window pixels, none while
 *   hidden; true lifts the cover.
 * @returns {JSX.Element} The cover.
 */
export function ScreenCover({ from, leaving = false }) {
  return (
    <div
      className="screen-cover"
      hidden={!from}
      data-leaving={leaving || undefined}
      style={from && { '--x': `${from.x}px`, '--y': `${from.y}px` }}
      aria-hidden="true"
    >
      <div className="screen-cover-run">
        <div className="screen-cover-hop">
          <ChickArt />
        </div>
      </div>
    </div>
  );
}
