// Limits on progress writes. The doc shapes themselves are in packages/shared/progress/shape.js.

export { COLLECTIONS, stateFromDocs } from '../../../packages/shared/progress/shape.js';

export const BATCH = 400; // Firestore caps a batch at 500 operations
export const MAX_WRITES = BATCH; // per request
export const REQUEST_LIMIT_BYTES = 4_500_000; // Vercel Functions refuse request bodies over 4.5 MB
export const ITEM_ID_PATTERN = '^[^/]{1,300}$';
export const CURSOR_PATTERN = '^\\d{1,12}\\.\\d{9}$';
