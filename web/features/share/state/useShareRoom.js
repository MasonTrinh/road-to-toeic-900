'use client';

// The room behind the share sheet: made at the first press for a result, reopened after that.
import { useEffect, useState } from 'react';
import { createRoom } from '@/adapters/resources/rooms';
import { useAuth } from '@/features/auth/AuthProvider';
import { resultKeyOf, roomContentOf } from '../rules/shareLink';
import { guestKey, rememberRoom, roomIdFor } from './roomMemory';

/** One request per result, however often the sheet is opened while it runs (also React's double effects). */
const roomsBeingMade = new Map();

/**
 * The room of what is shared.
 * @param {object} share - from rules/practiceShare.js, one that roomContentOf accepts
 * @param {string} [knownRoomId] - the room on screen, so no other one is made
 * @returns {{roomId: ?string, error: ?Error, retry: () => void}} `roomId` is null until the room is there
 */
export function useShareRoom(share, knownRoomId) {
  const { ready, anonymous } = useAuth();
  const [room, setRoom] = useState({ roomId: knownRoomId ?? null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (knownRoomId || !ready) return undefined; // a signed-in sender is only known once auth is ready
    let isCurrent = true;
    openRoom(roomContentOf(share), !anonymous).then(
      (roomId) => isCurrent && setRoom({ roomId, error: null }),
      (error) => isCurrent && setRoom({ roomId: null, error }),
    );
    return () => {
      isCurrent = false;
    };
  }, [ready, attempt]);

  /**
   * Asks for the room again after a failure.
   * @returns {void}
   */
  function retry() {
    setRoom({ roomId: null, error: null });
    setAttempt(attempt + 1);
  }

  return { ...room, retry };
}

/**
 * The room of a result: the remembered one, else a new one.
 * @param {{content: object, result: object}} shared - from roomContentOf
 * @param {boolean} signedIn - make it under the account's name
 * @returns {Promise<string>} the roomId; rejects with ApiError
 */
function openRoom(shared, signedIn) {
  const resultKey = resultKeyOf(shared);
  const roomId = roomIdFor(resultKey);
  if (roomId) return Promise.resolve(roomId);
  if (!roomsBeingMade.has(resultKey)) {
    const made = createRoom({ ...shared, guestKey: guestKey() }, signedIn)
      .then(({ room, playerId }) => {
        rememberRoom({ roomId: room.id, playerId, resultKey });
        return room.id;
      })
      .finally(() => roomsBeingMade.delete(resultKey));
    roomsBeingMade.set(resultKey, made);
  }
  return roomsBeingMade.get(resultKey);
}
