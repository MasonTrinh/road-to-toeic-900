import { FieldValue } from 'firebase-admin/firestore';
import { addCounts, byteLength, countUnexpectedChanges, stripProvenance } from './strip.mjs';

/**
 * Shared by the Firestore steps. For one doc already read: the update that removes the keys, as
 * { deleteFields: [...], rewrittenFields: { field: cleanedValue } }, plus counts and bytes.
 * A top-level key that is a provenance key is deleted; any other top-level field that holds
 * provenance deeper down (arrays, objects) is rewritten whole, never by dotted path.
 * `extraKeysByField` adds keys for one field only (e.g. { listening: [...] } inside a bundle); `levelKeysByField` does the
 * same for the set-level and question-level keys (e.g. { exercises: { questionKeys } }).
 * `transform(data)` returns the doc without what a step removes on its own (e.g. the `quiz` section): a field it
 * drops is deleted, a field it changes is rewritten; `transformLabel` names it in `counts`.
 */
export function planDocUpdate(data, { extraKeys = [], extraKeysByField = {}, setKeys = [], questionKeys = [], levelKeysByField = {}, topLevelKeys = [], transform = null, transformLabel = 'transformed' }) {
  const counts = {};
  const deleteFields = [];
  const rewrittenFields = {};
  let unexpectedChanges = 0;
  const transformed = transform ? transform(data) : data;
  for (const [field, original] of Object.entries(data)) {
    if (!(field in transformed)) {
      deleteFields.push(field);
      counts[transformLabel] = (counts[transformLabel] || 0) + 1;
      continue;
    }
    const value = transformed[field];
    const fieldExtra = [...extraKeys, ...(extraKeysByField[field] || [])];
    const levels = { setKeys: [...setKeys, ...(levelKeysByField[field]?.setKeys || [])], questionKeys: [...questionKeys, ...(levelKeysByField[field]?.questionKeys || [])] };
    const { value: cleaned, counts: fieldCounts } = stripProvenance({ [field]: value }, { extraKeys: fieldExtra, ...levels, topLevelKeys, rootNode: data });
    const transformedHere = JSON.stringify(value) !== JSON.stringify(original);
    if (!Object.keys(fieldCounts).length && !transformedHere) continue;
    unexpectedChanges += countUnexpectedChanges({ [field]: value }, cleaned, { extraKeys: fieldExtra, ...levels, topLevelKeys, rootNode: data });
    addCounts(counts, fieldCounts);
    if (transformedHere) counts[transformLabel] = (counts[transformLabel] || 0) + 1;
    if (!(field in cleaned)) deleteFields.push(field);
    else rewrittenFields[field] = cleaned[field];
  }
  const after = { ...data };
  for (const field of deleteFields) delete after[field];
  Object.assign(after, rewrittenFields);
  return { counts, deleteFields, rewrittenFields, unexpectedChanges, bytesSaved: byteLength(data) - byteLength(after) };
}

export function updateObject({ deleteFields, rewrittenFields }) {
  const update = { ...rewrittenFields };
  for (const field of deleteFields) update[field] = FieldValue.delete();
  return update;
}

// Firestore refuses a commit above 10 MiB (the bundles step once reached 8.95 MiB in one commit).
// Half of that is the budget, so a commit never comes near it; a single bigger doc goes alone.
const COMMIT_BYTE_BUDGET = 5 * 1024 * 1024;

/**
 * Commits the updates in chunks of at most `batchSize` docs and COMMIT_BYTE_BUDGET bytes.
 * Each update is `{ ref, update, updateTime }`: it only goes through if the doc is unchanged since it was read,
 * so a push-content running in between makes the commit fail (reported, rerun later) instead of reverting content.
 */
export async function commitInChunks(db, updates, batchSize, label, result) {
  for (const chunk of chunksOf(updates, batchSize)) {
    try {
      const batch = db.batch();
      for (const { ref, update, updateTime } of chunk) batch.update(ref, update, { lastUpdateTime: updateTime });
      await batch.commit();
    } catch (error) {
      result.failures += chunk.length;
      console.error(`${label} batch of ${chunk.length} (first ${chunk[0].ref.path}): ${error.message}`);
    }
  }
}

function chunksOf(updates, batchSize) {
  const chunks = [];
  let chunk = [];
  let bytes = 0;
  for (const item of updates) {
    const size = Buffer.byteLength(JSON.stringify(item.update));
    if (chunk.length && (chunk.length >= batchSize || bytes + size > COMMIT_BYTE_BUDGET)) {
      chunks.push(chunk);
      chunk = [];
      bytes = 0;
    }
    chunk.push(item);
    bytes += size;
  }
  if (chunk.length) chunks.push(chunk);
  return chunks;
}
