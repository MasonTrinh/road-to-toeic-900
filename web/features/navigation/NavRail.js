'use client';

import Link from 'next/link';
import { useTranslation } from '@/features/language/LanguageProvider';
import { Icon } from '@/shared/ui/atoms/Icon';

const ITEMS = [
  { href: '/', icon: 'home', label: 'Lessons', exact: true },
  { href: '/exam', icon: 'exam', label: 'Exam room', exact: false },
  { href: '/vocabulary', icon: 'book', label: 'Vocabulary', exact: false },
];

/**
 * 56px icon rail shown instead of the pinned drawer on work screens (wide screens only, by CSS).
 * @param {{currentPath: string}} props - Current path, for the active item.
 * @returns {JSX.Element} The rail.
 */
export function NavRail({ currentPath }) {
  const t = useTranslation();
  return (
    <nav className="nav-rail" aria-label={t('Lesson navigation')}>
      {ITEMS.map((item) => {
        const active = item.exact ? currentPath === item.href : currentPath.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`icon-btn icon-btn-md nav-rail-btn ${active ? 'is-current' : ''}`}
            aria-label={t(item.label)}
            title={t(item.label)}
            aria-current={active ? 'page' : undefined}
          >
            <Icon name={item.icon} />
          </Link>
        );
      })}
    </nav>
  );
}
