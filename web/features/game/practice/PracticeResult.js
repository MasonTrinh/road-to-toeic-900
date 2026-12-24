'use client';

import { ResultChicken } from '@/features/chicken/components/ResultChicken';
import { Speak } from '@/shared/ui/molecules/Speak';
import { GameArt } from '../components/GameArt';

export function PracticeResult({ results, sprint, onRetry, onHome }) {
  const right = results.filter((r) => r.correct).length;
  const missed = [...new Map(results.filter((r) => !r.correct).map((r) => [r.word.id, r.word])).values()];
  return (
    <section className="arcade-result">
      <div className="arcade-result-art arcade-tone-mint">
        <GameArt kind={sprint ? 'sprint' : 'spell'} />
      </div>
      <span className="arcade-eyebrow">SESSION COMPLETE</span>
      <h1>Results</h1>
      <ResultChicken situation="setDone" />
      {missed.length > 0 && <p>These words are saved to your review list.</p>}
      <div className="arcade-result-stats">
        <div>
          <strong>
            {right}
            <small> / {results.length}</small>
          </strong>
          <span>Correct answers</span>
        </div>
        <div>
          <strong>
            {results.length ? Math.round((right / results.length) * 100) : 0}
            <small>%</small>
          </strong>
          <span>Accuracy</span>
        </div>
        <div>
          <strong>{missed.length}</strong>
          <span>Words to revisit</span>
        </div>
      </div>
      {missed.length > 0 && (
        <div className="arcade-review-list">
          <h2>Words to revisit</h2>
          <p>These words are saved to your review list.</p>
          {missed.map((word) => (
            <div className="arcade-review-word" key={word.id}>
              <div>
                <strong>{word.word}</strong>
                <span>{word.meaningVi}</span>
              </div>
              <Speak text={word.word} src={word.voice?.us || word.voice?.uk} />
            </div>
          ))}
        </div>
      )}
      <div className="arcade-result-actions">
        <button className="arcade-primary" type="button" onClick={() => onRetry(missed.length ? missed : null)}>
          {missed.length ? 'Practice missed words' : 'Play another round'} <span aria-hidden="true">→</span>
        </button>
        <button className="arcade-secondary" type="button" onClick={onHome}>
          Back to games
        </button>
      </div>
    </section>
  );
}
