'use client';

// What this browser remembers about rooms: its guest key and the guest's name, the player it is in each room, and the
// room it made for each result. Without storage (private mode) it is kept until the tab closes.
import { loadJson, removeKey, saveJson } from '@/shared/lib/storage/browserStorage';
import { STORAGE_KEYS } from '@/shared/lib/storage/storageKeys';

/** The oldest rooms are forgotten past this. PROVISIONAL: only keeps the stored text small. */
const ROOMS_REMEMBERED = 50;

const NOTHING = { guestKey: null, name: '', playerIds: {}, roomIds: {} };
let kept = NOTHING;

/**
 * The random key that makes a repeated send of this browser count once.
 * @returns {string} a UUID, the same one on every call
 */
export function guestKey() {
  const memory = read();
  if (memory.guestKey) return memory.guestKey;
  const made = crypto.randomUUID();
  write({ ...memory, guestKey: made });
  return made;
}

/**
 * The name the guest typed last time.
 * @returns {string} '' when none
 */
export function rememberedName() {
  return read().name;
}

/**
 * Keeps the guest's name for the next room.
 * @param {string} name - cleaned
 * @returns {void}
 */
export function rememberName(name) {
  write({ ...read(), name });
}

/**
 * Who this browser is in a room.
 * @param {string} roomId - of the link
 * @returns {?string} the playerId; null before it played there
 */
export function playerIdIn(roomId) {
  return read().playerIds[roomId] ?? null;
}

/**
 * The room made or joined with one result.
 * @param {string} resultKey - from resultKeyOf
 * @returns {?string} the roomId; null when there is none
 */
export function roomIdFor(resultKey) {
  return read().roomIds[resultKey] ?? null;
}

/**
 * Keeps a room this browser is in, so it shows the board and sharing the same result reopens it.
 * @param {{roomId: string, playerId: string, resultKey: string}} room - just made or joined
 * @returns {void}
 */
export function rememberRoom({ roomId, playerId, resultKey }) {
  const memory = read();
  write({
    ...memory,
    playerIds: withNewest(memory.playerIds, roomId, playerId),
    roomIds: withNewest(memory.roomIds, resultKey, roomId),
  });
}

/**
 * Forgets every room at sign-out, so the next person on this device is not shown as that player.
 * @returns {void}
 */
export function forgetRooms() {
  kept = NOTHING;
  removeKey(STORAGE_KEYS.rooms);
}

/**
 * What is remembered now; another tab may have added to it.
 * @returns {{guestKey: ?string, name: string, playerIds: object, roomIds: object}} the memory
 */
function read() {
  return loadJson(STORAGE_KEYS.rooms) ?? kept;
}

/**
 * Stores the memory.
 * @param {object} memory - as given by read
 * @returns {void}
 */
function write(memory) {
  kept = memory;
  saveJson(STORAGE_KEYS.rooms, memory);
}

/**
 * A map with one more entry, without the oldest ones past the limit.
 * @param {object} map - key → value, oldest first
 * @param {string} key - of the new entry
 * @param {string} value - of the new entry
 * @returns {object} the new map
 */
function withNewest(map, key, value) {
  return Object.fromEntries(Object.entries({ ...map, [key]: value }).slice(-ROOMS_REMEMBERED));
}
