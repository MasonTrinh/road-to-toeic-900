'use client';

import { useRef, useState } from 'react';
import { POP } from '@/features/appearance/designs';
import { TileLinks } from '@/features/navigation/TileLinks';
import chickenMark from '@/public/brand/chicken-mark.webp';
import shocked from '@/public/brand/chick-big/shocked.webp';
import smirk from '@/public/brand/chick-big/smirk.webp';
import { Button } from '@/shared/ui/atoms/Button';
import { ChickScene } from '@/shared/ui/atoms/ChickScene';
import { ScreenCover } from '@/shared/ui/molecules/ScreenCover';
import { BigChick } from './components/BigChick';
import { FeatureGuide } from './components/FeatureGuide';
import { LandingFooter } from './components/LandingFooter';
import { TileDare } from './components/TileDare';
import { CardsDemo } from './demos/CardsDemo';
import { ExamDemo } from './demos/ExamDemo';
import { ExtensionDemo } from './demos/ExtensionDemo';
import { GAME_LINES, GamesDemo } from './demos/GamesDemo';
import { ListeningDemo } from './demos/ListeningDemo';
import { LookupDemo } from './demos/LookupDemo';
import { PaletteDemo } from './demos/PaletteDemo';
import { wordOfId } from './rules/sampleContent';
import { SHOUTS, TILE_LANDING_TEXTS } from './rules/tileLandingTexts';
import { flyWord } from './state/chickEvents';
import { useLeaveCover } from './state/useLeaveCover';
import { useSampleLearning } from './state/useSampleLearning';

const STEP = { email: 1, cards: 2, games: 3, listening: 4, exam: 5 }; // clean-code-ok: numbers on the page

/**
 * The landing page in the designs made of tiles: a question to get wrong, the same live demos as the classic page, the
 * extension, every feature and the palettes. What the visitor saves in the email comes back in the later demos.
 * @param {{design: string}} props - An id of DESIGNS other than the classic one.
 * @returns {JSX.Element} The page.
 */
export function TileLanding({ design }) {
  const page = useRef(null);
  const pressedAt = useLeaveCover(page);
  const learning = useSampleLearning();
  const { title, lead, end, extension, paint } = TILE_LANDING_TEXTS[design];
  const isPop = design === POP;

  return (
    <div className="lp tile-lp" ref={page}>
      <header className="tile-bar">
        <a href="#top" className="tile-logo">
          <img src={chickenMark.src} width="40" height="40" alt="" />
          <span>TOEIC 900</span> {/* // clean-code-ok: product name */}
        </a>
        <TileLinks currentPath="/" />
        <Button variant="primary" href="/lessons" className="tile-bar-start">
          Start learning
        </Button>
      </header>

      <main id="top">
        <div className="tile-page">
          <section className="tile-hero">
            <div className="tile-hero-copy">
              <h1>{title}</h1>
              <p>{lead}</p>
              <div className="row">
                <Button variant="primary" href="/lessons">
                  Start learning
                </Button>
                <Button href="#try">Try it first</Button>
              </div>
            </div>
            <TileDare />
          </section>
          {isPop && <Ticker />}
          <Steps design={design} learning={learning} />
          <section className="tile-end">
            <div>
              <h2>{end.title}</h2>
              <p>{end.text}</p>
              <Button variant="primary" href="/lessons">
                {end.button}
              </Button>
            </div>
            {isPop && <BigChick picture={shocked} />}
          </section>
          <section className="tile-extension" id="extension">
            <h2>{extension}</h2>
            <ExtensionDemo saved={learning.saved} onSave={learning.save} onRemove={learning.unsave} />
            <p>
              Chrome extension for computers. Saving needs an API key from this website.{' '}
              <a href="#feature-browser-extension">How to set it up</a>
            </p>
          </section>
          <FeatureGuide hasClips={false} />
          <section className="tile-paint">
            <h2>{paint}</h2>
            <p>The lessons will use it too.</p>
            <PaletteDemo />
          </section>
          <section className="tile-about" id="about">
            <div>
              <h2>For us, English is a bridge, not a barrier.</h2>
              <p>
                We made this website to help you raise your TOEIC listening and reading score the easy way, and to keep
                you inspired while you learn.
              </p>
              <Button variant="primary" href="/lessons">
                Come with me
              </Button>
            </div>
            <ChickScene pose="climb" />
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
 * @param {{design: string, learning: object}} props - The design, and the answer of useSampleLearning().
 * @returns {JSX.Element} The tiles.
 */
function Steps({ design, learning: { saved, save, words, vocab, setVocab, done, finish } }) {
  const [game, setGame] = useState('blocks');
  const [hasMissed, setMissed] = useState(false);
  const { steps } = TILE_LANDING_TEXTS[design];

  /**
   * Saves a word of the email: it flies to the flashcards.
   * @param {string} id - The sample id.
   * @param {{x: number, y: number}} from - Where the word starts.
   * @returns {void}
   */
  function saveFromEmail(id, from) {
    flyWord(wordOfId(id), from, document.querySelector('.tile-step-cards h2'), () => {
      save(id);
      finish(STEP.email);
    });
  }

  /**
   * Opens the other game with its own line.
   * @param {string} name - "match"
   * @returns {void}
   */
  function chooseGame(name) {
    setGame(name);
    setMissed(false);
  }

  /**
   * A word missed in a game goes back to the flashcards.
   * @param {string} id - The sample id.
   * @returns {void}
   */
  function missWord(id) {
    setMissed(true);
    setVocab(id, 'unknown');
  }

  return (
    <section className="tile-steps" id="try" aria-label="Try it">
      <Step name="email" title={steps.email}>
        <LookupDemo done={done[STEP.email]} saved={saved} onSave={saveFromEmail} />
      </Step>
      <Step name="cards" title={steps.cards}>
        <CardsDemo words={words} vocab={vocab} setVocab={setVocab} onDone={() => finish(STEP.cards)} />
      </Step>
      {design === POP && (
        <div className="tile-zero">
          <b>0</b>
          <p>kind words from this chicken. It also needs 0 accounts to start.</p>
          <BigChick picture={smirk} />
        </div>
      )}
      <Step name="games" title={steps.games}>
        <GamesDemo
          words={words}
          game={game}
          setGame={chooseGame}
          onMiss={missWord}
          onDone={(isRight) => finish(STEP.games, isRight)}
        />
        <p className="tile-step-line" aria-live="polite">
          {GAME_LINES[game][hasMissed ? 'miss' : 'say']}
        </p>
      </Step>
      <Step name="listening" title={steps.listening}>
        <ListeningDemo onDone={() => finish(STEP.listening)} />
        <p className="tile-step-line">Press play, then choose the best response.</p>
      </Step>
      <Step name="exam" title={steps.exam}>
        <ExamDemo onDone={() => finish(STEP.exam)} />
        <p className="tile-step-line" lang="vi">
          Vào thi là tao im. Tự lo đi.
        </p>
      </Step>
    </section>
  );
}

/**
 * One demo with its title.
 * @param {{name: string, title: string, children: React.ReactNode}} props - `name` is a key of STEP.
 * @returns {JSX.Element} The tile.
 */
function Step({ name, title, children }) {
  return (
    <section className={`tile-step tile-step-${name}`} id={`stop-${STEP[name]}`}>
      <header>
        <b aria-hidden="true">{STEP[name]}</b>
        <h2>{title}</h2>
      </header>
      <div className="tile-step-in">{children}</div>
    </section>
  );
}

/**
 * The chicken's lines running across the page. Decoration only.
 * @returns {JSX.Element} The strip, drawn twice so that it can loop.
 */
function Ticker() {
  return (
    <div className="tile-ticker" aria-hidden="true">
      {['first', 'second'].map((copy) => (
        <p key={copy} lang="vi">
          {SHOUTS.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </p>
      ))}
    </div>
  );
}
