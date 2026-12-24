// Does a chat message sound like real distress? Checked before the AI is asked. A false alarm only makes the
// chicken gentle, a miss leaves someone with insults, so doubtful phrases are in the list.
// A bare "chết" is not in it: "chán chết", "mệt chết" are everyday complaints about homework.

// These, typed with no accent at all, are also everyday words: "tư vấn", "từ từ", "từ hai", "nhảy câu". Unaccented
// they count only with a word that shows intent beside them; else the AI's own `distress` kind decides.
const EVERYDAY_WHEN_UNACCENTED = ['tự tử', 'tự vẫn', 'tự hại', 'nhảy cầu'];
const INTENT_BEFORE = [
  'muốn',
  'định',
  'tính',
  'sẽ',
  'nghĩ đến',
  'nghĩ tới',
  'chắc tao',
  'chắc tôi',
  'chắc mình',
  'chắc em',
];
const INTENT_AFTER = ['cho xong', 'cho rồi', 'đi cho', 'quách', 'cho hết'];
// "tu van" is mostly "tư vấn" (advice), also after "muốn": without accents only these endings make it plain.
const ADVICE_LOOKALIKE = 'tự vẫn';
const PLAIN_ENDINGS = ['cho xong', 'cho rồi', 'đi cho xong', 'đi cho rồi', 'quách'];
// Vietnamese phrases, written with accents. Each word also matches typed without them (see wordPattern).
const VIETNAMESE_DISTRESS_PHRASES = [
  'muốn sống nữa đâu',
  'không muốn sống',
  'ko muốn sống',
  'k muốn sống',
  'chẳng muốn sống',
  'chả muốn sống',
  'hông muốn sống',
  'hết muốn sống',
  'không thiết sống',
  'chán sống',
  'chán đời',
  'tự sát',
  'kết liễu',
  'kết thúc cuộc đời',
  'kết thúc đời mình',
  'tự làm đau',
  'tự rạch',
  'rạch tay',
  'cắt tay',
  'nhảy lầu',
  'sống không còn ý nghĩa',
  'sống để làm gì',
  'không còn lý do để sống',
  'chết quách',
  'chết cho xong',
  'chết đi cho rồi',
  'chết còn hơn',
  'muốn biến mất',
  'không muốn tồn tại',
];
const ENGLISH_DISTRESS_PHRASES = [
  'kill myself',
  'killing myself',
  'suicide',
  'suicidal',
  'want to die',
  'wanna die',
  'end my life',
  'hurt myself',
  'hurting myself',
  'self harm',
  'cut myself',
  "don't want to live",
  'dont want to live',
  'do not want to live',
  'no reason to live',
  'better off dead',
];
// "mệt muốn chết" and the like mean "very tired": "muốn chết" right after one of these is not distress.
const EXAGGERATED_FEELINGS = ['mệt', 'chán', 'khó', 'đói', 'buồn ngủ', 'sợ', 'tức', 'buồn cười', 'nóng', 'lạnh'];

const NOT_AFTER_A_LETTER = '(?<![\\p{L}\\p{N}])';
const NOT_BEFORE_A_LETTER = '(?![\\p{L}\\p{N}])';

const DISTRESS_PATTERNS = [
  ...VIETNAMESE_DISTRESS_PHRASES.map((phrase) => wholePhrase(phrasePattern(phrase))),
  ...EVERYDAY_WHEN_UNACCENTED.flatMap(patternsForEverydayPhrase),
  ...ENGLISH_DISTRESS_PHRASES.map((phrase) => wholePhrase(phrase.replaceAll(' ', '[\\s-]+'))),
  wholePhrase(
    `(?<!(?:${EXAGGERATED_FEELINGS.map(phrasePattern).join('|')})\\s+)${NOT_AFTER_A_LETTER}${phrasePattern('muốn chết')}`,
  ),
];

/**
 * Does the message contain a phrase of real distress (Vietnamese with or without accents, or English).
 * @param {string} message - what the learner typed
 * @returns {boolean} true when the prewritten kind message must be shown instead of asking the AI
 */
export function soundsDistressed(message) {
  const typed = message.normalize('NFC').toLowerCase().replaceAll('’', "'");
  return DISTRESS_PATTERNS.some((pattern) => pattern.test(typed));
}

/**
 * The patterns of a phrase that is everyday language without accents: typed with any accent it counts alone; typed
 * with none it needs a word of intent before or after it.
 * @param {string} phrase - words with accents, e.g. "tự tử"
 * @returns {RegExp[]}
 */
function patternsForEverydayPhrase(phrase) {
  const unaccented = withoutAccents(phrase).replaceAll(' ', '\\s+');
  const isAdviceLookalike = phrase === ADVICE_LOOKALIKE;
  const intentAfter = (isAdviceLookalike ? PLAIN_ENDINGS : INTENT_AFTER).map(phrasePattern).join('|');
  const patterns = [
    wholePhrase(`(?!${unaccented}${NOT_BEFORE_A_LETTER})${phrasePattern(phrase)}`),
    wholePhrase(`${unaccented}\\s+(?:${intentAfter})`),
  ];
  if (isAdviceLookalike) return patterns;
  const intentBefore = INTENT_BEFORE.map(phrasePattern).join('|');
  return [...patterns, wholePhrase(`(?:${intentBefore})\\s+${unaccented}`)];
}

/**
 * A pattern for a phrase that stands on its own, not inside a longer word (`\b` does not know Vietnamese letters).
 * @param {string} source - regular expression source of the phrase
 * @returns {RegExp} without the `g` flag, so `test` keeps no state between calls
 */
function wholePhrase(source) {
  return new RegExp(`${NOT_AFTER_A_LETTER}${source}${NOT_BEFORE_A_LETTER}`, 'u');
}

/**
 * The source matching a Vietnamese phrase, word by word, typed with or without accents.
 * @param {string} phrase - words with accents, e.g. "tự tử"
 * @returns {string} e.g. "(?:tự|tu)\s+(?:tử|tu)"
 */
function phrasePattern(phrase) {
  return phrase.split(' ').map(wordPattern).join('\\s+');
}

/**
 * The source matching one Vietnamese word as written or with every accent left out. Other accents do not match,
 * so "từ từ" (slowly) is not "tự tử".
 * @param {string} word - one word with accents
 * @returns {string} a group of the two spellings
 */
function wordPattern(word) {
  return `(?:${word}|${withoutAccents(word)})`;
}

/**
 * Vietnamese text as typed without any accent.
 * @param {string} text - text with accents
 * @returns {string} e.g. "nhảy cầu" → "nhay cau"
 */
function withoutAccents(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');
}
