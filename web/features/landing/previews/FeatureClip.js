import { useEffect, useRef, useState } from 'react';
import { SCENES } from './scenes';

const STAGE = { width: 420, height: 270 }; // clean-code-ok: px, the stage every scene is drawn on; it scales to its box
const CURSOR_REACH = 150; // px: on a wide target the cursor stops here instead of at the middle
const PRESS_BEFORE_NEXT_MS = 280;

/**
 * A small self-playing preview of one feature, drawn with the website's own components. It plays its scene over and over.
 * @param {{id: string, playing: boolean, captions?: boolean}} props - The feature, whether it moves (a resting preview
 *   shows one telling step), and whether each step is described below it.
 * @returns {JSX.Element} The preview; the feature's text says the same, so it is hidden from screen readers.
 */
export function FeatureClip({ id, playing, captions = false }) {
  const { tone, steps, draw } = SCENES[id];
  const restingStep = Math.max(
    0,
    steps.findIndex((step) => step.isTelling),
  );
  const [index, setIndex] = useState(playing ? 0 : restingStep);
  const [scale, setScale] = useState(1);
  const [cursor, setCursor] = useState(null);
  const box = useRef(null);
  const stage = useRef(null);
  const step = steps[index];

  useEffect(() => {
    const watcher = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / STAGE.width));
    watcher.observe(box.current);
    return () => watcher.disconnect();
  }, []);

  useEffect(() => setIndex(playing ? 0 : restingStep), [playing, restingStep]);

  useEffect(() => {
    if (!playing) {
      setCursor(null);
      return undefined;
    }
    const place = step.target && placeOnStage(stage.current, step.target);
    setCursor(place || null);
    const press = setTimeout(
      () => setCursor(place ? { ...place, isPressing: true } : null),
      step.ms - PRESS_BEFORE_NEXT_MS,
    );
    const next = setTimeout(() => setIndex((index + 1) % steps.length), step.ms);
    return () => {
      clearTimeout(press);
      clearTimeout(next);
    };
  }, [playing, index, step, steps.length]);

  return (
    <div className={`lp-clip lp-tone-${tone}`} data-playing={playing || undefined}>
      <div className="lp-clip-box" ref={box} style={{ height: STAGE.height * scale }}>
        <div
          className="lp-clip-stage"
          ref={stage}
          inert
          aria-hidden="true"
          style={{ ...STAGE, transform: `scale(${scale})` }}
        >
          {draw(step, index)}
          <svg
            className="lp-cursor"
            viewBox="0 0 22 26"
            data-on={Boolean(cursor) || undefined}
            data-press={cursor?.isPressing || undefined}
            style={cursor ? { left: cursor.left, top: cursor.top } : undefined}
          >
            <path
              d="M2 2v19l5-4.6 3.4 7.6 3.6-1.6-3.4-7.5H18z"
              fill="var(--text)"
              stroke="var(--surface)"
              strokeWidth="1.6"
            />
          </svg>
        </div>
      </div>
      {captions && (
        <div className="lp-clip-foot">
          <span>{step.caption}</span>
          <span className="lp-clip-dots" aria-hidden="true">
            {steps.map((item, position) => (
              <i key={`${item.caption}-${position}`} data-on={position <= index || undefined} />
            ))}
          </span>
        </div>
      )}
    </div>
  );
}

/**
 * Where the cursor goes for a target, in the stage's own unscaled pixels.
 * @param {HTMLElement} stage - The stage.
 * @param {string} selector - The target inside it.
 * @returns {{left: number, top: number}|null} The point, or null when the target is not drawn.
 */
function placeOnStage(stage, selector) {
  const node = stage.querySelector(selector);
  if (!node) return null;
  const from = stage.getBoundingClientRect();
  const target = node.getBoundingClientRect();
  const scale = from.width / STAGE.width || 1;
  return {
    left: (target.left - from.left + Math.min(target.width / 2, CURSOR_REACH)) / scale,
    top: (target.top - from.top + target.height / 2) / scale,
  };
}
