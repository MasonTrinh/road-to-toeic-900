import { previewProps } from '@/shared/lib/pictures';
import { useDrawnPicture } from '@/shared/lib/pictureStyle';

/**
 * The chicken, large: a face that fills a block of the landing page. Decoration only.
 * @param {{picture: object, isFirst?: boolean}} props - An imported picture; `isFirst` when it is on the first screen.
 * @returns {JSX.Element} The picture, with its blurred preview until it is there.
 */
export function BigChick({ picture: original, isFirst = false }) {
  const picture = useDrawnPicture(original);
  return (
    <img
      key={picture.src} // another face starts with its own preview
      {...previewProps(picture)}
      className="big-chick"
      src={picture.src}
      width={picture.width}
      height={picture.height}
      fetchPriority={isFirst ? 'high' : 'low'} // all asked for at once, so that none shows up late
      decoding="sync" // drawn in the same frame as the words
      alt=""
      draggable="false"
    />
  );
}
