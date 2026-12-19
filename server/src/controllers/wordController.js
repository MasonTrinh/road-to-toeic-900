// Word routes of both groups (/public/v1 and /app/v1): read the request, call one service, answer.

import { isWordSavedByLearner } from '../services/word/isWordSavedByLearner.js';
import { lookUpWordInSentence } from '../services/word/lookUpWordInSentence.js';
import { removeSavedWordForLearner } from '../services/word/removeSavedWordForLearner.js';
import { saveWordForLearner } from '../services/word/saveWordForLearner.js';

/**
 * POST /words/lookup (both groups): explains a word in its sentence with Gemini.
 * @param {import('fastify').FastifyRequest} request - `body` is `{ text, sentence? }`; `log` is the request's logger
 * @returns {Promise<object>} the entry `{ word, pos, ipa, meaningVi, example, voice }`
 */
export async function handleLookUpWord(request) {
  const dependencies = request.server.dependencies;
  const { text, sentence } = request.body;
  const requestLog = request.log;

  return lookUpWordInSentence(dependencies, { text, sentence }, requestLog);
}

/**
 * GET /words/:id (both groups): is this word saved by the caller.
 * @param {import('fastify').FastifyRequest} request - `caller.learnerId`; `params.id` is the saved-word id, e.g. "my-agenda"
 * @returns {Promise<{ already: boolean, id: string }>} whether it is saved, and the id asked
 */
export async function handleCheckWordSaved(request) {
  const dependencies = request.server.dependencies;
  const learnerId = request.caller.learnerId;
  const wordId = request.params.id;

  const already = await isWordSavedByLearner(dependencies, learnerId, wordId);
  return { already, id: wordId };
}

/**
 * PUT /words/:id (both groups): saves a word for the caller, looking it up when no entry is sent.
 * @param {import('fastify').FastifyRequest} request - `caller.learnerId`; `params.id`; `body` is `{ text, sentence?, entry? }`
 * @returns {Promise<object>} `{ saved: true, id, word }`, or `{ saved: false, already: true, id }` when it was saved before
 */
export async function handleSaveWord(request) {
  const dependencies = request.server.dependencies;
  const learnerId = request.caller.learnerId;
  const wordId = request.params.id;
  const { text, sentence, entry } = request.body;
  const requestLog = request.log;

  return saveWordForLearner(dependencies, learnerId, { wordId, text, sentence, entry }, requestLog);
}

/**
 * DELETE /words/:id (both groups): removes a saved word (writes the app's tombstone).
 * @param {import('fastify').FastifyRequest} request - `caller.learnerId`; `params.id` is the saved-word id
 * @returns {Promise<{ removed: true, id: string }>} the id removed; 404 when it was not saved
 */
export async function handleRemoveSavedWord(request) {
  const dependencies = request.server.dependencies;
  const learnerId = request.caller.learnerId;
  const wordId = request.params.id;

  await removeSavedWordForLearner(dependencies, learnerId, wordId);
  return { removed: true, id: wordId };
}
