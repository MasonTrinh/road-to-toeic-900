'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from '@/features/language/LanguageProvider';
import { Button } from '@/shared/ui/atoms/Button';
import { Icon } from '@/shared/ui/atoms/Icon';
import { IconButton } from '@/shared/ui/atoms/IconButton';

const STATUS_CLASS = { current: 'on', correct: 'ok', wrong: 'bad', answered: 'ans', todo: '' };
const POPOVER_WIDTH = 420;
const VIEWPORT_MARGIN = 8;
const DEFAULT_INLINE_LIMIT = 12;
const CHEVRON_SIZE = 16;

/**
 * Question chip: a numbered button coloured by status.
 * @param {{item: {label?: any, status: string}, index: number, onSelect: Function}} props - The item, its index, the select handler.
 * @returns {JSX.Element} The chip.
 */
function Chip({ item, index, onSelect }) {
  const t = useTranslation();
  return (
    <button
      type="button"
      className={`qnav-chip ${STATUS_CLASS[item.status] || ''}`}
      aria-current={item.status === 'current' ? 'step' : undefined}
      aria-label={t('Question {0}', [item.label ?? index + 1])}
      onClick={() => onSelect(index)}
    >
      {item.label ?? index + 1}
    </button>
  );
}

/**
 * Map of every question: legend, then chips grouped by `groups`. Popover under the
 * trigger on wide screens, bottom sheet on narrow ones (the CSS decides).
 * @param {{items: object[], groups?: {title: string, from: number, to: number}[], anchor: DOMRect, onSelect: Function, onClose: Function}} props - Items, groups, trigger rect, handlers.
 * @returns {JSX.Element} The overlay.
 */
function QuestionMap({ items, groups, anchor, onSelect, onClose }) {
  const t = useTranslation();
  const panel = useRef(null);
  const answered = items.filter((it) => it.status !== 'todo').length;
  const sections = groups?.length ? groups : [{ title: '', from: 0, to: items.length - 1 }];
  const left = Math.max(VIEWPORT_MARGIN, Math.min(anchor.left, window.innerWidth - POPOVER_WIDTH - VIEWPORT_MARGIN));

  useEffect(() => {
    panel.current?.focus();
    /**
     * Esc closes the map.
     * @param {KeyboardEvent} event - Key event.
     * @returns {void}
     */
    const onKey = (event) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return createPortal(
    <div className="qnav-scrim" onClick={onClose}>
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={t('All questions')}
        className="qnav-map"
        style={{ '--qnav-top': `${anchor.bottom + 6}px`, '--qnav-left': `${left}px` }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="qnav-grab" aria-hidden="true" />
        <h3 className="qnav-map-head">
          {t('All questions')}
          <span className="qnav-count">{t('{0} answered', [`${answered} / ${items.length}`])}</span>
        </h3>
        <div className="qnav-legend">
          <span>
            <i className="on" />
            {t('Current')}
          </span>
          <span>
            <i className="ans" />
            {t('Answered')}
          </span>
          <span>
            <i />
            {t('Not yet')}
          </span>
        </div>
        {sections.map((group) => (
          <section key={group.title || 'all'}>
            {group.title && <div className="qnav-group">{group.title}</div>}
            <div className="qnav-grid">
              {items.slice(group.from, group.to + 1).map((item, offset) => (
                <Chip key={item.key} item={item} index={group.from + offset} onSelect={onSelect} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>,
    document.body,
  );
}

/**
 * @typedef {object} QuestionNavProps
 * @property {{key: string, label?: any, status: "current" | "correct" | "wrong" | "answered" | "todo"}[]} items - Questions.
 * @property {number} current - Index of the current question.
 * @property {(index: number) => void} onSelect - A chip, arrow or map pick.
 * @property {{title: string, from: number, to: number}[]} [groups] - Sections of the map.
 * @property {number} [inlineLimit] - Most items shown as chips.
 * @property {boolean} [strip] - Thin progress bar below.
 * @property {string} [prefix] - Before "n / N" in the pager.
 */

/**
 * Question navigator. Few items: a row of chips. Many: a pager (‹ n / N ›) plus an
 * "All" button that opens the question map. `strip` adds a thin progress bar below.
 * Presentation only; the screen decides each item's status.
 * @param {QuestionNavProps} props - Items, current index, handlers; `groups` from/to are 0-based inclusive item indexes; `prefix` goes before "n / N".
 * @returns {JSX.Element} The navigator.
 */
export function QuestionNav({
  items,
  current,
  onSelect,
  groups,
  inlineLimit = DEFAULT_INLINE_LIMIT,
  strip = false,
  prefix = '',
}) {
  const t = useTranslation();
  const trigger = useRef(null);
  const [anchor, setAnchor] = useState(null);
  /**
   * Closes the map and returns focus to the trigger.
   * @returns {void}
   */
  const close = () => {
    setAnchor(null);
    trigger.current?.focus();
  };
  const stripBar = strip && (
    <div className="qnav-strip" aria-hidden="true">
      {items.map((it) => (
        <i key={it.key} className={STATUS_CLASS[it.status] || ''} />
      ))}
    </div>
  );

  if (items.length <= inlineLimit) {
    return (
      <div className="qnav">
        <div className="qnav-chips">
          {items.map((it, i) => (
            <Chip key={it.key} item={it} index={i} onSelect={onSelect} />
          ))}
        </div>
        {stripBar}
      </div>
    );
  }

  return (
    <div className="qnav">
      <div className="qnav-bar">
        <span className="qnav-pager">
          <IconButton disabled={current <= 0} onClick={() => onSelect(current - 1)} aria-label={t('Previous question')}>
            <Icon name="chevron" size={CHEVRON_SIZE} style={{ transform: 'scaleX(-1)' }} />
          </IconButton>
          <b aria-live="polite">
            {prefix}
            {current + 1} <small>/ {items.length}</small>
          </b>
          <IconButton
            disabled={current >= items.length - 1}
            onClick={() => onSelect(current + 1)}
            aria-label={t('Next question')}
          >
            <Icon name="chevron" size={CHEVRON_SIZE} />
          </IconButton>
        </span>
        <Button
          size="sm"
          ref={trigger}
          aria-haspopup="dialog"
          aria-expanded={!!anchor}
          onClick={(event) => setAnchor(event.currentTarget.getBoundingClientRect())}
        >
          {t('All')}
        </Button>
      </div>
      {stripBar}
      {anchor && (
        <QuestionMap
          items={items}
          groups={groups}
          anchor={anchor}
          onSelect={(i) => {
            onSelect(i);
            close();
          }}
          onClose={close}
        />
      )}
    </div>
  );
}
