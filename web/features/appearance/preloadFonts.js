import { preload } from 'react-dom';
import { designOf } from './designs';

/**
 * Asks for the fonts of the first screen together with the page. Call it while drawing.
 * @param {string} design - An id of DESIGNS other than the classic one.
 * @returns {void}
 */
export function preloadFonts(design) {
  for (const { file } of designOf(design).fonts)
    preload(file, { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });
}
