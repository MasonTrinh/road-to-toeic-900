import { Button } from '@/shared/ui/atoms/Button';
import { Icon } from '@/shared/ui/atoms/Icon';
import { Progress } from '@/shared/ui/atoms/Progress';
import { Flashcard } from '@/features/vocabulary/components/Flashcard';
import { EMAIL_WORDS, NEWS_WORDS } from '../rules/sampleContent';
import { PACE, ignore } from './pace';

const WORDS = new Map([...EMAIL_WORDS, ...NEWS_WORDS].map((entry) => [entry.word, entry]));
const ROWS_SHOWN = 3;
const LESSON_PERCENTS = [0, 35, 70, 100];

const ACTIVITIES = [
  { icon: 'cards', label: 'Flashcards' },
  { icon: 'headphones', label: 'Listening practice' },
  { icon: 'pen', label: 'Grammar quiz' },
];

/** Tiles of the matching game: from which step each is picked up, and at which step its pair is found. */
const TILES = [
  { label: 'invoice', side: 'EN ♫', from: 1, matched: 2 },
  { label: 'nhà kho', side: 'VI', from: 5, matched: 5 }, // clean-code-ok: step numbers
  { label: 'warehouse', side: 'EN ♫', from: 4, matched: 5 }, // clean-code-ok: step numbers
  { label: 'hoá đơn', side: 'VI', from: 2, matched: 2 },
];

export const STUDY_SCENES = {
  lessons: {
    tone: 'mint',
    steps: [
      { ms: PACE.step, caption: 'Open a lesson', target: '.sc-row:nth-child(1)' },
      { ms: PACE.step, caption: 'Work from top to bottom', target: '.sc-row:nth-child(2)' },
      {
        ms: PACE.step,
        caption: 'Each activity adds to the lesson',
        target: '.sc-row:nth-child(3)',
        isTelling: true,
      },
      { ms: PACE.read, caption: 'See how far you are' },
    ],
    draw: (step, index) => (
      <div className="sc-pane">
        <Progress percent={LESSON_PERCENTS[index]} />
        <div className="sc-rows">
          {ACTIVITIES.map(({ icon, label }, position) => (
            <div key={label} className="sc-row" data-on={index === position || undefined}>
              <Icon name={icon} />
              <b>{label}</b>
              <span className="sc-tick" data-on={index > position || undefined}>
                ✓
              </span>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  flashcards: {
    tone: 'peach',
    steps: [
      { ms: PACE.step, caption: 'Say the meaning to yourself', target: '.flashcard', word: 'reluctant' },
      {
        ms: PACE.read,
        caption: 'Flip to check',
        target: '.btn-success',
        word: 'reluctant',
        isFlipped: true,
        isTelling: true,
      },
      {
        ms: PACE.step,
        caption: 'Known: the word leaves the deck',
        word: 'reluctant',
        isFlipped: true,
        isLeaving: true,
      },
      { ms: PACE.quick, caption: 'Next word', word: 'postpone' },
    ],
    draw: ({ word, isFlipped = false, isLeaving }) => (
      <div className="sc-pane sc-card" data-leave={isLeaving}>
        <div className="sc-fly">
          <Flashcard
            key={word}
            card={WORDS.get(word)}
            flipped={isFlipped}
            starred={false}
            onFlip={ignore}
            onToggleStar={ignore}
          />
        </div>
        <div className="row lp-center">
          <Button variant="danger">← Still learning</Button>
          <Button variant="success">Known →</Button>
        </div>
      </div>
    ),
  },
  'vocabulary-games': {
    tone: 'sky',
    steps: [
      { ms: PACE.step, caption: 'Match the cards', target: '.sc-tile:nth-child(1)' },
      { ms: PACE.step, caption: 'Pick the meaning', target: '.sc-tile:nth-child(4)', isTelling: true },
      { ms: PACE.quick, caption: 'A match' },
      { ms: PACE.step, caption: 'Next pair', target: '.sc-tile:nth-child(3)' },
      { ms: PACE.step, caption: 'Pick the meaning', target: '.sc-tile:nth-child(2)' },
      { ms: PACE.step, caption: 'Board cleared' },
    ],
    draw: (step, index) => (
      <div className="sc-pane sc-match">
        {TILES.map(({ label, side, from, matched }) => (
          <span
            key={label}
            className={`arcade-match-tile sc-tile ${tileState({ index, from, matched })}`}
            data-gone={index > matched || undefined}
          >
            <span className="arcade-match-side">{side}</span>
            <span>{label}</span>
          </span>
        ))}
      </div>
    ),
  },
  'vocabulary-book': {
    tone: 'lilac',
    steps: [
      { ms: PACE.step, caption: 'Every word in one place', target: '.sc-search', typed: '' },
      { ms: PACE.blink, caption: 'Search by word or meaning', typed: 'k' },
      { ms: PACE.blink, caption: 'Search by word or meaning', typed: 'kh' },
      { ms: PACE.read, caption: 'Then study the list as games', target: '.btn', typed: 'kho', isFound: true },
    ],
    draw: ({ typed, isFound }) => (
      <div className="sc-pane">
        <div className="input sc-search">{typed || 'Search'}</div>
        <div className="sc-rows">
          {EMAIL_WORDS.filter((entry) => !isFound || entry.meaningVi.includes(typed))
            .slice(0, ROWS_SHOWN)
            .map((entry) => (
              <div key={entry.id} className="sc-row">
                <span className="sc-star">★</span>
                <b>{entry.word}</b>
                <span lang="vi">{entry.meaningVi}</span>
              </div>
            ))}
        </div>
        {isFound && <Button size="sm">Play games</Button>}
      </div>
    ),
  },
  'word-lookup': {
    tone: 'lemon',
    steps: [
      { ms: PACE.step, caption: 'Select a word while you study', target: '.sc-pick' },
      { ms: PACE.step, caption: 'Choose “+ Save word”', target: '.sc-press', button: '+ Save word' },
      { ms: PACE.read, caption: 'See what it means here', target: '.sc-keep', isOpen: true, isTelling: true },
      { ms: PACE.step, caption: 'It is in My words', isOpen: true, isSaved: true },
    ],
    draw: (step, index) => (
      <div className="sc-pane">
        <p className="sc-text">
          The driver was <PickedWord isOn={index > 0}>reluctant</PickedWord> to leave during the storm.
        </p>
        <LookupSteps {...step} word="reluctant" />
      </div>
    ),
  },
  'browser-extension': {
    tone: 'sky',
    steps: [
      { ms: PACE.step, caption: 'Select a word on any website', target: '.sc-pick' },
      { ms: PACE.step, caption: 'Choose Look up', target: '.sc-press', button: 'Look up' },
      { ms: PACE.read, caption: 'Read the meaning, then Save', target: '.sc-keep', isOpen: true, isTelling: true },
      { ms: PACE.step, caption: 'It is in your word book', isOpen: true, isSaved: true },
    ],
    draw: (step, index) => (
      <div className="sc-pane sc-site">
        <div className="sc-site-bar">
          <i />
          <i />
          <i />
        </div>
        <p className="sc-text">
          The first <PickedWord isOn={index > 0}>vessel</PickedWord> entered the harbour at six this morning.
        </p>
        <LookupSteps {...step} word="vessel" />
      </div>
    ),
  },
};

/**
 * How a tile of the matching game looks at a step.
 * @param {{index: number, from: number, matched: number}} tile - The step, and the tile's own steps.
 * @returns {string} The game's class for that state.
 */
function tileState({ index, from, matched }) {
  if (index === matched) return 'is-correct';
  return index >= from && index < matched ? 'is-selected' : '';
}

/**
 * The word being selected in a sentence.
 * @param {{isOn: boolean, children: string}} props - Whether it is selected yet, and the word.
 * @returns {JSX.Element} The word.
 */
function PickedWord({ isOn, children }) {
  return (
    <span className="sc-pick" data-on={isOn || undefined}>
      {children}
    </span>
  );
}

/**
 * What a selected word offers: a button, then its card, then the "saved" note.
 * @param {{word: string, button?: string, isOpen?: boolean, isSaved?: boolean}} props - The word and how far it is.
 * @returns {JSX.Element|null} The part for this step.
 */
function LookupSteps({ word, button, isOpen, isSaved }) {
  if (button)
    return (
      <Button variant="primary" size="sm" className="sc-press">
        {button}
      </Button>
    );
  if (!isOpen) return null;
  const { pos, meaningVi } = WORDS.get(word);
  return (
    <div className="word-card sc-pop">
      <div className="word-head">
        <strong>{word}</strong>
        <span className="word-pos">{pos}</span>
      </div>
      <p className="word-meaning" lang="vi">
        {meaningVi}
      </p>
      {isSaved ? (
        <span className="sc-ok">Saved to My words</span>
      ) : (
        <span>
          <Button variant="primary" size="sm" className="sc-keep">
            Save
          </Button>
        </span>
      )}
    </div>
  );
}
