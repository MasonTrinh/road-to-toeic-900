import { useRef, useState } from 'react';
import { EMAIL_WORDS } from '../rules/sampleContent';

const STICKERS = 4;
const DRAG_FROM = 5; // px the pointer travels before a press becomes a drag

/**
 * Words of the email stuck on the board. A press turns one over to its Vietnamese meaning; it can also be pushed around,
 * which does nothing but please.
 * @returns {JSX.Element} The stickers.
 */
export function WordStickers() {
  return (
    <div className="board-stickers" role="group" aria-label="Words to turn over">
      {EMAIL_WORDS.slice(0, STICKERS).map((entry) => (
        <Sticker key={entry.id} entry={entry} />
      ))}
    </div>
  );
}

/**
 * One word.
 * @param {{entry: {word: string, meaningVi: string}}} props - One of EMAIL_WORDS.
 * @returns {JSX.Element} The sticker.
 */
function Sticker({ entry: { word, meaningVi } }) {
  const [isTurned, setTurned] = useState(false);
  const [place, setPlace] = useState({ x: 0, y: 0 });
  const drag = useRef(null);
  const hasMoved = useRef(false);

  /**
   * Remembers where the press began.
   * @param {React.PointerEvent} event - The press.
   * @returns {void}
   */
  function start({ clientX, clientY, currentTarget, pointerId }) {
    currentTarget.setPointerCapture(pointerId);
    hasMoved.current = false;
    drag.current = { pressX: clientX, pressY: clientY, from: place };
  }

  /**
   * Takes the sticker along once the pointer has really moved.
   * @param {React.PointerEvent} event - The move.
   * @returns {void}
   */
  function move({ clientX, clientY }) {
    if (!drag.current) return;
    const { pressX, pressY, from } = drag.current;
    const [byX, byY] = [clientX - pressX, clientY - pressY];
    if (!hasMoved.current && Math.hypot(byX, byY) < DRAG_FROM) return;
    hasMoved.current = true;
    setPlace({ x: from.x + byX, y: from.y + byY });
  }

  /**
   * Lets go of the sticker.
   * @returns {void}
   */
  function stop() {
    drag.current = null;
  }

  /**
   * Turns the word over, unless this press was a drag. A key press has no `detail`.
   * @param {React.MouseEvent} event - The click.
   * @returns {void}
   */
  function turn({ detail }) {
    if (!detail || !hasMoved.current) setTurned(!isTurned);
  }

  return (
    <button
      type="button"
      className="board-sticker"
      style={{ translate: `${place.x}px ${place.y}px` }}
      aria-label={isTurned ? undefined : `${word}, press for the meaning`}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={stop}
      onPointerCancel={stop}
      onClick={turn}
    >
      <span lang={isTurned ? 'vi' : 'en'} aria-live="polite">
        {isTurned ? meaningVi : word}
      </span>
    </button>
  );
}
