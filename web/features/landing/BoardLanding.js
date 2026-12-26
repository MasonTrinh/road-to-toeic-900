'use client';

import { useRef } from 'react';
import { SLOGAN } from '@/shared/lib/slogan';
import { Button } from '@/shared/ui/atoms/Button';
import { ChickScene } from '@/shared/ui/atoms/ChickScene';
import { ScreenCover } from '@/shared/ui/molecules/ScreenCover';
import { FeatureGuide } from './components/FeatureGuide';
import { LandingBar } from './components/LandingBar';
import { LandingFooter } from './components/LandingFooter';
import { TileDare } from './components/TileDare';
import { WordStickers } from './components/WordStickers';
import { CardsDemo } from './demos/CardsDemo';
import { ExamDemo } from './demos/ExamDemo';
import { ExtensionDemo } from './demos/ExtensionDemo';
import { GAME_LINES, GamesDemo } from './demos/GamesDemo';
import { ListeningDemo } from './demos/ListeningDemo';
import { LookupDemo } from './demos/LookupDemo';
import { PaletteDemo } from './demos/PaletteDemo';
import { BOARD_END, BOARD_STEPS, BOARD_TITLE } from './rules/boardLandingTexts';
import { STEP, useDemoSteps } from './state/useDemoSteps';
import { useLeaveCover } from './state/useLeaveCover';
import { useSampleLearning } from './state/useSampleLearning';

/**
 * The landing page in the Whiteboard design, the one a new visitor and a search engine get: words stuck around the title, a
 * question to get wrong, then the live demos of the classic page down a line drawn on the board.
 * @returns {JSX.Element} The page.
 */
export function BoardLanding() {
  const page = useRef(null);
  const pressedAt = useLeaveCover(page);
  const learning = useSampleLearning();

  return (
    <div className="lp tile-lp board-lp" ref={page}>
      <LandingBar />

      <main id="top">
        <div className="board-page">
          <section className="board-hero">
            <h1>
              <Marked words={BOARD_TITLE} />
            </h1>
            <p className="board-lead">{SLOGAN}</p>
            <p className="board-lead">It checks every answer and says what it thinks.</p>
            <div className="row">
              <Button variant="primary" href="/lessons">
                Start learning
              </Button>
              <Button href="#dare">Try it here first</Button>
            </div>
            <WordStickers />
            <p className="board-note">
              <svg viewBox="0 0 50 46" aria-hidden="true">
                <path d="M44 8C36 24 22 30 7 27M15 19c-4 3-6.5 5-9 8 4 2 7.5 5 10 8" />
              </svg>
              <span>Drag these. Press one to see what it means.</span>
            </p>
          </section>
          <section className="board-dare" id="dare" aria-label="A question to start with">
            <TileDare />
          </section>
          <div className="board-steps" id="try">
            <Demos learning={learning} />
            <Step name="extension" id="extension">
              <p className="board-lead">
                A Chrome extension for computers. Saving needs an API key from this website.{' '}
                <a href="#feature-browser-extension">How to set it up</a>
              </p>
              <ExtensionDemo saved={learning.saved} onSave={learning.save} onRemove={learning.unsave} />
            </Step>
            <Step name="features">
              <FeatureGuide hasClips={false} />
            </Step>
            <Step name="paint">
              <PaletteDemo />
            </Step>
          </div>
          <section className="board-end" id="about">
            <ChickScene pose="letter" />
            <h2>
              <Marked words={BOARD_END} />
            </h2>
            <p className="board-lead">
              We made this website to help you raise your listening and reading score the easy way, and to keep you
              inspired while you learn.
            </p>
            <Button variant="primary" href="/lessons">
              Come with me
            </Button>
          </section>
        </div>
      </main>

      <LandingFooter />
      <ScreenCover from={pressedAt} />
    </div>
  );
}

/**
 * The five demos in their order. They share the visitor's words.
 * @param {{learning: object}} props - The answer of useSampleLearning().
 * @returns {JSX.Element} The stops.
 */
function Demos({ learning }) {
  const { saved, words, vocab, setVocab, done, finish } = learning;
  const { game, hasMissed, chooseGame, missWord, saveFromEmail } = useDemoSteps(learning);

  return (
    <>
      <Step name="email">
        <LookupDemo done={done[STEP.email]} saved={saved} onSave={saveFromEmail} />
      </Step>
      <Step name="cards">
        <CardsDemo words={words} vocab={vocab} setVocab={setVocab} onDone={() => finish(STEP.cards)} />
      </Step>
      <Step name="games">
        <GamesDemo
          words={words}
          game={game}
          setGame={chooseGame}
          onMiss={missWord}
          onDone={(isRight) => finish(STEP.games, isRight)}
        />
        <p className="board-say" aria-live="polite">
          {GAME_LINES[game][hasMissed ? 'miss' : 'say']}
        </p>
      </Step>
      <Step name="listening">
        <ListeningDemo onDone={() => finish(STEP.listening)} />
      </Step>
      <Step name="exam">
        <ExamDemo onDone={() => finish(STEP.exam)} />
        <p className="board-say" lang="vi">
          Vào thi là tao im. Tự lo đi.
        </p>
      </Step>
    </>
  );
}

/**
 * One stop on the line: the chicken doing it, a hand-written tag, the title and what there is to try.
 * @param {{name: string, id?: string, children: React.ReactNode}} props - `name` is a key of BOARD_STEPS. A stop without
 *   a title there brings its own heading.
 * @returns {JSX.Element} The stop.
 */
function Step({ name, id, children }) {
  const { pose, tag, title, lead } = BOARD_STEPS[name];
  return (
    <section className={`board-step tile-step-${name}`} id={id ?? (STEP[name] && `stop-${STEP[name]}`)}>
      <span className="board-face" aria-hidden="true">
        <ChickScene pose={pose} />
      </span>
      <div className="board-step-in">
        <p className="board-tag">
          <mark>{tag}</mark>
        </p>
        {title && <h2>{title}</h2>}
        {lead && <p className="board-lead">{lead}</p>}
        {children}
      </div>
    </section>
  );
}

/**
 * A title with one word gone over with a marker.
 * @param {{words: {before: string, mark: string, after: string}}} props - One of the titles of boardLandingTexts.js.
 * @returns {JSX.Element} The words. The marked one never leaves its comma at the start of a line.
 */
function Marked({ words: { before, mark, after } }) {
  const [glued, ...rest] = after.split(' ');
  return (
    <>
      {before}
      <span className="board-glue">
        <mark>{mark}</mark>
        {glued}
      </span>
      {` ${rest.join(' ')}`}
    </>
  );
}
