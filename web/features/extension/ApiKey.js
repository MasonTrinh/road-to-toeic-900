'use client';

// The learner's API key (the extension and every public API route use it): make it, copy it, replace it.
// The server stores only a hash, so a key is on screen only right after it is made.

import { useState } from 'react';
import { Button } from '@/shared/ui/atoms/Button';
import { ChickSays } from '@/shared/ui/molecules/ChickSays';
import { Input } from '@/shared/ui/atoms/Input';
import { Notice } from '@/shared/ui/atoms/Notice';
import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { InlineError } from '@/shared/ui/molecules/InlineError';
import { errorKind } from '@/adapters/errors';
import { useResource } from '@/adapters/hooks/useResource';
import { createApiKey, fetchApiKeyStatus } from '@/adapters/resources/apiKeys';
import { useAuth } from '@/features/auth/AuthProvider';

const BUTTON_HEIGHT = 40; // px, holds the button's place while the status loads

/**
 * The learner's API key on the Extension guide: sign in, create it, copy it, reset it.
 * @returns {JSX.Element}
 */
export function ApiKey() {
  const { uid, ready, anonymous, signIn } = useAuth();
  const [newKey, setNewKey] = useState('');
  const [status, setStatus] = useState('idle'); // idle | loading | error
  const [copied, setCopied] = useState(false);
  const saved = useResource(fetchApiKeyStatus, [uid], { enabled: ready && !anonymous });

  if (ready && anonymous) {
    return (
      <div className="api-key">
        <ChickSays pose="hello" line="signInForKey" place="right" />
        <p className="chick-line-plain">Sign in with Google to get your API key.</p>
        <Button variant="primary" onClick={signIn}>
          Sign in with Google
        </Button>
      </div>
    );
  }

  /**
   * Makes a key and shows it.
   * @param {boolean} replaceExisting - true resets the key the learner already has
   * @returns {Promise<void>}
   */
  async function makeKey(replaceExisting) {
    setStatus('loading');
    setCopied(false);
    try {
      setNewKey(await createApiKey({ replaceExisting }));
      setStatus('idle');
    } catch (error) {
      console.warn('[api key] could not create the API key:', error.message);
      setStatus('error');
      saved.reload(); // another tab may have made a key meanwhile
    }
  }

  async function copyKey() {
    await navigator.clipboard.writeText(newKey);
    setCopied(true);
  }

  if (newKey) {
    return (
      <div className="api-key">
        <label className="api-key-field">
          <span>Your new API key</span>
          <Input readOnly value={newKey} onFocus={(event) => event.target.select()} />
        </label>
        <Button variant="primary" onClick={copyKey}>
          {copied ? 'Copied' : 'Copy'}
        </Button>
        <small>
          Copy it now: you cannot see it again after you leave this page. Anyone with this API key can save words to
          your account, so do not share it.
        </small>
      </div>
    );
  }

  if (saved.error) {
    return <InlineError what="Could not check your API key." kind={errorKind(saved.error)} onRetry={saved.reload} />;
  }
  if (!saved.data) return <Skeleton width="50%" height={BUTTON_HEIGHT} />;

  const { hasKey, createdAt } = saved.data;
  const createdOn = createdAt ? ` on ${new Date(createdAt).toLocaleDateString('en-GB')}` : '';
  const label = hasKey ? 'Reset API key' : 'Create my API key';

  return (
    <div className="api-key">
      {hasKey && (
        <p>
          You created an API key{createdOn}. It keeps working, but it cannot be shown again. Lost it? Reset it to get a
          new one: the old API key stops working, so paste the new one in the extension.
        </p>
      )}
      <Button variant={hasKey ? 'quiet' : 'primary'} disabled={status === 'loading'} onClick={() => makeKey(hasKey)}>
        {status === 'loading' ? 'Creating…' : label}
      </Button>
      {status === 'error' && <Notice>Could not create the API key. Try again.</Notice>}
    </div>
  );
}
