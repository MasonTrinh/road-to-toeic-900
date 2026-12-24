'use client';

// Angry chicken settings, stored locally.
import { HEAT } from '@road-to-toeic/shared/angryChicken/lines.js';
import { CHICKEN_OFF, IS_CHICKEN_VOICE_ON_BY_DEFAULT } from '@road-to-toeic/shared/angryChicken/reactions.js';
import { STORAGE_KEYS } from '@/shared/lib/storage/storageKeys';
import { storedSetting } from './listeningSettings';

// How rude the chicken is: 0 is off, 1 grumpy (no swear words), 2 snappy, 3 swearing.
export const CHICKEN_HEAT_CHOICES = [CHICKEN_OFF, HEAT.GRUMPY, HEAT.SNAPPY, HEAT.SWEARING];
const DEFAULT_HEAT = HEAT.GRUMPY;
export const [setChickenHeat, useChickenHeat] = storedSetting(
  STORAGE_KEYS.chickenHeat,
  CHICKEN_HEAT_CHOICES,
  DEFAULT_HEAT,
);

// Play the recording of each line. Off until the learner turns it on.
export const [setChickenVoice, useChickenVoice] = storedSetting(
  STORAGE_KEYS.chickenVoice,
  [true, false],
  IS_CHICKEN_VOICE_ON_BY_DEFAULT,
);

/**
 * The name a heat level has on screen.
 * @param {number} heat - 0 to 3
 * @returns {string} "Off" or the level number.
 */
export function chickenHeatLabel(heat) {
  return heat === CHICKEN_OFF ? 'Off' : String(heat);
}
