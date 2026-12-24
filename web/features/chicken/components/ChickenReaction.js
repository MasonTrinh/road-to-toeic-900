// The angry chicken as a learner sees it: face and words. Its two settings are in Settings → General.
import { ChickBubble } from '@/shared/ui/molecules/ChickBubble';

/**
 * One reaction, with the props `useAngryChicken().bubbleFor(place)` returns. While audio plays `text` is null and only
 * the face shows.
 * @param {{mood: string, picture: ?object, text: ?string, onTap: Function, action?: any}} props - `picture` is the face of a wrong answer;
 *   `onTap` says the line again; `action` is a button under the words.
 * @returns {JSX.Element} The chicken.
 */
export function ChickenReaction({ mood, picture, text, onTap, action }) {
  return (
    <ChickBubble
      mood={mood}
      picture={picture}
      text={text}
      lang="vi"
      onTap={onTap}
      tapLabel="Say it again"
      action={action}
    />
  );
}
