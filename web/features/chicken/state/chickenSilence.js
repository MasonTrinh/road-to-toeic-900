'use client';

// A switch that keeps every chicken quiet until the page is reloaded, whatever the setting says. For moments when a
// joke would hurt, e.g. the help chat after a distress message. Nothing is stored.
import { useSyncExternalStore } from 'react';

const listeners = new Set();
let isSilenced = false;

/**
 * Silences the chicken on every screen until the page is reloaded.
 * @returns {void}
 */
export function silenceChickenUntilReload() {
  isSilenced = true;
  listeners.forEach((listener) => listener());
}

/**
 * Whether the chicken was silenced.
 * @returns {boolean} false on the server and after a reload.
 */
export function useIsChickenSilenced() {
  return useSyncExternalStore(
    subscribe,
    () => isSilenced,
    () => false,
  );
}

/**
 * Tells a component when the switch is used.
 * @param {() => void} listener - called after silencing
 * @returns {() => void} unsubscribes
 */
function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
