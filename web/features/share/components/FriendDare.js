'use client';

import { CHICKEN_OFF } from '@road-to-toeic/shared/angryChicken/reactions.js';
import { useChickenHeat } from '@/features/settings/chickenSettings';
import { ChickBubble } from '@/shared/ui/molecules/ChickBubble';
import { dareFor } from '../rules/friendText';

/**
 * Who sent the link and the chicken's dare, above the questions.
 * @param {{share: object, theirScore: {correct: number, count: number}, what: string}} props - `what` was sent, e.g.
 *   "one question"
 * @returns {JSX.Element} The introduction.
 */
export function FriendDare({ share, theirScore, what }) {
  const heat = useChickenHeat();
  return (
    <div className="friend-dare">
      {heat !== CHICKEN_OFF && <ChickBubble mood="smug" text={dareFor(share, theirScore)} lang="vi" />}
      <p className="caption">
        {share.name || 'Your friend'} sent you {what}. No sign-in needed.
      </p>
    </div>
  );
}
