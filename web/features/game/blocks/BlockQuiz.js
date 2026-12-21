'use client';

import { useEffect, useRef } from 'react';
import { useGameAudio } from '../useGameAudio';
import { IconButton } from '@/shared/ui/atoms/IconButton';

const CONTINUE_AFTER_ANSWER_MS = 700; // how long the "Keep building" bar fills before the board comes back

/**
 * The word break shown after a line clear: one meaning question in a modal, then "Keep building" returns to the board.
 * @param {{question: object|null, phase: string, picked: string|null, attempts: number, accent: string, onAnswer: Function, onContinue: Function}} props -
 *   The question (`{word, options}`), the game phase ('question' or 'answered' opens it), the picked option id, wrong tries so far, audio accent ('us'), and the two callbacks.
 * @returns {JSX.Element} The dialog element; it stays closed outside the question phases.
 */
export function BlockQuiz({ question, phase, picked, attempts, accent, onAnswer, onContinue }) {
  const dialog = useRef(null);
  const open = phase === 'question' || phase === 'answered';
  const audio = useGameAudio(question?.word, accent, phase === 'question');
  useEffect(() => {
    if (open && !dialog.current.open) dialog.current.showModal();
    if (!open && dialog.current.open) dialog.current.close();
  }, [open]);
  useEffect(() => {
    if (phase !== 'answered') return;
    const timer = setTimeout(onContinue, CONTINUE_AFTER_ANSWER_MS);
    return () => clearTimeout(timer);
  }, [phase, onContinue]);
  return (
    <dialog
      className="block-quiz"
      ref={dialog}
      aria-labelledby="block-quiz-title"
      aria-describedby="block-quiz-help"
      onCancel={(event) => event.preventDefault()}
    >
      <span className="arcade-eyebrow">A little word break</span>
      <h2 id="block-quiz-title">One answer, then back to the blocks.</h2>
      <p id="block-quiz-help">Listen and choose the meaning. A wrong answer costs no points.</p>
      {question && (
        <>
          <div className="block-quiz-word">
            <strong lang="en">{question.word.word}</strong>
            <IconButton onClick={() => audio.play()} aria-label="Play word audio">
              ♫
            </IconButton>
          </div>
          {audio.error && (
            <p className="arcade-audio-error" role="status">
              Audio could not play. Check your connection and tap play again.
            </p>
          )}
          <div className="block-quiz-options">
            {question.options.map((option) => (
              <button
                type="button"
                key={option.id}
                disabled={phase === 'answered'}
                className={`arcade-meaning-option ${
                  picked === option.id ? (phase === 'answered' ? 'is-correct' : 'is-wrong') : ''
                }`}
                onClick={() => onAnswer(option)}
              >
                {option.meaningVi}
              </button>
            ))}
          </div>
          <div className="block-quiz-feedback" role="status">
            {phase === 'answered' ? (
              'Correct! Your board is ready.'
            ) : attempts > 0 ? (
              <>
                Try again. Here is a hint: <b>{question.word.meaningVi}</b>
              </>
            ) : (
              'Answer correctly to keep building.'
            )}
          </div>
          <button
            type="button"
            className="arcade-primary arcade-next"
            disabled={phase !== 'answered'}
            onClick={onContinue}
            autoFocus={phase === 'answered'}
          >
            {phase === 'answered' && (
              <span className="arcade-next-fill" style={{ animationDuration: `${CONTINUE_AFTER_ANSWER_MS}ms` }} />
            )}
            <span>Keep building →</span>
          </button>
        </>
      )}
    </dialog>
  );
}
