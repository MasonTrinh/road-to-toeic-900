'use client';

import { storedSetting } from '@/features/settings/listeningSettings';
import { STORAGE_KEYS } from '@/shared/lib/storage/storageKeys';
import { ROUND_SIZES } from '../rules/round';

/** How many questions a round has, remembered on this device. */
export const [setRoundSize, useRoundSize] = storedSetting(STORAGE_KEYS.practiceSize, ROUND_SIZES, ROUND_SIZES[0]);
