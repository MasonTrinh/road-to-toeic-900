'use client';

import { useTranslation } from '@/features/language/LanguageProvider';
import Link from 'next/link';
import { Icon } from '@/shared/ui/atoms/Icon';
import { useEffect, useState } from 'react';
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

  // The current lesson opens by itself. A lesson the user opened stays open:
  // do not close it just because the path changed.
  const [expanded, setExpanded] = useState(activeSlug);
  useEffect(() => {
    if (activeSlug) setExpanded(activeSlug);
  }, [activeSlug]);

  // Bring the current lesson to the top of the drawer list when the drawer opens or the lesson changes.
  useEffect(() => {
    if (!open || loading || !activeSlug) return;
    document.querySelector('.drawer .nav-day.is-current')?.scrollIntoView({ block: 'start' });
  }, [open, loading, activeSlug]);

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

      <nav className="drawer-body">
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
