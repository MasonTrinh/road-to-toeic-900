'use client';

// Lets a screen that shares its URL with a non-work page (the running exam on /exam)
// tell the shell it is a work screen, so the drawer closes as on lesson activities.

import { createContext, useContext, useEffect } from 'react';

/** The shell's setter for "a work screen is mounted"; a no-op outside the shell. */
export const WorkScreenContext = createContext(() => {});

/**
 * Marks the shell as a work screen while the calling component is mounted.
 * @returns {void}
 */
export function useWorkScreen() {
  const setWorkScreen = useContext(WorkScreenContext);
  useEffect(() => {
    setWorkScreen(true);
    return () => setWorkScreen(false);
  }, [setWorkScreen]);
}
