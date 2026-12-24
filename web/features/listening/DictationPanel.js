'use client';

import { Notice } from '@/shared/ui/atoms/Notice';
import { DictationField } from './DictationField';
import { canGrade, spokenText } from './dictation';
import { CHOICES } from './listeningRules';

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
 *
 * @param {{item: object, slug: string, value: string, onChange: Function, isStudySession?: boolean}} props - The
 *   question, its lesson, the typed text and its writer; `isStudySession` is passed to DictationField.
 * @returns {JSX.Element} The panel.
 */
export function DictationPanel({ item, slug, value, onChange, isStudySession }) {
  if (!canGrade(item)) {
    return (
      <Notice>
        This question cannot be checked because its transcript is unavailable. Run{' '}
        <code>npm run transcribe {slug}</code> locally to generate it.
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
            Listen and{' '}
            <strong>
              transcribe {coCauHoi ? 'the question and ' : ''}
              all {soPhuongAn} answer choices in one go
            </strong>
            . Skip the test instructions and answer labels such as A, B, and C.
          </>
        ) : (
          <>
            Listen and <strong>transcribe everything you hear</strong>
            . Click <strong>Check</strong> to review your answer. Each check reveals one more word.
          </>
        )}
      </p>

      <DictationField
        answer={spokenText(item.transcript)}
        value={value}
        onChange={onChange}
        minHeight={nhieuPhuongAn ? 132 : 96}
        isStudySession={isStudySession}
      />
    </>
  );
}
