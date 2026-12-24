import { usePathname } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ScreenCover } from '@/shared/ui/molecules/ScreenCover';

const MIN_COVER_MS = 900; // the chick needs this long to run in, even when the next screen is ready at once
const LIFT_MS = 360; // same as cover-lift in styles/chick.css
const GIVE_UP_MS = 10000; // PROVISIONAL: lifts the cover if the next screen never arrives, so nobody is stuck behind it

/**
 * Covers the window with the running chick every time the learner goes to another screen. It starts on the press of a
 * link, or when the path has already changed (Back, Forward), and lifts once the new path is drawn. A screen that is
 * still loading its data then shows its own skeleton. "Reduce motion" shows no cover.
 * @returns {JSX.Element} The cover, hidden until the screen changes.
 */
export function ScreenTransition() {
  const pathname = usePathname();
  const [cover, setCover] = useState(null); // { from, startedAt, leaving }
  const drawnPath = useRef(pathname);

  useEffect(() => {
    /**
     * Starts the cover when a link to another screen is pressed.
     * @param {MouseEvent} event - A click, after next/link has handled it.
     * @returns {void}
     */
    function coverOnLink(event) {
      const link = event.target.closest?.('a[href]');
      if (!link || !opensAnotherScreen(event, link) || wantsLessMotion()) return;
      const box = link.getBoundingClientRect();
      setCover(newCover({ x: box.left + box.width / 2, y: box.top + box.height / 2 }));
    }
    window.addEventListener('click', coverOnLink);
    return () => window.removeEventListener('click', coverOnLink);
  }, []);

  useLayoutEffect(() => {
    if (drawnPath.current === pathname) return;
    drawnPath.current = pathname;
    if (wantsLessMotion()) return;
    setCover((current) => ({ ...(current ?? newCover({ x: innerWidth / 2, y: innerHeight / 2 })), arrived: true }));
  }, [pathname]);

  useEffect(() => {
    if (!cover) return undefined;
    if (cover.leaving) {
      const removal = setTimeout(() => setCover(null), LIFT_MS);
      return () => clearTimeout(removal);
    }
    const shownFor = Date.now() - cover.startedAt;
    const wait = cover.arrived ? Math.max(0, MIN_COVER_MS - shownFor) : GIVE_UP_MS;
    const lift = setTimeout(() => setCover((current) => ({ ...current, leaving: true })), wait);
    return () => clearTimeout(lift);
  }, [cover]);

  return <ScreenCover from={cover?.from} leaving={cover?.leaving} />;
}

/**
 * A cover that has just started.
 * @param {{x: number, y: number}} from - Where the colour grows from, in window pixels.
 * @returns {{from: object, startedAt: number, arrived: boolean, leaving: boolean}} Its state.
 */
function newCover(from) {
  return { from, startedAt: Date.now(), arrived: false, leaving: false };
}

/**
 * Whether a click makes next/link open another screen in this tab. next/link always cancels the browser's own
 * navigation, so a click nobody cancelled is a full page load, a download or a new tab.
 * @param {MouseEvent} event - The click.
 * @param {HTMLAnchorElement} link - The pressed link.
 * @returns {boolean} True for another path on this site.
 */
function opensAnotherScreen(event, link) {
  const target = new URL(link.href);
  return event.defaultPrevented && target.origin === location.origin && target.pathname !== location.pathname;
}

/**
 * Whether the learner's device asks for less motion.
 * @returns {boolean} True when nothing should animate.
 */
function wantsLessMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
