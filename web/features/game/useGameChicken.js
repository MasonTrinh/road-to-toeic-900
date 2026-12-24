'use client';

// The angry chicken in an untimed word game: wrong answers only, never over the word's audio.
import { useEffect, useRef, useState } from 'react';
import {
  CHICKEN_OFF,
  gameSituationAfterAnswer,
  upcomingGameSituations,
} from '@road-to-toeic/shared/angryChicken/reactions.js';
import { useIsChickenSilenced } from '@/features/chicken/state/chickenSilence';
import { useAngryChicken } from '@/features/chicken/state/useAngryChicken';
import { useChickenHeat } from '@/features/settings/chickenSettings';

const PLACE = 'game';

/**
 * The chicken of one game.
 * @param {{isEnabled?: boolean, isTimed?: boolean, isNearEnd?: boolean}} [game] - `isEnabled` false in a demo: no
 *   chicken at all. `isTimed`: a running clock, nothing is fetched. `isNearEnd`: the game can end after this answer.
 * @returns {{answer: (given: {isCorrect: boolean, isAudioStarting?: boolean}) => void, startOver: () => void,
 *   dismiss: () => void, bubble: ?object, isOn: boolean, setWordPlaying: (isPlaying: boolean) => void}}
 *   `isOn` says whether to keep room for the chicken; `bubble` is the props of ChickenReaction, or null.
 */
export function useGameChicken({ isEnabled = true, isTimed = false, isNearEnd = false } = {}) {
  const [isWordPlaying, setWordPlaying] = useState(false);
  const [situationAfterRender, setSituationAfterRender] = useState(null);
  const wrongStreak = useRef(0);
  const chicken = useAngryChicken({
    isAudioPlaying: isWordPlaying,
    upcoming: () =>
      isEnabled && !isTimed ? upcomingGameSituations({ wrongStreak: wrongStreak.current, isNearEnd }) : [],
  });
  const heat = useChickenHeat();
  const isSilenced = useIsChickenSilenced();

  // Reacting one render later lets the chicken see audio that the same tap started, and wait for it.
  useEffect(() => {
    if (!situationAfterRender) return;
    chicken.react(situationAfterRender.situation, PLACE);
    setSituationAfterRender(null);
  }, [situationAfterRender]);

  /**
   * Passes one graded answer on: an insult when wrong, the chicken leaves when right.
   * @param {{isCorrect: boolean, isAudioStarting?: boolean}} given - `isAudioStarting`: the answering tap also plays
   *   the word.
   * @returns {void}
   */
  function answer({ isCorrect, isAudioStarting }) {
    if (!isEnabled) return;
    const next = gameSituationAfterAnswer({ isCorrect, wrongStreak: wrongStreak.current });
    wrongStreak.current = next.wrongStreak;
    if (!next.situation) chicken.dismiss();
    else if (isAudioStarting) setSituationAfterRender({ situation: next.situation });
    else chicken.react(next.situation, PLACE); // inside the tap: phones only allow sound from there
  }

  /**
   * A new round: no chicken and no wrong answers in a row.
   * @returns {void}
   */
  function startOver() {
    wrongStreak.current = 0;
    chicken.dismiss();
  }

  return {
    answer,
    startOver,
    dismiss: chicken.dismiss,
    bubble: chicken.bubbleFor(PLACE),
    isOn: isEnabled && heat !== CHICKEN_OFF && !isSilenced,
    setWordPlaying,
  };
}
