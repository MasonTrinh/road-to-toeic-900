/**
 * Shows the chick and its speech bubble together, once the picture can be drawn (styles/landing-motion.css, data-here).
 * Runs twice: as text inside the document, before React has loaded, and again when React takes the page over. So it may
 * use nothing from outside its own body. If the picture fails to load, both stay hidden.
 * @returns {void}
 */
export function showChickOncePictureIsReady() {
  const guide = document.querySelector('.lp-guide');
  // React may have built the page anew: a chick that already came in must not come in again.
  if (window.hasChickArrived) {
    guide.dataset.here ||= 'stay';
    return;
  }
  const picture = guide.querySelector('img');
  picture.decode().then(
    () => {
      window.hasChickArrived = true;
      guide.dataset.here ||= 'enter';
    },
    () => console.warn('The chick picture did not load, so the chick stays hidden.'),
  );
}
