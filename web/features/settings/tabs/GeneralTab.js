'use client';

// Settings → General: listening behaviour and shortcuts to other screens.

import { Button } from '@/shared/ui/atoms/Button';
import { Select } from '@/shared/ui/atoms/Select';
import { Switch } from '@/shared/ui/atoms/Switch';
import { TOUR_HREF } from '@/features/landing/rules/visitor';
import { AUTO_NEXT_CHOICES, setAutoNext, setAutoReplay, useAutoNext, useAutoReplay } from '../listeningSettings';

// Other settings, one per row: name on the left, control on the right.
export function GeneralTab({ onNavigate }) {
  const delay = useAutoNext();
  const replay = useAutoReplay();

  return (
    <div className="setting-list">
      <div className="setting-row">
        <div>
          <strong>Auto replay</strong>
          <small>Listening: play the audio again when it ends.</small>
        </div>
        <Switch checked={replay} onChange={() => setAutoReplay(!replay)}>
          <span className="visually-hidden">Auto replay</span>
        </Switch>
      </div>
      <div className="setting-row">
        <div>
          <strong>Auto next question</strong>
          <small>Listening: after a correct answer, once the audio ends.</small>
        </div>
        <Select
          value={delay}
          onChange={(e) => setAutoNext(Number(e.target.value))}
          aria-label="Auto next question"
        >
          {AUTO_NEXT_CHOICES.map((seconds) => (
            <option key={seconds} value={seconds}>
              {seconds ? `${seconds} seconds` : 'Off'}
            </option>
          ))}
        </Select>
      </div>
      <div className="setting-row">
        <div>
          <strong>Translate on any website</strong>
          <small>Save words from any page with the browser extension.</small>
        </div>
        <Button href="/guides/extension" onClick={onNavigate}>
          See the guide
        </Button>
      </div>
      <div className="setting-row">
        <div>
          <strong>About this website</strong>
          <small>The welcome page: what you can do here, with samples to try.</small>
        </div>
        <Button href={TOUR_HREF} onClick={onNavigate}>
          Take the tour
        </Button>
      </div>
    </div>
  );
}
