// /app/v1/keys: the signed-in learner's personal key for the extension.

import { getOrCreateExtensionKey } from '../services/key/getOrCreateExtensionKey.js';
import { replaceExtensionKey } from '../services/key/replaceExtensionKey.js';

export async function handleGetOrCreateMyExtensionKey(request) {
  const dependencies = request.server.dependencies;
  const learnerId = request.caller.learnerId;

  const key = await getOrCreateExtensionKey(dependencies, learnerId);
  return { key };
}

export async function handleResetMyExtensionKey(request) {
  const dependencies = request.server.dependencies;
  const learnerId = request.caller.learnerId;

  const key = await replaceExtensionKey(dependencies, learnerId);
  return { key };
}
