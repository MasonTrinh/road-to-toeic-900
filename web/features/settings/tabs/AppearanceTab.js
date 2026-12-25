'use client';

// Settings → Appearance: the design and the colour palette.

import { useState } from 'react';
import { PALETTES, applyPalette, currentPalette } from '@/features/appearance/palettes';
import { useCustomer } from '@/features/customer/CustomerProvider';
import { DesignChoice } from './DesignChoice';
import { PaintBucket } from './PaintBucket';
import { PainterChick } from './PainterChick';

export function AppearanceTab({ initialPalette }) {
  const { savePreference } = useCustomer();
  const [selected, setSelected] = useState(() => currentPalette() || initialPalette);

  function choose(id) {
    setSelected(id);
    applyPalette(id);
    savePreference({ palette: id });
  }

  return (
    <>
      <DesignChoice />
      <PainterChick color={PALETTES.find((palette) => palette.id === selected)?.color} />
      <fieldset className="paint-options">
        <legend className="visually-hidden">Color palette</legend>
        {PALETTES.map((palette) => (
          <label key={palette.id} className={`paint-choice ${selected === palette.id ? 'is-selected' : ''}`}>
            <input
              type="radio"
              name="color-palette"
              value={palette.id}
              checked={selected === palette.id}
              onChange={() => choose(palette.id)}
            />
            <PaintBucket color={palette.color} />
            <span>{palette.label}</span>
          </label>
        ))}
      </fieldset>
    </>
  );
}
