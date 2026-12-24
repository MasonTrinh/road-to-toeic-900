import { MEDIA_BASE } from '@/shared/lib/media';

const CHICK_IMAGE = `${MEDIA_BASE}mascot/chick-hello.webp`;

/**
 * The mascot: a round chick in a graduation cap. It fills the width of its container and breathes (styles/chick.css).
 * @returns {JSX.Element} The picture; decoration only.
 */
export function ChickArt() {
  return <img className="chick-art" src={CHICK_IMAGE} width="491" height="480" alt="" draggable="false" />;
}
