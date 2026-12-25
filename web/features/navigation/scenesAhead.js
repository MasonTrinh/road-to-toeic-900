// Which chicken pictures to download before their screen asks for them.

const LESSON_CARDS = ['theory', 'cards', 'game', 'letter', 'listening', 'lookup'];
const GAMES = ['game-spell', 'game-match', 'game-meaning', 'game-blocks', 'game-blast', 'game-sprint'];
const HEADERS_OF_THE_MENU = ['exam', 'smirk', 'empty'];
/** Browsers name these when even one more picture would be in the way of the lesson. */
const TOO_SLOW = ['slow-2g', '2g'];

/**
 * The pictures a screen shows once its data arrived, and those of the screens one tap away.
 * `here` downloads next to that data, so it is only for two small ones: the six of a lesson made its words 0.4 s later on
 * a slow phone.
 * @param {string} pathname - "/day/day-3"
 * @returns {{here: string[], next: string[]}} Poses of ChickScene.
 */
export function scenesAhead(pathname) {
  const [section, slug, activity] = pathname.split('/').filter(Boolean);
  if (!section) return { here: [], next: ['climb', 'push', 'trophy'] };
  if (section === 'lessons') return { here: ['push', 'trophy'], next: [...LESSON_CARDS, ...HEADERS_OF_THE_MENU] };
  if (section !== 'day' || !slug) return { here: [], next: LESSON_CARDS };
  return { here: [], next: activity ? [] : [...GAMES, 'photo', 'quiz'] };
}

/**
 * Whether pictures nobody has asked for yet may use this connection.
 * @param {{saveData?: boolean, effectiveType?: string}} [connection] - navigator.connection; Safari and Firefox have none.
 * @returns {boolean} False with data saver on or on a very slow network.
 */
export function mayDownloadAhead({ saveData, effectiveType } = {}) {
  return !saveData && !TOO_SLOW.includes(effectiveType);
}
