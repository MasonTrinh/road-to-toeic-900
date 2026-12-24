// What the angry chicken does, as pure rules: which situation an answer is, which line is drawn for it and what of it
// shows. Used by web/features/chicken and checked by scripts/test-angry-chicken.mjs.
import { SPOKEN_LINES } from './lines.js';

/** The setting that hides the chicken. The other values are HEAT of lines.js, the keys of SPOKEN_LINES. */
export const CHICKEN_OFF = 0;

/** Silent until the learner turns "Chicken voice" on in Settings. The owner's choice for the time being. */
export const IS_CHICKEN_VOICE_ON_BY_DEFAULT = false;

/** This wrong answer in a row, and only this one, gets a study tip instead of an insult. PROVISIONAL: the owner's pick. */
export const WRONG_STREAK_FOR_ADVICE = 3; // clean-code-ok: this line names the number

/** Situation -> the groups of lines.js it draws from. */
export const LINE_GROUPS = {
  wrong: ['wrongAny'],
  wrongReading: ['wrongAny', 'wrongReading', 'wrongTrending'],
  wrongReadingAgain: ['wrongAny', 'wrongReading', 'wrongTrending', 'wrongAgain'],
  wrongListening: ['wrongAny', 'wrongListening', 'wrongTrending'],
  wrongListeningAgain: ['wrongAny', 'wrongListening', 'wrongTrending', 'wrongAgain'],
  right: ['right'],
  wrongWord: ['wrongAny', 'wrongTrending'], // a word game has no question to speak of
  wrongWordAgain: ['wrongAny', 'wrongTrending', 'wrongAgain'],
  streakReading: ['streakReading'],
  streakListening: ['streakListening'],
  dictation: ['dictation'],
  setDone: ['setDone'],
  examWithMistakes: ['examWithMistakes'],
  examPerfect: ['examPerfect'],
};

/** Faces of the situations that are not a plain wrong answer (those are angry). */
const CALM_MOODS = {
  right: 'smug',
  setDone: 'smug',
  examPerfect: 'smug',
  streakReading: 'grumpy',
  streakListening: 'grumpy',
  examWithMistakes: 'grumpy',
};

/**
 * What an answer means to the chicken.
 * @param {{isCorrect: boolean, wrongStreak: number, hadWrongAnswer?: boolean, isListening?: boolean, isSetFinished?: boolean}} answer -
 *   `wrongStreak` counts the wrong answers in a row before this one; `hadWrongAnswer`: this question was answered wrong
 *   before; `isSetFinished`: every question of the set is now answered right.
 * @returns {{situation: ?string, wrongStreak: number}} The situation (a key of LINE_GROUPS, null to say nothing) and
 *   the streak after this answer.
 */
export function situationAfterAnswer({ isCorrect, wrongStreak, hadWrongAnswer, isListening, isSetFinished }) {
  if (isCorrect) {
    const praise = hadWrongAnswer ? 'right' : null;
    return { situation: isSetFinished ? 'setDone' : praise, wrongStreak: 0 };
  }
  const streak = wrongStreak + 1;
  const kind = isListening ? 'Listening' : 'Reading';
  if (streak === WRONG_STREAK_FOR_ADVICE) return { situation: 'streak' + kind, wrongStreak: streak };
  return { situation: 'wrong' + kind + (streak > 1 ? 'Again' : ''), wrongStreak: streak };
}

/**
 * What an answer in an untimed word game means to the chicken: no study tip and no praise, those speak of questions.
 * @param {{isCorrect: boolean, wrongStreak: number}} answer - `wrongStreak` counts the wrong answers in a row before
 *   this one.
 * @returns {{situation: ?string, wrongStreak: number}} As situationAfterAnswer.
 */
export function gameSituationAfterAnswer({ isCorrect, wrongStreak }) {
  if (isCorrect) return { situation: null, wrongStreak: 0 };
  const streak = wrongStreak + 1;
  return { situation: 'wrongWord' + (streak > 1 ? 'Again' : ''), wrongStreak: streak };
}

/**
 * What a submitted exam means to the chicken.
 * @param {{picked: ?string, answer: ?string}[]} answers - Every question of the attempt, e.g. {picked: 'B', answer: 'B'}.
 * @returns {'examPerfect'|'examWithMistakes'} A blank counts as a mistake.
 */
export function examSituation(answers) {
  const isPerfect = answers.every(({ picked, answer }) => Boolean(picked) && picked === answer);
  return isPerfect ? 'examPerfect' : 'examWithMistakes';
}

/**
 * What one dictation check means to the chicken.
 * @param {{status: 'empty'|'wrong'|'correct', hadWrongAnswer: boolean}} check - The grade of the typed text, and
 *   whether this sentence was wrong at an earlier check.
 * @returns {?('dictation'|'right')} null to say nothing.
 */
export function dictationSituation({ status, hadWrongAnswer }) {
  if (status === 'wrong') return 'dictation';
  return status === 'correct' && hadWrongAnswer ? 'right' : null;
}

/**
 * What the next answers in a lesson could make the chicken say, so those lines can be made ready.
 * @param {{wrongStreak: number, isListening: boolean, isNearEnd: boolean}} screen - `wrongStreak` as in
 *   situationAfterAnswer; `isNearEnd`: the set can be finished from the questions on screen.
 * @returns {string[]} Situations: the next two wrong answers (a quick double), praise and, near the end, the set result.
 */
export function upcomingSituations({ wrongStreak, isListening, isNearEnd }) {
  const first = situationAfterAnswer({ isCorrect: false, wrongStreak, isListening });
  const second = situationAfterAnswer({ isCorrect: false, wrongStreak: first.wrongStreak, isListening });
  return [first.situation, second.situation, 'right', ...(isNearEnd ? ['setDone'] : [])];
}

/**
 * As upcomingSituations, for an untimed word game.
 * @param {{wrongStreak: number, isNearEnd: boolean}} screen - `isNearEnd`: the game can end after this answer.
 * @returns {string[]} Situations, each once.
 */
export function upcomingGameSituations({ wrongStreak, isNearEnd }) {
  const first = gameSituationAfterAnswer({ isCorrect: false, wrongStreak });
  const second = gameSituationAfterAnswer({ isCorrect: false, wrongStreak: first.wrongStreak });
  return [...new Set([first.situation, second.situation, ...(isNearEnd ? ['setDone'] : [])])];
}

/**
 * Draws lines before they are needed: the line of a situation is held until it is said, so preparing wastes none and
 * the bubble shows the line whose recording was fetched.
 * @param {(situation: string, heat: number, heldIds?: string[], saidId?: ?string) => ?{id: string, text: string}}
 *   chooseLine - from createLineChooser
 * @returns {{peek: Function, take: Function}} `peek` gives the held line of (situation, heat), `take` says it.
 */
export function createLineStore(chooseLine) {
  const held = new Map();
  let lastSaidId = null;

  /**
   * The line that will be said next for a situation.
   * @param {string} situation - a key of the line groups
   * @param {number} heat - 0 to 3
   * @returns {?{id: string, text: string}} null when heat is Off
   */
  function peek(situation, heat) {
    const key = `${situation}:${heat}`;
    if (!held.has(key)) {
      const heldIds = [...held.values()].map((line) => line?.id);
      held.set(key, chooseLine(situation, heat, heldIds, lastSaidId));
    }
    return held.get(key);
  }

  /**
   * Says a line: the held one, or a new draw.
   * @param {string} situation - a key of the line groups
   * @param {number} heat - 0 to 3
   * @returns {?{id: string, text: string}} null when heat is Off
   */
  function take(situation, heat) {
    const line = peek(situation, heat);
    held.delete(`${situation}:${heat}`);
    lastSaidId = line?.id ?? lastSaidId;
    return line;
  }

  return { peek, take };
}

/**
 * A line drawer that behaves like a shuffled bag: a line comes back only when every line that fits the situation was
 * used. One memory serves all situations, because their pools overlap.
 * @param {() => number} [random] - 0 <= n < 1, like Math.random.
 * @returns {(situation: string, heat: number, heldIds?: string[], saidId?: ?string) => ?{id: string, text: string}}
 *   Draws a line; null when heat is Off. `heldIds` are drawn but not yet said; `saidId` is the line said last.
 */
export function createLineChooser(random = Math.random) {
  const usedIds = new Set();
  const lastIdByHeat = {}; // a new round must not start with the line that ended the last one

  return function chooseLine(situation, heat, heldIds = [], saidId = null) {
    if (heat === CHICKEN_OFF) return null;
    // A group removed from lines.js (trends die) counts as empty.
    const pool = LINE_GROUPS[situation].flatMap((group) => Object.entries(SPOKEN_LINES[group]?.[heat] ?? {}));
    let unused = pool.filter(([id]) => !usedIds.has(id));
    let keptBack = [];
    if (!unused.length) {
      // A held line is still to be said, so it stays used. The line said last only waits for the next pick.
      pool.filter(([id]) => !heldIds.includes(id)).forEach(([id]) => usedIds.delete(id));
      unused = pool.filter(([id]) => !usedIds.has(id));
      if (!unused.length) unused = pool; // every line of the pool is held
      keptBack = [saidId, lastIdByHeat[heat]];
    }
    const others = unused.filter(([id]) => !keptBack.includes(id));
    if (others.length) unused = others; // a pool of one line has nothing else to say
    const [id, text] = unused[Math.floor(random() * unused.length)];
    usedIds.add(id);
    lastIdByHeat[heat] = id;
    return { id, text };
  };
}

/**
 * The face and the words to show. While listening audio plays the chicken only glares.
 * @param {{situation: string, line: {text: string}, isAudioPlaying: boolean}} reaction - The drawn line and the audio state.
 * @returns {{mood: 'angry'|'grumpy'|'smug', text: ?string}} `text` is null while audio plays.
 */
export function chickenAppearance({ situation, line, isAudioPlaying }) {
  if (isAudioPlaying) return { mood: 'grumpy', text: null };
  return { mood: CALM_MOODS[situation] || 'angry', text: line.text };
}
