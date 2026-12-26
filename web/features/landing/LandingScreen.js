'use client';

import { useRef } from 'react';
import chickenMark from '@/public/brand/chicken-mark.webp';
import { SLOGAN } from '@/shared/lib/slogan';
import { Button } from '@/shared/ui/atoms/Button';
import { useScenesAhead } from '@/features/navigation/useScenesAhead';
import { ScreenCover } from '@/shared/ui/molecules/ScreenCover';
import { ChickGuide } from './components/ChickGuide';
import { FeatureGuide } from './components/FeatureGuide';
import { LandingFooter } from './components/LandingFooter';
import { RevealTitle } from './components/RevealTitle';
import { WordRoad } from './components/WordRoad';
import { ExtensionDemo } from './demos/ExtensionDemo';
import { LookupDemo } from './demos/LookupDemo';
import { PaletteDemo } from './demos/PaletteDemo';
import { wordOfId } from './rules/sampleContent';
import { flyWord, tellChick } from './state/chickEvents';
import { useLeaveCover } from './state/useLeaveCover';
import { useReveal } from './state/useReveal';
import { useSampleLearning } from './state/useSampleLearning';

/**
 * The landing page: a road of live demos that share the visitor's words, the extension, the palettes, every feature and
 * a short "about". The chick walks along and explains, so there is little text on screen.
 * @returns {JSX.Element} The page.
 */
export function LandingScreen() {
  const page = useRef(null);
  const learning = useSampleLearning();
  useScenesAhead('/');
  const pressedAt = useLeaveCover(page);
  useReveal(page);

  /**
   * Saves a word of the email: it flies to the chick, which carries it to the flashcards.
   * @param {string} id - The sample id.
   * @param {{x: number, y: number}} from - Where the word starts.
   * @returns {void}
   */
  function saveFromEmail(id, from) {
    const word = wordOfId(id);
    learning.save(id);
    learning.finish(1, false);
    flyWord(word, from, document.querySelector('.lp-guide'), () =>
      tellChick('carry', { word, say: 'Got it! Scroll down, I’ll carry it.' }),
    );
  }

  return (
    <div className="lp" ref={page}>
      <header className="lp-top">
        <a className="lp-brand" href="#top">
          <img src={chickenMark.src} width="36" height="36" alt="" />
          <span>
            Too<b>Peak</b>
          </span>
        </a>
        <nav aria-label="Page">
          <a href="#try">Try it</a>
          <a href="#features">Features</a>
          <a href="#about">About</a>
        </nav>
        <Button size="sm" href="/lessons">
          Start learning
        </Button>
      </header>

      <main id="top">
        <section className="lp-hero">
          <div className="lp-hero-copy">
            <RevealTitle as="h1">English practice you can try on this page</RevealTitle>
            <p>{SLOGAN}</p>
            <p className="visually-hidden">
              Tap a word in the email. You will meet it again in the flashcards, a game, a listening question and a
              short test.
            </p>
            <div className="row">
              <Button variant="primary" href="/lessons">
                Start learning
              </Button>
              <Button href="#features">See all features</Button>
            </div>
          </div>
          <div className="lp-hero-demo">
            <ChickGuide />
            <LookupDemo done={learning.done[1]} saved={learning.saved} onSave={saveFromEmail} />
          </div>
        </section>

        <WordRoad learning={learning} />

        <section className="lp-wide lp-tone-sky" id="extension">
          <div className="lp-wide-head">
            <RevealTitle>Reading something else? Save words from any website</RevealTitle>
          </div>
          <ExtensionDemo saved={learning.saved} onSave={learning.save} onRemove={learning.unsave} />
          <p className="caption">
            Chrome extension for computers. Saving needs an API key from this website.{' '}
            <a href="#feature-browser-extension">How to set it up</a>
          </p>
        </section>

        <section
          className="lp-band"
          data-say="Pick a colour you like. The lessons will use it too."
          data-perch=""
          data-reveal="rise"
        >
          <div>
            <RevealTitle>Pick your colour</RevealTitle>
            <p className="visually-hidden">
              The lessons use the palette you choose here. Light or dark follows your device.
            </p>
          </div>
          <PaletteDemo />
        </section>

        <FeatureGuide />

        <section id="about" className="lp-about">
          <div>
            <RevealTitle>About TooPeak</RevealTitle>
            <p>
              We made this website to help you raise your listening and reading score the easy way, and to keep you
              inspired while you learn.
            </p>
            <p>For us, English is a bridge, not a barrier.</p>
            <div className="row">
              <Button variant="primary" href="/lessons">
                Come with me
              </Button>
            </div>
          </div>
          <div
            className="lp-about-art lp-tone-peach"
            data-perch=""
            data-inside=""
            data-size="210"
            data-mood="peach"
            data-say="That’s the tour! You can start without an account."
          />
        </section>
      </main>

      <LandingFooter />
      <ScreenCover from={pressedAt} />
    </div>
  );
}
