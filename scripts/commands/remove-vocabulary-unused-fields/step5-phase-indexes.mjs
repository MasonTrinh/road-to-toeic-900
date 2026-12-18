// Renumbers meta/vocabulary-{phase} and drops `group`, from Firestore's own data. Local content is never read here:
// the local library can be older than production, and a rebuild from it would publish old content.
const PHASE_DOC = /^vocabulary-\d+$/;

/**
 * Keeps every live word object as it is, sets `no` = the word's 1-based position in the live
 * manifests/{day}.sections.vocabulary.items and removes `group`. Reads and checks every phase first; writes nothing when a check fails.
 */
export async function renumberPhaseIndexes({ db, dryRun }) {
  const result = { phases: {}, words: 0, wordsWithChangedNo: 0, wordsWithOtherFieldChanged: 0, wordsWithGroup: 0, problems: [], failures: 0 };

  const manifestSnapshot = await db.collection('manifests').get();
  const vocabularyIdsByDay = new Map(manifestSnapshot.docs.map((doc) => [doc.id, doc.get('sections.vocabulary.items') || []]));
  const phaseSnapshot = await db.collection('meta').get();
  const phaseDocs = phaseSnapshot.docs.filter((doc) => PHASE_DOC.test(doc.id));

  const plans = [];
  for (const doc of phaseDocs) {
    const plan = planPhaseRenumbering(doc.get('words') || [], vocabularyIdsByDay);
    result.phases[doc.id] = { words: plan.words.length, wordsWithChangedNo: plan.wordsWithChangedNo, wordsWithOtherFieldChanged: plan.wordsWithOtherFieldChanged, wordsWithGroup: plan.wordsWithGroup };
    result.words += plan.words.length;
    result.wordsWithChangedNo += plan.wordsWithChangedNo;
    result.wordsWithOtherFieldChanged += plan.wordsWithOtherFieldChanged;
    result.wordsWithGroup += plan.wordsWithGroup;
    result.problems.push(...plan.problems.map((problem) => `${doc.id}: ${problem}`));
    plans.push({ doc, plan });
  }
  result.problems.push(...findPublishedWordsMissingFromIndex(vocabularyIdsByDay, plans));
  if (result.wordsWithOtherFieldChanged) result.problems.push(`${result.wordsWithOtherFieldChanged} words would change a field other than no and group`);
  if (result.problems.length) {
    result.failures = result.problems.length;
    console.error(`step4 stopped, nothing written:\n  ${result.problems.slice(0, 20).join('\n  ')}`);
    return result;
  }
  if (dryRun) return result;

  for (const { doc, plan } of plans) {
    try {
      // The doc is rewritten from the words read above; refuse if someone changed it since.
      await doc.ref.update({ words: plan.words }, { lastUpdateTime: doc.updateTime });
    } catch (error) {
      result.failures += 1;
      console.error(`step4 ${doc.id}: ${error.message}`);
    }
  }
  return result;
}

/** Pure. → { words, wordsWithChangedNo, wordsWithOtherFieldChanged, problems } for one phase doc's words. */
export function planPhaseRenumbering(words, vocabularyIdsByDay) {
  const problems = [];
  const positionOf = new Map();
  for (const [day, ids] of vocabularyIdsByDay) ids.forEach((id, index) => positionOf.set(`${day}/${id}`, index + 1));

  const numbered = words.map((word) => {
    const position = positionOf.get(`${word.day}/${word.id}`);
    if (position === undefined) {
      problems.push(`word ${word.id} (day ${word.day}) has no position in the live manifest`);
      return word;
    }
    const { group, ...kept } = word;
    return { ...kept, no: position };
  });
  // Same order as the app (useVocabularyBook byDayThenNo), so the stored list reads in display order.
  const sorted = [...numbered].sort(byDayThenNo);
  const wordsWithChangedNo = numbered.filter((word, index) => word.no !== words[index].no).length;
  const wordsWithOtherFieldChanged = numbered.filter((word, index) => changedOtherField(words[index], word)).length;
  const wordsWithGroup = words.filter((word) => word.group !== undefined).length;
  return { words: sorted, wordsWithChangedNo, wordsWithOtherFieldChanged, wordsWithGroup, problems };
}

function findPublishedWordsMissingFromIndex(vocabularyIdsByDay, plans) {
  const indexed = new Set(plans.flatMap(({ plan }) => plan.words.map((word) => `${word.day}/${word.id}`)));
  const missing = [];
  for (const [day, ids] of vocabularyIdsByDay) {
    for (const id of ids) if (!indexed.has(`${day}/${id}`)) missing.push(`published word ${id} (day ${day}) is missing from every meta/vocabulary-{phase}`);
  }
  return missing;
}

function byDayThenNo(a, b) {
  if (a.day === b.day) return a.no - b.no;
  return String(a.day).localeCompare(String(b.day), undefined, { numeric: true });
}

function changedOtherField(before, after) {
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  for (const key of keys) {
    if (key !== 'no' && key !== 'group' && JSON.stringify(before[key]) !== JSON.stringify(after[key])) return true;
  }
  return false;
}
