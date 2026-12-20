'use client';

import { useTranslation } from '@/features/language/LanguageProvider';
import { AnswerOption } from '@/shared/ui/molecules/AnswerOption';
import { choiceText, spokenQuestion } from '@/features/questions/transcript';

const GRID_PARTS = [5, 6];

/**
 * The question cards of one group, one AnswerOption per choice. Part 5 and 6 lay options out 2x2.
 * @param {{questions: object[], part?: number, letters?: string[], resultOf: Function, onPick: Function, practice?: boolean, disabled?: boolean}} props - Cards and callbacks.
 * @returns {JSX.Element[]} One section per question.
 */
export function QuestionCards({ questions, part, letters, resultOf, onPick, practice = false, disabled }) {
  const t = useTranslation();
  return questions.map((q, i) => {
    const result = resultOf(q, i);
    const solved = practice && result?.correct;
    const picked = solved ? q.answer : result?.picked;
    const graded = practice && q.answer && picked;
    const tone = graded ? (solved ? 'right' : 'wrong') : 'selected';
    const section = q.part ?? part;
    const choices = letters || q.choices || Object.keys(q.options).sort();
    return (
      <section className="clip-question card" key={q.id} id={'clip-' + q.id} data-part={section}>
        <h3>
          <span data-tone={tone}>{q.no}</span>
          {q.stem ||
            q.question ||
            q.text ||
            (solved && spokenQuestion(q.transcript)) ||
            (q.image ? t('Choose the sentence that describes the photograph.') : t('Choose the best response.'))}
        </h3>
        <div className={GRID_PARTS.includes(section) ? 'clip-options clip-options-grid' : 'clip-options'}>
          {choices.map((letter) => (
            <AnswerOption
              key={letter}
              letter={letter}
              state={
                picked === letter ? (tone === 'right' ? 'correct' : tone === 'wrong' ? 'wrong' : 'selected') : 'default'
              }
              disabled={disabled || solved}
              onClick={() => onPick(q, i, letter)}
            >
              {q.options?.[letter] || (solved && choiceText(q.transcript, letter)) || t('Option {0}', [letter])}
              {graded && picked === letter && <strong className="clip-option-mark">{solved ? '✓' : '×'}</strong>}
            </AnswerOption>
          ))}
        </div>
        {practice && (
          <small role="status" data-tone={tone}>
            {!q.answer
              ? picked
                ? t('Answer {0} saved. Not graded: the official answer key is unavailable.', [picked])
                : t('No answer key')
              : graded
                ? solved
                  ? t('Correct on try {0}', [result.tries])
                  : t('Incorrect. Try again.')
                : null}
          </small>
        )}
      </section>
    );
  });
}
