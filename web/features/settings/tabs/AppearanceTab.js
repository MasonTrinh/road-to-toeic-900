'use client';

// Settings → Appearance: the colour palette.

import { PALETTES, applyPalette } from '@/features/appearance/palettes';
import { useCustomer } from '@/features/customer/CustomerProvider';
import { PaintBucket } from './PaintBucket';

export function AppearanceTab({ selected, onSelect }) {
  const { savePreference } = useCustomer();

  function choose(id) {
    onSelect(id);
    applyPalette(id);
    savePreference({ palette: id });
  }

  return (
    <>
      <p>Choose your colors. Changes are saved on this device.</p>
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
