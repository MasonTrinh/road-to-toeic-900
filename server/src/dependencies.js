// The outside world the server talks to, in one object, so tests can replace it. `now` is the clock (ISO text).

import { getAdminFirestore } from './integrations/firebaseAdmin.js';
import { verifyFirebaseIdToken } from './integrations/idToken.js';
import { askGeminiToExplainWord } from './integrations/gemini.js';
import { findPronunciationAudioUrls } from './integrations/pronunciation.js';
import { apiKeyRepository } from './repositories/apiKeyRepository.js';
import { wordRepository } from './repositories/wordRepository.js';
import { config } from './config.js';
import { createRedisSharedCache } from './integrations/redis.js';
import { contentRepository } from './repositories/contentRepository.js';
import { customerRepository } from './repositories/customerRepository.js';
import { progressRepository } from './repositories/progressRepository.js';
import { themeRepository } from './repositories/themeRepository.js';

/**
 * The real outside world: Firestore repositories (content and theme behind the shared Redis cache), the
 * sign-in token check, Gemini, the dictionary and the clock. Tests pass fakes of the same shape instead.
 * @returns {{ verifyFirebaseIdToken: Function, now: () => string, askGeminiToExplainWord: Function,
 *   findPronunciationAudioUrls: Function, apiKeyRepository: object, wordRepository: object, contentRepository: object,
 *   customerRepository: object, progressRepository: object, themeRepository: object }} `now()` gives ISO-8601 text
 * @typedef {ReturnType<typeof createRealDependencies>} Dependencies
 */
export function createRealDependencies() {
  const cache = createRedisSharedCache({ url: config.upstashUrl, token: config.upstashToken }); // one client for content and theme
  return {
    verifyFirebaseIdToken,
    now: () => new Date().toISOString(),
    askGeminiToExplainWord,
    findPronunciationAudioUrls,
    apiKeyRepository: apiKeyRepository(getAdminFirestore),
    wordRepository: wordRepository(getAdminFirestore),
    contentRepository: contentRepository(getAdminFirestore, { cache }),
    customerRepository: customerRepository(getAdminFirestore),
    progressRepository: progressRepository(getAdminFirestore),
    themeRepository: themeRepository(getAdminFirestore, { cache }),
  };
}
