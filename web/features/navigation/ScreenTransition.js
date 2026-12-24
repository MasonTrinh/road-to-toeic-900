import { usePathname } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ScreenCover } from '@/shared/ui/molecules/ScreenCover';
import { screenChangeLevel } from './screenChangeLevel';

const MIN_COVER_MS = 900; // the chick needs this long to run in, even when the next screen is ready at once
const LIFT_MS = 360; // same as cover-lift in styles/chick.css
const GIVE_UP_MS = 10000; // PROVISIONAL: lifts the cover if the next screen never arrives, so nobody is stuck behind it
const FADE = { duration: 210, easing: 'ease-out' }; // same length as --motion-quick in styles/motion.css

/**
 * Shows a screen change as strongly as its level says (screenChangeLevel.js): the running chick over the window, a quick
 * fade of the new screen, or nothing. The chick starts on the press of a link and lifts once the new path is drawn. A
 * screen that is still loading its data then shows its own skeleton. "Reduce motion" shows neither.
 * @param {{screen: {current: HTMLElement}}} props - Ref of the element that holds the screen, the part that fades in.
 * @returns {JSX.Element} The cover, hidden until a change shows the chick.
 */
export function ScreenTransition({ screen }) {
  const pathname = usePathname();
  const [cover, setCover] = useState(null); // { from, startedAt, leaving }
  const drawnPath = useRef(pathname);
  const pressedPath = useRef(null); // where the last pressed link goes; Back and Forward press none

  useEffect(() => {
    /**
     * Remembers a pressed link to another screen, and starts the cover when that change shows the chick.
     * @param {MouseEvent} event - A click, after next/link has handled it.
     * @returns {void}
     */
    function noteLinkPress(event) {
      const link = event.target.closest?.('a[href]');
      if (!link || !opensAnotherScreen(event, link)) return;
      pressedPath.current = new URL(link.href).pathname;
      const level = screenChangeLevel(location.pathname, pressedPath.current, true);
      if (level !== 'chick' || wantsLessMotion()) return;
      const box = link.getBoundingClientRect();
      setCover(newCover({ x: box.left + box.width / 2, y: box.top + box.height / 2 }));
    }
    window.addEventListener('click', noteLinkPress);
    return () => window.removeEventListener('click', noteLinkPress);
  }, []);

  useLayoutEffect(() => {
    if (drawnPath.current === pathname) return;
    const level = screenChangeLevel(drawnPath.current, pathname, pressedPath.current === pathname);
    drawnPath.current = pathname;
    pressedPath.current = null;
    setCover((current) => current && { ...current, arrived: true });
    if (level === 'fade' && !wantsLessMotion()) screen.current.animate([{ opacity: 0 }, { opacity: 1 }], FADE);
  }, [pathname, screen]);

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
