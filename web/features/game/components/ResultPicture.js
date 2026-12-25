'use client';

import { CHICKEN_OFF } from '@road-to-toeic/shared/angryChicken/reactions.js';
import { useChickenHeat } from '@/features/settings/chickenSettings';
import { ChickScene } from '@/shared/ui/atoms/ChickScene';

/**
 * The picture on top of a game's result. Nothing when the talking chicken is on the same screen: one chicken is enough.
 * @param {{game: string, hasResultChicken: boolean}} props - `hasResultChicken`: the screen also shows ResultChicken.
 * @returns {?JSX.Element} The picture.
 */
export function ResultPicture({ game, hasResultChicken }) {
  const heat = useChickenHeat();
  if (hasResultChicken && heat !== CHICKEN_OFF) return null;
  return (
    <div className="arcade-result-art">
      <ChickScene pose={`game-${game}`} className="arcade-art" />
    </div>
  );
}
