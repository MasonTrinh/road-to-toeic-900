'use client';

import { useTranslation } from '@/features/language/LanguageProvider';
import { useState } from 'react';
import { errorKind } from '@/adapters/errors';
import { Button } from '@/shared/ui/atoms/Button';
import { Notice } from '@/shared/ui/atoms/Notice';
import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { InlineError } from '@/shared/ui/molecules/InlineError';
import { Modal } from '@/shared/ui/organisms/Modal';
import { useAuth } from '@/features/auth/AuthProvider';
import { useLeaderboard } from './useLeaderboard';

/** Medals for the top three, numbers for the rest. */
const rankMark = (i) => ['🥇', '🥈', '🥉'][i] || i + 1;

/**
 * One row. The higher the rank, the more visual weight: bigger avatar and score,
 * medal border, stronger background.
 *
 * `pct` is the score relative to the leader, drawn as a bar behind the row. The number
 * says EXACTLY how much, the bar says HOW FAR apart: who is pulling ahead shows at a
 * glance, without subtracting in your head.
 */
function Row({ entry, rank, isMe, pct }) {
  const t = useTranslation();
  const tier = rank < 3 ? ` is-top is-top${rank + 1}` : '';

  return (
    <li className={`board-row${tier}${isMe ? ' is-me' : ''}`}>
      <span className="board-bar" style={{ width: `${pct}%` }} aria-hidden="true" />

      <span className="board-rank">{rankMark(rank)}</span>

      {entry.photo ? (
        <img className="board-avatar" src={entry.photo} alt="" referrerPolicy="no-referrer" />
      ) : (
        <span className="board-avatar board-avatar-blank" aria-hidden="true">
          {(entry.name || '?').trim().charAt(0).toUpperCase()}
        </span>
      )}

      <span className="board-name">
        {entry.name}
        {isMe && <span className="board-you"> {t('· you')}</span>}
      </span>

      <span className="board-score">
        <b>{entry.score}</b>
        <small>{t('points')}</small>
      </span>
    </li>
  );
}

/**
 * The leaderboard, behind a button.
 *
 * Behind a button rather than on the home page for two reasons: the home page is for
 * STARTING TO STUDY, and a ranking table would compete with that; and the board is only
 * loaded when opened, so people who do not care cost no reads.
 *
 * VIEWING needs no sign-in: the Firestore rules allow public reads. Signing in only
 * gets you A NAME on the board, since an anonymous session has no name and every
 * browser gets a new uid.
 */
export function LeaderboardButton() {
  const t = useTranslation();
  const { cloud, anonymous } = useAuth();
  const [open, setOpen] = useState(false);
  const { rows, error, loading, reload, me } = useLeaderboard({ enabled: open });

  if (!cloud) return null;

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        {t('🏆 Leaderboard')}
      </Button>

      <Modal open={open} onClose={() => setOpen(false)} title={t('Leaderboard')}>
        {loading ? (
          <div className="stack">
            <Skeleton height={44} />
            <Skeleton height={44} />
            <Skeleton height={44} />
          </div>
        ) : error ? (
          // Do not fold errors into "nobody yet": showing an empty board when the read
          // failed sends people looking in the wrong place.
          <InlineError what="Could not load the leaderboard." kind={errorKind(error)} onRetry={reload} />
        ) : rows.length === 0 ? (
          <Notice>{t('No learners on the leaderboard yet.')}</Notice>
        ) : (
          <ol className="board">
            {rows.map((entry, i) => (
              <Row
                key={entry.uid}
                entry={entry}
                rank={i}
                isMe={entry.uid === me}
                // Relative to the leader, whose bar is always full. Divide by 1 when the
                // top score is 0 to avoid NaN before anyone has done anything.
                pct={Math.round((entry.score / (rows[0].score || 1)) * 100)}
              />
            ))}
          </ol>
        )}

        {anonymous && !loading && (
          <Notice style={{ marginTop: 'var(--space-4)' }}>
            {t('You are studying as a guest. Sign in with Google to join the leaderboard and keep your existing progress.')}
          </Notice>
        )}
      </Modal>
    </>
  );
}
