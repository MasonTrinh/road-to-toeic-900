'use client';

import { useTranslation } from '@/features/language/LanguageProvider';
import { choiceText, spokenQuestion } from '@/features/questions/transcript';

export function QuestionCards({ questions, letters, resultOf, onPick, practice = false, disabled }) {
  const t = useTranslation();
  return questions.map((q, i) => {
    const result = resultOf(q, i);
    const solved = practice && result?.correct;
    const picked = solved ? q.answer : result?.picked;
    const graded = practice && q.answer && picked;
    const tone = graded ? (solved ? 'right' : 'wrong') : 'selected';
    const choices = letters || q.choices || Object.keys(q.options).sort();
    return (
      <section className="clip-question card" key={q.id} id={'clip-' + q.id}>
        <h3>
          <span data-tone={tone}>{q.no}</span>
          {q.stem ||
            q.question ||
            q.text ||
            (solved && spokenQuestion(q.transcript)) ||
            (q.image ? t('Choose the sentence that describes the photograph.') : t('Choose the best response.'))}
        </h3>
        <div className="clip-options">
          {choices.map((letter) => (
            <button
              type="button"
              key={letter}
              className="clip-option"
              aria-pressed={picked === letter}
              disabled={disabled || solved}
              data-tone={picked === letter ? tone : undefined}
              onClick={() => onPick(q, i, letter)}
            >
              <b>{letter}</b>
              <span>
                {q.options?.[letter] || (solved && choiceText(q.transcript, letter)) || t('Option {0}', [letter])}
              </span>
              {graded && picked === letter && <strong>{solved ? '✓' : '×'}</strong>}
            </button>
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
