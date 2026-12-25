'use client';

// The chicken's state on one screen: which line is up, what shows of it and when its recording plays.
import { useEffect, useRef, useState } from 'react';
import {
  CHICKEN_OFF,
  chickenAppearance,
  createLineChooser,
  createLineStore,
  situationAfterAnswer,
} from '@road-to-toeic/shared/angryChicken/reactions.js';
import { useChickenHeat, useChickenVoice } from '@/features/settings/chickenSettings';
import { createVoicePlayer } from '../rules/voice';
import { createFaceBag } from '../rules/wrongAnswerFaces';
import { silenceChickenUntilReload, useIsChickenSilenced } from './chickenSilence';
import { noteWrongStreak } from './wrongStreak';

// Shared by every screen: a line does not repeat just because the learner opened the next set.
const lines = createLineStore(createLineChooser());
const faces = createFaceBag();
const voice = createVoicePlayer(() => new Audio());

/**
 * The angry chicken for any screen: tell it what happened, render `bubbleFor(place)` with ChickenReaction.
 * @param {{isAudioPlaying?: boolean, upcoming?: (wrongStreak: number) => string[]}} [screen] - While listening audio
 *   plays the chicken only glares. `upcoming` names the situations the next answers could be: with the voice on, their
 *   recordings are fetched ahead.
 * @returns {{react: (situation: ?string, place: string) => void, reactToAnswer: Function, dismiss: () => void,
 *   startOver: () => void, bubbleFor: (place: string) => ?object, silenceUntilReload: () => void}} `place` says where
 *   the chicken stands, e.g. a question id; `bubbleFor` gives the props of ChickenReaction there, or null.
 */
export function useAngryChicken({ isAudioPlaying = false, upcoming = nothingUpcoming } = {}) {
  const heat = useChickenHeat();
  const isVoiceOn = useChickenVoice();
  const isSilenced = useIsChickenSilenced();
  const [reaction, setReaction] = useState(null);
  const wrongStreak = useRef(0);
  const lineWaitingForAudio = useRef(null); // answered while listening audio played: said once it stops

  const upcomingNow = upcoming(wrongStreak.current).join();

  // Runs again after each reaction: the line just said is replaced by the next one.
  useEffect(() => {
    if (!isVoiceOn) voice.forget();
    if (!isVoiceOn || isSilenced || heat === CHICKEN_OFF || !upcomingNow) return;
    upcomingNow.split(',').forEach((situation) => voice.prepare(lines.peek(situation, heat).id));
  }, [upcomingNow, isVoiceOn, isSilenced, heat, reaction]);

  // The next faces are downloaded while the question is on screen, so they show at once.
  useEffect(() => {
    if (!isSilenced && heat !== CHICKEN_OFF && upcomingNow) faces.prepare();
  }, [upcomingNow, isSilenced, heat, reaction]);

  // A new heat (chosen in Settings) re-words the line that is up.
  useEffect(() => {
    if (!reaction || reaction.heat === heat) return;
    stopSpeaking();
    const line = lines.take(reaction.situation, heat);
    setReaction(line && { ...reaction, heat, line });
  }, [heat, reaction]);

  useEffect(() => {
    if (isAudioPlaying) voice.stop();
    else if (lineWaitingForAudio.current && isVoiceOn && !isSilenced) voice.play(lineWaitingForAudio.current);
    if (!isAudioPlaying) lineWaitingForAudio.current = null;
  }, [isAudioPlaying]);

  useEffect(() => {
    if (isSilenced || !isVoiceOn) stopSpeaking();
  }, [isSilenced, isVoiceOn]);

  useEffect(() => voice.stop, []);

  /**
   * Cuts the voice off and forgets a line still waiting.
   * @returns {void}
   */
  function stopSpeaking() {
    voice.stop();
    lineWaitingForAudio.current = null;
  }

  /**
   * Plays the line that is up when the voice is on; while listening audio plays, keeps it for later.
   * @param {?{line: {id: string}}} shown - the reaction to speak
   * @returns {void}
   */
  function speak(shown) {
    stopSpeaking();
    if (!shown || !isVoiceOn) return;
    if (isAudioPlaying) lineWaitingForAudio.current = shown.line.id;
    else voice.play(shown.line.id);
  }

  /**
   * Says a line for a situation, or leaves when there is nothing to say.
   * @param {?string} situation - a key of the line groups, e.g. "examPerfect"
   * @param {string} place - where on the screen, e.g. a question id
   * @returns {void}
   */
  function react(situation, place) {
    const line = situation && !isSilenced && lines.take(situation, heat);
    const isAngry = line && chickenAppearance({ situation, line, isAudioPlaying: false }).mood === 'angry';
    const next = line ? { situation, place, heat, line, face: isAngry ? faces.take() : null } : null;
    setReaction(next);
    speak(next); // inside the tap that answered: phones only allow sound from there
  }

  /**
   * React to one graded answer; keeps the count of wrong answers in a row.
   * @param {{place: string, isCorrect: boolean, hadWrongAnswer: boolean, isListening: boolean, isSetFinished: boolean}} answer -
   *   see situationAfterAnswer
   * @returns {void}
   */
  function reactToAnswer({ place, ...answer }) {
    const next = situationAfterAnswer({ ...answer, wrongStreak: wrongStreak.current });
    wrongStreak.current = next.wrongStreak;
    noteWrongStreak(next.wrongStreak);
    react(next.situation, place);
  }

  /**
   * Removes the chicken, e.g. when the learner moves to another question.
   * @returns {void}
   */
  function dismiss() {
    stopSpeaking();
    setReaction(null);
  }

  /**
   * The learner starts the questions again: no chicken, and no wrong answers in a row.
   * @returns {void}
   */
  function startOver() {
    wrongStreak.current = 0;
    dismiss();
  }

  /**
   * The props of the reaction shown at one place.
   * @param {string} place - e.g. a question id
   * @returns {?object} null when the chicken is Off or stands elsewhere
   */
  function bubbleFor(place) {
    if (isSilenced || heat === CHICKEN_OFF || reaction?.place !== place) return null;
    const appearance = chickenAppearance({ ...reaction, isAudioPlaying });
    const picture = appearance.mood === 'angry' ? reaction.face : null;
    return { ...appearance, picture, situation: reaction.situation, onTap: () => speak(reaction) };
  }

  return { react, reactToAnswer, dismiss, startOver, bubbleFor, silenceUntilReload: silenceChickenUntilReload };
}

/**
 * The default of a screen that prepares nothing.
 * @returns {string[]} no situation
 */
function nothingUpcoming() {
  return [];
}
