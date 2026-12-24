import { useEffect, useState } from 'react';
import { wantsLessMotion } from './chickEvents';

/**
 * Covers the page with the running chick from the press of a link into the lessons until the browser shows the next page.
 * @param {{current: HTMLElement}} page - Ref of the landing page.
 * @returns {{x: number, y: number}|undefined} Where the cover grows from, in window pixels; undefined shows no cover.
 */
export function useLeaveCover(page) {
  const [pressedAt, setPressedAt] = useState(undefined);

  useEffect(() => {
    const root = page.current;
    /**
     * Starts the cover for a link that leaves this page in this tab.
     * @param {MouseEvent} event - A click.
     * @returns {void}
     */
    function coverOnLink(event) {
      const link = event.target.closest('a[href^="/"]');
      const opensElsewhere = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
      if (!link || opensElsewhere || wantsLessMotion()) return;
      const box = link.getBoundingClientRect();
      setPressedAt({ x: box.left + box.width / 2, y: box.top + box.height / 2 });
    }
    /**
     * Shows the page again when the browser's Back brings it back as it was left.
     * @returns {void}
     */
    const uncover = () => setPressedAt(undefined);
    root.addEventListener('click', coverOnLink);
    window.addEventListener('pageshow', uncover);
    return () => {
      root.removeEventListener('click', coverOnLink);
      window.removeEventListener('pageshow', uncover);
    };
  }, [page]);

  return pressedAt;
}
