'use client';

import { useState } from 'react';

import { useTranslation } from '@/features/language/LanguageProvider';
import Link from 'next/link';
import { lessonActivities } from '@/features/lesson/rules/activities';
import { daySlugOf } from './currentRoute';

/**
 * True when `path` is `href` or a page below it ('/day/day-3' does not match '/day/day-30').
 * @param {string} path - Current path.
 * @param {string} href - Link target.
 * @returns {boolean} Whether the link is the current page.
 */
function isUnder(path, href) {
  return path === href || path.startsWith(href + '/');
}

/**
 * One lesson in the drawer: clicking its name expands its activities.
 *
 * The current lesson starts expanded and the rest collapsed: with all lessons
 * open you would have to scroll to find the one you need.
 */
export function DayNavGroup({ day, expanded, currentPath, onToggle, onNavigate }) {
  const t = useTranslation();
  const activities = lessonActivities(day);
  const overview = `/day/${day.slug}`;
  // The links stay until the list has folded away, then leave the DOM.
  const [listed, setListed] = useState(expanded);
  if (expanded && !listed) setListed(true);

  return (
    <li className="nav-group">
      <button
        type="button"
        className={`nav-day ${daySlugOf(currentPath) === day.slug ? 'is-current' : ''}`}
        onClick={onToggle}
        aria-expanded={expanded}
      >
        <span className="nav-day-no">{String(day.no).padStart(2, '0')}</span>
        <span className="nav-day-title">{t(day.title)}</span>
        <span className={`nav-caret ${expanded ? 'is-open' : ''}`} aria-hidden="true">
          ›
        </span>
      </button>

      <div
        className={`nav-fold ${expanded ? 'is-open' : ''}`}
        inert={!expanded}
        onTransitionEnd={(event) => !expanded && event.target === event.currentTarget && setListed(false)}
      >
        {listed && (
          <ul className="nav-activities">
            <li>
              <Link
                href={overview}
                className={`nav-link ${currentPath === overview ? 'is-current' : ''}`}
                onClick={onNavigate}
                prefetch
              >
                {t('Lesson overview')}
              </Link>
            </li>
            {activities.map((activity) => (
              <li key={activity.key}>
                <Link
                  href={activity.href}
                  className={`nav-link ${isUnder(currentPath, activity.href) ? 'is-current' : ''}`}
                  onClick={onNavigate}
                  prefetch
                >
                  {t(activity.label)}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}
