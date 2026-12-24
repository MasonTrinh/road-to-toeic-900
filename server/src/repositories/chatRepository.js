// Help-chat conversations in `chat/{chatId}`. Only the API server reads and writes them (firestore.rules give the
// browser no access). What a document holds and whose it is, is decided by rules/chatHistoryRules.js.

import { CHAT_SAVE_MAX_ATTEMPTS } from '../rules/chatHistoryRules.js';
import { FIRESTORE_COLLECTION, documentDataOrNull, documentWithId } from './firestore.js';

/**
 * Reads and writes help-chat conversations.
 * @param {() => import('firebase-admin/firestore').Firestore} firestoreDatabase - gives the database; called on each read
 * @returns {object} the conversation reads and writes below
 */
export function chatRepository(firestoreDatabase) {
  /**
   * The `chat` collection.
   * @returns {import('firebase-admin/firestore').CollectionReference}
   */
  const chatCollection = () => firestoreDatabase().collection(FIRESTORE_COLLECTION.chats);

  return {
    /**
     * Writes a new conversation under an id Firestore picks.
     * @param {object} data - the document
     * @returns {Promise<string>} its id
     */
    async createChatDocument(data) {
      const documentReference = chatCollection().doc();
      await documentReference.create(data);
      return documentReference.id;
    },

    /**
     * Reads a document and writes what the builder makes of it, in one transaction: two writers at once cannot
     * overwrite each other (the later one builds again on the newer document).
     * @param {string} chatId - the conversation
     * @param {(current: object | null) => object | null} buildNextDocument - null writes nothing
     * @returns {Promise<boolean>} true when it wrote
     */
    async updateChatDocument(chatId, buildNextDocument) {
      const documentReference = chatCollection().doc(chatId);
      return firestoreDatabase().runTransaction(
        async (transaction) => {
          const nextDocument = buildNextDocument(documentDataOrNull(await transaction.get(documentReference)));
          if (nextDocument) transaction.set(documentReference, nextDocument);
          return Boolean(nextDocument);
        },
        { maxAttempts: CHAT_SAVE_MAX_ATTEMPTS },
      );
    },

    /**
     * One conversation.
     * @param {string} chatId - the conversation
     * @returns {Promise<object | null>} its fields, or null
     */
    async readChatDocument(chatId) {
      return documentDataOrNull(await chatCollection().doc(chatId).get());
    },

    /**
     * Deletes one conversation.
     * @param {string} chatId - the conversation
     * @returns {Promise<void>}
     */
    async deleteChatDocument(chatId) {
      await chatCollection().doc(chatId).delete();
    },

    /**
     * The documents whose `field` is in `[from, below)`, highest first, at most `limit`, with only `fields`.
     * @param {{ field: string, from: string, below: string, limit: number, fields: string[] }} range - what to read
     * @returns {Promise<object[]>} `{ id, ...fields }` each
     */
    async listChatDocumentsInRange({ field, from, below, limit, fields }) {
      const found = await chatCollection()
        .where(field, '>=', from)
        .where(field, '<', below)
        .orderBy(field, 'desc')
        .limit(limit)
        .select(...fields)
        .get();
      return found.docs.map((snapshot) => documentWithId(snapshot));
    },
  };
}
