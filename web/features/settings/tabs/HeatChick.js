import { HEAT } from '@road-to-toeic/shared/angryChicken/lines.js';
import { CHICKEN_OFF } from '@road-to-toeic/shared/angryChicken/reactions.js';
import { ChickSays } from '@/shared/ui/molecules/ChickSays';

/** The face and the line (a key of SCREEN_LINES) of each heat level. */
const LOOKS = {
  [CHICKEN_OFF]: { pose: 'asleep' },
  [HEAT.GRUMPY]: { pose: 'smirk', line: 'heatGrumpy' },
  [HEAT.SNAPPY]: { pose: 'side-eye', line: 'heatSnappy' },
  [HEAT.SWEARING]: { pose: 'furious', line: 'heatSwearing' },
};

/**
 * The chicken as angry as the learner sets it; asleep when it is Off.
 * @param {{heat: number}} props - The heat level, 0 to 3.
 * @returns {JSX.Element} The chicken with its line; decoration only.
 */
export function HeatChick({ heat }) {
  return (
    <div className="heat-chick">
      <ChickSays {...LOOKS[heat]} place="right" />
    </div>
  );
}
