'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/shared/ui/atoms/Button';
import { Notice } from '@/shared/ui/atoms/Notice';
import { EVENTS, eventKey } from '@/features/event/events';

// Simulated screen size of the preview frame; the frame is scaled down to fit.
const VIEW_WIDTH = 1280;
const VIEW_HEIGHT = 800;

/** Scale that fits a VIEW_WIDTH frame into the element's real width. */
function useFitScale(ref) {
  const [scale, setScale] = useState(0.5);
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const fit = () => setScale(node.clientWidth / VIEW_WIDTH);
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref]);
  return scale;
}

/**
 * Dev zone panel: pick the event (theme) that runs for EVERY user.
 * Picking an option shows the real app with that theme on the right (background,
 * scene, colours). Nothing is saved until Save is clicked.
 */
export function DevPanel({ current }) {
  const router = useRouter();
  const frame = useRef(null);
  const scale = useFitScale(frame);
  const [selected, setSelected] = useState(current);
  const [saved, setSaved] = useState(current);
  const [state, setState] = useState({ busy: false, error: null, done: false });
  const label = EVENTS.find((event) => event.id === selected)?.label;

  async function save() {
    setState({ busy: true, error: null, done: false });
    try {
      const res = await fetch('/api/dev/theme', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event: selected }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.status === 401) return router.refresh(); // session expired → back to the password form
      if (!res.ok) return setState({ busy: false, error: body.error || 'Could not save.', done: false });
      setSaved(selected);
      setState({ busy: false, error: null, done: true });
    } catch {
      setState({ busy: false, error: 'Could not reach the server.', done: false });
    }
  }

  return (
    <main className="dev-console">
      <header className="dev-top">
        <h1>Dev zone</h1>
        <span className="dev-note">Active theme · everyone sees this</span>
      </header>

      <div className="dev-grid">
        <aside className="dev-card stack">
          <fieldset className="dev-options">
            <legend>Theme</legend>
            {EVENTS.map((event) => (
              <label key={eventKey(event.id)} className={`dev-option ${selected === event.id ? 'is-selected' : ''}`}>
                <input
                  type="radio"
                  name="event"
                  checked={selected === event.id}
                  onChange={() => {
                    setSelected(event.id);
                    setState({ busy: false, error: null, done: false });
                  }}
                />
                <span className="dev-option-name">{event.label}</span>
                {saved === event.id && <span className="dev-live">live</span>}
                <span className="dev-option-check" aria-hidden="true">
                  {selected === event.id ? '✓' : ''}
                </span>
              </label>
            ))}
          </fieldset>

          {state.error && <Notice>{state.error}</Notice>}
          {state.done && <Notice>Saved. New visits use it right away.</Notice>}

          <Button variant="primary" onClick={save} disabled={state.busy || selected === saved}>
            {state.busy ? 'Saving…' : 'Save theme'}
          </Button>
        </aside>

        <section className="dev-preview-wrap" aria-label="Preview">
          <div className="dev-preview-label">Preview · {label}</div>
          <div className="dev-preview" ref={frame} style={{ aspectRatio: `${VIEW_WIDTH} / ${VIEW_HEIGHT}` }}>
            <iframe
              key={eventKey(selected)}
              title={`Preview of ${label}`}
              src={`/preview/${eventKey(selected)}`}
              style={{ width: VIEW_WIDTH, height: VIEW_HEIGHT, transform: `scale(${scale})` }}
            />
          </div>
        </section>
      </div>
    </main>
  );
}
