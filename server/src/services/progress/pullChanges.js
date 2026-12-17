// Progress changed since the cursor, already in the app's flat store shape, so the web just merges it.

import { stateFromDocs } from '../../rules/progress.rules.js';

export async function pullChanges({ progressRepository }, uid, cursor) {
  const { rows, cursor: next } = await progressRepository.changesSince(uid, cursor || null);
  return { state: stateFromDocs(rows), cursor: next || null };
}
