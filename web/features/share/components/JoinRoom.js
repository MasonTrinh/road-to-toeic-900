'use client';

import { useState } from 'react';
import { cleanNameOf, NAME_MAX_LENGTH, ROOM_PLAYERS_MAX } from '@road-to-toeic/shared/shareRoom.js';
import { useAuth } from '@/features/auth/AuthProvider';
import { Button } from '@/shared/ui/atoms/Button';
import { Card } from '@/shared/ui/atoms/Card';
import { Input } from '@/shared/ui/atoms/Input';
import { dareFor, playedSentence, roomFacts } from '../rules/roomBoard';
import { rememberedName } from '../state/roomMemory';
import { PlayerAvatar } from './RoomBoard';
import { RoomChicken } from './RoomChicken';

/** Most initials drawn beside the names. */
const AVATARS_SHOWN = 3;

/**
 * What a friend sees first: who played, and a name or Google to get on the board.
 * @param {{room: object, title: string, canStart: boolean, onStart: (name: string) => void, onPeek: () => void}} props -
 *   `canStart` false while the questions load; `onStart` gets the guest's name, '' when signed in
 * @returns {JSX.Element} The join screen.
 */
export function JoinRoom({ room, title, canStart, onStart, onPeek }) {
  const { ready, anonymous, name: accountName, cloud, busy, error, signIn } = useAuth();
  const [typedName, setTypedName] = useState(rememberedName);
  const name = cleanNameOf(typedName);
  const isFull = room.players.length >= ROOM_PLAYERS_MAX;
  const isReady = canStart && ready && (!anonymous || Boolean(name));

  /**
   * Starts playing under the account's name or the typed one.
   * @param {Event} event - of the form
   * @returns {void}
   */
  function start(event) {
    event.preventDefault();
    if (isReady) onStart(anonymous ? name : '');
  }

  return (
    <>
      <RoomChicken face="mocking" text={dareFor(room)} />
      <Card className="room-start">
        <h1>{title}</h1>
        <p>{startNote(room.content)}</p>
        <div className="room-faces">
          {room.players.slice(0, AVATARS_SHOWN).map((player) => (
            <PlayerAvatar key={player.id} name={player.name} />
          ))}
          <span className="caption">{playedSentence(room.players)}</span>
        </div>
        {isFull ? (
          <p role="status">This room is full ({ROOM_PLAYERS_MAX} players).</p>
        ) : (
          <form className="room-form" onSubmit={start}>
            {anonymous ? (
              <label>
                Your name on the board
                <Input
                  value={typedName}
                  maxLength={NAME_MAX_LENGTH}
                  placeholder="For example: Tuấn"
                  onChange={(event) => setTypedName(event.target.value)}
                />
              </label>
            ) : (
              <p>You play as {accountName || 'your account'}.</p>
            )}
            <Button type="submit" variant="primary" disabled={!isReady}>
              Start
            </Button>
          </form>
        )}
        {!isFull && anonymous && cloud && (
          <>
            <div className="room-or">or</div>
            <Button disabled={Boolean(busy)} onClick={signIn}>
              {busy === 'in' ? 'Signing in…' : 'Sign in with Google'}
            </Button>
          </>
        )}
        {error && (
          <p className="share-problem" role="alert">
            {error}
          </p>
        )}
        <Button variant="ghost" onClick={onPeek}>
          See the scores first
        </Button>
      </Card>
    </>
  );
}

/**
 * How much there is to do.
 * @param {object} content - of the room
 * @returns {string} the sentence under the title
 */
function startNote(content) {
  const limit =
    content.kind === 'exam' ? 'The clock starts when you press Start.' : 'No time limit, play when you like.';
  return `${roomFacts(content)}. ${limit}`;
}
