import Link from 'next/link';
import { daySlugOf } from './currentRoute';
import { MAIN_LINKS, isCurrentLink } from './mainLinks';

/** Drawn for the designs made of tiles: square, thick lines. One per main link. */
const LINK_ICONS = {
  '/lessons': <path d="M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z" />,
  '/practice': <path d="M4 20V11M10 20V4M16 20V8M22 20v-6" strokeWidth="4" />,
  '/exam': (
    <>
      <circle cx="6" cy="6" r="3.5" />
      <circle cx="18" cy="6" r="3.5" fill="currentColor" />
      <circle cx="6" cy="18" r="3.5" fill="currentColor" />
      <circle cx="18" cy="18" r="3.5" />
    </>
  ),
  '/vocabulary': <path d="M3 20L9 4h1.5l6 16M5.5 14.5h8.5M20 8v12" />,
};

/**
 * The main links of the bar; on a phone the design puts them at the bottom of the screen.
 * @param {{currentPath: string}} props - "/practice"
 * @returns {JSX.Element} The links.
 */
export function TileLinks({ currentPath }) {
  return (
    <nav className="tile-links" aria-label="Main">
      {MAIN_LINKS.map((link) => (
        <Link key={link.href} href={link.href} aria-current={ariaCurrentOf(link, currentPath)}>
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
            {LINK_ICONS[link.href]}
          </svg>
          <span>{link.shortLabel ?? link.label}</span>
        </Link>
      ))}
    </nav>
  );
}

/**
 * Marks the place the learner is in. A lesson belongs to Lessons: these designs have no lesson list in the menu.
 * @param {{href: string, exact: boolean}} link - One of MAIN_LINKS.
 * @param {string} currentPath - "/day/day-3/cards"
 * @returns {'page'|'true'|undefined} The value of aria-current; "true" inside a lesson.
 */
function ariaCurrentOf(link, currentPath) {
  if (isCurrentLink(link, currentPath)) return 'page';
  return link.href === '/lessons' && daySlugOf(currentPath) ? 'true' : undefined;
}
