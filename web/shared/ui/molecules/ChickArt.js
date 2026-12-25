'use client';

import { previewProps } from '@/shared/lib/pictures';
import { useDrawnPicture } from '@/shared/lib/pictureStyle';
// Imported, not linked by its address: the build gives it a name of its own that browsers keep for a year.
import chickImage from '@/public/brand/chick-hello.webp';

/**
 * The mascot: a round chick in a graduation cap. It fills the width of its container and breathes (styles/chick.css).
 * @param {{isUrgent?: boolean, picture?: ?{src: string, width: number, height: number}}} props - `isUrgent` asks the browser
 *   for the picture before the scripts: it is on the first screen. `picture` is an imported image of another pose.
 * @returns {JSX.Element} The picture; decoration only.
 */
export function ChickArt({ isUrgent = false, picture }) {
  const image = useDrawnPicture(picture ?? chickImage);
  const { src, width, height } = image;
  const priority = isUrgent ? 'high' : undefined;
  return (
    <img
      {...(isUrgent ? {} : previewProps(image))} // the landing page hides the urgent one until it is whole
      className="chick-art"
      src={src}
      width={width}
      height={height}
      fetchPriority={priority}
      decoding={picture ? 'sync' : undefined} // drawn in the same frame as the words
      alt=""
      draggable="false"
    />
  );
}
