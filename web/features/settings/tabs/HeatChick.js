import { HEAT } from '@road-to-toeic/shared/angryChicken/lines.js';
import { CHICKEN_OFF } from '@road-to-toeic/shared/angryChicken/reactions.js';
import { ChickSays } from '@/shared/ui/molecules/ChickSays';
import { useChickenHeat } from '../chickenSettings';

/** The face and the line (a key of SCREEN_LINES) of each heat level. */
const LOOKS = {
  [CHICKEN_OFF]: { pose: 'asleep' },
  [HEAT.GRUMPY]: { pose: 'smirk', line: 'heatGrumpy' },
  [HEAT.SNAPPY]: { pose: 'side-eye', line: 'heatSnappy' },
  [HEAT.SWEARING]: { pose: 'furious', line: 'heatSwearing' },
};

/**
 * The chicken as angry as the learner sets it; asleep when it is Off.
 * @returns {JSX.Element} The chicken with its line; decoration only.
 */
export function HeatChick() {
  const heat = useChickenHeat();
  return <ChickSays {...LOOKS[heat]} place="right" />;
}
