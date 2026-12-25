import { useEffect } from 'react';
import { keepChickScene } from '@/shared/ui/atoms/ChickScene';
import { mayDownloadAhead, scenesAhead } from './scenesAhead';

const LOOK_AGAIN_MS = 250; // PROVISIONAL: also the pause where Safari has no requestIdleCallback

/**
 * Downloads the pictures of this screen while its data is on the way, then, with everything on it shown and the browser
 * idle, those of the likely next screens: one at a time, and no more once the learner moves on.
 * @param {string} pathname - The current path.
 * @returns {void}
 */
export function useScenesAhead(pathname) {
  useEffect(() => {
    const { here, next } = scenesAhead(pathname);
    let isCurrent = true;
    /**
     * Downloads them all in their order.
     * @returns {Promise<void>} After the last picture, or when the learner left.
     */
    async function download() {
      await Promise.all(here.map((pose) => keepChickScene(pose)));
      if (!mayDownloadAhead(navigator.connection)) return;
      await pageLoaded();
      for (const pose of next) {
        await screenComplete();
        await browserIdle();
        if (!isCurrent) return;
        await keepChickScene(pose, 'low');
      }
    }
    download();
    return () => {
      isCurrent = false;
    };
  }, [pathname]);
}

/**
 * Lets the first screen finish before anything else is asked for.
 * @returns {Promise<void>} Once the document and everything it asked for is there.
 */
function pageLoaded() {
  if (document.readyState === 'complete') return Promise.resolve();
  return new Promise((resolve) => window.addEventListener('load', resolve, { once: true }));
}

/**
 * A browser waiting for the lesson's data is idle too, but a picture would then hold that data up.
 * @returns {Promise<void>} Once no grey placeholder is left on the screen.
 */
async function screenComplete() {
  while (document.querySelector('.app-shell .skeleton')) await pause();
}

/**
 * Waits a little before looking again.
 * @returns {Promise<void>} A moment later.
 */
function pause() {
  return new Promise((resolve) => {
    setTimeout(resolve, LOOK_AGAIN_MS);
  });
}

/**
 * Leaves typing, scrolling and drawing alone.
 * @returns {Promise<void>} When the browser has nothing better to do.
 */
function browserIdle() {
  if (!window.requestIdleCallback) return pause();
  return new Promise((resolve) => {
    window.requestIdleCallback(() => resolve());
  });
}
