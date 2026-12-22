# 0013. API keys are stored as hashes and shown once

**Status:** Accepted (2026-12-22)

## Context

`apiKeys/{uid}` held the extension key as plain text. Anyone who could read Firestore (a leaked service account, a
backup, the console) could take a working key of every learner and write words to their accounts.

## Options

1. Keep the plain key. The guide can show it again at any time.
2. Encrypt it. Still can be shown again, but the server needs one more secret, and whoever has that secret has every key.
3. Store a hash. Reading the database gives nobody a working key, but the key can be shown only when it is made.

Moving the key into `customer/{uid}` was also considered and refused: anyone can read that document.

## Decision

Option 3. `apiKeys/{uid}` = `{ keyHash, createdAt }`, `keyHash` = SHA-256 in hex. No salt and no slow hash: the key is
32 random bytes, so it cannot be guessed, and the server must find the learner by an equality query on the hash.

## Consequences

- `POST /app/v1/keys` makes the first key and answers 409 when there is one, so an old open tab cannot replace a key by
  accident. `POST /app/v1/keys/reset` replaces it. `GET /app/v1/keys` says only whether there is a key and since when.
- A learner who lost the key resets it and pastes the new one in the extension.
- Existing keys keep working after [hash-api-keys](../../scripts/commands/hash-api-keys/index.mjs): step 1 before the API
  deploy, step 2 after it. After step 2 an older API build no longer finds migrated keys, so rolling back needs a reset.
