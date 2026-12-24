'use client';

import { useEffect, useRef, useState } from 'react';
import { ChickenReaction } from '@/features/chicken/components/ChickenReaction';
import { ResultChicken } from '@/features/chicken/components/ResultChicken';
import { useGameChicken } from '../useGameChicken';
import { makeMatchBoard, matchPair } from '../rules/practice';
import { GameArt } from '../components/GameArt';

const INSTRUCTIONS = 'Pick a word and its meaning. Make every pair disappear.';

const LAST_CARDS = 4; // two pairs: the last answer that can still be wrong

/**
 * Match the cards: pair each word with its meaning.
 * @param {{words: object[], accent: string, onHome: () => void, onMiss: (word: object) => void, onFinish?: () => void,
 *   isStudySession?: boolean}} props - The words, the voice, what leaving, a wrong pair and a cleared board do.
 *   `isStudySession`: a learner's own game, not a demo, so the chicken takes part.
 * @returns {JSX.Element} The game.
 */
export function MatchGame({ words, accent, onHome, onMiss, onFinish, isStudySession = false }) {
  const [board, setBoard] = useState(() => makeMatchBoard(words));
  const [selected, setSelected] = useState(null);
  const [matched, setMatched] = useState([]);
  const [feedback, setFeedback] = useState(null);
  const [mistakes, setMistakes] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const started = useRef(null);
  const timeout = useRef(null);
  const audio = useRef(null);
  const locked = useRef(false);
  const isNearEnd = board.length - matched.length <= LAST_CARDS;
  const chicken = useGameChicken({ isEnabled: isStudySession, isNearEnd });
  const complete = board.length > 0 && matched.length === board.length;

  useEffect(() => {
    const player = new Audio();
    audio.current = player;
    player.onended = player.onerror = () => chicken.setWordPlaying(false);
    return () => {
      clearTimeout(timeout.current);
      player.pause();
      player.removeAttribute('src');
    };
  }, []);
  useEffect(() => {
    if (!running || complete) return;
    const clock = setInterval(() => setElapsed((Date.now() - started.current) / 1000), 100);
    return () => clearInterval(clock);
  }, [running, complete]);

  function startAgain() {
    clearTimeout(timeout.current);
    audio.current?.pause();
    chicken.setWordPlaying(false);
    chicken.startOver();
    setBoard(makeMatchBoard(words));
    setSelected(null);
    setMatched([]);
    setFeedback(null);
    setMistakes(0);
    setElapsed(0);
    setRunning(false);
    setAudioError(false);
    started.current = null;
    locked.current = false;
  }
  function pronounce(word) {
    const player = audio.current;
    const src = word.voice?.[accent] || word.voice?.us || word.voice?.uk;
    if (!player || !src) return false;
    player.pause();
    player.src = src;
    setAudioError(false);
    chicken.setWordPlaying(true);
    player.play().catch(() => {
      if (!player.src.endsWith(src)) return; // another card took the player over
      setAudioError(true);
      chicken.setWordPlaying(false);
    });
    return true;
  }
  function choose(card) {
    if (locked.current || matched.includes(card.id) || complete) return;
    if (!started.current) {
      started.current = Date.now();
      setRunning(true);
    }
    const isAudioStarting = card.side === 'en' && pronounce(card.word);
    if (selected?.id === card.id) {
      setSelected(null);
      return;
    }
    // Tapping another card on the same side changes your selection; it is not a mistake.
    if (!selected || selected.side === card.side) {
      setSelected(card);
      return;
    }
    locked.current = true;
    const correct = matchPair(selected, card);
    const ids = [selected.id, card.id];
    setFeedback({ correct, ids });
    chicken.answer({ isCorrect: correct, isAudioStarting });
    if (!correct) {
      setMistakes((n) => n + 1);
      onMiss(selected.word);
      onMiss(card.word);
    }
    timeout.current = setTimeout(
      () => {
        if (correct) {
          const next = [...matched, ...ids];
          setMatched(next);
          if (next.length === board.length) {
            setElapsed((Date.now() - started.current) / 1000);
            setRunning(false);
            audio.current?.pause();
            onFinish?.();
          }
        }
        setFeedback(null);
        setSelected(null);
        locked.current = false;
      },
      correct ? 280 : 650,
    );
  }

  if (complete)
    return (
      <section className="arcade-result">
        <div className="arcade-result-art arcade-tone-sky">
          <GameArt kind="match" />
        </div>
        <span className="arcade-eyebrow">BOARD CLEARED</span>
        <h1>A perfect pair. Again and again.</h1>
        <p>Every match makes these words a little more familiar.</p>
        {isStudySession && <ResultChicken situation="setDone" />}
        <div className="arcade-result-stats">
          <div>
            <strong>
              {elapsed.toFixed(1)}
              <small>s</small>
            </strong>
            <span>Your time</span>
          </div>
          <div>
            <strong>{board.length / 2}</strong>
            <span>Pairs matched</span>
          </div>
          <div>
            <strong>{mistakes}</strong>
            <span>Mismatches</span>
          </div>
        </div>
        <div className="arcade-result-actions">
          <button type="button" className="arcade-primary" onClick={startAgain}>
            Shuffle and play again <span aria-hidden="true">→</span>
          </button>
          <button type="button" className="arcade-secondary" onClick={onHome}>
            Back to games
          </button>
        </div>
      </section>
    );

  return (
    <section className="arcade-match">
      <header className="arcade-session-top">
        <button type="button" className="arcade-exit" onClick={onHome} aria-label="Back to games">
          ←
        </button>
        <div>
          <span className="arcade-eyebrow">A LITTLE MEMORY WORKOUT</span>
          <h1>Match the cards</h1>
        </div>
        <span className="arcade-counter" role="timer" aria-label="Elapsed time">
          {elapsed.toFixed(1)}s
        </span>
      </header>
      <div className={`arcade-match-instructions ${chicken.isOn ? 'has-chicken' : ''}`}>
        {/* Above the tiles, so it shows without scrolling; its room is kept, so the tiles never move. */}
        {chicken.isOn ? (
          <div className="arcade-match-chick">
            {chicken.bubble ? <ChickenReaction {...chicken.bubble} /> : <p>{INSTRUCTIONS}</p>}
          </div>
        ) : (
          <p>{INSTRUCTIONS}</p>
        )}
        <span>
          {matched.length / 2} / {board.length / 2} pairs
        </span>
      </div>
      <div className="arcade-match-board" aria-label="Word and meaning cards">
        {board.map((card) => {
          const gone = matched.includes(card.id);
          const active = feedback?.ids.includes(card.id);
          return (
            <button
              key={card.id}
              type="button"
              className={`arcade-match-tile ${gone ? 'is-matched' : ''} ${
                selected?.id === card.id ? 'is-selected' : ''
              } ${active ? (feedback.correct ? 'is-correct' : 'is-wrong') : ''}`}
              disabled={gone || Boolean(feedback)}
              tabIndex={gone ? -1 : 0}
              aria-pressed={selected?.id === card.id}
              aria-hidden={gone ? true : undefined}
              onClick={() => choose(card)}
            >
              {!gone && (
                <>
                  <span className="arcade-match-side">
                    {card.side === 'en' ? 'EN' : 'VI'} {card.side === 'en' && <span aria-hidden="true">♫</span>}
                  </span>
                  <span lang={card.side === 'en' ? 'en' : 'vi'}>{card.label}</span>
                </>
              )}
            </button>
          );
        })}
      </div>
      <div className="arcade-match-footer">
        <span role="status">
          {feedback
            ? (feedback.correct ? 'A match! Keep going.' : 'Not this pair. Try another.')
            : (running ? 'Find your next pair.' : 'The timer starts with your first card.')}
        </span>
        <span>
          Mismatches: {mistakes}
        </span>
      </div>
      {audioError && (
        <p className="arcade-audio-error" role="alert">
          Audio could not play. Tap the English card to try again.
        </p>
      )}
      <p className="arcade-footnote">English cards speak when you tap them.</p>
    </section>
  );
}
