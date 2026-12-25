'use client';

// Result of one exam attempt.
//
// Each section is scored SEPARATELY, not merged into one number: the real test also gives
// separate Listening and Reading scores, and you can only fix what you know is weak.
//
// Shows the NUMBER OF CORRECT ANSWERS, not a 10-990 score. ETS does not publish the
// conversion table, so any "you scored 720" would be made up.

import { useState } from 'react';
import { examSituation } from '@road-to-toeic/shared/angryChicken/reactions.js';
import { PERCENT_MAX } from '@road-to-toeic/shared/customer.js';
import { ResultChicken } from '@/features/chicken/components/ResultChicken';
import { Badge } from '@/shared/ui/atoms/Badge';
import { Button } from '@/shared/ui/atoms/Button';
import { Card } from '@/shared/ui/atoms/Card';
import { Progress } from '@/shared/ui/atoms/Progress';
import { Modal } from '@/shared/ui/organisms/Modal';
import { Pagination } from '@/shared/ui/molecules/Pagination';
import { ExamQuestion } from './ExamQuestion';
import { ShareButton } from '@/features/share/components/ShareButton';
import { examShare } from '@/features/share/rules/practiceShare';
import { partTitle } from '@road-to-toeic/shared/exam/parts.js';
import { sectionScores } from '../rules/sectionScores';

/** Score per Part, in test order. Answers with no recorded Part (old attempts) are skipped. */
function byPart(attempt) {
  const out = new Map();
  for (const a of attempt.answers) {
    if (!a.part) continue;
    const row = out.get(a.part) || { part: a.part, count: 0, correct: 0 };
    row.count++;
    if (a.picked === a.answer) row.correct++;
    out.set(a.part, row);
  }
  return [...out.values()].sort((x, y) => x.part - y.part);
}

/**
 * The score of an attempt and every question of it.
 * @param {{attempt: object, questions?: object[], onAgain?: () => void, onBack: () => void, roomId?: string}} props -
 *   without `onAgain` there is one button, back to the board of the room `roomId`
 * @returns {JSX.Element} The result.
 */
export function ExamResult({ attempt, questions = [], onAgain, onBack, roomId }) {
  const [selected, setSelected] = useState(null);
  const [page, setPage] = useState(0);
  const pageSize = 9;
  const question = selected && questions.find((q) => q.id === selected.id);
  const sections = sectionScores(attempt);
  const parts = byPart(attempt);
  const correct = attempt.answers.filter((a) => a.picked === a.answer).length;
  const blank = attempt.answers.filter((a) => !a.picked).length;

  return (
    <div className="exam-result">
      <div className="exam-result-summary">
        <ResultChicken
          situation={examSituation(attempt.answers)}
          renderAction={(bubble) => (
            <ShareButton share={examShare(attempt, sections)} bubble={bubble} label="Share my result" roomId={roomId} />
          )}
        />
        <Card className="exam-score">
          <span className="eyebrow">
            {attempt.label}
            {attempt.learner ? ` · ${attempt.learner}` : ''}
          </span>
          <b className="exam-score-big">
            {correct}/{attempt.total}
          </b>
          <span className="caption">correct answers</span>
          <Progress percent={(correct / attempt.total) * PERCENT_MAX} label="Accuracy" />
          {blank > 0 && (
            <p className="caption">
              {blank} unanswered questions. In the actual test, unanswered questions count as incorrect, so make a guess
              rather than leave them blank.
            </p>
          )}
        </Card>

        {/* Only shown when the test has more than one section: for a Listening-only
          attempt, a "by section" table with a single row is just noise. */}
        {sections.length > 1 && (
          <Card>
            <span className="eyebrow">By section</span>
            <div className="exam-sections">
              {sections.map((s) => (
                <div key={s.label} className="exam-section-score">
                  <b>{s.label}</b>
                  <span className="exam-section-num">
                    {s.correct}/{s.count}
                  </span>
                  <Progress percent={(s.correct / s.count) * 100} size="sm" />
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* By Part: knowing the weak Part tells you which one to practice. */}
        {parts.length > 1 && (
          <Card>
            <span className="eyebrow">By part</span>
            <div className="exam-sections">
              {parts.map((p) => (
                <div key={p.part} className="exam-section-score">
                  <b>{partTitle(p.part)}</b>
                  <span className="exam-section-num">
                    {p.correct}/{p.count}
                  </span>
                  <Progress percent={(p.correct / p.count) * 100} size="sm" />
                  <Button
                    size="sm"
                    className="exam-section-practise"
                    href={`/practice/${p.part}`}
                    aria-label={`Practise Part ${p.part}`}
                  >
                    Practise
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
      <Card className="review-card">
        <span className="eyebrow">Question review</span>
        <p className="caption">Select an incorrect or unanswered question to review it and see the correct answer.</p>
        {sections
          .filter((s) => s.from < (page + 1) * pageSize && s.from + s.count > page * pageSize)
          .map((s) => (
            <div key={s.label} className="exam-review">
              {sections.length > 1 && <span className="caption">{s.label}</span>}
              {s.answers.map((a, i) => {
                const position = s.from + i;
                if (position < page * pageSize || position >= (page + 1) * pageSize) return null;
                const ok = a.picked === a.answer;
                const Row = ok ? 'div' : 'button';
                return (
                  <Row
                    key={a.id}
                    className={`exam-review-row ${ok ? '' : 'exam-review-trigger'}`}
                    {...(!ok && {
                      type: 'button',
                      onClick: () => setSelected({ ...a, no: a.no ?? s.from + i + 1 }),
                      'aria-label': `Review question ${a.no ?? s.from + i + 1}`,
                      'aria-haspopup': 'dialog',
                    })}
                  >
                    <span className="exam-review-no">{a.no ?? s.from + i + 1}</span>
                    <Badge tone={ok ? 'success' : 'danger'}>
                      {ok ? 'correct' : a.picked ? 'incorrect' : 'unanswered'}
                    </Badge>
                    <span className="caption">
                      Your answer {a.picked || '—'} · Correct answer {a.answer}
                    </span>
                  </Row>
                );
              })}
            </div>
          ))}
        <Pagination page={page} total={attempt.answers.length} pageSize={pageSize} onChange={setPage} />
      </Card>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Answer to question ${selected?.no ?? ''}`}
      >
        {selected && (
          <div className="stack exam-answer-review">
            <p>
              {selected.picked ? `Your answer ${selected.picked}` : 'You left this question unanswered'}
              {' · '}
              Correct answer: <b>{selected.answer}</b>
            </p>
            {question && (
              <>
                <ExamQuestion question={{ ...question, answer: selected.answer }} picked={selected.picked} />
                {question.audio && (
                  <audio
                    key={question.id}
                    controls
                    src={question.audio}
                    preload="none"
                    aria-label="Replay question audio"
                  />
                )}
                {question.script?.length > 0 && (
                  <div className="script-list">
                    <span className="eyebrow">Transcript</span>
                    {question.script.map((line, i) => (
                      <p key={i}>{line.text}</p>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </Modal>

      <div className="exam-actions">
        {onAgain ? (
          <>
            <Button variant="primary" onClick={onAgain}>
              Retake test
            </Button>
            <Button onClick={onBack}>Choose another test</Button>
          </>
        ) : (
          <Button variant="primary" onClick={onBack}>
            Back to the board
          </Button>
        )}
      </div>
    </div>
  );
}
