import { FieldValue } from 'firebase-admin/firestore';
import { addCounts, byteLength, countUnexpectedChanges, stripProvenance } from './strip.mjs';

/**
 * Shared by steps 2-4. For one Firestore doc: the update that removes the keys, as
 * { removedTopLevel: [...], rewrittenFields: { field: cleanedValue } }, plus counts and bytes.
 * A top-level key that is a provenance key is deleted; any other top-level field that holds
 * provenance deeper down (arrays, objects) is rewritten whole, never by dotted path.
 * `extraKeysByField` adds keys for one field only (e.g. { listening: ['hasKey'] } inside a bundle).
 */
export function planDocUpdate(data, { extraKeys = [], extraKeysByField = {}, topLevelKeys = [] }) {
  const counts = {};
  const deleteFields = [];
  const rewrittenFields = {};
  let unexpectedChanges = 0;
  for (const [field, value] of Object.entries(data)) {
    const fieldExtra = [...extraKeys, ...(extraKeysByField[field] || [])];
    const { value: cleaned, counts: fieldCounts } = stripProvenance({ [field]: value }, { extraKeys: fieldExtra, topLevelKeys });
    const fieldCleaned = cleaned[field];
    if (!Object.keys(fieldCounts).length) continue;
    unexpectedChanges += countUnexpectedChanges({ [field]: value }, cleaned, { extraKeys: fieldExtra, topLevelKeys });
    addCounts(counts, fieldCounts);
    if (!(field in cleaned)) deleteFields.push(field);
    else rewrittenFields[field] = fieldCleaned;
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

export async function commitInChunks(db, updates, batchSize, label, result) {
  for (let start = 0; start < updates.length; start += batchSize) {
    const chunk = updates.slice(start, start + batchSize);
    try {
      const batch = db.batch();
      for (const { ref, update } of chunk) batch.update(ref, update);
      await batch.commit();
    } catch (error) {
      result.failures += chunk.length;
      console.error(`${label} batch of ${chunk.length} (first ${chunk[0].ref.path}): ${error.message}`);
    }
  }
}
