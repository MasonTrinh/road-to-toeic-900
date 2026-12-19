'use client';

// Settings → Appearance: the colour palette.

import { useState } from 'react';
import { useLanguage } from '@/features/language/LanguageProvider';
import { PALETTES, applyPalette, currentPalette } from '@/features/appearance/palettes';
import { useCustomer } from '@/features/customer/CustomerProvider';

export function AppearanceTab({ initialPalette }) {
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
