'use client';

// The running event, read from Firestore by the server layout and passed down. The
// client uses the same value the server rendered with, so they never disagree.

import { createContext, useContext } from 'react';

const EventContext = createContext(null);

export function EventProvider({ event, children }) {
  return <EventContext.Provider value={event ?? null}>{children}</EventContext.Provider>;
}

/** Id of the running event, or null if none. */
export const useActiveEvent = () => useContext(EventContext);
