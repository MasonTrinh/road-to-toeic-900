'use client';

// The design the server drew the page with, passed down so that the browser never disagrees with it.

import { createContext, useContext } from 'react';
import { PictureStyleProvider } from '@/shared/lib/pictureStyle';
import { CLASSIC, WHITEBOARD } from './designs';

const DesignContext = createContext(CLASSIC);

/**
 * Tells every screen which design the page is drawn in.
 * @param {{design: string, children: React.ReactNode}} props - `design` is an id of DESIGNS.
 * @returns {JSX.Element} The provider.
 */
export function DesignProvider({ design, children }) {
  return (
    <DesignContext.Provider value={design}>
      <PictureStyleProvider isSketch={design === WHITEBOARD}>{children}</PictureStyleProvider>
    </DesignContext.Provider>
  );
}

/**
 * The design the page is drawn in. Only for a screen with a layout of its own; a difference in looks belongs in that
 * design's stylesheet.
 * @returns {string} An id of DESIGNS; "classic" outside the app (kit, dev zone).
 */
export function useDesign() {
  return useContext(DesignContext);
}
