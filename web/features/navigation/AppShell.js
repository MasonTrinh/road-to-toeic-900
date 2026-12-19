'use client';

import { useTranslation } from '@/features/language/LanguageProvider';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { MidAutumnScene } from '@/shared/ui/organisms/MidAutumnScene';
import { WomenDayScene } from '@/shared/ui/organisms/WomenDayScene';
import { HaGiangScene } from '@/shared/ui/organisms/HaGiangScene';
import { ChristmasScene } from '@/shared/ui/organisms/ChristmasScene';
import { TetScene } from '@/shared/ui/organisms/TetScene';
import { useActiveEvent } from '@/features/event/EventProvider';
import Link from 'next/link';
import { Icon } from '@/shared/ui/atoms/Icon';
import { NavDrawer } from './NavDrawer';
import { SettingsDialog } from '@/features/settings/SettingsDialog';
import { AccountMenu } from '@/features/auth/AccountMenu';
import { SelectionLookup } from '@/features/words/SelectionLookup';

/** Shared workspace: persistent navigation on desktop, an overlay on mobile. */
const isWide = () => window.matchMedia('(min-width: 1024px)').matches;

export function AppShell({ children, initialPalette }) {
  const t = useTranslation();
  const event = useActiveEvent();
  const pathname = usePathname() || '/';
  const inLesson = pathname.startsWith('/day/');

  const [open, setOpen] = useState(false);

  useEffect(() => {
    const viewport = window.matchMedia('(min-width: 1024px)');
    const syncDrawer = () => setOpen(viewport.matches);
    syncDrawer();
    viewport.addEventListener('change', syncDrawer);
    return () => viewport.removeEventListener('change', syncDrawer);
  }, []);

  // Tapping a drawer item: close it on narrow screens to show the content, KEEP it
  // on wide screens, where it is for jumping around.
  const closeIfNarrow = () => {
    if (!isWide()) setOpen(false);
  };

  return (
    <div className={`shell ${open ? 'drawer-open' : ''}`}>
      {/* The festive effects are chosen by the operator in Dev zone (/dev), not a
          switch for learners. */}
      {event === 'mid-autumn' && <MidAutumnScene />}
      {event === 'women-day' && <WomenDayScene />}
      {event === 'ha-giang' && <HaGiangScene />}
      {event === 'christmas' && <ChristmasScene />}
      {event === 'tet' && <TetScene />}

      <NavDrawer open={open} onClose={() => setOpen(false)} onNavigate={closeIfNarrow} currentPath={pathname} />

      <div className="shell-main">
        <div className="workspace-bar">
          <button
            type="button"
            className="workspace-menu"
            onClick={() => setOpen(!open)}
            aria-label={t(open ? 'Collapse navigation menu' : 'Open navigation menu')}
            aria-expanded={open}
          >
            <Icon name="menu" />
          </button>
          <Link href="/" className="workspace-brand">
            TOEIC <b>900</b>
          </Link>
          <span className="workspace-context">
            {t(
              inLesson
                ? 'Lesson navigation'
                : pathname.startsWith('/exam')
                ? 'Exam room'
                : pathname.startsWith('/vocabulary')
                ? 'Vocabulary'
                : 'Choose a lesson to get started',
            )}
          </span>
          <AccountMenu />
          <SettingsDialog initialPalette={initialPalette} />
        </div>
        <main className="app-shell">{children}</main>
        <SelectionLookup />
      </div>
    </div>
  );
}
