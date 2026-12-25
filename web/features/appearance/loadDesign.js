import { NEO, POP, designOf } from './designs';

const MENU_FILES = {
  [NEO]: () => import('@/features/navigation/NeoMenu'),
  [POP]: () => import('@/features/navigation/PopMenu'),
};

/**
 * Downloads what only this design has, styles and heading font included, so that switching to it shows the finished page
 * at once.
 * @param {string} id - An id of DESIGNS; nothing to do for the classic one.
 * @returns {Promise<void>} When it is ready. Rejects without a connection.
 */
export async function loadDesign(id) {
  if (!MENU_FILES[id]) return;
  await Promise.all([
    MENU_FILES[id](),
    import('@/features/lesson/components/TileLessonList'),
    import('@/features/lesson/components/TileDayOverview'),
  ]);
  // A heading in the fallback font is no reason to stop the switch.
  await document.fonts
    .load(`16px '${designOf(id).font.family}'`)
    .catch(() => console.warn('The heading font did not load.'));
}
