'use client';

import { scoreOf } from '@road-to-toeic/shared/shareRoom.js';
import { Button } from '@/shared/ui/atoms/Button';
import { Card } from '@/shared/ui/atoms/Card';

/** A daily or per-minute limit: the server says which. */
const TOO_MANY_REQUESTS = 429;

/**
 * A finished result on its way to the board. It stays on screen until it is there, or for good when the room filled up.
 * @param {{content: object, result: object, error: ?Error, onRetry: () => void, onBoard: () => void}} props - `error` of
 *   the last send, null while sending
 * @returns {JSX.Element} The reader's score and what happens with it.
 */
export function SubmitResult({ content, result, error, onRetry, onBoard }) {
  const { correct, count } = scoreOf(content, result);
  const isFull = error?.code === 'room_full';
  const isLimited = error?.status === TOO_MANY_REQUESTS;
  return (
    <Card className="room-start">
      <h1>
        Your result: {correct}/{count}
      </h1>
      {!error && <p role="status">Putting it on the board…</p>}
      {error && (
        <p className="share-problem" role="alert">
          {isFull
            ? 'This room filled up while you were playing, so your result is not on the board.'
            : `${isLimited ? error.message : 'Could not put your result on the board.'} It is still here.`}
        </p>
      )}
      {error && !isFull && (
        <Button variant="primary" onClick={onRetry}>
          Try again
        </Button>
      )}
      {isFull && <Button onClick={onBoard}>See the board</Button>}
    </Card>
  );
}
