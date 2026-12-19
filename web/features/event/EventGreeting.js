'use client';

import { useTranslation } from '@/features/language/LanguageProvider';

// Greeting banner of the active event, at the top of the home page.
//
// It decides for itself whether to show, so callers do not check the event: the home
// page just renders it, and events without a greeting get `null`. To add a greeting
// later, edit only events.js (next to this file).
//
// It lives in this feature, not in shared/ui, because it reads the running event (state).

import { greetingOf } from '@/features/event/events';
import { useActiveEvent } from '@/features/event/EventProvider';

export function EventGreeting() {
  const t = useTranslation();
  const greeting = greetingOf(useActiveEvent());
  if (!greeting) return null;

  return (
    <div className="event-greeting">
      <b>{t(greeting.title)}</b>
      <span>{t(greeting.body)}</span>
    </div>
  );
}
