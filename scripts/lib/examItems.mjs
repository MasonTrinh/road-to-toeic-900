// One exam paper as library items, like a lesson: each question set is its own document in `listening` (Parts 1-4) or
// `exercises` (Parts 5-7), marked with `exam: <form>` instead of belonging to a day; `examManifests/{form}` lists the
// set ids in order; `exam/{form}` stays the whole paper, the one document the app reads (docs/data-model.md).
// Pure functions: push-exam.mjs writes what they return, scripts/test-exam-items.mjs checks them.

import { createHash } from 'node:crypto';

/** The field that marks an item as part of an exam paper. Lessons must never list an item that has it. */
export const EXAM_ITEM_FIELD = 'exam';
/** Firestore collection of the exam manifests, apart from `manifests/{slug}` of the lessons. */
export const EXAM_MANIFEST_COLLECTION = 'examManifests';
/** Firestore collection of the whole papers the app reads. */
export const EXAM_BUNDLE_COLLECTION = 'exam';
const LAST_LISTENING_PART = 4;
const SOURCE_HASH_LENGTH = 12;

/**
 * The id a question set must have: the paper, the Part and the number of its first question.
 * @param {string} formId - e.g. "2023-test-3"
 * @param {{ part?: number, questions: Array<{ no: number, part: number }> }} set - one set of the paper
 * @returns {string} e.g. "2023-test-3-p3-32"
 */
export function setIdFor(formId, set) {
  const part = set.part ?? set.questions[0].part;
  const firstQuestionNumber = Math.min(...set.questions.map((question) => question.no));
  return `${formId}-p${part}-${firstQuestionNumber}`;
}

/**
 * The library collection a set belongs to, as for lessons: listening for Parts 1-4, exercises for Parts 5-7.
 * @param {{ part?: number, questions: Array<{ part: number }> }} set - one set of the paper
 * @returns {'listening' | 'exercises'} the collection name
 */
export function collectionOfExamSet(set) {
  const part = set.part ?? set.questions[0].part;
  return part <= LAST_LISTENING_PART ? 'listening' : 'exercises';
}

/**
 * Everything push-exam writes for one paper: the items, the manifest and the bundle.
 * @param {{ form: string, sets: object[] }} form - one content/exam/<form>.json
 * @returns {{ items: Array<{ path: string, item: object }>, manifest: object, bundle: object }}
 *   paths like "listening/2023-test-3-p3-32"; the manifest carries `sourceHash` so an unchanged paper is skipped
 * @throws {Error} when a set id is not <form>-p<part>-<first question> or appears twice
 */
export function examDocumentsOf(form) {
  const items = form.sets.map((set) => ({
    path: `${collectionOfExamSet(set)}/${checkedSetId(form.form, set)}`,
    item: { ...set, [EXAM_ITEM_FIELD]: form.form },
  }));
  const duplicate = items.find((entry, index) => items.findIndex((other) => other.path === entry.path) !== index);
  if (duplicate) throw new Error(`${form.form}: bộ ${duplicate.path} xuất hiện hai lần`);
  return { items, manifest: examManifestOf(form, items), bundle: form };
}

/**
 * Item documents the previous push wrote for this paper that the new manifest no longer lists. Only ids of THIS
 * paper ("<form>-p…") are returned, so a damaged manifest can never delete a lesson item.
 * @param {object | null} previousManifest - examManifests/{form} as read before the push, null the first time
 * @param {object} manifest - the new manifest from examDocumentsOf
 * @returns {string[]} document paths to delete, e.g. ["exercises/2023-test-3-p5-101"]
 */
export function staleExamItemPaths(previousManifest, manifest) {
  if (!previousManifest) return [];
  const kept = new Set(manifestItemPaths(manifest));
  return manifestItemPaths(previousManifest).filter(
    (itemPath) => !kept.has(itemPath) && isItemOfForm(itemPath, manifest.form),
  );
}

/**
 * Every item path a manifest lists, in order.
 * @param {{ sections?: Record<string, { items: string[] }> }} manifest - an exam manifest
 * @returns {string[]} e.g. ["listening/2023-test-3-p1-1", …]
 */
export function manifestItemPaths(manifest) {
  return Object.entries(manifest.sections || {}).flatMap(([collection, { items }]) =>
    items.map((id) => `${collection}/${id}`),
  );
}

/**
 * Whether a document path is an item of this paper: listening or exercises, id starting with "<form>-p".
 * @param {string} itemPath - e.g. "listening/2023-test-3-p3-32"
 * @param {string} formId - e.g. "2023-test-3"
 * @returns {boolean} true only for this paper's own items
 */
export function isItemOfForm(itemPath, formId) {
  const [collection, id, extra] = itemPath.split('/');
  return ['listening', 'exercises'].includes(collection) && extra === undefined && id.startsWith(`${formId}-p`);
}

/**
 * The set's id, checked against the rule.
 * @param {string} formId - e.g. "2023-test-3"
 * @param {{ id: string }} set - one set of the paper
 * @returns {string} the id
 * @throws {Error} when it is not <form>-p<part>-<first question> (run scripts/commands/rename-exam-forms first)
 */
function checkedSetId(formId, set) {
  const expected = setIdFor(formId, set);
  if (set.id !== expected)
    throw new Error(`${formId}: bộ "${set.id}" phải có id "${expected}" (chạy scripts/commands/rename-exam-forms)`);
  return set.id;
}

/**
 * The manifest of one paper: its set ids by collection, in paper order, and a hash of the whole paper.
 * @param {{ form: string }} form - the paper
 * @param {Array<{ path: string }>} items - from examDocumentsOf, in paper order
 * @returns {{ form: string, sourceHash: string, sections: Record<string, { items: string[] }> }} the manifest
 */
function examManifestOf(form, items) {
  const sections = {};
  for (const { path } of items) {
    const [collection, id] = path.split('/');
    sections[collection] ||= { items: [] };
    sections[collection].items.push(id);
  }
  const sourceHash = createHash('sha1').update(JSON.stringify(form)).digest('hex').slice(0, SOURCE_HASH_LENGTH);
  return { form: form.form, sourceHash, sections };
}
