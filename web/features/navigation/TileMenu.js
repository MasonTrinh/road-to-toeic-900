'use client';

// The menu of the designs made of tiles: a bar at the top, with the main links at the bottom of a phone.
// WhiteboardMenu, NeoMenu and PopMenu are this menu with their design's styles.

import Link from 'next/link';
import { useEffect } from 'react';
import { useDesign } from '@/features/appearance/DesignProvider';
import { WHITEBOARD } from '@/features/appearance/designs';
import { loadDesign } from '@/features/appearance/loadDesign';
import { preloadFonts } from '@/features/appearance/preloadFonts';
import { AccountMenu } from '@/features/auth/AccountMenu';
import chickenMark from '@/public/brand/chicken-mark.webp';
import chickHello from '@/public/brand/chick-hello.webp';
import { useDrawnPicture } from '@/shared/lib/pictureStyle';
import { SettingsDialog } from '@/features/settings/SettingsDialog';
import { TileLinks } from './TileLinks';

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
  const logo = useDrawnPicture(design === WHITEBOARD ? chickHello : chickenMark);
  preloadFonts(design);

  // The lesson list is one tap away from every screen.
  useEffect(() => {
    loadDesign(design).catch(() => console.warn('A part of the design was not downloaded ahead.'));
  }, [design]);

  return (
    <header className="tile-bar">
      <Link href="/" className="tile-logo" aria-label="TOEIC 900, home page">
        <img src={logo.src} width="40" height="40" alt="" />
        <span>TOEIC 900</span> {/* // clean-code-ok: product name */}
      </Link>
      <TileLinks currentPath={currentPath} />
      <AccountMenu signInLabel={SIGN_IN_LABEL} />
      <div className="tile-chat-room" aria-hidden="true" />
      <SettingsDialog initialPalette={initialPalette} />
    </header>
  );
}
