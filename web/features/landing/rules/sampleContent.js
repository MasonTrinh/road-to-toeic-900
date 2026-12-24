// Sample content written for the landing page. Never course material (docs/product.md, "Out of scope").
// The recordings are in the landing/ folder of the media dataset.
import { MEDIA_BASE } from '@/shared/lib/media';

const FIRST_EXAM_NUMBER = 101; // Part 5 starts at question 101 in a real paper
const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

/** What the chick says when the page opens; the server already writes it into the page. */
export const CHICK_FIRST_LINE = 'Hi! Tap a dotted word to see what it means.';

/** Words of the sample email. */
export const EMAIL_WORDS = [
  {
    word: 'invoice',
    pos: 'noun',
    meaningVi: 'hoá đơn',
    ipa: { uk: '/ˈɪnvɔɪs/', us: '/ˈɪnvɔɪs/' },
    example: { en: 'Please send the invoice before Friday.' },
  },
  {
    word: 'reluctant',
    pos: 'adjective',
    meaningVi: 'miễn cưỡng, ngần ngại',
    ipa: { uk: '/rɪˈlʌktənt/', us: '/rɪˈlʌktənt/' },
    example: { en: 'She was reluctant to change the schedule.' },
  },
  {
    word: 'shipment',
    pos: 'noun',
    meaningVi: 'lô hàng, chuyến hàng',
    ipa: { uk: '/ˈʃɪpmənt/', us: '/ˈʃɪpmənt/' },
    example: { en: 'The shipment arrived a day early.' },
  },
  {
    word: 'postpone',
    pos: 'verb',
    meaningVi: 'hoãn lại',
    ipa: { uk: '/pəˈspəʊn/', us: '/poʊˈspoʊn/' },
    example: { en: 'They had to postpone the product launch.' },
  },
  {
    word: 'warehouse',
    pos: 'noun',
    meaningVi: 'nhà kho',
    ipa: { uk: '/ˈweəhaʊs/', us: '/ˈwerhaʊs/' },
    example: { en: 'The boxes are still in the warehouse.' },
  },
].map((entry) => ({ ...entry, id: `demo-${entry.word}`, voice: voiceOf(entry.word) }));

/** The email: plain text, and the words that can be tapped. */
export const EMAIL = [
  'Hi Linh, the ',
  { word: 'shipment' },
  ' is still in the ',
  { word: 'warehouse' },
  '. The driver was ',
  { word: 'reluctant' },
  ' to leave during the storm, so we had to ',
  { word: 'postpone' },
  ' the delivery. You will get a new ',
  { word: 'invoice' },
  ' on Friday.',
];

/** Words of the sample news page, answered as the extension's API would answer them. */
export const NEWS_WORDS = [
  {
    word: 'vessel',
    pos: 'noun',
    meaningVi: 'tàu (thuỷ)',
    ipa: { uk: '/ˈvesl/', us: '/ˈvesl/' },
    example: { en: 'The vessel can carry two hundred containers.', vi: 'Con tàu chở được hai trăm công-ten-nơ.' },
  },
  {
    word: 'backlog',
    pos: 'noun',
    meaningVi: 'lượng việc tồn đọng',
    ipa: { uk: '/ˈbæklɒɡ/', us: '/ˈbæklɔːɡ/' },
    example: {
      en: 'We cleared the backlog of orders by noon.',
      vi: 'Chúng tôi xử lý xong số đơn tồn trước buổi trưa.',
    },
  },
  {
    word: 'reroute',
    pos: 'verb',
    meaningVi: 'đổi tuyến đường',
    ipa: { uk: '/ˌriːˈruːt/', us: '/ˌriːˈruːt/' },
    example: { en: 'The company will reroute two trucks.', vi: 'Công ty sẽ đổi tuyến hai xe tải.' },
  },
  {
    word: 'on schedule',
    pos: 'phrase',
    meaningVi: 'đúng tiến độ',
    ipa: { uk: '/ɒn ˈʃedjuːl/', us: '/ɑːn ˈskedʒuːl/' },
    example: { en: 'The project is still on schedule.', vi: 'Dự án vẫn đúng tiến độ.' },
  },
].map((entry) => ({ ...entry, id: `web-${entry.word}`, voice: voiceOf(entry.word) }));

/** One Part 2 question. */
export const LISTENING_QUESTION = {
  id: 'demo-p2',
  no: 7, // clean-code-ok: the first Part 2 question of a real paper
  part: 2,
  answer: 'A',
  audio: `${MEDIA_BASE}landing/p2.mp3`,
  transcript: {
    Q: 'When will the new invoice arrive?',
    A: 'Probably on Friday.',
    B: 'In the warehouse.',
    C: 'She was reluctant to go.',
  },
};

/** Three Part 5 questions that use the email's words again. */
export const EXAM_QUESTIONS = [
  {
    text: 'The driver was ------- to leave during the storm.',
    options: ['reluctance', 'reluctant', 'reluctantly', 'more reluctantly'],
    answer: 'B',
  },
  {
    text: 'The shipment arrived a day ------- than expected.',
    options: ['early', 'earliest', 'earlier', 'earliness'],
    answer: 'C',
  },
  {
    text: 'The meeting has been ------- until next Monday.',
    options: ['postponed', 'postpone', 'postponing', 'postpones'],
    answer: 'A',
  },
].map((question, index) => ({
  ...question,
  id: `demo-p5-${index}`,
  no: FIRST_EXAM_NUMBER + index,
  part: 5, // clean-code-ok: the TOEIC Part
  options: Object.fromEntries(OPTION_LETTERS.map((letter, position) => [letter, question.options[position]])),
}));

/**
 * The word a sample id stands for.
 * @param {string} id - Such as "demo-invoice" or "web-vessel".
 * @returns {string} The English word.
 */
export function wordOfId(id) {
  return [...EMAIL_WORDS, ...NEWS_WORDS].find((entry) => entry.id === id).word;
}

/**
 * The two recordings of a word.
 * @param {string} word - Such as "on schedule".
 * @returns {{us: string, uk: string}} Audio addresses.
 */
function voiceOf(word) {
  const base = `${MEDIA_BASE}landing/${word.replace(' ', '-')}`;
  return { us: `${base}-us.mp3`, uk: `${base}-uk.mp3` };
}
