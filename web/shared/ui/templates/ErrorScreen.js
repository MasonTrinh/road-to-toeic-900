'use client';

// The page shown when something fails: a wrong address, a screen that could not load, a crash.
// One layout for every kind (picture, short title, one sentence, one main action). It is used as
// the app's not-found.js and error.js, and inside a screen whose whole content failed to load.
// `kind` comes from errorKind() (web/adapters/errors.js).

import { useState } from 'react';
import { errorCopyOf } from '@/shared/lib/text/errorCopy';
import { Button } from '@/shared/ui/atoms/Button';
import { ChickSays } from '@/shared/ui/molecules/ChickSays';

/** The chicken for each kind of problem; `line` is a key of SCREEN_LINES. */
const CHICK = {
  '404': { pose: 'lost', line: 'notFound' },
  offline: { pose: 'unplugged', line: 'offline' },
  server: { pose: 'dizzy', line: 'server' },
  signedout: { pose: 'hello' },
  slow: { pose: 'asleep' },
  crash: { pose: 'dizzy', line: 'server' },
};

/**
 * The screen shown when something went wrong, with the next step for each kind of problem.
 * @param {'404'|'offline'|'server'|'signedout'|'slow'|'crash'} kind
 * @param {() => void} [onRetry] "Try again". Without it the screen offers Reload (crash) or nothing.
 * @param {() => void} [onSignIn] "Sign in with Google" for kind `signedout`.
 * @param {() => void} [onBack] "Go back". Default: the browser's back.
 * @param {string} [details] Text for support (errorDetails()). Shown under "Details for support" with a Copy button.
 * @param {boolean} [compact] Inside a screen instead of a whole page: no tall margins.
 * @param {string} [homeHref] Where "Go to my lessons" goes.
 * @returns {JSX.Element} The screen.
 */
export function ErrorScreen({ kind = 'crash', onRetry, onSignIn, onBack, details, compact = false, homeHref = '/lessons' }) {
  const copy = errorCopyOf(kind);
  const back = onBack || (() => window.history.back());
  const retry = onRetry || (kind === 'crash' ? () => window.location.reload() : null);

  const home = (
    <Button key="home" href={homeHref}>
      Go to my lessons
    </Button>
  );
  let actions;
  if (kind === '404')
    actions = [
      <Button key="home" variant="primary" href={homeHref}>
        Go to my lessons
      </Button>,
      <Button key="back" onClick={back}>
        Go back
      </Button>,
    ];
  else if (kind === 'signedout' && onSignIn)
    actions = [
      <Button key="in" variant="primary" onClick={onSignIn}>
        Sign in with Google
      </Button>,
      <Button key="guest" href={homeHref}>
        Continue as guest
      </Button>,
    ];
  else if (kind === 'slow' && !retry)
    actions = [
      <Button key="back" variant="primary" onClick={back}>
        Go back
      </Button>,
    ];
  else
    actions = retry
      ? [
          <Button key="retry" variant="primary" onClick={retry}>
            Try again
          </Button>,
          home,
        ]
      : [
          <Button key="home" variant="primary" href={homeHref}>
            Go to my lessons
          </Button>,
        ];

  return (
    <div className={`error-screen${compact ? ' error-screen-compact' : ''}`} role="alert">
      <div className="error-art">
        <ChickSays {...(CHICK[kind] || CHICK.crash)} />
      </div>
      <div className="error-body">
        <div className="error-code">{copy.code}</div>
        <h1>{copy.title}</h1>
        <p className="error-lead">{copy.lead}</p>
        <div className="error-actions">{actions}</div>
        {details ? <ErrorDetails text={details} /> : null}
      </div>
    </div>
  );
}

function ErrorDetails({ text }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      /* The text is selectable, so it can still be copied by hand. */
    }
  }
  return (
    <details className="error-details">
      <summary>Details for support</summary>
      <pre>{text}</pre>
      <Button size="sm" onClick={copy}>
        {copied ? 'Copied' : 'Copy details'}
      </Button>
    </details>
  );
}
