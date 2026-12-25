'use client';

import { ChickScene } from '@/shared/ui/atoms/ChickScene';
import { ChickSays } from '@/shared/ui/molecules/ChickSays';
import { useState } from 'react';
import { errorKind } from '@/adapters/errors';
import { Button } from '@/shared/ui/atoms/Button';
import { Notice } from '@/shared/ui/atoms/Notice';
import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { InlineError } from '@/shared/ui/molecules/InlineError';
import { Modal } from '@/shared/ui/organisms/Modal';
import { useAuth } from '@/features/auth/AuthProvider';
import { useLeaderboard } from './useLeaderboard';

/** One medal per row of the board: the server sends the top three only (LEADERBOARD_ROW_COUNT). */
const MEDALS = ['🥇', '🥈', '🥉'];

/**
 * One row. The higher the rank, the more visual weight: bigger avatar and score,
 * medal border, stronger background.
 *
 * `pct` is the score relative to the leader, drawn as a bar behind the row. The number
 * says EXACTLY how much, the bar says HOW FAR apart: who is pulling ahead shows at a
 * glance, without subtracting in your head.
 *
 * `rank` counts from 1. Below the medals it is your own row: a number, no medal colours.
 */
function Row({ entry, rank, isMe, pct }) {
  const tier = rank <= MEDALS.length ? `is-top${rank}` : 'is-below-top';

  return (
    <li className={`board-row ${tier}${isMe ? ' is-me' : ''}`}>
      <span className="board-bar" style={{ width: `${pct}%` }} aria-hidden="true" />

      <span className="board-rank">{MEDALS[rank - 1] || rank}</span>

      {entry.photo ? (
        <img className="board-avatar" src={entry.photo} alt="" referrerPolicy="no-referrer" />
      ) : (
        <span className="board-avatar board-avatar-blank" aria-hidden="true">
          {(entry.name || '?').trim().charAt(0).toUpperCase()}
        </span>
      )}

      <span className="board-name">
        {entry.name}
        {isMe && <span className="board-you"> · you</span>}
      </span>

      <span className="board-score">
        <b>{entry.score}</b>
        <small>points</small>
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
 * @param {{renderTrigger?: (onOpen: () => void) => JSX.Element}} props - Draws something else than the small button.
 * @returns {?JSX.Element} null without the cloud.
 */
export function LeaderboardButton({ renderTrigger }) {
  const { cloud, anonymous } = useAuth();
  const [open, setOpen] = useState(false);
  const { rows, error, loading, reload, me, myPlace } = useLeaderboard({ enabled: open });

  // Your own row under the board, only when you are not already on it. The rows can be newer than your rank
  // (someone passed you since it was counted), so it is never a place the board already gives to someone else.
  const isBelowTop = Boolean(myPlace?.rank) && !rows.some((entry) => entry.uid === me);
  const myRank = isBelowTop ? Math.max(myPlace.rank, rows.length + 1) : null;

  if (!cloud) return null;

  return (
    <>
      {renderTrigger ? (
        renderTrigger(() => setOpen(true))
      ) : (
        <Button size="sm" onClick={() => setOpen(true)}>
          <ChickScene pose="trophy" className="leaderboard-icon" /> Leaderboard
        </Button>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Leaderboard"
        perch={<ChickSays pose="trophy" line={anonymous ? 'leaderboardGuest' : 'leaderboard'} place="right" />}
      >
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
          <Notice>No learners on the leaderboard yet.</Notice>
        ) : (
          <ol className="board">
            {rows.map((entry, i) => (
              <Row
                key={entry.uid}
                entry={entry}
                rank={i + 1}
                isMe={entry.uid === me}
                pct={percentOfLeader(entry.score, rows[0].score)}
              />
            ))}
            {isBelowTop && (
              <Row entry={myPlace} rank={myRank} isMe pct={percentOfLeader(myPlace.score, rows[0].score)} />
            )}
          </ol>
        )}
      </Modal>
    </>
  );
}

/**
 * How long a row's bar is. The leader's bar is always full. Divides by 1 when the top score is 0, to avoid NaN
 * before anyone has done anything.
 * @param {number} score - the score of the row, e.g. 6
 * @param {number} leaderScore - the best score on the board, e.g. 1079
 * @returns {number} a whole percentage, 0 to 100
 */
function percentOfLeader(score, leaderScore) {
  return Math.round((score / (leaderScore || 1)) * 100); // clean-code-ok: 100 turns a share into a percentage
}
