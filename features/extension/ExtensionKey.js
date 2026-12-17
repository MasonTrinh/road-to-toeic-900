'use client';

// The learner's personal key for the browser extension: show it, copy it, replace it.
// Nothing is created until the learner asks (Show my key), so opening Settings writes nothing.

import { useState } from 'react';
import { Button } from '@/shared/ui/atoms/Button';
import { Input } from '@/shared/ui/atoms/Input';
import { Notice } from '@/shared/ui/atoms/Notice';
import { useAuth } from '@/features/auth/AuthProvider';
import { useLanguage } from '@/features/language/LanguageProvider';

export function ExtensionKey() {
  const { user, anonymous, signIn } = useAuth();
  const { t } = useLanguage();
  const [key, setKey] = useState('');
  const [status, setStatus] = useState('idle'); // idle | loading | error
  const [copied, setCopied] = useState(false);

  if (anonymous) {
    return (
      <div className="extension-key">
        <p>{t('Sign in with Google to get your key.')}</p>
        <Button variant="primary" onClick={signIn}>Sign in with Google</Button>
      </div>
    );
  }

  async function loadKey(reset) {
    setStatus('loading');
    setCopied(false);
    try {
      const res = await fetch('/api/extension-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await user.getIdToken()}` },
        body: JSON.stringify({ reset }),
      });
      if (!res.ok) throw new Error(`key ${res.status}`);
      setKey((await res.json()).key);
      setStatus('idle');
    } catch (e) {
      console.warn('[extension] lấy khoá lỗi:', e.message);
      setStatus('error');
    }
  }

  async function copyKey() {
    await navigator.clipboard.writeText(key);
    setCopied(true);
  }

  if (!key) {
    return (
      <div className="extension-key">
        <Button variant="primary" disabled={status === 'loading'} onClick={() => loadKey(false)}>{status === 'loading' ? 'Loading…' : 'Show my key'}</Button>
        {status === 'error' && <Notice>Could not get the key. Try again.</Notice>}
      </div>
    );
  }

  return (
    <div className="extension-key">
      <label className="extension-key-field">
        <span>{t('Your key')}</span>
        <Input readOnly value={key} onFocus={(event) => event.target.select()} />
      </label>
      <div className="extension-key-actions">
        <Button variant="primary" onClick={copyKey}>{copied ? 'Copied' : 'Copy'}</Button>
        <Button variant="quiet" disabled={status === 'loading'} onClick={() => loadKey(true)}>Reset key</Button>
      </div>
      <small>{t('Anyone with this key can save words to your account. Do not share it. Resetting stops the old key from working.')}</small>
      {status === 'error' && <Notice>Could not get the key. Try again.</Notice>}
    </div>
  );
}
