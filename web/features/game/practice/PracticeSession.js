'use client';

import { useEffect, useRef, useState } from 'react';
import { useTimedGame } from '@/features/chicken/state/timedGame';
import { ChickenReaction } from '@/features/chicken/components/ChickenReaction';
import { useGameChicken } from '../useGameChicken';
import { makeRound, fillMask, normalizeAnswer, spellingDiff } from '../rules/practice';
import { ListenButton } from '../components/ListenButton';
import { PracticeResult } from './PracticeResult';

const ANSWER_KEYS = '1–4'; // keys that pick a meaning option
const AUTO_NEXT_CORRECT_MS = 1100; // pause after a correct answer before moving on
const AUTO_NEXT_MISSED_MS = 2400; // longer after a miss (sprint only), so the answer can be read

export function PracticeSession({ mode, words, accent, onMiss, onHome }) {
  const [round, setRound] = useState(() => makeRound(words, mode.id));
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [results, setResults] = useState([]);
  const [hint, setHint] = useState(false);
  const [heard, setHeard] = useState(false);
  const [finished, setFinished] = useState(false);
  const [remaining, setRemaining] = useState(60);
  const [autoPaused, setAutoPaused] = useState(false);
  const playButton = useRef(null);
  const advancing = useRef(false);
  const deadline = useRef(null);
  const locked = useRef(false);
  const input = useRef(null);
  const sprint = mode.id === 'sprint';
  const chicken = useGameChicken({ isTimed: sprint, isNearEnd: index + 1 >= round.length });
  useTimedGame(sprint && !finished);
  const gaps = mode.id === 'gaps';
  const meaning = mode.id === 'meaning';
  const question = round[index];
  const correctCount = results.filter((r) => r.correct).length;

  useEffect(() => {
    if (!sprint || finished) return;
    const timer = setInterval(() => {
      if (!deadline.current) return;
      const left = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
      setRemaining(left);
      if (!left) {
        locked.current = true;
        setFinished(true);
      }
    }, 150);
    return () => clearInterval(timer);
  }, [sprint, finished]);

  useEffect(() => {
    advancing.current = false;
    if (!meaning && window.matchMedia('(min-width: 768px)').matches) input.current?.focus();
  }, [index, meaning]);

  useEffect(() => {
    if (!feedback || autoPaused || finished || (!feedback.correct && !sprint)) return;
    const timer = setTimeout(() => next(), feedback.correct ? AUTO_NEXT_CORRECT_MS : AUTO_NEXT_MISSED_MS);
    return () => clearTimeout(timer);
  }, [feedback, autoPaused, finished, sprint]);

  useEffect(() => {
    if (finished) return;
    const keydown = (event) => {
      if (event.altKey && event.code === 'KeyR') {
        event.preventDefault();
        playButton.current?.click();
        return;
      }
      if (event.isComposing || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
      const editing = event.target.closest?.('input,textarea,select,[contenteditable="true"]');
      if (event.key === 'Enter' && feedback && !event.target.closest?.('button')) {
        event.preventDefault();
        next();
      } else if (event.code === 'Space' && !editing && !event.target.closest?.('button')) {
        event.preventDefault();
        playButton.current?.click();
      } else if (meaning && !editing && /^[1-4]$/.test(event.key) && !feedback && heard) {
        const option = question?.options[Number(event.key) - 1];
        if (option) {
          event.preventDefault();
          submit(option);
        }
      }
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  });

  function restart(missed) {
    chicken.startOver();
    setRound(makeRound(missed || words, mode.id));
    setIndex(0);
    setTyped('');
    setFeedback(null);
    setResults([]);
    setHint(false);
    setHeard(false);
    setFinished(false);
    setRemaining(60);
    deadline.current = null;
    locked.current = false;
    advancing.current = false;
    setAutoPaused(false);
  }

  function submit(option) {
    if (
      locked.current ||
      feedback ||
      !heard ||
      !question ||
      (sprint && deadline.current && Date.now() >= deadline.current)
    )
      return;
    const answer = meaning ? option?.word : gaps ? fillMask(question.mask, typed) : typed;
    if (!answer?.trim()) return;
    locked.current = true;
    const correct = meaning
      ? option.id === question.word.id
      : normalizeAnswer(answer) === normalizeAnswer(question.word.word);
    const result = { word: question.word, correct, answer, hinted: hint };
    setFeedback(result);
    setResults((previous) => [...previous, result]);
    if (!correct) onMiss(question.word, !meaning);
    if (!sprint) chicken.answer({ isCorrect: correct }); // a running clock: no chicken before the result
  }

  function next() {
    if (advancing.current) return;
    advancing.current = true;
    chicken.dismiss();
    if (index + 1 >= round.length) {
      setFinished(true);
      return;
    }
    setIndex((i) => i + 1);
    setTyped('');
    setFeedback(null);
    setHint(false);
    setHeard(false);
    setAutoPaused(false);
    locked.current = false;
    if (window.matchMedia('(min-width: 768px)').matches) input.current?.focus();
  }

  if (finished) return <PracticeResult results={results} sprint={sprint} onRetry={restart} onHome={onHome} />;
  if (!question)
    return (
      <div className="arcade-empty">
        <h2>No words available yet</h2>
        <button className="arcade-secondary" onClick={onHome}>
          Back to games
        </button>
      </div>
    );
  const autoNext = Boolean(feedback) && (feedback.correct || sprint) && !autoPaused;
  const diff = feedback && !feedback.correct && !meaning ? spellingDiff(feedback.answer, question.word.word) : [];
  const missingCount = [...question.mask].filter((c) => c === '_').length;

  return (
    <section className="arcade-session">
      <header className="arcade-session-top">
        <button type="button" className="arcade-exit" onClick={onHome} aria-label="Back to games">
          ←
        </button>
        <div>
          <span className="arcade-eyebrow">{mode.tag}</span>
          <h1>{mode.title}</h1>
        </div>
        <span className={`arcade-counter ${sprint && remaining <= 10 ? 'is-urgent' : ''}`}>
          {sprint ? `${remaining}s` : `${index + 1} / ${round.length}`}
        </span>
      </header>
      <div
        className="arcade-progress"
        role="progressbar"
        aria-label="Session progress"
        aria-valuemin={0}
        aria-valuemax={sprint ? 60 : round.length}
        aria-valuenow={sprint ? 60 - remaining : index}
      >
        <span style={{ width: `${sprint ? ((60 - remaining) / 60) * 100 : (index / round.length) * 100}%` }} />
      </div>
      <div className="arcade-exercise">
        <div className="arcade-listening-prompt">
          <span className="arcade-eyebrow">TUNE IN. YOU HAVE GOT THIS.</span>
          <ListenButton
            word={question.word}
            accent={accent}
            buttonRef={playButton}
            onPlaying={() => {
              setHeard(true);
              if (sprint && !deadline.current) deadline.current = Date.now() + 60000;
            }}
            onStop={() => {
              setHeard(false);
            }}
            onPlayingChange={chicken.setWordPlaying}
          />
          <div
            className={`arcade-reveal ${feedback ? (feedback.correct ? 'is-correct' : 'is-wrong') : 'is-idle'} ${
              chicken.isOn && !sprint ? 'has-chicken' : ''
            }`}
          >
            {feedback ? (
              <div id="practice-feedback" role="status">
                <span className="arcade-reveal-chip">{feedback.correct ? 'Correct' : 'Almost'}</span>
                {(feedback.correct || meaning) && <strong lang="en">{question.word.word}</strong>}
                <span className="arcade-reveal-meaning">{question.word.meaningVi}</span>
                {!feedback.correct && !meaning && (
                  <div className="arcade-spelling-diff" aria-label="Spelling correction">
                    {diff.map((part, i) => (
                      <span key={i} className={`diff-${part.kind}`}>
                        {part.kind === 'extra' ? <del>{part.typed}</del> : part.answer}
                      </span>
                    ))}
                  </div>
                )}
                {/* The chicken takes this sentence's place, so the box keeps its height. */}
                {!feedback.correct && !chicken.bubble && <small>Saved for another practice. You will get there.</small>}
                {feedback.correct && hint && <small>Correct with a hint. Keep going!</small>}
              </div>
            ) : (
              <>
                <span className="arcade-reveal-mark" aria-hidden="true">
                  ?
                </span>
                {sprint && <p>The clock starts when your first audio plays.</p>}
              </>
            )}
            {chicken.bubble && (
              <div className="arcade-chick">
                <ChickenReaction {...chicken.bubble} />
              </div>
            )}
          </div>
        </div>

        <div className={`arcade-response ${meaning ? '' : 'is-typing'}`}>
          {gaps && (
            <div className="arcade-letter-slots" aria-label="Word with missing letters">
              {[...question.mask].map((letter, i) => (
                <span className={letter === ' ' ? 'is-space' : letter === '_' ? 'is-blank' : ''} key={i}>
                  {letter === '_' ? '·' : letter}
                </span>
              ))}
            </div>
          )}
          {meaning ? (
            <div className="arcade-meaning-options">
              {question.options.map((option, i) => (
                <button
                  type="button"
                  key={option.id}
                  disabled={Boolean(feedback) || !heard}
                  className={`arcade-meaning-option ${
                    feedback && option.id === question.word.id
                      ? 'is-correct'
                      : feedback && option.word === feedback.answer && !feedback.correct
                        ? 'is-wrong'
                        : ''
                  }`}
                  onClick={() => submit(option)}
                >
                  <span>{'ABCD'[i]}</span>
                  {option.meaningVi}
                </button>
              ))}
            </div>
          ) : (
            <form
              id="practice-form"
              onSubmit={(event) => {
                event.preventDefault();
                feedback ? next() : submit();
              }}
            >
              <label className="arcade-input-label" htmlFor="practice-answer">
                {gaps ? 'Type only the missing letters, in order' : 'Write your answer'}
              </label>
              <input
                ref={input}
                id="practice-answer"
                className={`arcade-answer ${feedback ? (feedback.correct ? 'is-correct' : 'is-wrong') : ''}`}
                value={typed}
                onChange={(event) => setTyped(gaps ? event.target.value.replace(/\s/g, '') : event.target.value)}
                placeholder={gaps ? `${missingCount} missing letters` : 'Type what you hear…'}
                readOnly={Boolean(feedback)}
                aria-describedby={feedback ? 'practice-feedback' : undefined}
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete="off"
                spellCheck={false}
                enterKeyHint={feedback ? 'next' : 'done'}
              />
              {gaps && typed && (
                <p className="arcade-word-preview" aria-live="polite">
                  {fillMask(question.mask, typed)}
                </p>
              )}
              <div className={`arcade-hint-row ${feedback ? 'is-hidden' : ''}`}>
                <button type="button" onClick={() => setHint(!hint)}>
                  {hint ? 'Hide meaning hint' : 'Need a meaning hint?'}
                </button>
                {hint && <span>{question.word.meaningVi}</span>}
              </div>
            </form>
          )}

          {/* Always the same slot, so revealing the answer never changes the card's height. */}
          <div className="arcade-next-slot">
            {feedback ? (
              <button type="button" className="arcade-primary arcade-check arcade-next" onClick={next}>
                {autoNext && (
                  <span
                    className="arcade-next-fill"
                    style={{ animationDuration: `${feedback.correct ? AUTO_NEXT_CORRECT_MS : AUTO_NEXT_MISSED_MS}ms` }}
                  />
                )}
                <span>
                  {index + 1 >= round.length ? 'See results' : 'Next word'} <span aria-hidden="true">→</span>
                </span>
              </button>
            ) : meaning ? (
              <button type="button" className="arcade-primary arcade-check" disabled>
                Next word <span aria-hidden="true">→</span>
              </button>
            ) : (
              <button
                className="arcade-primary arcade-check"
                type="submit"
                form="practice-form"
                disabled={!typed.trim() || !heard}
              >
                Check answer <span aria-hidden="true">→</span>
              </button>
            )}
            <div className="arcade-stay">
              {autoNext ? (
                <>
                  <span className="visually-hidden" role="status">
                    Moving to the next word…
                  </span>
                  <button type="button" onClick={() => setAutoPaused(true)}>
                    Stay on this word
                  </button>
                </>
              ) : (
                !heard && !feedback && <p className="arcade-start-hint">Tap play to listen first.</p>
              )}
            </div>
          </div>
        </div>
      </div>
      <footer className="arcade-session-footer">
        <span>Correct answers: {correctCount}</span>
        <span>
          {(question.word.voice?.[accent] ? accent : question.word.voice?.us ? 'us' : 'uk') === 'uk'
            ? 'British audio'
            : 'American audio'}
        </span>
      </footer>
      <p className="arcade-keyboard-hints">
        <kbd>Alt R</kbd> Replay audio <span>·</span> <kbd>Enter</kbd> Check or continue{' '}
        {meaning && (
          <>
            <span>·</span>
            <kbd>{ANSWER_KEYS}</kbd> Choose an answer
          </>
        )}
      </p>
    </section>
  );
}
