// The outside world the server talks to, in one object, so tests can replace it. `now` is the clock (ISO text).

import { getAdminFirestore } from './integrations/firebaseAdmin.js';
import { verifyFirebaseIdToken } from './integrations/idToken.js';
import { askGeminiToExplainWord } from './integrations/gemini.js';
import { findPronunciationAudioUrls } from './integrations/pronunciation.js';
import { keyRepository } from './repositories/keyRepository.js';
import { wordRepository } from './repositories/wordRepository.js';
import { config } from './config.js';
import { createRedisSharedCache } from './integrations/redis.js';
import { contentRepository } from './repositories/contentRepository.js';
import { customerRepository } from './repositories/customerRepository.js';
import { progressRepository } from './repositories/progressRepository.js';
import { themeRepository } from './repositories/themeRepository.js';

export function createRealDependencies() {
  const cache = createRedisSharedCache({ url: config.upstashUrl, token: config.upstashToken }); // one client for content and theme
  return {
    verifyFirebaseIdToken,
    now: () => new Date().toISOString(),
    askGeminiToExplainWord,
    findPronunciationAudioUrls,
    keyRepository: keyRepository(getAdminFirestore),
    wordRepository: wordRepository(getAdminFirestore),
    contentRepository: contentRepository(getAdminFirestore, { cache }),
    customerRepository: customerRepository(getAdminFirestore),
    progressRepository: progressRepository(getAdminFirestore),
    themeRepository: themeRepository(getAdminFirestore, { cache }),
  };
}
