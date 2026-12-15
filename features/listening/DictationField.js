'use client';

import { useTranslation } from '@/features/language/LanguageProvider';
import { useState } from 'react';
import { Button } from '@/shared/ui/atoms/Button';
import { Switch } from '@/shared/ui/atoms/Switch';
import { checkLine, fullLine } from './dictation';

/**
 * A graded dictation box.
 *
 * Wrong words are underlined INSIDE THE INPUT, not in a message below: the place to fix
 * and the place you type must be the same, otherwise you read and search back and forth.
 * A <textarea> cannot style single words, so its text is transparent and a "mirror"
 * layer underneath redraws the same content with underlines. The mirror is in the normal
 * flow, so it sets the height: the box grows as you type.
 *
 * Typing on removes the underlines (they describe the checked text, not the current one),
 * but a revealed answer stays: it is needed to finish typing.
 */
export function DictationField({ answer, translation, value, onChange, minHeight }) {
  const t = useTranslation();
  const [checked, setChecked] = useState(null); // { text, result } | null
  const [gaveUp, setGaveUp] = useState(false);

  const stale = !checked || checked.text !== value;
  const result = checked?.result;

  const check = () => setChecked({ text: value, result: checkLine(value, answer) });

  const typed = value.trim().split(/\s+/).filter(Boolean);
  const marks = stale ? typed.map((w) => ({ text: w, ok: true })) : result.typed;
  const reveal = gaveUp ? fullLine(answer) : result?.reveal;
  const done = !stale && result.status === 'correct';

  // Showing the full sentence is a TOGGLE, not one-way: a mistaken flip can be undone,
  // returning to the current partial reveal instead of losing everything.
  // Offered only after at least one check, or nobody would try first. Tied to
  // `checked`, not `stale`, so the toggle stays while typing instead of
  // flickering away.
  const canReveal = Boolean(checked) && result.status !== 'correct';

  return (
    <div className="dictation-line">
      <div className="dictation-row">
        <div className={`dictation-field ${done ? 'is-correct' : ''}`}>
          <div className="dictation-mirror" aria-hidden="true" style={{ minHeight }}>
            {marks.map((w, i) => (
              <span key={i} className={w.ok ? '' : 'dictation-bad'}>
                {w.text}{' '}
              </span>
            ))}
          </div>
          <textarea
            className="dictation-entry"
            rows={1}
            spellCheck={false}
            autoComplete="off"
            placeholder={t('Type what you hear…')}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              // Enter checks; Shift+Enter adds a line. Checking is the most frequent
              // action on this screen, so it gets the easier key.
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                check();
              }
            }}
          />
        </div>
      </div>

      <div className="dictation-actions">
        <Button size="sm" variant="primary" onClick={check}>
          {t('Check')}
        </Button>

        {done && <span className="dictation-verdict is-ok">{t('✓ Correct')}</span>}
        {!stale && result.status === 'wrong' && (
          <span className="dictation-verdict is-bad">{t('⚠ Not quite right')}</span>
        )}

        {canReveal && (
          <Switch checked={gaveUp} onChange={() => setGaveUp((g) => !g)}>
            {t('Show full sentence')}
          </Switch>
        )}
      </div>

      {reveal && (
        <p className="dictation-reveal">
          {reveal.map((w, i) => (
            <span key={i} className={w.shown ? 'is-shown' : 'is-hidden'}>
              {w.text}{' '}
            </span>
          ))}
        </p>
      )}
      {translation && (done || gaveUp) && (
        <p className="caption" style={{ whiteSpace: 'pre-line' }}>
          <strong>{t('Translation')}</strong>: {translation}
        </p>
      )}
    </div>
  );
}
