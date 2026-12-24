// Imported, not linked by its address: the build gives it a name of its own that browsers keep for a year.
import chickImage from '@/public/brand/chick-hello.webp';

/**
 * The mascot: a round chick in a graduation cap. It fills the width of its container and breathes (styles/chick.css).
 * @param {{isUrgent?: boolean}} props - True asks the browser for the picture before the scripts: it is on the first screen.
 * @returns {JSX.Element} The picture; decoration only.
 */
export function ChickArt({ isUrgent = false }) {
  const { src, width, height } = chickImage;
  const priority = isUrgent ? 'high' : undefined;
  return (
    <img
      className="chick-art"
      src={src}
      width={width}
      height={height}
      fetchPriority={priority}
      alt=""
      draggable="false"
    />
  );
}
