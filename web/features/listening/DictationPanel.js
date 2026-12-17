'use client';

import { useTranslation } from '@/features/language/LanguageProvider';
import { Notice } from '@/shared/ui/atoms/Notice';
import { AnswerNote } from './AnswerNote';
import { DictationField } from './DictationField';
import { canGrade, spokenText } from './dictation';
import { CHOICES } from './rules';

/**
 * Dictation: listen and type EXACTLY WHAT YOU HEAR, into a single box.
 *
 * One panel for every dictation item because the rules are identical; only the
 * lead text differs with the transcript shape:
 *   string      plain audio, e.g. sentences describing a picture
 *   {A,B,C,D}   the audio reads the four choices in a row
 *   {Q,A,B,C}   Part 2: the question, then three choices
 *
 * ONE box, not one per sentence. Splitting would mean checking each box, a very
 * long screen and, worse, the learner has to hear where sentences end. Ready-made
 * boxes would do that part for them.
 */
export function DictationPanel({ item, slug, value, onChange }) {
  const t = useTranslation();
  if (!canGrade(item)) {
    return (
      <Notice>
        {t('This question cannot be checked because its transcript is unavailable. Run')} <code>npm run transcribe {slug}</code> {t('locally to generate it.')}
      </Notice>
    );
  }

  const nhieuPhuongAn = typeof item.transcript === 'object';
  const soPhuongAn = nhieuPhuongAn ? CHOICES.filter((l) => item.transcript[l]).length : 0;
  const coCauHoi = nhieuPhuongAn && Boolean(item.transcript.Q);

  return (
    <>
      <p className="section-lead" style={{ margin: 0 }}>
        {nhieuPhuongAn ? (
          <>
            {t('Listen and')}{' '}
            <strong>
              {t('transcribe')} {coCauHoi ? t('the question and ') : ''}{t('all')} {soPhuongAn} {t('answer choices in one go')}
            </strong>
            {t('. Skip the test instructions and answer labels such as A, B, and C.')}
          </>
        ) : (
          <>
            {t('Listen and')} <strong>{t('transcribe everything you hear')}</strong>{t('. Click')}{' '}
            <strong>{t('Check')}</strong> {t('to review your answer. Each check reveals one more word.')}
          </>
        )}
      </p>

      <DictationField
        answer={spokenText(item.transcript)}
        translation={item.transcriptVi}
        value={value}
        onChange={onChange}
        minHeight={nhieuPhuongAn ? 132 : 96}
      />

      {item.source?.transcript !== 'drive' && <AnswerNote />}
    </>
  );
}
