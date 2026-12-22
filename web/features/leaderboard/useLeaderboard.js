'use client';

import { useEffect, useRef, useState } from 'react';
import { useResource } from '@/adapters/hooks/useResource';
import { useAuth } from '@/features/auth/AuthProvider';
import { useProgress } from '@/features/progress/ProgressProvider';
import { fetchTopScores, publishScore } from '@/adapters/resources/customer';
import { scoreOfProgress } from '@road-to-toeic/shared/score.js';

// Wait for progress to finish SYNCING before writing the score.
//
// The score comes from local progress, which is only COMPLETE after the Firestore
// copy has been pulled. Writing on page load would record a low score for someone
// who just switched devices, who would see their rank drop for no reason. Wait for
// `synced`, then a moment longer for related changes to settle.
const SETTLE = 1500;

/**
 * Leaderboard for the home page.
 *
 * Returns the rows and your own score, and writes your score once you are really
 * signed in. Anonymous users can READ the board but are not listed: they have no
 * name, and every browser creates a new anonymous uid.
 */
export function useLeaderboard({ enabled = true } = {}) {
  const { uid, anonymous, name, email, cloud } = useAuth();
  const { progress, synced } = useProgress();
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const [myScore, setMyScore] = useState(0);

  // `enabled` is read through a ref, not a dependency: it is used inside a
  // setTimeout, and as a dependency every modal open/close would reset the settle
  // timer and delay the score write. The ref gives the closure the latest value
  // without re-running the effect.
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  // 1) Only READ the board when someone is looking (modal open).
  // It sits behind a button, so preloading on every home visit would pay Firestore
  // reads for the many people who never click it.
  const { data, error, loading, reload } = useResource(fetchTopScores, [], { enabled: Boolean(cloud && enabled) });

  // 2) Wait to settle, write your score, then reload the board to show the new rank.
  useEffect(() => {
    if (!cloud || !uid || anonymous || !synced) return undefined;

    let alive = true;
    const t = setTimeout(async () => {
      const score = scoreOfProgress(progressRef.current);
      if (!alive) return;
      setMyScore(score);

      const label = (name || '').trim() || (email || '').split('@')[0];
      if (!label) return;

      // A broken leaderboard must not disrupt studying: log and stop.
      try {
        await publishScore(uid);
      } catch (e) {
        console.warn('[leaderboard] không ghi được điểm:', e.message);
        return;
      }
      // Reload after writing only if the board is OPEN; closed, nobody is looking and
      // the next open loads fresh.
      if (alive && enabledRef.current) reload();
    }, SETTLE);

    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [cloud, uid, anonymous, synced, name, email, reload]);

  return { rows: data || [], error, loading, reload, myScore, me: uid };
}
