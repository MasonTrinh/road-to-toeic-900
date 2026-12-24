'use client';

import { useRef, useState } from 'react';
import { dictationSituation } from '@road-to-toeic/shared/angryChicken/reactions.js';
import { ChickenReaction } from '@/features/chicken/components/ChickenReaction';
import { useAngryChicken } from '@/features/chicken/state/useAngryChicken';
import { Button } from '@/shared/ui/atoms/Button';
import { Switch } from '@/shared/ui/atoms/Switch';
import { checkLine, fullLine } from './dictation';
import { usePageAudioPlaying } from './usePageAudioPlaying';

const CHICKEN_PLACE = 'dictation';

/**
 * A graded dictation box.
 *
 * Wrong words are highlighted INSIDE THE INPUT, not in a message below: the place to fix
 * and the place you type must be the same, otherwise you read and search back and forth.
 * A <textarea> cannot style single words, so its text is transparent and a "mirror"
 * layer underneath redraws the same content with highlights. The mirror is in the normal
 * flow, so it sets the height: the box grows as you type.
 *
 * Typing on removes the highlights (they describe the checked text, not the current one),
 * but a revealed answer stays: it is needed to finish typing.
 *
 * @param {{answer: string, value: string, onChange: Function, minHeight: number, isStudySession?: boolean}} props -
 *   The sentence to hear, the typed text, its writer and the box height. `isStudySession`: a learner's own exercise,
 *   not a demo, so the chicken takes part.
 * @returns {JSX.Element} The box.
 */
export function DictationField({ answer, value, onChange, minHeight, isStudySession = false }) {
  const [checked, setChecked] = useState(null); // { text, result } | null
  const [gaveUp, setGaveUp] = useState(false);

  const stale = !checked || checked.text !== value;
  const result = checked?.result;
  const done = !stale && result.status === 'correct';

  const chicken = useAngryChicken({
    isAudioPlaying: usePageAudioPlaying(),
    upcoming: () => (isStudySession && !done ? ['dictation', 'right'] : []),
  });
  const hadWrongAnswer = useRef(false);

  /**
   * Grades the typed text. Checking the same text again says nothing new.
   * @returns {void}
   */
  function check() {
    const graded = checkLine(value, answer);
    if (isStudySession && checked?.text !== value) tellChicken(graded.status);
    setChecked({ text: value, result: graded });
  }

  /**
   * Passes one grade on to the angry chicken.
   * @param {'empty'|'wrong'|'correct'} status - of the typed text
   * @returns {void}
   */
  function tellChicken(status) {
    chicken.react(dictationSituation({ status, hadWrongAnswer: hadWrongAnswer.current }), CHICKEN_PLACE);
    if (status === 'wrong') hadWrongAnswer.current = true;
  }

  const bubble = chicken.bubbleFor(CHICKEN_PLACE);

  const typed = value.trim().split(/\s+/).filter(Boolean);
  const marks = stale ? typed.map((w) => ({ text: w, ok: true })) : result.typed;
  const reveal = gaveUp ? fullLine(answer) : result?.reveal;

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
            placeholder="Type what you hear…"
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
          Check
        </Button>

        {done && <span className="dictation-verdict is-ok">✓ Correct</span>}
        {!stale && result.status === 'wrong' && (
          <span className="dictation-verdict is-bad">⚠ Not quite right</span>
        )}

        {canReveal && (
          <Switch checked={gaveUp} onChange={() => setGaveUp((g) => !g)}>
            Show full sentence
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

      {bubble && <ChickenReaction {...bubble} />}
    </div>
  );
}
