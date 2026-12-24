// Shared rooms in `rooms/{roomId}`. Only the API server reads and writes them (firestore.rules give the browser no
// access). What a document holds is decided by rules/roomRules.js and services/room.
// A room is read every time its link is opened, so it is served from the shared cache (Redis) with Firestore as the
// fallback. A create or join writes Firestore first, then REPLACES the cached value. A missing room is not cached.

import { ROOM_CACHE_TTL_SECONDS } from '../rules/roomRules.js';
import { NO_SHARED_CACHE } from '../utils/noSharedCache.js';
import { FIRESTORE_COLLECTION, documentDataOrNull } from './firestore.js';

/**
 * Reads and writes rooms.
 * @param {() => import('firebase-admin/firestore').Firestore} firestoreDatabase - gives the database; called on each read
 * @param {object} [options]
 * @param {{ get: Function, set: Function }} [options.cache] - the shared cache; without it every read goes to Firestore
 * @returns {object} the room reads and writes below
 */
export function roomRepository(firestoreDatabase, { cache = NO_SHARED_CACHE } = {}) {
  /**
   * The `rooms` collection.
   * @returns {import('firebase-admin/firestore').CollectionReference}
   */
  const roomCollection = () => firestoreDatabase().collection(FIRESTORE_COLLECTION.rooms);

  /**
   * Replaces the cached copy of a room with the document as Firestore has it.
   * @param {string} roomId - the room
   * @param {object} document - exactly what is stored
   * @returns {Promise<void>}
   */
  const cacheRoom = (roomId, document) => cache.set(`room/${roomId}`, document, ROOM_CACHE_TTL_SECONDS);

  return {
    /**
     * Writes a new room under an id Firestore picks.
     * @param {(roomId: string) => object} buildDocument - the document, which may depend on its id
     * @returns {Promise<{ roomId: string, document: object }>} what was written
     */
    async createRoomDocument(buildDocument) {
      const documentReference = roomCollection().doc();
      const document = buildDocument(documentReference.id);
      await documentReference.create(document);
      await cacheRoom(documentReference.id, document);
      return { roomId: documentReference.id, document };
    },

    /**
     * One room, from the cache when it holds it.
     * @param {string} roomId - the room
     * @returns {Promise<object | null>} its fields, or null
     */
    async readRoomDocument(roomId) {
      const cachedRoom = await cache.get(`room/${roomId}`);
      if (cachedRoom) return cachedRoom;
      const roomDocument = documentDataOrNull(await roomCollection().doc(roomId).get());
      if (roomDocument) await cacheRoom(roomId, roomDocument);
      return roomDocument;
    },

    /**
     * Reads a room and writes what the builder makes of it, in one transaction: two writers at once cannot
     * overwrite each other. What the builder throws stops the transaction and comes out of here.
     * @param {string} roomId - the room
     * @param {(current: object | null) => object | null} buildNextDocument - null writes nothing
     * @returns {Promise<object | null>} the document as it now stands
     */
    async updateRoomDocument(roomId, buildNextDocument) {
      const documentReference = roomCollection().doc(roomId);
      const standing = await firestoreDatabase().runTransaction(async (transaction) => {
        const current = documentDataOrNull(await transaction.get(documentReference));
        const nextDocument = buildNextDocument(current);
        if (nextDocument) transaction.set(documentReference, nextDocument);
        return nextDocument ?? current;
      });
      if (standing) await cacheRoom(roomId, standing);
      return standing;
    },
  };
}
