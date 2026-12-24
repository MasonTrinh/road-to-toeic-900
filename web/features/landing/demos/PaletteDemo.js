import { useEffect, useState } from 'react';
import { PALETTES, applyPalette, currentPalette } from '@/features/appearance/palettes';

/**
 * The website's palettes. The choice is the cookie the lessons already read, so it carries over.
 * @returns {JSX.Element} The five choices.
 */
export function PaletteDemo() {
  const [palette, setPalette] = useState(null);
  useEffect(() => setPalette(currentPalette()), []); // set before paint by app/(landing)/layout.js, unknown on the server

  /**
   * Repaints the page and remembers the choice.
   * @param {string} id - The palette.
   * @returns {void}
   */
  function choose(id) {
    applyPalette(id);
    setPalette(id);
  }

  return (
    <fieldset className="palette-options lp-palettes">
      <legend className="visually-hidden">Colour palette</legend>
      {PALETTES.map((item) => (
        <label
          key={item.id}
          className={`palette-choice ${palette === item.id ? 'is-selected' : ''}`}
          style={{ '--palette-color': item.color, '--palette-tint': item.tint }}
        >
          <input type="radio" name="palette" checked={palette === item.id} onChange={() => choose(item.id)} />
          <span className="palette-preview" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span className="palette-name">{item.label}</span>
        </label>
      ))}
    </fieldset>
  );
}
