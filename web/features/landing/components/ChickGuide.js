import { ChickArt } from '@/shared/ui/molecules/ChickArt';
import { CHICK_FIRST_LINE } from '../rules/sampleContent';
import { tellChick } from '../state/chickEvents';
import { useChickGuide } from '../state/useChickGuide';

/**
 * The chick that travels down the page and talks. Until React places it, CSS alone stands it on the first card, so it must
 * be the first child of .lp-hero-demo. Hidden from screen readers: the same guidance is in the page as text.
 * @returns {JSX.Element} The chick with its speech bubble.
 */
export function ChickGuide() {
  const { root, body, state, line, carriedWord } = useChickGuide();
  return (
    <div
      className="lp-guide"
      ref={root}
      data-state={state}
      data-side="left"
      aria-hidden="true"
      onClick={() => tellChick('cheer')}
      suppressHydrationWarning // data-here is set before React loads (rules/chickArrival.js)
    >
      <div className="lp-guide-body" ref={body}>
        <ChickArt isUrgent />
      </div>
      {line && (
        <p className="lp-say" key={line} data-first={line === CHICK_FIRST_LINE || undefined}>
          {line}
        </p>
      )}
      {carriedWord && <span className="lp-guide-word">{carriedWord}</span>}
    </div>
  );
}
