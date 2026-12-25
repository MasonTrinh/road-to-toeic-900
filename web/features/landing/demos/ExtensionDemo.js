import chickenMark from '@/public/brand/chicken-mark.webp';
import { useRef } from 'react';
import { Button } from '@/shared/ui/atoms/Button';
import { Speak } from '@/shared/ui/molecules/Speak';
import { NEWS_WORDS } from '../rules/sampleContent';
import { useExtensionTour } from '../state/useExtensionTour';

/**
 * The browser extension at work on a sample news page (web/app/(landing)/sample-news/route.js), next to the word list it fills. It
 * saves one word after another for as long as it is on screen; the visitor can also use the page themself.
 * @param {{saved: string[], onSave: (id: string) => void, onRemove: (id: string) => void}} props - Saved sample ids and
 *   how to change them.
 * @returns {JSX.Element} The demo.
 */
export function ExtensionDemo({ saved, onSave, onRemove }) {
  const section = useRef(null);
  const frame = useRef(null);
  const list = useRef(null);
  const caption = useExtensionTour({ section, frame, list, onSave, onRemove });
  const words = saved
    .map((id) => NEWS_WORDS.find((entry) => entry.id === id))
    .filter(Boolean)
    .reverse();

  return (
    <div
      className="lp-ext"
      ref={section}
      data-reveal="rise"
      data-say="On any website: select a word, look it up, save it."
      data-perch=""
      data-mood="sky"
    >
      <div className="lp-browser">
        <div className="lp-browser-bar" aria-hidden="true">
          <i />
          <i />
          <i />
          <span>harbour-post.example/news</span>
          <img src={chickenMark.src} width="22" height="22" alt="" />
        </div>
        <iframe ref={frame} title="Sample news page with the browser extension" src="/sample-news" loading="lazy" />
        <p className="visually-hidden">
          The Chrome extension on a sample page. Select an underlined word, then choose Look up and Save.
        </p>
        {caption && (
          <p className="lp-browser-caption" aria-hidden="true">
            {caption}
          </p>
        )}
      </div>
      <div className="lp-mywords" ref={list}>
        <div className="lp-mywords-head">
          <h3>My words</h3>
          <span className="caption">on this website</span>
        </div>
        {words.length ? (
          <ul>
            {words.map((entry) => (
              <li key={entry.id}>
                <Speak text={entry.word} src={entry.voice.us} label={`Hear ${entry.word}`} />
                <span>
                  <strong>{entry.word}</strong> <small>{entry.pos}</small>
                  <br />
                  <span lang="vi">{entry.meaningVi}</span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="lp-mywords-empty">Words you save on the page appear here.</p>
        )}
        {words.length > 0 && (
          <Button size="sm" href="#stop-2">
            Study as flashcards
          </Button>
        )}
      </div>
    </div>
  );
}
