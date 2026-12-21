'use client';

// One Settings dialog for what used to be two separate top-bar controls:
// Appearance (palette) and Language. One tab each, plus General for other settings.

import { useRef, useState } from 'react';
import { Icon } from '@/shared/ui/atoms/Icon';
import { IconButton } from '@/shared/ui/atoms/IconButton';
import { useLanguage } from '@/features/language/LanguageProvider';
import { useSheetDrag } from '@/shared/ui/hooks/useSheetDrag';
import { AppearanceTab } from './tabs/AppearanceTab';
import { GeneralTab } from './tabs/GeneralTab';
import { LanguageTab } from './tabs/LanguageTab';

const TABS = [
  { id: 'general', label: 'General' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'language', label: 'Language' },
];

export function SettingsDialog({ initialPalette }) {
  const { t } = useLanguage();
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
        aria-label={t('Settings')}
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
          <h2 id="settings-title">{t('Settings')}</h2>
          <IconButton aria-label={t('Close')} onClick={() => dialog.current.close()}>
            <Icon name="close" />
          </IconButton>
        </div>

        <div className="settings-tabs" role="tablist" aria-label={t('Settings')}>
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
              {t(item.label)}
            </button>
          ))}
        </div>

        <div role="tabpanel" id={`settings-panel-${tab}`} aria-labelledby={`settings-tab-${tab}`}>
          {tab === 'general' && <GeneralTab onNavigate={() => dialog.current.close()} />}
          {tab === 'appearance' && <AppearanceTab key={opened} initialPalette={initialPalette} />}
          {tab === 'language' && <LanguageTab />}
        </div>
      </dialog>
    </>
  );
}
