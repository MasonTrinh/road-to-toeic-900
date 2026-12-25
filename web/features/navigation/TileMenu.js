'use client';

// The menu of the designs made of tiles: a bar at the top, with the main links at the bottom of a phone.
// NeoMenu and PopMenu are this menu with their design's styles.

import Link from 'next/link';
import { useEffect } from 'react';
import { preload } from 'react-dom';
import { useDesign } from '@/features/appearance/DesignProvider';
import { designOf } from '@/features/appearance/designs';
import { loadDesign } from '@/features/appearance/loadDesign';
import { AccountMenu } from '@/features/auth/AccountMenu';
import { mascotMarkOf } from '@/features/event/mascotMark';
import { SettingsDialog } from '@/features/settings/SettingsDialog';
import { daySlugOf } from './currentRoute';
import { MAIN_LINKS, isCurrentLink } from './mainLinks';

/** Drawn for these designs: square, thick lines. One per main link. */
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

/** Only "Sign in" on a phone. */
const SIGN_IN_LABEL = (
  <span>
    Sign in<span className="account-provider"> with Google</span>
  </span>
);

/**
 * The bar: logo, main links, account, room for the chat button (help-chat-fab, placed there by the design's styles), settings.
 * @param {{currentPath: string, initialPalette: string}} props - Current path and the saved palette.
 * @returns {JSX.Element} The bar.
 */
export function TileMenu({ currentPath, initialPalette }) {
  const design = useDesign();
  preload(designOf(design).font.file, { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });

  // The lesson list is one tap away from every screen.
  useEffect(() => {
    loadDesign(design).catch(() => console.warn('A part of the design was not downloaded ahead.'));
  }, [design]);

  return (
    <header className="tile-bar">
      <Link href="/" className="tile-logo" aria-label="TOEIC 900, home page">
        <img src={mascotMarkOf(null)} width="40" height="40" alt="" />
        <span>TOEIC 900</span> {/* // clean-code-ok: product name */}
      </Link>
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
      <AccountMenu signInLabel={SIGN_IN_LABEL} />
      <div className="tile-chat-room" aria-hidden="true" />
      <SettingsDialog initialPalette={initialPalette} />
    </header>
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
