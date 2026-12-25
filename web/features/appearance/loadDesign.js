import { NEO, POP, WHITEBOARD, designOf } from './designs';

const MENU_FILES = {
  [WHITEBOARD]: () => import('@/features/navigation/WhiteboardMenu'),
  [NEO]: () => import('@/features/navigation/NeoMenu'),
  [POP]: () => import('@/features/navigation/PopMenu'),
};

/** The lesson list and the page of a lesson. */
const LESSON_FILES = {
  board: () => [
    import('@/features/lesson/components/BoardLessonList'),
    import('@/features/lesson/components/BoardDayOverview'),
  ],
  tiles: () => [
    import('@/features/lesson/components/TileLessonList'),
    import('@/features/lesson/components/TileDayOverview'),
  ],
};

/**
 * Downloads what only this design has, styles and fonts included, so that switching to it shows the finished page
 * at once.
 * @param {string} id - An id of DESIGNS; nothing to do for the classic one.
 * @returns {Promise<void>} When it is ready. Rejects without a connection.
 */
export async function loadDesign(id) {
  if (!MENU_FILES[id]) return;
  await Promise.all([MENU_FILES[id](), ...LESSON_FILES[id === WHITEBOARD ? 'board' : 'tiles']()]);
  // Words in the fallback font are no reason to stop the switch.
  await Promise.all(designOf(id).fonts.map(({ family }) => document.fonts.load(`16px '${family}'`))).catch(() =>
    console.warn('A font of the design did not load.'),
  );
}
