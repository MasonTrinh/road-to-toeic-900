import { useEffect, useRef, useState } from 'react';
import { flyWord, tellChick, wantsLessMotion } from './chickEvents';

const VISIBLE_SHARE = 0.5;
const QUIET_MS = 5000; // PROVISIONAL: how long after the visitor's last touch the tour goes on by itself
const READY_CHECK_MS = 150;
const PAUSE = { afterSelect: 700, afterLookup: 1700, afterSave: 2000, fullList: 2500, emptyList: 700 }; // clean-code-ok: ms, by eye

/**
 * Plays the extension by itself: select a word, look it up, save it, then the next one. When every word is saved, the
 * ones it saved itself are cleared and it starts again. The sample page (sampleNews/tour.js) offers window.tour and
 * sends messages; a real touch stops the tour until the page has been quiet for a moment.
 * @param {{section: object, frame: object, list: object, onSave: Function, onRemove: Function}} parts - Refs of the demo,
 *   its iframe and the word list, and what saving and removing a sample id does.
 * @returns {string} The step to show, or '' while it rests.
 */
export function useExtensionTour({ section, frame, list, onSave, onRemove }) {
  const [caption, setCaption] = useState('');
  const change = useRef({});
  change.current = { onSave, onRemove };

  useEffect(() => {
    const savedByTour = new Set(); // so that clearing never drops a word the visitor saved
    let runNumber = 0; // a new run, or a touch, takes a new number: that stops the run before
    let isOnScreen = false;
    let quiet = 0;

    /**
     * Ends the current run.
     * @returns {void}
     */
    function stop() {
      runNumber += 1;
      setCaption('');
      frame.current?.contentWindow?.tour?.hideCursor();
    }

    /**
     * Runs until it is stopped.
     * @returns {Promise<void>} Resolves when stopped, or when the visitor has saved every word.
     */
    async function play() {
      runNumber += 1;
      const mine = runNumber;
      while (mine === runNumber && !frame.current.contentWindow?.tour) await wait(READY_CHECK_MS);

      while (mine === runNumber) {
        const { tour } = frame.current.contentWindow;
        const word = tour.nextWord();
        if (word) {
          await saveWord({ tour, word, isCurrent: () => mine === runNumber });
        } else {
          if (!savedByTour.size) return;
          await wait(PAUSE.fullList);
          if (mine !== runNumber) return;
          clearSaved(tour);
          await wait(PAUSE.emptyList);
        }
      }
    }

    /**
     * Shows the three steps with one word.
     * @param {{tour: object, word: string, isCurrent: () => boolean}} run - The page's controls, the word, and whether
     *   this run still goes on.
     * @returns {Promise<void>} Resolves after the word is saved, or as soon as the run is stopped.
     */
    async function saveWord({ tour, word, isCurrent }) {
      const steps = [
        { text: '1. Select a word on any page', act: () => tour.select(word), pause: PAUSE.afterSelect },
        { text: '2. Choose Look up', act: () => tour.press('Look up'), pause: PAUSE.afterLookup },
        { text: '3. Choose Save', act: () => tour.press('Save'), pause: PAUSE.afterSave },
      ];
      savedByTour.add(word);
      for (const { text, act, pause } of steps) {
        if (!isCurrent()) return;
        setCaption(text);
        await act();
        await wait(pause);
      }
      if (isCurrent()) tour.closeCard();
    }

    /**
     * Forgets the words this tour saved.
     * @param {object} tour - The page's controls.
     * @returns {void}
     */
    function clearSaved(tour) {
      savedByTour.forEach((word) => {
        tour.forget(word);
        change.current.onRemove(`web-${word}`);
      });
      savedByTour.clear();
    }

    /**
     * Answers the sample page.
     * @param {MessageEvent} event - save, unsave or touched.
     * @returns {void}
     */
    function listen({ source, data }) {
      if (source !== frame.current?.contentWindow) return;
      if (data.type === 'save') showSaved(data);
      if (data.type === 'unsave') change.current.onRemove(data.id);
      if (data.type === 'touched') {
        stop();
        clearTimeout(quiet);
        quiet = setTimeout(() => isOnScreen && play(), QUIET_MS);
      }
    }

    /**
     * Lets the word fly from the page to the list.
     * @param {{word: string, x: number, y: number}} message - The word and where its card is, in the page's own pixels.
     * @returns {void}
     */
    function showSaved({ word, x: cardLeft, y: cardBottom }) {
      const box = frame.current.getBoundingClientRect();
      const scale = box.width / frame.current.offsetWidth; // phones shrink the page
      const from = { x: box.left + cardLeft * scale, y: box.top + cardBottom * scale };
      flyWord(word, from, list.current.firstElementChild, () => {
        change.current.onSave(`web-${word}`);
        if (isOnScreen) tellChick('cheer', { say: 'Saved to your word book!' });
      });
    }

    window.addEventListener('message', listen);
    const seen = new IntersectionObserver(
      ([entry]) => {
        isOnScreen = entry.isIntersecting;
        clearTimeout(quiet);
        if (!isOnScreen) stop();
        else if (!wantsLessMotion()) play();
      },
      { threshold: VISIBLE_SHARE },
    );
    seen.observe(section.current);
    return () => {
      stop();
      seen.disconnect();
      clearTimeout(quiet);
      window.removeEventListener('message', listen);
    };
  }, [section, frame, list]);

  return caption;
}

/**
 * Waits.
 * @param {number} duration - In ms.
 * @returns {Promise<void>} Resolves afterwards.
 */
function wait(duration) {
  return new Promise((resolve) => setTimeout(resolve, duration));
}
