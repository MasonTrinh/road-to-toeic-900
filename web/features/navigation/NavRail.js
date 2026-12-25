'use client';

import Link from 'next/link';
import { Icon } from '@/shared/ui/atoms/Icon';
import { MAIN_LINKS, isCurrentLink } from './mainLinks';

/**
 * 56px icon rail shown on wide screens whenever the drawer is closed (CSS decides).
 * @param {{currentPath: string}} props - Current path, for the active item.
 * @returns {JSX.Element} The rail.
 */
export function NavRail({ currentPath }) {
  return (
    <nav className="nav-rail" aria-label="Quick navigation">
      {MAIN_LINKS.map((item) => {
        const active = isCurrentLink(item, currentPath);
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
