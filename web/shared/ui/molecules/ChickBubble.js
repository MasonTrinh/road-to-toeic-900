import { ChickFace } from './ChickFace';

/**
 * The chicken with a speech bubble. With `onTap` the chicken is a button that calls it.
 * @param {{mood?: 'angry'|'grumpy'|'smug'|'kind', text?: ?string, lang?: string, onTap?: Function, tapLabel?: string}}
 *   props - No `text`, no bubble.
 * @returns {JSX.Element} The row.
 */
export function ChickBubble({ mood, text, lang, onTap, tapLabel = 'Chicken' }) {
  return (
    <div className="chick-says" data-mood={mood}>
      {onTap ? (
        <button type="button" className="chick-tap" aria-label={tapLabel} onClick={onTap}>
          <ChickFace mood={mood} />
        </button>
      ) : (
        // A plain box, so the bubble can sit inside something that is itself a button.
        <span className="chick-tap">
          <ChickFace mood={mood} />
        </span>
      )}
      {text && (
        // The key restarts the pop when the words change.
        <p key={text} className="chick-bubble" lang={lang} role="status">
          {text}
        </p>
      )}
    </div>
  );
}
