import { SCREEN_LINES } from '@road-to-toeic/shared/angryChicken/lines.js';
import { ChickScene } from '@/shared/ui/atoms/ChickScene';

/**
 * A picture of the chicken with its line for this screen. With the chicken Off only the picture stays: AppShell marks
 * the page and styles/chick.css hides the line, so shared/ needs no setting.
 * @param {{pose: string, line?: string, place?: 'below'|'left'|'right'}} props - `pose` as in ChickScene, `line` a key of
 *   SCREEN_LINES, `place` where the words stand from the chicken.
 * @returns {JSX.Element} The pair; decoration, so screen readers skip it.
 */
export function ChickSays({ pose, line, place = 'below' }) {
  return (
    <div className={`chick-with-line is-${place}`} aria-hidden="true">
      <ChickScene pose={pose} />
      {line && (
        <p className="chick-line" lang="vi">
          {SCREEN_LINES[line]}
        </p>
      )}
    </div>
  );
}
