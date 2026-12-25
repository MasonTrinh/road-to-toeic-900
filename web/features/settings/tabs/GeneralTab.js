'use client';

// Settings → General: listening behaviour, the angry chicken and shortcuts to other screens.

import { Button } from '@/shared/ui/atoms/Button';
import { Select } from '@/shared/ui/atoms/Select';
import { Switch } from '@/shared/ui/atoms/Switch';
import {
  CHICKEN_HEAT_CHOICES,
  chickenHeatLabel,
  setChickenHeat,
  setChickenVoice,
  useChickenHeat,
  useChickenVoice,
} from '../chickenSettings';
import { AUTO_NEXT_CHOICES, setAutoNext, setAutoReplay, useAutoNext, useAutoReplay } from '../listeningSettings';
import { HeatChick } from './HeatChick';

// Other settings, one per row: name on the left, control on the right.
export function GeneralTab({ onNavigate }) {
  const delay = useAutoNext();
  const replay = useAutoReplay();
  const heat = useChickenHeat();
  const isVoiceOn = useChickenVoice();

  return (
    <div className="setting-list">
      <HeatChick heat={heat} />
      <div className="setting-row">
        <div>
          <strong>Angry chicken</strong>
          <small>Insults your wrong answers in Vietnamese. Level 1 never swears.</small>
        </div>
        <Select value={heat} onChange={(e) => setChickenHeat(Number(e.target.value))} aria-label="Angry chicken">
          {CHICKEN_HEAT_CHOICES.map((level) => (
            <option key={level} value={level}>
              {chickenHeatLabel(level)}
            </option>
          ))}
        </Select>
      </div>
      <div className="setting-row">
        <div>
          <strong>Chicken voice</strong>
          <small>Play each line out loud.</small>
        </div>
        <Switch checked={isVoiceOn} onChange={() => setChickenVoice(!isVoiceOn)}>
          <span className="visually-hidden">Chicken voice</span>
        </Switch>
      </div>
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
        <Button href="/" onClick={onNavigate}>
          Take the tour
        </Button>
      </div>
    </div>
  );
}
