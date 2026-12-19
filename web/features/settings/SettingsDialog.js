'use client';

// One Settings dialog for what used to be two separate top-bar controls:
// Appearance (palette) and Language. One tab each, plus General for other settings.

import { useRef, useState } from 'react';
import { Icon } from '@/shared/ui/atoms/Icon';
import { Button } from '@/shared/ui/atoms/Button';
import { Select } from '@/shared/ui/atoms/Select';
import { Switch } from '@/shared/ui/atoms/Switch';
import { useLanguage } from '@/features/language/LanguageProvider';
import { LANGUAGES } from '@/features/language/translate';
import { PALETTES, applyPalette, currentPalette } from '@/features/appearance/palettes';
import { useCustomer } from '@/features/customer/CustomerProvider';
import { AUTO_NEXT_CHOICES, setAutoNext, setAutoReplay, useAutoNext, useAutoReplay } from './listeningSettings';

const FLAGS = { en: '🇬🇧', vi: '🇻🇳', zh: '🇨🇳', ko: '🇰🇷' };
const TABS = [
  { id: 'general', label: 'General' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'language', label: 'Language' },
];

function AppearanceTab({ initialPalette }) {
  const { t } = useLanguage();
  const { savePreference } = useCustomer();
  const [selected, setSelected] = useState(() => currentPalette() || initialPalette);

  function choose(id) {
    setSelected(id);
    applyPalette(id);
    savePreference({ palette: id });
  }

  return (
    <>
      <p>{t('Choose your colors. Changes are saved on this device.')}</p>
      <fieldset className="palette-options">
        <legend>{t('Color palette')}</legend>
        {PALETTES.map((palette) => (
          <label
            key={palette.id}
            className={`palette-choice ${selected === palette.id ? 'is-selected' : ''}`}
            style={{ '--palette-color': palette.color, '--palette-tint': palette.tint }}
          >
            <input
              type="radio"
              name="color-palette"
              value={palette.id}
              checked={selected === palette.id}
              onChange={() => choose(palette.id)}
            />
            <span className="palette-preview" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span className="palette-name">{t(palette.label)}</span>
            <span className="palette-check" aria-hidden="true">
              {selected === palette.id ? '✓' : ''}
            </span>
          </label>
        ))}
      </fieldset>
    </>
  );
}

function LanguageTab() {
  const { locale, setLocale, t } = useLanguage();
  const { savePreference } = useCustomer();
  const options = useRef([]);

  function onKeyDown(event, index) {
    const last = LANGUAGES.length - 1;
    let next;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = index === last ? 0 : index + 1;
    if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = index === 0 ? last : index - 1;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = last;
    if (next == null) return;
    event.preventDefault();
    options.current[next]?.focus();
  }

  return (
    <>
      <p>{t('Your choice is saved automatically.')}</p>
      <div role="radiogroup" aria-label={t('Interface language')} className="language-options">
        {LANGUAGES.map((language, index) => (
          <button
            key={language.code}
            ref={(node) => {
              options.current[index] = node;
            }}
            type="button"
            role="radio"
            aria-checked={locale === language.code}
            tabIndex={locale === language.code ? 0 : -1}
            className={`language-option ${locale === language.code ? 'is-selected' : ''}`}
            onClick={() => {
              setLocale(language.code);
              savePreference({ locale: language.code });
            }}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            <span className="language-symbol" aria-hidden="true">
              {FLAGS[language.code]}
            </span>
            <span className="language-name" lang={language.code}>
              {language.label}
            </span>
            {locale === language.code && (
              <span className="language-check" aria-hidden="true">
                ✓
              </span>
            )}
          </button>
        ))}
      </div>
    </>
  );
}

// Other settings, one per row: name on the left, control on the right.
function GeneralTab({ onNavigate }) {
  const { t } = useLanguage();
  const delay = useAutoNext();
  const replay = useAutoReplay();

  return (
    <div className="setting-list">
      <div className="setting-row">
        <div>
          <strong>{t('Auto replay')}</strong>
          <small>{t('Listening: play the audio again when it ends.')}</small>
        </div>
        <Switch checked={replay} onChange={() => setAutoReplay(!replay)}>
          <span className="visually-hidden">{t('Auto replay')}</span>
        </Switch>
      </div>
      <div className="setting-row">
        <div>
          <strong>{t('Auto next question')}</strong>
          <small>{t('Listening: after a correct answer, once the audio ends.')}</small>
        </div>
        <Select
          value={delay}
          onChange={(e) => setAutoNext(Number(e.target.value))}
          aria-label={t('Auto next question')}
        >
          {AUTO_NEXT_CHOICES.map((seconds) => (
            <option key={seconds} value={seconds}>
              {seconds ? t('{0} seconds', [seconds]) : t('Off')}
            </option>
          ))}
        </Select>
      </div>
      <div className="setting-row">
        <div>
          <strong>{t('Translate on any website')}</strong>
          <small>{t('Save words from any page with the browser extension.')}</small>
        </div>
        <Button href="/guides/extension" onClick={onNavigate}>
          See the guide
        </Button>
      </div>
    </div>
  );
}

export function SettingsDialog({ initialPalette }) {
  const { t } = useLanguage();
  const dialog = useRef(null);
  const tabs = useRef([]);
  const [tab, setTab] = useState('general');
  // Remount the palette tab on each open so it reads the applied palette (cloud may have changed it).
  const [opened, setOpened] = useState(0);

  function onTabKeyDown(event, index) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const next = (index + (event.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length;
    setTab(TABS[next].id);
    tabs.current[next]?.focus();
  }

  return (
    <>
      <button
        type="button"
        className="icon-btn settings-trigger"
        aria-label={t('Settings')}
        aria-haspopup="dialog"
        onClick={() => {
          setOpened((n) => n + 1);
          dialog.current.showModal();
        }}
      >
        <Icon name="settings" />
      </button>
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
        <div className="settings-heading">
          <h2 id="settings-title">{t('Settings')}</h2>
          <button type="button" className="icon-btn" aria-label={t('Close')} onClick={() => dialog.current.close()}>
            <Icon name="close" />
          </button>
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
