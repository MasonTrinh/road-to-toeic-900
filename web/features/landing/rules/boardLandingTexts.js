// The words of the landing page in the Whiteboard design. The chicken speaks Vietnamese, the page English.

/** `mark` is what somebody went over with a marker. */
export const BOARD_TITLE = { before: 'English practice with a very ', mark: 'rude', after: ' chicken' };
export const BOARD_END = { before: 'English is a ', mark: 'bridge', after: ', not a barrier' };

/** The stops of the page. `tag` is written by hand above the title, `pose` is the chicken at the stop (ChickScene). */
export const BOARD_STEPS = {
  email: {
    pose: 'lookup',
    tag: 'look it up',
    title: 'Press a word you do not know',
    lead: 'The meaning opens beside the email.',
  },
  cards: { pose: 'cards', tag: 'five cards', title: 'Say it, then flip it', lead: 'The words you miss come back.' },
  games: {
    pose: 'game',
    tag: 'a break',
    title: 'Play with the same words',
    lead: 'Two of the six games in every lesson.',
  },
  listening: {
    pose: 'listening',
    tag: 'listen',
    title: 'Hear a question once, or ten times',
    lead: 'A real Part 2 question. Play it, then choose.',
  },
  exam: {
    pose: 'exam',
    tag: 'no help now',
    title: 'Three questions against the clock',
    lead: 'Answers stay hidden until you submit, as in the exam room.',
  },
  extension: { pose: 'painter', tag: 'anywhere', title: 'Save words from any website' },
  features: { pose: 'theory', tag: 'all of it' },
  paint: { pose: 'smirk', tag: 'your pen', title: 'Pick a colour', lead: 'Light or dark follows your device.' },
};
