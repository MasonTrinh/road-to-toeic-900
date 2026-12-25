'use client';

// The Whiteboard design has its own drawing of every chicken picture. A component asks here which one to show.

import { createContext, useContext } from 'react';
import { sketchOf } from '@/shared/lib/sketchPictures';

const SketchContext = createContext(false);

/**
 * Tells the pictures inside whether to be the marker sketches.
 * @param {{isSketch: boolean, children: React.ReactNode}} props - `isSketch` in the Whiteboard design.
 * @returns {JSX.Element} The provider.
 */
export function PictureStyleProvider({ isSketch, children }) {
  return <SketchContext.Provider value={isSketch}>{children}</SketchContext.Provider>;
}

/**
 * The picture to show in the current design.
 * @param {{src: string, width: number, height: number}} picture - An imported picture of the chicken.
 * @returns {{src: string, width: number, height: number, blurDataURL?: string}} Its sketch, or the picture itself.
 */
export function useDrawnPicture(picture) {
  return useContext(SketchContext) ? sketchOf(picture) : picture;
}
