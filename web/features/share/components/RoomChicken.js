'use client';

import { CHICKEN_OFF } from '@road-to-toeic/shared/angryChicken/reactions.js';
import { useChickenHeat } from '@/features/settings/chickenSettings';
import facepalm from '@/public/brand/chick-faces/facepalm.webp';
import mocking from '@/public/brand/chick-faces/mocking.webp';
import rollingLaugh from '@/public/brand/chick-faces/rolling-laugh.webp';
import sideEye from '@/public/brand/chick-faces/side-eye.webp';
import slowClap from '@/public/brand/chick-faces/slow-clap.webp';
import smirk from '@/public/brand/chick-faces/smirk.webp';
import { ChickBubble } from '@/shared/ui/molecules/ChickBubble';

const FACES = { facepalm, mocking, rollingLaugh, sideEye, slowClap, smirk };

/**
 * The chicken at the top of a room screen; silent when the angry chicken is Off.
 * @param {{face: 'facepalm'|'mocking'|'rollingLaugh'|'sideEye'|'slowClap'|'smirk', text: ?string}} props - its face and
 *   words
 * @returns {?JSX.Element} The chicken with its bubble.
 */
export function RoomChicken({ face, text }) {
  const heat = useChickenHeat();
  if (heat === CHICKEN_OFF || !text) return null;
  return <ChickBubble picture={FACES[face]} text={text} lang="vi" />;
}
