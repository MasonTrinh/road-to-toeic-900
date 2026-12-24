'use client';

import Link from 'next/link';
import { Icon } from '@/shared/ui/atoms/Icon';

const ITEMS = [
  { href: '/lessons', icon: 'home', label: 'Lessons', exact: true },
  { href: '/practice', icon: 'pen', label: 'Practice by Part', exact: false },
  { href: '/exam', icon: 'exam', label: 'Exam room', exact: false },
  { href: '/vocabulary', icon: 'book', label: 'Vocabulary', exact: false },
];

/**
 * 56px icon rail shown on wide screens whenever the drawer is closed (CSS decides).
 * @param {{currentPath: string}} props - Current path, for the active item.
 * @returns {JSX.Element} The rail.
 */
export function NavRail({ currentPath }) {
  return (
    <nav className="nav-rail" aria-label="Quick navigation">
      {ITEMS.map((item) => {
        const active = item.exact ? currentPath === item.href : currentPath.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`icon-btn icon-btn-md nav-rail-btn ${active ? 'is-current' : ''}`}
            aria-label={item.label}
            title={item.label}
            aria-current={active ? 'page' : undefined}
          >
            <Icon name={item.icon} />
          </Link>
        );
      })}
    </nav>
  );
}
