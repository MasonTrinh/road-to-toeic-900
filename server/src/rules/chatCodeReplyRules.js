// Which messages the help chat answers itself, without the AI: a greeting, thanks, "what can you do" and keys mashed.
// Only the WHOLE message counts: "hello, how do I pause a test?" is a question for the AI.

const GREETINGS = ['hello', 'hi', 'hey', 'alo', 'chào', 'xin chào', 'gà ơi', 'bạn ơi'];
const THANKS = [
  'cảm ơn',
  'cám ơn',
  'thank',
  'thanks',
  'thank you',
  'tks',
  'thx',
  'ok thanks',
  'ok cảm ơn',
  'oke cảm ơn',
];
const ABILITY_QUESTIONS = [
  'help',
  'help me',
  'what can you do',
  'giúp',
  'giúp với',
  'giúp tao với',
  'giúp mình với',
  'mày làm được gì',
  'mày giúp được gì',
  'bạn làm được gì',
  'bạn giúp được gì',
  'gà làm được gì',
  'con gà làm được gì',
  'làm được gì',
];
// Words that may follow any of the phrases above without changing what it asks.
// No entry may be a combination of other entries, nor the same as another once compared (accents and case are dropped):
// isOneOf would try both ways at every word, exponential on a long repeat.
const TRAILING_WORDS = [
  'nha',
  'nhé',
  'ạ',
  'ơi',
  'gà',
  'con gà',
  'bạn',
  'mày',
  'nhiều',
  'so much',
  'có ai không',
  'có ai ko',
  'có ai ở đây không',
  'vậy',
  'thế',
];
const KEYBOARD_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const SHORTEST_KEY_RUN = 4; // shorter runs are ordinary words and abbreviations ("asd", "wer")

const GREETING_KEYS = new Set(GREETINGS.map(comparableText));
const THANKS_KEYS = new Set(THANKS.map(comparableText));
const ABILITY_KEYS = new Set(ABILITY_QUESTIONS.map(comparableText));
const TRAILING_KEYS = TRAILING_WORDS.map(comparableText);

/**
 * Which prewritten reply the whole message calls for.
 * @param {string} message - what the learner typed, trimmed, e.g. "Hello!!"
 * @returns {'greeting'|'thanks'|'ability'|'gibberish'|null} null when the AI must read it
 */
export function codeReplyKindOf(message) {
  if (isGibberish(message)) return 'gibberish';
  const phrase = comparableText(message);
  if (isOneOf(phrase, GREETING_KEYS)) return 'greeting';
  if (isOneOf(phrase, THANKS_KEYS)) return 'thanks';
  if (isOneOf(phrase, ABILITY_KEYS)) return 'ability';
  return null;
}

/**
 * Is there nothing to read: no letter or digit, or one word that is a run of neighbouring keys.
 * @param {string} message - what the learner typed, trimmed
 * @returns {boolean}
 */
function isGibberish(message) {
  if (!/[\p{L}\p{N}]/u.test(message)) return true;
  const word = message.toLowerCase();
  return word.length >= SHORTEST_KEY_RUN && KEYBOARD_ROWS.some((row) => row.includes(word));
}

/**
 * Is the message one of the phrases, alone or followed by words that change nothing.
 * @param {string} phrase - a comparableText
 * @param {Set<string>} phrases - the comparableTexts of one kind
 * @returns {boolean}
 */
function isOneOf(phrase, phrases) {
  if (phrases.has(phrase)) return true;
  return TRAILING_KEYS.some(
    (word) => phrase.endsWith(` ${word}`) && isOneOf(phrase.slice(0, -word.length - 1), phrases),
  );
}

/**
 * A text as it is compared: no case, accents, punctuation or drawn-out letters ("Chàooo!!" → "chao").
 * @param {string} text - any text
 * @returns {string} single-spaced words; '' when it has no letter or digit
 */
function comparableText(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replaceAll('đ', 'd')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/(\p{L})\1+/gu, '$1')
    .trim();
}
