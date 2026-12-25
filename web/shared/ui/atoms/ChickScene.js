// Imported, not linked by address: the build names each file, so browsers keep it for a year.
import push from '@/public/brand/chick-scenes/push.webp';

const SCENES = { push };

/**
 * The mascot doing something: the picture on a card, a header or a status screen. The size comes from CSS, so the page
 * does not move when the picture arrives. Decoration only.
 * @param {{pose: string, className?: string}} props - `pose` is a key of SCENES.
 * @returns {JSX.Element} The picture.
 */
export function ChickScene({ pose, className = '' }) {
  const { src, width, height } = SCENES[pose];
  return (
    <img
      className={`learning-art chick-scene ${className}`}
      src={src}
      width={width}
      height={height}
      decoding="sync" // drawn in the same frame as the words
      alt=""
      draggable="false"
    />
  );
}
