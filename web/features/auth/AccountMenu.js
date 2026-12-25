'use client';

// Who is studying, compact in the top bar: avatar, name, and the sign-in/out button.
//
// Anonymous is not "no account": the guest still studies and progress is still saved,
// just tied to this one browser. The full explanation is in `title` (shown on
// hover) because the top bar has no room for a paragraph.

import { Button } from '@/shared/ui/atoms/Button';
import { Notice } from '@/shared/ui/atoms/Notice';
import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { useAuth } from './AuthProvider';

function Mark({ children, on }) {
  return (
    <span className={`account-mark${on ? ' is-on' : ''}`} aria-hidden="true">
      {children}
    </span>
  );
}

/**
 * The account corner of the top bar.
 * @param {{signInLabel?: React.ReactNode}} props - Other words on the sign-in button, for a bar with less room.
 * @returns {JSX.Element} Who is studying, and the button to sign in or out.
 */
export function AccountMenu({ signInLabel = 'Sign in with Google' }) {
  // name/photo/email come from the Google profile AuthProvider builds. Do NOT read
  // user.displayName / user.photoURL: an account upgraded from an anonymous session has both
  // empty; the real profile is in providerData.
  const { cloud, ready, anonymous, busy, error, name, photo, email, signIn, signOut } = useAuth();

  if (!cloud) {
    return (
      <div className="account-menu" title="Cloud sync is unavailable. Your progress is saved in this browser.">
        <Mark>⌂</Mark>
        <span className="account-name">Saved on this device</span>
      </div>
    );
  }

  // Not yet known who is signed in: hold the layout so the width does not jump when the name appears.
  if (!ready) {
    return (
      <div className="account-menu" role="status" aria-busy="true">
        <span className="visually-hidden">Checking your account</span>
        <Skeleton width={30} height={30} radius="var(--radius-full)" style={{ flex: 'none' }} />
        <Skeleton width={110} height={14} className="account-name" />
      </div>
    );
  }

  const label = busy === 'merge' ? 'Merging progress…' : busy === 'in' ? 'Opening Google…' : null;
  const who = name || email;

  return (
    <div className="account-menu">
      <div
        className="account-who"
        title={anonymous
          ? 'Your progress is saved in this browser. Sign in with Google to continue on another device. Your existing progress will carry over.'
          : 'Your progress syncs to your account across devices.'}
      >
        {anonymous ? (
          <Mark>?</Mark>
        ) : photo ? (
          <img className="account-avatar" src={photo} alt="" referrerPolicy="no-referrer" />
        ) : (
          <Mark on>{(who || '?').charAt(0).toUpperCase()}</Mark>
        )}
        <span className="account-name">{anonymous ? 'Studying as a guest' : `Hello, ${who}`}</span>
      </div>

      {anonymous ? (
        <Button variant="primary" size="sm" onClick={signIn} disabled={Boolean(busy)}>
          {label || signInLabel}
        </Button>
      ) : (
        <Button variant="quiet" size="sm" onClick={signOut} disabled={Boolean(busy)}>
          {busy === 'out' ? 'Signing out…' : 'Sign out'}
        </Button>
      )}

      {error && <Notice className="account-error">{error}</Notice>}
    </div>
  );
}
