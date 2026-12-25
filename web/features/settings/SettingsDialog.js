'use client';

// One Settings dialog: a General tab for listening settings and an Appearance tab for the palette.

import { useRef, useState } from 'react';
import { Icon } from '@/shared/ui/atoms/Icon';
import { IconButton } from '@/shared/ui/atoms/IconButton';
import { useSheetDrag } from '@/shared/ui/hooks/useSheetDrag';
import { AppearanceTab } from './tabs/AppearanceTab';
import { GeneralTab } from './tabs/GeneralTab';

const TABS = [
  { id: 'general', label: 'General' },
  { id: 'appearance', label: 'Appearance' },
];

export function SettingsDialog({ initialPalette }) {
  const dialog = useRef(null);
  const tabs = useRef([]);
  const [tab, setTab] = useState('general');
  // Remount the palette tab on each open so it reads the applied palette (cloud may have changed it).
  const [opened, setOpened] = useState(0);
  const drag = useSheetDrag(() => dialog.current.close());

  function onTabKeyDown(event, index) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const next = (index + (event.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length;
    setTab(TABS[next].id);
    tabs.current[next]?.focus();
  }

  return (
    <>
      <IconButton
        className="settings-trigger"
        aria-label="Settings"
        aria-haspopup="dialog"
        onClick={() => {
          setOpened((n) => n + 1);
          dialog.current.style.removeProperty('--drag');
          dialog.current.showModal();
        }}
      >
        <Icon name="settings" />
      </IconButton>
      <dialog
        ref={dialog}
        className="settings-dialog"
        aria-labelledby="settings-title"
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;
          const box = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < box.left ||
            event.clientX > box.right ||
            event.clientY < box.top ||
            event.clientY > box.bottom
          )
            dialog.current.close();
        }}
      >
        <div className="settings-heading" {...drag}>
          <h2 id="settings-title">Settings</h2>
          <IconButton aria-label="Close" onClick={() => dialog.current.close()}>
            <Icon name="close" />
          </IconButton>
        </div>

        <div className="settings-tabs" role="tablist" aria-label="Settings">
          {TABS.map((item, index) => (
            <button
              key={item.id}
              ref={(node) => {
                tabs.current[index] = node;
              }}
              type="button"
              role="tab"
              id={`settings-tab-${item.id}`}
              aria-selected={tab === item.id}
              aria-controls={`settings-panel-${item.id}`}
              tabIndex={tab === item.id ? 0 : -1}
              className={`settings-tab ${tab === item.id ? 'is-active' : ''}`}
              onClick={() => setTab(item.id)}
              onKeyDown={(event) => onTabKeyDown(event, index)}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* The key gives each tab its own panel, so a new tab starts at the top. */}
        <div key={tab} role="tabpanel" id={`settings-panel-${tab}`} aria-labelledby={`settings-tab-${tab}`}>
          {tab === 'general' && <GeneralTab onNavigate={() => dialog.current.close()} />}
          {tab === 'appearance' && <AppearanceTab key={opened} initialPalette={initialPalette} />}
        </div>
      </dialog>
    </>
  );
}
