'use client';

// The learner's API key (the extension and every public API route use it): show it, copy it, replace it.
// Nothing is created until the learner asks (Show my key), so opening Settings writes nothing.

import { useState } from 'react';
import { Button } from '@/shared/ui/atoms/Button';
import { Input } from '@/shared/ui/atoms/Input';
import { Notice } from '@/shared/ui/atoms/Notice';
import { useAuth } from '@/features/auth/AuthProvider';
import { useLanguage } from '@/features/language/LanguageProvider';
import { getApiKey } from '@/adapters/resources/apiKeys';

/**
 * The learner's API key on the Extension guide: sign in, show it, copy it, reset it.
 * @returns {JSX.Element}
 */
export function ApiKey() {
  const { anonymous, signIn } = useAuth();
  const { t } = useLanguage();
  const [key, setKey] = useState('');
  const [status, setStatus] = useState('idle'); // idle | loading | error
  const [copied, setCopied] = useState(false);

  if (anonymous) {
    return (
      <div className="api-key">
        <p>{t('Sign in with Google to get your API key.')}</p>
        <Button variant="primary" onClick={signIn}>
          Sign in with Google
        </Button>
      </div>
    );
  }

  async function loadKey(reset) {
    setStatus('loading');
    setCopied(false);
    try {
      setKey(await getApiKey({ reset }));
      setStatus('idle');
    } catch (error) {
      console.warn('[api key] could not get the API key:', error.message);
      setStatus('error');
    }
  }

  async function copyKey() {
    await navigator.clipboard.writeText(key);
    setCopied(true);
  }

  if (!key) {
    return (
      <div className="api-key">
        <Button variant="primary" disabled={status === 'loading'} onClick={() => loadKey(false)}>
          {status === 'loading' ? t('Loading…') : t('Show my API key')}
        </Button>
        {status === 'error' && <Notice>{t('Could not get the API key. Try again.')}</Notice>}
      </div>
    );
  }

  return (
    <div className="api-key">
      <label className="api-key-field">
        <span>{t('Your API key')}</span>
        <Input readOnly value={key} onFocus={(event) => event.target.select()} />
      </label>
      <div className="api-key-actions">
        <Button variant="primary" onClick={copyKey}>
          {copied ? t('Copied') : t('Copy')}
        </Button>
        <Button variant="quiet" disabled={status === 'loading'} onClick={() => loadKey(true)}>
          {t('Reset API key')}
        </Button>
      </div>
      <small>
        {t(
          'Anyone with this API key can save words to your account. Do not share it. Resetting stops the old API key from working.',
        )}
      </small>
      {status === 'error' && <Notice>{t('Could not get the API key. Try again.')}</Notice>}
    </div>
  );
}
