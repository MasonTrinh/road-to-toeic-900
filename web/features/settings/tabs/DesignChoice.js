'use client';

// Settings → Appearance: the switch between the designs.

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { useDesign } from '@/features/appearance/DesignProvider';
import { DESIGNS, saveDesign } from '@/features/appearance/designs';
import { loadDesign } from '@/features/appearance/loadDesign';
import { useCustomer } from '@/features/customer/CustomerProvider';

/**
 * Small pictures to choose from. The server draws the page again in the chosen design; the page, its answers and its
 * scroll position stay, because nothing is reloaded.
 * @returns {JSX.Element} The choice.
 */
export function DesignChoice() {
  const router = useRouter();
  const { savePreference } = useCustomer();
  const current = useDesign();
  const [chosen, setChosen] = useState(null);
  const [hasFailed, setFailed] = useState(false);
  const [isSwitching, startSwitch] = useTransition();
  const shown = isSwitching && chosen ? chosen : current;

  /**
   * Switches the design, once everything it needs is there.
   * @param {string} id - An id of DESIGNS.
   * @returns {void}
   */
  const choose = (id) => {
    setChosen(id);
    setFailed(false);
    startSwitch(async () => {
      try {
        await loadDesign(id);
      } catch {
        setFailed(true); // no connection: stay on this design and say so
        return;
      }
      saveDesign(id);
      savePreference({ design: id });
      startSwitch(() => router.refresh());
    });
  };

  return (
    <fieldset className="design-options" aria-busy={isSwitching}>
      <legend>Design</legend>
      {DESIGNS.map(({ id, label }) => (
        <label key={id} className={`design-choice ${shown === id ? 'is-selected' : ''}`}>
          <input type="radio" name="design" value={id} checked={shown === id} onChange={() => choose(id)} />
          <span className={`design-picture is-${id}`} aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span>{label}</span>
        </label>
      ))}
      {hasFailed && <p role="alert">Could not load this design. Check your connection and try again.</p>}
    </fieldset>
  );
}
