// Word routes of both groups (/public/v1 and /app/v1): read the request, call one service, answer.

import { isWordSavedByLearner } from '../services/word/isWordSavedByLearner.js';
import { lookUpWordInSentence } from '../services/word/lookUpWordInSentence.js';
import { removeSavedWordForLearner } from '../services/word/removeSavedWordForLearner.js';
import { saveWordForLearner } from '../services/word/saveWordForLearner.js';

export async function handleLookUpWord(request) {
  const dependencies = request.server.dependencies;
  const { text, sentence } = request.body;
  const requestLog = request.log;

  return lookUpWordInSentence(dependencies, { text, sentence }, requestLog);
}

export async function handleCheckWordSaved(request) {
  const dependencies = request.server.dependencies;
  const learnerId = request.caller.learnerId;
  const wordId = request.params.id;

  const already = await isWordSavedByLearner(dependencies, learnerId, wordId);
  return { already, id: wordId };
}

export async function handleSaveWord(request) {
  const dependencies = request.server.dependencies;
  const learnerId = request.caller.learnerId;
  const wordId = request.params.id;
  const { text, sentence, entry } = request.body;
  const requestLog = request.log;

  return saveWordForLearner(dependencies, learnerId, { wordId, text, sentence, entry }, requestLog);
}

export async function handleRemoveSavedWord(request) {
  const dependencies = request.server.dependencies;
  const learnerId = request.caller.learnerId;
  const wordId = request.params.id;

  await removeSavedWordForLearner(dependencies, learnerId, wordId);
  return { removed: true, id: wordId };
}
