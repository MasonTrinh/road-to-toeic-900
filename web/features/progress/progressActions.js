// What a screen can change in the learner's progress. Each action is one `update([[bucket, id, value], …])` call;
// the provider turns that into a local write, and a cloud write when signed in.
//
// A "removal" is always a write of `null` (a tombstone), never a deleted key: a deleted key would come back on the
// next merge with the cloud, while `null` overrides the older value.

/**
 * @param {(entries: Array<[string, string, unknown]>) => void} update edits items: [[bucket, id, value], …]
 * @param {() => object} getState the latest progress store (for actions that build on the current value)
 */
export function progressActions(update, getState) {
  return {
    setVocab: (id, status) => update([['vocab', id, status]]),

    /**
     * Stars a word: "I know the meaning but keep forgetting the spelling".
     * Deliberately SEPARATE from vocab known/unknown: a word marked "known" leaves the deck
     * but may still need its spelling reviewed. Two different things, so two fields.
     */
    setStar: (id, on) => update([['star', id, Boolean(on)]]),

    /** Saves a word the learner looked up; `null` deletes it. */
    saveWord: (id, entry) => update([['word', id, entry]]),

    /** Restarts learning for `ids` (stars are NOT touched). */
    resetVocab: (ids) => update(ids.map((id) => ['vocab', id, null])),

    /** Records one answer to a listening / exercise question. `tries` accumulates. */
    answer: (id, picked, correct) => {
      const tries = (getState().listen[id]?.tries || 0) + 1;
      update([['listen', id, { picked, correct, tries }]]);
    },

    /** Saves the dictation lines, by question id. */
    setDictation: (id, lines) => update([['dictation', id, lines]]),

    /** Saves ONE submitted exam attempt. The key is its submit time, so a new one never overwrites an old one. */
    saveAttempt: (attempt) => update([['exams', attempt.id, attempt]]),
  };
}
