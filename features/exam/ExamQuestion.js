'use client';

import { useTranslation } from '@/features/language/LanguageProvider';
// Chỉ hiển thị đáp án sau khi nộp bài.
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/shared/ui/atoms/Button';
import { Passage } from '@/features/exercises/Passage';
import { Badge } from '@/shared/ui/atoms/Badge';
import { partTitle } from './rules';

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
 * Băng của phần Listening: phát đúng một đoạn, một lần, rồi báo `onEnded`.
 *
 * Bên gọi đặt `key` theo đoạn băng, nên sang đoạn mới là component dựng lại
 * và tự phát. Không `controls`, không `loop`: phòng thi không có nút tua.
 *
 * Trình duyệt chặn tự phát khi trang chưa được bấm vào. Thường không xảy ra —
 * muốn vào màn này phải bấm "Thi" — nhưng nếu vẫn bị chặn thì hiện MỘT nút
 * "Bắt đầu phát". Đó là nút bắt đầu, không phải nút nghe lại: phát xong rồi
 * thì nút không bao giờ hiện lại.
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
