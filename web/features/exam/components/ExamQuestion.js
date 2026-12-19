'use client';

import { useTranslation } from '@/features/language/LanguageProvider';
// ExamQuestion reveals the answer: only for review after submitting.
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/shared/ui/atoms/Button';
import { Passage } from '@/features/questions/Passage';
import { Badge } from '@/shared/ui/atoms/Badge';
import { partTitle } from '../rules/parts';

export function ExamQuestion({ question, picked }) {
  const t = useTranslation();
  return (
    <div className="exam-q">
      <span className="eyebrow">
        {t('Question')} {question.no} · {t(partTitle(question.part))}
      </span>

      {question.passage && <div className="exam-passage"><Passage passage={question.passage} /></div>}

      {question.graphic && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="exam-graphic" src={question.graphic} alt={t('Illustration for the listening passage')} />
      )}

      {question.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="exam-photo" src={question.image} alt="" />
      )}

      {question.stem && <p className="exam-stem">{question.stem}</p>}

      <div className="exam-options">
        {question.choices.map((letter) => (
          <div
            key={letter}
            className={`exam-option exam-option-review ${letter === question.answer ? 'is-correct' : picked === letter ? 'is-wrong' : ''}`}
          >
            <span className="exam-option-letter">{letter}</span>
            <span>
              {question.options?.[letter] || question.script?.find((line) => line.text.startsWith(`${letter}. `))?.text.slice(3)}
            </span>
            {letter === question.answer && <Badge tone="success">{t('Correct answer')}</Badge>}
            {picked === letter && <Badge tone="danger">{t('Your answer')}</Badge>}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Listening audio: plays one clip once, then calls `onEnded`.
 *
 * The caller sets `key` per clip, so a new clip remounts the component and
 * autoplays. No `controls`, no `loop`: an exam room has no seek button.
 *
 * Browsers block autoplay until the page has been clicked. That is unlikely here
 * (reaching this screen takes a click), but if it happens ONE "Start audio"
 * button appears. It starts, it does not replay: once playback works it is gone.
 */
export function Tape({ src, onEnded }) {
  const t = useTranslation();
  const ref = useRef(null);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    ref.current?.play().catch(() => setBlocked(true));
  }, [src]);

  const start = () => {
    setBlocked(false);
    ref.current?.play().catch(() => setBlocked(true));
  };

  return (
    <div className="exam-audio">
      <audio ref={ref} src={src} preload="auto" onEnded={onEnded} />
      {blocked ? (
        <Button size="sm" variant="primary" onClick={start}>
          {t('Start audio')}
        </Button>
      ) : (
        <span className="caption">{t('Audio is playing — listen once, no seeking')}</span>
      )}
    </div>
  );
}
