// Help chat of the angry chicken: its limits, and how the AI's answer becomes the reply the learner reads.
// The AI never writes an insult or the kind message: those are prewritten in packages/shared/angryChicken. No reply
// is a dead end: it answers, asks back, names a step or offers questions the site guide can answer.

import { APP_GUIDE } from '../../../packages/shared/appGuide/index.js';
import { ABSOLUTELY_BANNED_PATTERNS, SWEAR_PATTERNS } from '../../../packages/shared/angryChicken/bannedWords.js';
import {
  CHAT_LINES,
  CONTACT_SENTENCES,
  EXAM_ADMIN_SENTENCE,
  FALLBACK_CLARIFYING_QUESTION,
  GENTLE_LINES,
  HEAT,
  KIND_MESSAGE,
} from '../../../packages/shared/angryChicken/lines.js';
import { OWNER_CONTACT_EMAIL } from '../../../packages/shared/contact.js';
import { TOEIC_FACTS } from '../../../packages/shared/toeicFacts.js';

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
]; // language answers only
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

const CHAT_QUESTION_OF_GUIDE_ENTRY = new Map(APP_GUIDE.map((entry) => [entry.id, entry.chatQuestionVi]));
const TOEIC_FACT_IDS = new Set(TOEIC_FACTS.map((fact) => fact.id));
// Offered when nothing closer is known.
const STARTER_SUGGESTIONS = [
  CHAT_QUESTION_OF_GUIDE_ENTRY.get('lessons'),
  CHAT_QUESTION_OF_GUIDE_ENTRY.get('practice-by-part'),
  '"reluctant" nghĩa là gì?',
];
const SUGGESTIONS_MAX = 3;
// The AI kinds whose reply is one of our own lines, whatever the AI wrote.
const PREWRITTEN_KINDS = ['question_help', 'problem', 'complaint', 'offtopic', 'unknown', 'refusal'];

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
  return { kind: 'distress', opener: '', answer: KIND_MESSAGE, isGentle: true, suggestions: [] };
}

/**
 * The AI's answer as the reply the learner reads. A site or study answer must name a real guide entry and a TOEIC
 * answer a real fact; a banned word or an empty answer becomes the "unknown" line. Only a real answer and a question
 * back have an opener.
 * @param {AiAnswer} aiAnswer - what the AI returned
 * @param {Asked} asked - the level, the gentle flag and the contact address
 * @returns {ChatReply}
 * @typedef {{ kind: string, guideIds: string[], factIds: string[], nearestGuideIds: string[], answer: string }} AiAnswer
 * @typedef {{ heat: number, isGentle: boolean, contactEmail?: string }} Asked
 * @typedef {{ kind: string, opener: string, answer: string, isGentle: boolean, suggestions: string[] }} ChatReply
 *   `kind` is answer, unclear, question_help, problem, complaint, offtopic, unknown, refusal, distress, or one of the
 *   code-side greeting, thanks, ability, gibberish
 */
export function chatReplyFor(aiAnswer, asked) {
  if (aiAnswer.kind === 'distress') return distressReply();
  if (aiAnswer.kind === 'unclear') return unclearReply(aiAnswer, asked);
  if (aiAnswer.kind === 'exam_admin') return examAdminReply(aiAnswer, asked);
  if (PREWRITTEN_KINDS.includes(aiAnswer.kind))
    return prewrittenReply(aiAnswer.kind, asked, suggestionsFor(aiAnswer.kind, aiAnswer.nearestGuideIds));
  const answer = aiAnswer.answer.trim();
  if (!isUsableAnswer(aiAnswer, answer, asked))
    return prewrittenReply('unknown', asked, suggestionsFor('unknown', aiAnswer.nearestGuideIds));
  const opener = asked.isGentle ? '' : pickOne(CHAT_LINES.opener[asked.heat]);
  return { kind: 'answer', opener, answer, isGentle: asked.isGentle, suggestions: [] };
}

/**
 * The reply to a message the code recognised, without the AI (rules/chatCodeReplyRules.js).
 * @param {'greeting'|'thanks'|'ability'|'gibberish'} kind - what was recognised
 * @param {Asked} asked - the level and the gentle flag
 * @returns {ChatReply}
 */
export function codeReplyFor(kind, asked) {
  return prewrittenReply(kind, asked, kind === 'thanks' ? [] : STARTER_SUGGESTIONS);
}

/**
 * A rude line and one question back: the AI's when it can be shown, else the fixed one.
 * @param {AiAnswer} aiAnswer - its `answer` is the question
 * @param {Asked} asked - the level and the gentle flag
 * @returns {ChatReply}
 */
function unclearReply({ answer }, asked) {
  const aiQuestion = answer.trim();
  const question = aiQuestion && isCleanText(aiQuestion, 'unclear', asked) ? aiQuestion : FALLBACK_CLARIFYING_QUESTION;
  return {
    kind: 'unclear',
    opener: prewrittenLine('unclear', asked),
    answer: question,
    isGentle: asked.isGentle,
    suggestions: [],
  };
}

/**
 * The "unknown" reply to a fee, a test date and the like, with where to look.
 * @param {AiAnswer} aiAnswer - its nearest guide entries
 * @param {Asked} asked - the level and the gentle flag
 * @returns {ChatReply}
 */
function examAdminReply({ nearestGuideIds }, asked) {
  const reply = prewrittenReply('unknown', asked, suggestionsFor('unknown', nearestGuideIds));
  return { ...reply, answer: `${reply.answer} ${EXAM_ADMIN_SENTENCE}` };
}

/**
 * The buttons under a prewritten AI reply. Never the AI's text: only the guide's own questions.
 * @param {string} kind - the reply kind
 * @param {string[]} nearestGuideIds - guide entries the AI found closest
 * @returns {string[]} at most SUGGESTIONS_MAX; none for a reply that already names its next step
 */
function suggestionsFor(kind, nearestGuideIds) {
  if (kind === 'offtopic' || kind === 'refusal') return STARTER_SUGGESTIONS;
  if (kind !== 'unknown') return [];
  const questions = nearestGuideIds.map((guideId) => CHAT_QUESTION_OF_GUIDE_ENTRY.get(guideId)).filter(Boolean);
  return questions.length ? [...new Set(questions)].slice(0, SUGGESTIONS_MAX) : STARTER_SUGGESTIONS;
}

/**
 * A reply made of a prewritten line.
 * @param {string} kind - a key of CHAT_LINES
 * @param {Asked} asked - the level, the gentle flag and the contact address
 * @param {string[]} suggestions - the buttons under it
 * @returns {ChatReply}
 */
function prewrittenReply(kind, asked, suggestions) {
  return { kind, opener: '', answer: prewrittenLine(kind, asked), isGentle: asked.isGentle, suggestions };
}

/**
 * The line of a kind: at the asked heat, or the gentle one; with the contact sentence when the kind has one and there
 * is an address.
 * @param {string} kind - a key of CHAT_LINES
 * @param {Asked} asked - `contactEmail` is OWNER_CONTACT_EMAIL unless a test passes its own
 * @returns {string}
 */
function prewrittenLine(kind, { heat, isGentle, contactEmail = OWNER_CONTACT_EMAIL }) {
  const line = isGentle ? GENTLE_LINES[kind] : pickOne(CHAT_LINES[kind][heat]);
  const contactSentence = CONTACT_SENTENCES[kind]?.[isGentle ? 'gentle' : heat];
  if (!contactEmail || !contactSentence) return line;
  return `${line} ${contactSentence.replace('{email}', contactEmail)}`;
}

/**
 * May the AI's answer be shown: clean, and backed by the guide or a fact where the kind needs it.
 * @param {AiAnswer} aiAnswer - its kind and the ids it used
 * @param {string} answer - the trimmed answer text
 * @param {Asked} asked - the level and whether the chat turned gentle
 * @returns {boolean}
 */
function isUsableAnswer({ kind, guideIds, factIds }, answer, asked) {
  if (!answer || !isCleanText(answer, kind, asked)) return false;
  if (kind === 'language') return true;
  if (kind === 'toeic') return factIds.some((factId) => TOEIC_FACT_IDS.has(factId));
  return (kind === 'site' || kind === 'study') && guideIds.some((guideId) => CHAT_QUESTION_OF_GUIDE_ENTRY.has(guideId));
}

/**
 * Is the AI's text free of banned words, and of swear words where our own lines would have none.
 * @param {string} text - the AI's words
 * @param {string} kind - the AI's kind
 * @param {Asked} asked - the level and whether the chat turned gentle
 * @returns {boolean}
 */
function isCleanText(text, kind, { heat, isGentle }) {
  if (hasBannedWord(text, kind)) return false;
  return !((heat === HEAT.GRUMPY || isGentle) && hasSwearWord(text, kind, isGentle));
}

/**
 * Does the answer contain an absolutely banned word or insult (dictionary words being explained are not counted).
 * @param {string} answer - the AI's answer
 * @param {string} kind - the AI's kind, e.g. "language"
 * @returns {boolean}
 */
function hasBannedWord(answer, kind) {
  const allowedWords =
    kind === 'language' ? [...ENGLISH_DICTIONARY_WORDS, ...VIETNAMESE_DICTIONARY_WORDS] : ENGLISH_DICTIONARY_WORDS;
  const familyPhrases = kind === 'language' ? NEUTRAL_FAMILY_PHRASES : [];
  const checkedText = withoutPhrases(withoutDictionaryWords(answer, allowedWords), familyPhrases);
  return (
    UNACCENTED_INSULTS.test(checkedText) || ABSOLUTELY_BANNED_PATTERNS.some((pattern) => pattern.test(checkedText))
  );
}

/**
 * Does the answer swear (ordinary compounds are not counted).
 * @param {string} answer - the AI's answer
 * @param {string} kind - the AI's kind, e.g. "language"
 * @param {boolean} isGentle - a gentle chat allows no swear word, whatever it means
 * @returns {boolean}
 */
function hasSwearWord(answer, kind, isGentle) {
  const plainWords = kind === 'language' && !isGentle ? SWEAR_WORDS_WITH_A_PLAIN_MEANING : [];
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
 * One of the lines, at random.
 * @param {string[]} lines - at least one line
 * @returns {string}
 */
function pickOne(lines) {
  return lines[Math.floor(Math.random() * lines.length)];
}
