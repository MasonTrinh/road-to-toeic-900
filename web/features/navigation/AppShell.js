'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { MidAutumnScene } from '@/shared/ui/organisms/MidAutumnScene';
import { WomenDayScene } from '@/shared/ui/organisms/WomenDayScene';
import { HaGiangScene } from '@/shared/ui/organisms/HaGiangScene';
import { ChristmasScene } from '@/shared/ui/organisms/ChristmasScene';
import { TetScene } from '@/shared/ui/organisms/TetScene';
import { useDesign } from '@/features/appearance/DesignProvider';
import { NEO, POP, WHITEBOARD } from '@/features/appearance/designs';
import { useActiveEvent } from '@/features/event/EventProvider';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Icon } from '@/shared/ui/atoms/Icon';
import { NavDrawer } from './NavDrawer';
import { NavRail } from './NavRail';
import { ScreenTransition } from './ScreenTransition';
import { useScenesAhead } from './useScenesAhead';
import { isWorkPath } from './currentRoute';
import { WorkScreenContext } from './workScreen';
import { CHICKEN_OFF } from '@road-to-toeic/shared/angryChicken/reactions.js';
import { useChickenHeat } from '@/features/settings/chickenSettings';
import { keepChickScene } from '@/shared/ui/atoms/ChickScene';
import { SettingsDialog } from '@/features/settings/SettingsDialog';
import { AccountMenu } from '@/features/auth/AccountMenu';
import { HelpChat } from '@/features/chicken/components/HelpChat';
import { SelectionLookup } from '@/features/words/SelectionLookup';

// Downloads of their own, styles included: a learner on the classic design never fetches them.
const TILE_MENUS = {
  [WHITEBOARD]: dynamic(() => import('./WhiteboardMenu').then((file) => file.WhiteboardMenu)),
  [NEO]: dynamic(() => import('./NeoMenu').then((file) => file.NeoMenu)),
  [POP]: dynamic(() => import('./PopMenu').then((file) => file.PopMenu)),
};

/** True at the widths where the drawer is pinned. */
const isWide = () => window.matchMedia('(min-width: 1024px)').matches;

/**
 * Shared workspace: on desktop a pinned drawer, or a 56px icon rail when it is closed; an overlay on mobile.
 * Work screens open with the drawer closed. The other designs have a top bar instead (TileMenu). The page stays at
 * the same place in the tree in all, so switching the design keeps what the learner is doing.
 * @param {{children: React.ReactNode, initialPalette: string}} props - Page content and the saved palette.
 * @returns {JSX.Element} The shell.
 */
export function AppShell({ children, initialPalette }) {
  const event = useActiveEvent();
  const design = useDesign();
  const Menu = TILE_MENUS[design]; // none in the classic design: it has the drawer and the rail
  const pathname = usePathname() || '/';
  const inLesson = pathname.startsWith('/day/');
  const screen = useRef(null);
  const isChickenOff = useChickenHeat() === CHICKEN_OFF;

  const [open, setOpen] = useState(false);
  const [examRunning, setExamRunning] = useState(false);
  // Work screens (a lesson activity, the running exam) start with the drawer closed; the menu button reopens it.
  const isWork = isWorkPath(pathname) || examRunning;

  useEffect(() => {
    const viewport = window.matchMedia('(min-width: 1024px)');
    /**
     * Pins the drawer on wide screens except on a work screen; closes it otherwise.
     * @returns {void}
     */
    const syncDrawer = () => setOpen(viewport.matches && !isWork);
    syncDrawer();
    viewport.addEventListener('change', syncDrawer);
    return () => viewport.removeEventListener('change', syncDrawer);
  }, [isWork]);

  // Off hides the chicken's written lines everywhere (styles/chick.css); its pictures stay.
  useLayoutEffect(() => {
    document.documentElement.toggleAttribute('data-chicken-off', isChickenOff);
  }, [isChickenOff]);

  // The Settings dialog goes away with the old menu: put the cursor on the button that opens it again. A design that
  // comes from the account must not take the cursor out of an answer.
  const drawnDesign = useRef(design);
  useEffect(() => {
    const hasNoFocus = document.activeElement === document.body;
    if (drawnDesign.current !== design && hasNoFocus)
      document.querySelector('.settings-trigger')?.focus({ preventScroll: true });
    drawnDesign.current = design;
  }, [design]);

  useEffect(() => {
    keepChickScene('unplugged');
  }, []);
  useScenesAhead(pathname);

  // Tapping a drawer item: close it on narrow screens to show the content, KEEP it
  // on wide screens, where it is for jumping around.
  /**
   * Closes the drawer after a tap where it is an overlay.
   * @returns {void}
   */
  const closeIfNarrow = () => {
    if (!isWide()) setOpen(false);
  };

  return (
    <div className={`shell ${open && !Menu ? 'drawer-open' : ''} ${Menu && isWork ? 'is-work' : ''}`}>
      {/* The festive effects are chosen by the operator in Dev zone (/dev), not a
          switch for learners. */}
      {event === 'mid-autumn' && <MidAutumnScene />}
      {event === 'women-day' && <WomenDayScene />}
      {event === 'ha-giang' && <HaGiangScene />}
      {event === 'christmas' && <ChristmasScene />}
      {event === 'tet' && <TetScene />}

      {!Menu && <NavRail currentPath={pathname} />}
      {!Menu && (
        <NavDrawer open={open} onClose={() => setOpen(false)} onNavigate={closeIfNarrow} currentPath={pathname} />
      )}

      <div className="shell-main">
        {Menu ? (
          <Menu currentPath={pathname} initialPalette={initialPalette} />
        ) : (
          <div className="workspace-bar">
            <button
              type="button"
              className="workspace-menu"
              onClick={() => setOpen(!open)}
              aria-label={open ? 'Collapse navigation menu' : 'Open navigation menu'}
              aria-expanded={open}
            >
              <Icon name="menu" />
            </button>
            <Link href="/lessons" className="workspace-brand">
              TOEIC <b>900</b> {/* // clean-code-ok: product name */}
            </Link>
            <span className="workspace-context">
              {inLesson
                ? 'Lesson navigation'
                : pathname.startsWith('/practice')
                  ? 'Practice by Part'
                  : pathname.startsWith('/exam')
                    ? 'Exam room'
                    : pathname.startsWith('/vocabulary')
                      ? 'Vocabulary'
                      : 'Choose a lesson to get started'}
            </span>
            <AccountMenu />
            <SettingsDialog initialPalette={initialPalette} />
          </div>
        )}
        <main className="app-shell" ref={screen}>
          {/* The running exam shares /exam with the list, so it reports itself (useWorkScreen). */}
          <WorkScreenContext.Provider value={setExamRunning}>{children}</WorkScreenContext.Provider>
        </main>
        <SelectionLookup />
        <HelpChat isExamRunning={examRunning} isWorkScreen={isWork} />
      </div>
      <ScreenTransition screen={screen} />
    </div>
  );
}
