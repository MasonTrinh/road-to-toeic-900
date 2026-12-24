import { useState } from 'react';
import { Button } from '@/shared/ui/atoms/Button';
import { Speak } from '@/shared/ui/molecules/Speak';
import { EMAIL, EMAIL_WORDS } from '../rules/sampleContent';

const FIRST_WORD = 'reluctant';
const ACCENTS = [
  { label: 'UK', key: 'uk', lang: 'en-GB' },
  { label: 'US', key: 'us', lang: 'en-US' },
];

/**
 * Stop 1: an email with tappable words, and the lookup card of the chosen one.
 * @param {{done: boolean, saved: string[], onSave: (id: string, from: {x: number, y: number}) => void}} props - Whether
 *   the stop was tried, the saved sample ids, and what saving does (with the point the word flies from).
 * @returns {JSX.Element} The demo.
 */
export function LookupDemo({ done, saved, onSave }) {
  const [picked, setPicked] = useState(FIRST_WORD);
  const entry = EMAIL_WORDS.find((item) => item.word === picked);

  return (
    <div
      className="card lp-mail"
      data-perch=""
      data-say={
        saved.length ? 'Tap another word, or scroll down with me.' : 'Hi! Tap a dotted word to see what it means.'
      }
    >
      <div className="lp-mail-head">
        <span className="lp-milestone" data-done={done || undefined}>
          {done ? '✓' : 1}
        </span>
        <b>Delivery update</b>
        <span className="caption">sample email</span>
      </div>
      <p className="lp-mail-text">
        {EMAIL.map((part) =>
          typeof part === 'string' ? (
            part
          ) : (
            <button
              key={part.word}
              type="button"
              className="lp-word"
              aria-pressed={picked === part.word}
              data-saved={saved.includes(`demo-${part.word}`) || undefined}
              onClick={() => setPicked(part.word)}
            >
              {part.word}
            </button>
          ),
        )}
      </p>
      <div className="lp-lookup" aria-live="polite">
        <LookupCard key={entry.id} entry={entry} isSaved={saved.includes(entry.id)} onSave={onSave} />
      </div>
    </div>
  );
}

/**
 * The card of one word, laid out like the one in the lessons (features/words).
 * @param {{entry: object, isSaved: boolean, onSave: Function}} props - The word and its state.
 * @returns {JSX.Element} The card.
 */
function LookupCard({ entry, isSaved, onSave }) {
  /**
   * Saves the word; it flies away from the button.
   * @param {MouseEvent} event - The press.
   * @returns {void}
   */
  function save(event) {
    const box = event.currentTarget.getBoundingClientRect();
    onSave(entry.id, { x: box.left + box.width / 2, y: box.top });
  }

  return (
    <div className="word-card">
      <div className="word-head">
        <strong>{entry.word}</strong>
        <span className="word-pos">{entry.pos}</span>
      </div>
      <div className="word-voices">
        {ACCENTS.map(({ label, key, lang }) => (
          <div key={key}>
            <Speak text={entry.word} src={entry.voice[key]} lang={lang} label={`${label}: ${entry.word}`} />
            <span>
              <b>{label}</b> <span className="ipa">{entry.ipa[key]}</span>
            </span>
          </div>
        ))}
      </div>
      <p className="word-meaning" lang="vi">
        {entry.meaningVi}
      </p>
      <div className="word-actions">
        {isSaved ? (
          <Button href="#stop-2">Saved. See its flashcard ↓</Button>
        ) : (
          <Button variant="primary" onClick={save}>
            Save
          </Button>
        )}
      </div>
    </div>
  );
}
