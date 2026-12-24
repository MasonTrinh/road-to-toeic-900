import { useEffect } from 'react';
import { wantsLessMotion } from './chickEvents';

const WAITING = '[data-reveal]:not([data-in])';

/**
 * Plays an entrance the first time each [data-reveal] inside the page comes on screen (styles/landing-motion.css),
 * including ones added later. What is already on screen stays as it is, so the server-rendered page never blinks.
 * @param {{current: HTMLElement}} page - Ref of the landing page.
 * @returns {void}
 */
export function useReveal(page) {
  useEffect(() => {
    if (wantsLessMotion()) return undefined;
    const root = page.current;
    root.querySelectorAll(WAITING).forEach((node) => {
      if (node.getBoundingClientRect().top < innerHeight) node.dataset.in = '';
    });
    root.dataset.motion = 'on';
    const seen = new IntersectionObserver(
      (entries) => {
        entries
          .filter((entry) => entry.isIntersecting)
          .forEach(({ target }) => {
            target.dataset.in = '';
            seen.unobserve(target);
          });
      },
      { rootMargin: '0px 0px -12% 0px' },
    );
    /**
     * Watches the parts that have not come in yet.
     * @returns {void}
     */
    const watchWaiting = () => root.querySelectorAll(WAITING).forEach((node) => seen.observe(node));
    watchWaiting();
    const added = new MutationObserver(watchWaiting);
    added.observe(root, { childList: true, subtree: true });
    return () => {
      seen.disconnect();
      added.disconnect();
    };
  }, [page]);
}
