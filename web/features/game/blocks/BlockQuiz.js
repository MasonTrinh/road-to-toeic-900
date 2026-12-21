'use client';

import { useEffect, useRef } from 'react';
import { useGameAudio } from '../useGameAudio';
import { IconButton } from '@/shared/ui/atoms/IconButton';

const CONTINUE_AFTER_ANSWER_MS = 700; // how long the "Keep building" bar fills before the board comes back
const CONTINUE_AFTER_MISS_MS = 1800; // longer after a wrong answer, so the correct meaning can be read

/**
 * The word break shown after a line clear: one meaning question in a modal, then "Keep building" returns to the board.
 * @param {{question: object|null, phase: string, picked: string|null, missed: boolean, accent: string, onAnswer: Function, onContinue: Function}} props -
 *   The question (`{word, options}`), the game phase ('question' or 'answered' opens it), the picked option id, whether the answer was wrong, audio accent ('us'), and the two callbacks.
 * @returns {JSX.Element} The dialog element; it stays closed outside the question phases.
 */
export function BlockQuiz({ question, phase, picked, missed, accent, onAnswer, onContinue }) {
  const continueMs = missed ? CONTINUE_AFTER_MISS_MS : CONTINUE_AFTER_ANSWER_MS;
  const dialog = useRef(null);
  const open = phase === 'question' || phase === 'answered';
  const audio = useGameAudio(question?.word, accent, phase === 'question');
  useEffect(() => {
    if (open && !dialog.current.open) dialog.current.showModal();
    if (!open && dialog.current.open) dialog.current.close();
  }, [open]);
  useEffect(() => {
    if (phase !== 'answered') return;
    const timer = setTimeout(onContinue, continueMs);
    return () => clearTimeout(timer);
  }, [phase, onContinue, continueMs]);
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
                  phase !== 'answered'
                    ? ''
                    : option.id === question.word.id
                      ? 'is-correct'
                      : picked === option.id
                        ? 'is-wrong'
                        : ''
                }`}
                onClick={() => onAnswer(option)}
              >
                {option.meaningVi}
              </button>
            ))}
          </div>
          <div className="block-quiz-feedback" role="status">
            {phase !== 'answered'
              ? 'One try. A wrong answer locks two cells on your board.'
              : missed
                ? 'Not quite. Two cells on your board are now locked. Clear a full line to free them.'
                : 'Correct! Your board is ready.'}
          </div>
          <button
            type="button"
            className="arcade-primary arcade-next"
            disabled={phase !== 'answered'}
            onClick={onContinue}
            autoFocus={phase === 'answered'}
          >
            {phase === 'answered' && (
              <span className="arcade-next-fill" style={{ animationDuration: `${continueMs}ms` }} />
            )}
            <span>Keep building →</span>
          </button>
        </>
      )}
    </dialog>
  );
}
