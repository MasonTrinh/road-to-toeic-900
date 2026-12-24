import { ChickArt } from '@/shared/ui/molecules/ChickArt';
import { tellChick } from '../state/chickEvents';
import { useChickGuide } from '../state/useChickGuide';

/**
 * The chick that travels down the page and talks. Hidden from screen readers: the same guidance is in the page as text.
 * @returns {JSX.Element} The chick with its speech bubble.
 */
export function ChickGuide() {
  const { root, body, state, line, carriedWord } = useChickGuide();
  return (
    <div className="lp-guide" ref={root} data-state={state} aria-hidden="true" onClick={() => tellChick('cheer')}>
      <div className="lp-guide-body" ref={body}>
        <ChickArt />
      </div>
      {line && (
        <p className="lp-say" key={line}>
          {line}
        </p>
      )}
      {carriedWord && <span className="lp-guide-word">{carriedWord}</span>}
    </div>
  );
}
