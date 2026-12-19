'use client';

// Settings → General: listening behaviour and shortcuts to other screens.

import { Button } from '@/shared/ui/atoms/Button';
import { Select } from '@/shared/ui/atoms/Select';
import { Switch } from '@/shared/ui/atoms/Switch';
import { useLanguage } from '@/features/language/LanguageProvider';
import { AUTO_NEXT_CHOICES, setAutoNext, setAutoReplay, useAutoNext, useAutoReplay } from '../listeningSettings';

// Other settings, one per row: name on the left, control on the right.
export function GeneralTab({ onNavigate }) {
  const { t } = useLanguage();
  const delay = useAutoNext();
  const replay = useAutoReplay();

  return (
    <div className="setting-list">
      <div className="setting-row">
        <div>
          <strong>{t('Auto replay')}</strong>
          <small>{t('Listening: play the audio again when it ends.')}</small>
        </div>
        <Switch checked={replay} onChange={() => setAutoReplay(!replay)}>
          <span className="visually-hidden">{t('Auto replay')}</span>
        </Switch>
      </div>
      <div className="setting-row">
        <div>
          <strong>{t('Auto next question')}</strong>
          <small>{t('Listening: after a correct answer, once the audio ends.')}</small>
        </div>
        <Select
          value={delay}
          onChange={(e) => setAutoNext(Number(e.target.value))}
          aria-label={t('Auto next question')}
        >
          {AUTO_NEXT_CHOICES.map((seconds) => (
            <option key={seconds} value={seconds}>
              {seconds ? t('{0} seconds', [seconds]) : t('Off')}
            </option>
          ))}
        </Select>
      </div>
      <div className="setting-row">
        <div>
          <strong>{t('Translate on any website')}</strong>
          <small>{t('Save words from any page with the browser extension.')}</small>
        </div>
        <Button href="/guides/extension" onClick={onNavigate}>
          See the guide
        </Button>
      </div>
    </div>
  );
}
