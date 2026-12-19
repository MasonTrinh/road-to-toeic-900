// Word routes of both groups (/public/v1 and /app/v1): read the request, call one service, answer.

import { checkWord } from '../services/word/isWordSavedByLearner.js';
import { lookupWord } from '../services/word/lookUpWordInSentence.js';
import { removeWord } from '../services/word/removeSavedWordForLearner.js';
import { saveWord } from '../services/word/saveWordForLearner.js';

export async function lookup(request) {
  const { text, sentence } = request.body;
  return lookupWord(request.server.deps, { text, sentence }, request.log);
}

export async function check(request) {
  const { id } = request.params;
  return { already: await checkWord(request.server.deps, request.caller.uid, id), id };
}

export async function save(request) {
  const { text, sentence, entry } = request.body;
  return saveWord(
    request.server.deps,
    request.caller.uid,
    { id: request.params.id, text, sentence, entry },
    request.log,
  );
}

export async function remove(request) {
  const { id } = request.params;
  await removeWord(request.server.deps, request.caller.uid, id);
  return { removed: true, id };
}
