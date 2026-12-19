'use client';

// The page shown when something fails: a wrong address, a screen that could not load, a crash.
// One layout for every kind (picture, short title, one sentence, one main action). It is used as
// the app's not-found.js and error.js, and inside a screen whose whole content failed to load.
// `kind` comes from errorKind() (web/adapters/errors.js). Mockup: docs/error-page-mockup.html.

import { useState } from 'react';
import { useTranslation } from '@/features/language/LanguageProvider';
import { errorCopyOf } from '@/shared/lib/text/errorCopy';
import { Button } from '@/shared/ui/atoms/Button';

const ROAD = (
  <>
    <path
      d="M110 184C60 160 52 130 108 112S170 78 118 52"
      stroke="currentColor"
      strokeWidth="30"
      strokeLinecap="round"
      opacity=".14"
    />
    <path
      d="M110 184C60 160 52 130 108 112S170 78 118 52"
      stroke="var(--surface)"
      strokeWidth="3"
      strokeLinecap="round"
      strokeDasharray="3 10"
    />
  </>
);
const ART = {
  '404': (
    <>
      {ROAD}
      <g transform="translate(86 30)">
        <rect x="0" y="14" width="48" height="12" rx="3" fill="currentColor" />
        <path d="M8 14l10 12M22 14l10 12M36 14l10 12" stroke="var(--surface)" strokeWidth="4" />
        <rect x="8" y="26" width="4" height="26" fill="currentColor" />
        <rect x="36" y="26" width="4" height="26" fill="currentColor" />
      </g>
    </>
  ),
  offline: (
    <>
      <path d="M62 128a28 28 0 0 1 6-55 38 38 0 0 1 72-8 32 32 0 0 1 14 63z" fill="currentColor" opacity=".14" />
      <path
        d="M62 128a28 28 0 0 1 6-55 38 38 0 0 1 72-8 32 32 0 0 1 14 63z"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path d="M70 150l80-84" stroke="var(--surface)" strokeWidth="12" strokeLinecap="round" />
      <path d="M70 150l80-84" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  server: (
    <>
      {ROAD}
      <g transform="translate(78 96)">
        <path d="M32 4L6 62h52z" fill="currentColor" />
        <path d="M19 34h26M13 49h38" stroke="var(--surface)" strokeWidth="5" />
        <rect x="0" y="62" width="64" height="8" rx="3" fill="currentColor" />
      </g>
    </>
  ),
  signedout: (
    <>
      <rect x="64" y="84" width="92" height="76" rx="14" fill="currentColor" opacity=".14" />
      <rect x="64" y="84" width="92" height="76" rx="14" stroke="currentColor" strokeWidth="5" />
      <path d="M84 84V64a26 26 0 0 1 52 0v20" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <circle cx="110" cy="116" r="8" fill="currentColor" />
      <path d="M110 120v18" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
    </>
  ),
  slow: (
    <>
      <circle cx="110" cy="100" r="62" fill="currentColor" opacity=".14" />
      <circle cx="110" cy="100" r="62" stroke="currentColor" strokeWidth="5" />
      <path d="M110 60v42l28 16" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  crash: (
    <>
      <rect x="50" y="56" width="120" height="86" rx="12" fill="currentColor" opacity=".14" />
      <rect x="50" y="56" width="120" height="86" rx="12" stroke="currentColor" strokeWidth="5" />
      <path d="M92 142v22h36v-22" stroke="currentColor" strokeWidth="5" />
      <path d="M96 84l28 28M124 84l-28 28" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
    </>
  ),
};

/**
 * @param {'404'|'offline'|'server'|'signedout'|'slow'|'crash'} kind
 * @param {() => void} [onRetry] "Try again". Without it the screen offers Reload (crash) or nothing.
 * @param {() => void} [onSignIn] "Sign in with Google" for kind `signedout`.
 * @param {() => void} [onBack] "Go back". Default: the browser's back.
 * @param {string} [details] Text for support (errorDetails()). Shown under "Details for support" with a Copy button.
 * @param {boolean} [compact] Inside a screen instead of a whole page: no tall margins.
 * @param {string} [homeHref] Where "Go to my lessons" goes.
 */
export function ErrorScreen({ kind = 'crash', onRetry, onSignIn, onBack, details, compact = false, homeHref = '/' }) {
  const t = useTranslation();
  const copy = errorCopyOf(kind);
  const art = ART[kind] || ART.crash;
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
        <svg viewBox="0 0 220 200" fill="none" aria-hidden="true">
          <ellipse cx="110" cy="184" rx="96" ry="10" fill="currentColor" opacity=".08" />
          {art}
        </svg>
      </div>
      <div className="error-body">
        <div className="error-code">{t(copy.code)}</div>
        <h1>{t(copy.title)}</h1>
        <p className="error-lead">{t(copy.lead)}</p>
        <div className="error-actions">{actions}</div>
        {details ? <ErrorDetails text={details} /> : null}
      </div>
    </div>
  );
}

function ErrorDetails({ text }) {
  const t = useTranslation();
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
      <summary>{t('Details for support')}</summary>
      <pre>{text}</pre>
      <Button size="sm" onClick={copy}>
        {copied ? 'Copied' : 'Copy details'}
      </Button>
    </details>
  );
}
