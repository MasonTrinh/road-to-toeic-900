'use client';

import { useTranslation } from '@/features/language/LanguageProvider';
import Link from 'next/link';
import { Icon } from '@/shared/ui/atoms/Icon';
import { useEffect, useRef, useState } from 'react';
import { useDayIndex } from '@/features/lesson/state/useDayIndex';
import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { Drawer } from '@/shared/ui/organisms/Drawer';
import { DayNavGroup } from './DayNavGroup';
import { daySlugOf } from './currentRoute';
import { useActiveEvent } from '@/features/event/EventProvider';
import { mascotOf } from '@/features/event/events';

/** Drawer content: main links, then each lesson expanding into its activities. */
export function NavDrawer({ open, onClose, onNavigate, currentPath }) {
  const t = useTranslation();
  const { days, loading } = useDayIndex();
  const activeSlug = daySlugOf(currentPath);
  const mascot = mascotOf(useActiveEvent());

  // The drawer follows the page: inside a lesson that lesson is expanded, elsewhere
  // (home, exam room, vocabulary) every lesson is collapsed. Moving between the
  // activities of one lesson keeps whatever the user expanded.
  const [expanded, setExpanded] = useState(activeSlug);
  useEffect(() => {
    setExpanded(activeSlug);
  }, [activeSlug]);

  // Scroll position follows the page too: the current lesson at the top of the list,
  // or the top of the drawer (main links) outside a lesson. After the next frame, so
  // the expanded lesson is already drawn.
  const body = useRef(null);
  useEffect(() => {
    if (open && !loading) {
      const frame = requestAnimationFrame(() => {
        const list = body.current;
        if (!list) return;
        const row = activeSlug && list.querySelector('.nav-day.is-current');
        list.scrollTop = row ? list.scrollTop + row.getBoundingClientRect().top - list.getBoundingClientRect().top : 0;
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [open, loading, activeSlug]);

  // Folding into the icon rail keeps the three main links, so they must be in view while it folds.
  useEffect(() => {
    if (!open) body.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [open]);

  return (
    <Drawer open={open} onClose={onClose} label={t('Lesson navigation')}>
      <div className="drawer-head">
        <Link href="/" className="drawer-brand" onClick={onNavigate}>
          <span className="brand-symbol brand-mascot">
            <img src={mascot.mark} width="38" height="38" alt="" />
          </span>
          <span>
            TOEIC <b>900</b>
            <small>Road to TOEIC 900</small>
          </span>
        </Link>
        <button
          type="button"
          className="drawer-handle drawer-handle-in"
          onClick={onClose}
          aria-label={t('Collapse navigation menu')}
          aria-expanded={true}
        >
          <Icon name="close" size={18} />
        </button>
      </div>

      <nav className="drawer-body" ref={body}>
        <div className="nav-primary">
          <Link
            href="/"
            onClick={onNavigate}
            className={`nav-link ${currentPath === '/' ? 'is-current' : ''}`}
            aria-current={currentPath === '/' ? 'page' : undefined}
          >
            <Icon name="home" />
            {t('Lessons')}
          </Link>
          <Link
            href="/exam"
            onClick={onNavigate}
            className={`nav-link ${currentPath.startsWith('/exam') ? 'is-current' : ''}`}
            aria-current={currentPath.startsWith('/exam') ? 'page' : undefined}
          >
            <Icon name="exam" />
            {t('Exam room')}
          </Link>
          <Link
            href="/vocabulary"
            onClick={onNavigate}
            className={`nav-link ${currentPath.startsWith('/vocabulary') ? 'is-current' : ''}`}
            aria-current={currentPath.startsWith('/vocabulary') ? 'page' : undefined}
          >
            <Icon name="book" />
            {t('Vocabulary')}
          </Link>
        </div>
        <p className="nav-section-label">{t('Lesson navigation')}</p>
        {loading ? (
          <div className="stack" style={{ padding: 'var(--space-3)' }}>
            <Skeleton height={34} />
            <Skeleton height={34} />
          </div>
        ) : (
          <ul className="nav-days">
            {days.map((day) => (
              <DayNavGroup
                key={day.slug}
                day={day}
                expanded={expanded === day.slug}
                currentPath={currentPath}
                onToggle={() => setExpanded((s) => (s === day.slug ? null : day.slug))}
                onNavigate={onNavigate}
              />
            ))}
          </ul>
        )}
      </nav>
    </Drawer>
  );
}
