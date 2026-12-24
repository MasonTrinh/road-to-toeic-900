import { ChickFace } from './ChickFace';

/**
 * The chicken with a speech bubble. With `onTap` the chicken is a button that calls it.
 * @param {{mood?: 'angry'|'grumpy'|'smug'|'kind', picture?: object, text?: ?string, lang?: string, onTap?: Function, tapLabel?: string, action?: any}}
 *   props - No `text`, no bubble. `picture` as in ChickFace. `action` is one small button under the bubble.
 * @returns {JSX.Element} The row.
 */
export function ChickBubble({ mood, picture, text, lang, onTap, tapLabel = 'Chicken', action }) {
  return (
    <div className={action ? 'chick-says has-action' : 'chick-says'} data-mood={mood}>
      {onTap ? (
        <button type="button" className="chick-tap" aria-label={tapLabel} onClick={onTap}>
          <ChickFace mood={mood} picture={picture} />
        </button>
      ) : (
        // A plain box, so the bubble can sit inside something that is itself a button.
        <span className="chick-tap">
          <ChickFace mood={mood} picture={picture} />
        </span>
      )}
      {text && (
        // The key restarts the pop when the words change.
        <p key={text} className="chick-bubble" lang={lang} role="status">
          {text}
        </p>
      )}
      {action && <div className="chick-action">{action}</div>}
    </div>
  );
}
