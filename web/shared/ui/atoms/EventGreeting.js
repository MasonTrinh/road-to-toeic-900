'use client';

import { useTranslation } from '@/features/language/LanguageProvider';

// Greeting banner of the active event, at the top of the home page.
//
// It decides for itself whether to show, so callers do not check the event: the home
// page just renders it, and events without a greeting get `null`. To add a greeting
// later, edit only shared/lib/event.js.
//
// Plain HTML (a text block and the event mascot as an <img>) with no other components,
// so it is an atom next to Callout and Notice, not a molecule.
//
// Knows nothing about TOEIC, reads no progress, fetches nothing, so it is in `shared/`.

import { greetingOf, mascotOf } from '@/shared/lib/event';
import { useActiveEvent } from '@/shared/lib/EventProvider';

export function EventGreeting() {
  const t = useTranslation();
  const event = useActiveEvent();
  const greeting = greetingOf(event);
  if (!greeting) return null;

  return (
    <div className="event-greeting">
      <img className="event-greeting-mascot" src={mascotOf(event).avatar} width="64" height="64" alt="" />
      <div className="event-greeting-text">
        <b>{t(greeting.title)}</b>
        <span>{t(greeting.body)}</span>
      </div>
    </div>
  );
}
