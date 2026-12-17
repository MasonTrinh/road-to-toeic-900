// Word routes of both groups (/public/v1 and /app/v1): read the request, call one service, answer.

import { MAX_SENTENCE, cleanEntry, lookupText, wordId } from '../rules/word.rules.js';
import { checkWord } from '../services/words/checkWord.js';
import { lookupWord } from '../services/words/lookupWord.js';
import { removeWord } from '../services/words/removeWord.js';
import { saveWord } from '../services/words/saveWord.js';
import { httpError } from '../utils/httpError.js';

export async function lookup(request) {
  const text = lookupText(request.body.text);
  if (!text) throw httpError(400, 'Nothing to look up.');
  return lookupWord(request.server.deps, text, sentenceOf(request.body, text), request.log);
}

export async function check(request) {
  return checkWord(request.server.deps, request.caller.uid, request.params.id);
}

export async function save(request) {
  const { id } = request.params;
  const text = lookupText(request.body.text);
  if (!text) throw httpError(400, 'Nothing to look up.');
  if (wordId(text) !== id) throw httpError(400, 'The id does not match the text.');
  const entry = request.body.entry === undefined ? null : cleanEntry(request.body.entry);
  if (request.body.entry !== undefined && !entry) throw httpError(400, 'The entry is not a usable word.');
  return saveWord(request.server.deps, request.caller.uid, { id, text, sentence: sentenceOf(request.body, text), entry }, request.log);
}

export async function remove(request) {
  return removeWord(request.server.deps, request.caller.uid, request.params.id);
}

function sentenceOf(body, text) {
  return String(body.sentence || text).slice(0, MAX_SENTENCE);
}
