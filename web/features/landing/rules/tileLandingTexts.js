// The words of the landing page in the designs made of tiles. The chicken speaks Vietnamese, the page English.
import { NEO, POP } from '@/features/appearance/designs';

const LESSONS_WORK_THE_SAME = 'Real lessons run the same way, with their own words, recordings and questions.';

export const TILE_LANDING_TEXTS = {
  [NEO]: {
    title: 'Learn English from a very rude chicken',
    lead: 'Look up a word, then meet it again in flashcards, a game, a recording and a short test. Try it on this page, no account needed.',
    steps: {
      email: 'Delivery update',
      cards: 'Recall it with a flashcard',
      games: 'Play with the same words',
      listening: 'Catch it in a recording',
      exam: 'Use it against the clock',
    },
    end: { title: 'That is the whole loop.', text: LESSONS_WORK_THE_SAME, button: 'Start learning' },
    extension: 'Reading something else? Save words from any website',
    paint: 'Pick your colour',
  },
  [POP]: {
    title: 'Get it wrong. Get yelled at.',
    lead: 'English practice with a very rude chicken. No account needed.',
    steps: {
      email: 'Poke a word',
      cards: 'Flip it',
      games: 'Play with it',
      listening: 'Hear it',
      exam: 'Beat the clock',
    },
    end: { title: 'That was lesson zero.', text: LESSONS_WORK_THE_SAME, button: 'Pick a lesson' },
    extension: 'Steal words from any website',
    paint: 'Repaint the place',
  },
};

/** What the chicken shouts while nobody has answered anything, running across the page. */
export const SHOUTS = [
  'Sai rồi nhé thiên tài.',
  'Bấm nhanh lắm. Sai cũng nhanh lắm.',
  'Ờ, tự tin đấy. Tự tin mà sai.',
  'Lại sai. Tao đếm mỏi cả cánh rồi đấy.',
  'Đúng. Tao suýt thì khen.',
  'Linh cảm mày hỏng rồi.',
];

/** The question of the first screen, with what the chicken makes of each answer. */
export const DARE = {
  before: 'The meeting has been ',
  after: ' until next Monday.',
  answer: 'postponed',
  mistake: 'postpone',
  lines: {
    waiting: 'Lại đoán bừa đúng không? Tao nhìn phát biết ngay.',
    wrong: 'Sai rồi nhé thiên tài. Làm lại.',
    right: 'Đúng. Tao suýt thì khen.',
    rightAtLast: 'Thấy chưa, làm kỹ là ra ngay.',
  },
};
