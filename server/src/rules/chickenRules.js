// Help chat of the angry chicken: its limits, and how the AI's answer becomes the reply the learner reads.
// The AI never writes an insult or the kind message: those are prewritten in packages/shared/angryChicken.

import { guideForAssistant } from '../../../packages/shared/appGuide/index.js';
import { ABSOLUTELY_BANNED_PATTERNS, SWEAR_PATTERNS } from '../../../packages/shared/angryChicken/bannedWords.js';
import { CHAT_LINES, GENTLE_UNKNOWN_LINE, HEAT, KIND_MESSAGE } from '../../../packages/shared/angryChicken/lines.js';

export const CHAT_QUESTION_MAX_LENGTH = 300;
export const CHAT_HEATS = Object.values(HEAT);

export const CHAT_QUESTIONS_PER_MINUTE = 10;
// Half, rounded down, of the measured free-tier limit of 15 requests a minute per project and model
// (quotaId GenerateRequestsPerMinutePerProjectPerModel-FreeTier, 429 body of 2026-12-24), so word lookup keeps the
// rest. Counted per calendar minute: two full minutes back to back can put 14 calls within 60 seconds.
export const CHAT_SITE_QUESTIONS_PER_MINUTE = 7;
// PROVISIONAL: no measured basis. The free Gemini quota is per project and shared with word lookup; replace with a
// share of the daily request limit once the owner reads it in AI Studio → Rate limits.
export const CHAT_QUESTIONS_PER_DAY = 200;

// The banned list holds words that are also ordinary dictionary words. They are allowed when the AI explains them,
// never right after a word that turns them into an insult ("đồ khuyết tật").
const ENGLISH_DICTIONARY_WORDS = ['down', 'cave']; // any answer: "break down"
const VIETNAMESE_DICTIONARY_WORDS = [
  'khuyết tật',
  'tàn tật',
  'tự kỷ',
  'thần kinh',
  'mồ côi',
  'da đen',
  'da vàng',
  'xấu xí',
  'nhà quê',
  'giết',
  'chém',
]; // vocabulary answers only
// Everyday compounds that only contain a swear word: "weird", "monster", "miserable", "diabetes", "spill".
const ORDINARY_COMPOUNDS = [
  'kỳ quái',
  'kì quái',
  'quái vật',
  'quái dị',
  'khốn khổ',
  'khốn khó',
  'khốn cùng',
  'đái tháo đường',
  'rơi vãi',
];
const SWEAR_WORDS_WITH_A_PLAIN_MEANING = ['con khỉ']; // "monkey"; not in a gentle chat
// "mother" is "mẹ bạn" in an explanation; "mẹ mày" stays an insult.
const NEUTRAL_FAMILY_PHRASES = ['mẹ', 'má', 'bố', 'ba', 'cha', 'ông nội', 'bà nội'].map(
  (relative) => `${relative} bạn`,
);
const NOT_AFTER_AN_INSULT_WORD = '(?<![\\p{L}\\p{N}])(?<!(?:đồ|thằng|con|mặt|bọn|lũ) )';
// Insults typed without accents, which the accented banned list does not see.
const UNACCENTED_INSULTS = /(?<![\p{L}\p{N}])(?:du ma|du me|dit me|me may|bo may|cha may|do mu)(?![\p{L}\p{N}])/iu;

const GUIDE_ENTRY_IDS = new Set(guideForAssistant().map((entry) => entry.id));

const ONE_MINUTE_SECONDS = 60;
const ONE_DAY_SECONDS = 24 * 60 * ONE_MINUTE_SECONDS;
// How much of an ISO-8601 time names its minute ("2026-12-24T08:00") and its day ("2026-12-24").
const ISO_MINUTE_LENGTH = 16;
const ISO_DAY_LENGTH = 10;

/**
 * The counter of one learner's questions in the current minute. All chat keys start with `chat:`, apart from the
 * `content:` cache keys (word lookup keeps its counts in memory, not in Redis).
 * @param {string} learnerId - the signed-in learner
 * @param {string} now - ISO-8601 time
 * @returns {{ key: string, ttlSeconds: number }} the Redis key and its lifetime
 */
export function learnerMinuteCounter(learnerId, now) {
  return { key: `chat:minute:${learnerId}:${now.slice(0, ISO_MINUTE_LENGTH)}`, ttlSeconds: ONE_MINUTE_SECONDS };
}

/**
 * The counter of the whole site's questions in the current minute.
 * @param {string} now - ISO-8601 time
 * @returns {{ key: string, ttlSeconds: number }} the Redis key and its lifetime
 */
export function siteMinuteCounter(now) {
  return { key: `chat:site-minute:${now.slice(0, ISO_MINUTE_LENGTH)}`, ttlSeconds: ONE_MINUTE_SECONDS };
}

/**
 * The counter of the whole site's questions in the current UTC day.
 * @param {string} now - ISO-8601 time
 * @returns {{ key: string, ttlSeconds: number }} the Redis key and its lifetime
 */
export function siteDayCounter(now) {
  return { key: `chat:day:${now.slice(0, ISO_DAY_LENGTH)}`, ttlSeconds: ONE_DAY_SECONDS };
}

/**
 * The reply to a message that sounds like real distress: the prewritten message, at every heat.
 * @returns {ChatReply}
 */
export function distressReply() {
  return { kind: 'distress', opener: '', answer: KIND_MESSAGE, isGentle: true };
}

/**
 * The AI's answer as the reply the learner reads. A site answer must name a real guide entry; a banned word, an
 * empty answer or anything off topic becomes the "unknown" line. Only a real answer gets an opener.
 * @param {{ kind: string, guideIds: string[], answer: string }} aiAnswer - what the AI returned
 * @param {object} asked
 * @param {number} asked.heat - a HEAT value
 * @param {boolean} asked.isGentle - true after a distress message earlier in the chat
 * @returns {ChatReply}
 * @typedef {{ kind: 'answer'|'unknown'|'refusal'|'distress', opener: string, answer: string, isGentle: boolean }} ChatReply
 */
export function chatReplyFor(aiAnswer, { heat, isGentle }) {
  if (aiAnswer.kind === 'distress') return distressReply();
  if (aiAnswer.kind === 'refusal') return prewrittenReply('refusal', CHAT_LINES.refusal[heat], isGentle);
  const answer = aiAnswer.answer.trim();
  if (!isUsableAnswer(aiAnswer, answer, { heat, isGentle }))
    return prewrittenReply('unknown', CHAT_LINES.unknown[heat], isGentle);
  return { kind: 'answer', opener: isGentle ? '' : pickOne(CHAT_LINES.opener[heat]), answer, isGentle };
}

/**
 * May the AI's answer be shown: on topic, backed by the guide when it is about the site, free of banned words, and
 * free of swear words where our own lines would have none.
 * @param {{ kind: string, guideIds: string[] }} aiAnswer - its kind and the guide entries it used
 * @param {string} answer - the trimmed answer text
 * @param {{ heat: number, isGentle: boolean }} asked - the level and whether the chat turned gentle
 * @returns {boolean}
 */
function isUsableAnswer({ kind, guideIds }, answer, { heat, isGentle }) {
  if (!answer || hasBannedWord(answer, kind)) return false;
  if ((heat === HEAT.GRUMPY || isGentle) && hasSwearWord(answer, kind, isGentle)) return false;
  if (kind === 'vocabulary') return true;
  return kind === 'site' && guideIds.some((guideId) => GUIDE_ENTRY_IDS.has(guideId));
}

/**
 * Does the answer contain an absolutely banned word or insult (dictionary words being explained are not counted).
 * @param {string} answer - the AI's answer
 * @param {string} kind - "site" or "vocabulary"
 * @returns {boolean}
 */
function hasBannedWord(answer, kind) {
  const allowedWords =
    kind === 'vocabulary' ? [...ENGLISH_DICTIONARY_WORDS, ...VIETNAMESE_DICTIONARY_WORDS] : ENGLISH_DICTIONARY_WORDS;
  const familyPhrases = kind === 'vocabulary' ? NEUTRAL_FAMILY_PHRASES : [];
  const checkedText = withoutPhrases(withoutDictionaryWords(answer, allowedWords), familyPhrases);
  return (
    UNACCENTED_INSULTS.test(checkedText) || ABSOLUTELY_BANNED_PATTERNS.some((pattern) => pattern.test(checkedText))
  );
}

/**
 * Does the answer swear (ordinary compounds are not counted).
 * @param {string} answer - the AI's answer
 * @param {string} kind - "site" or "vocabulary"
 * @param {boolean} isGentle - a gentle chat allows no swear word, whatever it means
 * @returns {boolean}
 */
function hasSwearWord(answer, kind, isGentle) {
  const plainWords = kind === 'vocabulary' && !isGentle ? SWEAR_WORDS_WITH_A_PLAIN_MEANING : [];
  const checkedText = withoutPhrases(answer.normalize('NFC'), [...ORDINARY_COMPOUNDS, ...plainWords]);
  return SWEAR_PATTERNS.some((pattern) => pattern.test(checkedText));
}

/**
 * The text in composed form, without the dictionary words that no insult word stands before.
 * @param {string} answer - the AI's answer
 * @param {string[]} dictionaryWords - words to leave out of the check
 * @returns {string} the text to check
 */
function withoutDictionaryWords(answer, dictionaryWords) {
  return withoutPhrases(answer.normalize('NFC'), dictionaryWords, NOT_AFTER_AN_INSULT_WORD);
}

/**
 * A text with these whole phrases blanked, so a check does not see them.
 * @param {string} text - composed (NFC) text
 * @param {string[]} phrases - phrases to blank; may be empty
 * @param {string} [before] - regular expression source that must hold where a phrase starts
 * @returns {string}
 */
function withoutPhrases(text, phrases, before = '(?<![\\p{L}\\p{N}])') {
  if (!phrases.length) return text;
  return text.replace(new RegExp(`${before}(?:${phrases.join('|')})(?![\\p{L}\\p{N}])`, 'giu'), ' ');
}

/**
 * A reply made of a prewritten line; a gentle chat gets the gentle line instead.
 * @param {'unknown'|'refusal'} kind - which reply it is
 * @param {string[]} lines - the lines of the asked heat
 * @param {boolean} isGentle - no insult when true
 * @returns {ChatReply}
 */
function prewrittenReply(kind, lines, isGentle) {
  return { kind, opener: '', answer: isGentle ? GENTLE_UNKNOWN_LINE : pickOne(lines), isGentle };
}

/**
 * One of the lines, at random.
 * @param {string[]} lines - at least one line
 * @returns {string}
 */
function pickOne(lines) {
  return lines[Math.floor(Math.random() * lines.length)];
}
