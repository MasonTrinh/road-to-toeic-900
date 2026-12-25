// Pictures that must not appear late: a tiny preview in their place from the first frame, and a download ahead of need.

/**
 * What an <img> needs to show the preview the build makes of every imported picture (8 px, already inside the scripts)
 * until the picture itself is there. styles/chick.css blurs it, and takes it away at `data-drawn`.
 * @param {{blurDataURL: string}} picture - An imported image.
 * @returns {object} Props for the <img>.
 */
export function previewProps({ blurDataURL }) {
  return {
    'data-preview': '',
    style: { backgroundImage: `url("${blurDataURL}")` },
    // One already in memory never shows the preview, not even for a frame.
    ref: (image) => {
      if (image?.complete && image.naturalWidth) markDrawn(image);
    },
    onLoad: (event) => markDrawn(event.currentTarget),
    suppressHydrationWarning: true, // markDrawnBeforeReact may have been first
  };
}

/**
 * Takes the previews of the server's HTML away as soon as their pictures arrive. Runs as text inside the document, before
 * React has loaded, so it may use nothing from outside its own body.
 * @returns {void}
 */
export function markDrawnBeforeReact() {
  document.addEventListener(
    'load',
    ({ target }) => {
      if (target.matches?.('[data-preview]')) target.dataset.drawn = '';
    },
    true, // a load event does not bubble
  );
}

const keptPictures = new Map(); // a picture nobody holds may be dropped from memory and drawn late

/**
 * Downloads and decodes a picture before it is needed, and keeps it.
 * @param {{src: string}} picture - The imported image.
 * @param {'high'|'low'|'auto'} [priority] - How the download ranks among the others.
 * @returns {Promise<void>} Rejects when it cannot be loaded; the next call tries again.
 */
export function keepPicture({ src }, priority = 'auto') {
  const picture = keptPictures.get(src) ?? new Image();
  keptPictures.set(src, picture);
  picture.fetchPriority = priority;
  picture.src = src;
  return picture.decode();
}

/**
 * Ends the preview of one picture.
 * @param {HTMLImageElement} image - It is there.
 * @returns {void}
 */
function markDrawn(image) {
  image.dataset.drawn = '';
}
