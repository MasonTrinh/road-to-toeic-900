'use client';

import { useEffect, useRef } from 'react';
/**
 * Row of question numbers, shared by listening sets and exercise sets.
 * `isWrong` keeps answered-but-wrong questions from showing green like correct ones.
 *
 * Presentation only: what is right or wrong comes from the calling screen.
 */
export function StepList({ items, currentIndex, isDone, isWrong, onPick, labelOf }) {
  const root = useRef(null);
  useEffect(() => {
    const list = root.current;
    const current = list.querySelector('.is-current');
    if (!current) return;
    const observer = new ResizeObserver(() => {
      list.scrollLeft = current.offsetLeft - (list.clientWidth - current.clientWidth) / 2;
    });
    observer.observe(list);
    return () => observer.disconnect();
  }, [currentIndex]);
  return (
    <div className="steps" ref={root}>
      {items.map((it, i) => {
        const wrong = isWrong?.(it);
        const state = i === currentIndex ? 'is-current' : wrong ? 'is-wrong' : isDone(it) ? 'is-done' : '';
        return (
          <button
            key={it.id}
            type="button"
            className={`step ${state}`}
            onClick={() => onPick(i)}
            aria-current={i === currentIndex ? 'step' : undefined}
            aria-label={`Question ${labelOf ? labelOf(it) : i + 1}${wrong ? ' — answered incorrectly' : isDone(it) ? ' — answered correctly' : ''}`}
          >
            {labelOf ? labelOf(it) : i + 1}
          </button>
        );
      })}
    </div>
  );
}
