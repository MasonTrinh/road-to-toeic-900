'use client';

import { useTranslation } from '@/features/language/LanguageProvider';

// Greeting banner of the active event, at the top of the home page.
//
// It decides for itself whether to show, so callers do not check the event: the home
// page just renders it, and events without a greeting get `null`. To add a greeting
// later, edit only events.js (next to this file).
//
// The event mascot is a plain <img> beside the text. It lives in this feature, not in shared/ui, because it
// reads the running event (state).

import { greetingOf, mascotOf } from '@/features/event/events';
import { useActiveEvent } from '@/features/event/EventProvider';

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
