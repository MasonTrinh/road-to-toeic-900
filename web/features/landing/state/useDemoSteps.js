import { useState } from 'react';
import { wordOfId } from '../rules/sampleContent';
import { flyWord } from './chickEvents';

/** The demos in their order. */
export const STEP = { email: 1, cards: 2, games: 3, listening: 4, exam: 5 }; // clean-code-ok: numbers on the page

/**
 * What the demos do to each other in the designs made of tiles: a saved word flies to the flashcards, and a word missed in
 * a game goes back there.
 * @param {object} learning - The answer of useSampleLearning().
 * @returns {{game: string, hasMissed: boolean, chooseGame: (name: string) => void, missWord: (id: string) => void,
 *   saveFromEmail: (id: string, from: {x: number, y: number}) => void}} The open game, and what to call.
 */
export function useDemoSteps({ save, setVocab, finish }) {
  const [game, setGame] = useState('blocks');
  const [hasMissed, setMissed] = useState(false);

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

  return { game, hasMissed, chooseGame, missWord, saveFromEmail };
}
