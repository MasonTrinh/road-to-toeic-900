// The outside world the server talks to, in one object, so tests can replace it. `now` is the clock (ISO text).

import { adminDb } from './integrations/firebaseAdmin.js';
import { verifyIdToken } from './integrations/idToken.js';
import { askGemini } from './integrations/gemini.js';
import { findVoice } from './integrations/pronunciation.js';
import { keyRepository } from './repositories/keyRepository.js';
import { wordRepository } from './repositories/wordRepository.js';
import { config } from './config.js';
import { redisCache } from './integrations/redis.js';
import { contentRepository } from './repositories/contentRepository.js';
import { customerRepository } from './repositories/customerRepository.js';
import { progressRepository } from './repositories/progressRepository.js';
import { themeRepository } from './repositories/themeRepository.js';

export function realDeps() {
  const cache = redisCache({ url: config.upstashUrl, token: config.upstashToken }); // one client for content and theme
  return {
    verifyIdToken,
    now: () => new Date().toISOString(),
    askGemini,
    findVoice,
    keyRepository: keyRepository(adminDb),
    wordRepository: wordRepository(adminDb),
    contentRepository: contentRepository(adminDb, { cache }),
    customerRepository: customerRepository(adminDb),
    progressRepository: progressRepository(adminDb),
    themeRepository: themeRepository(adminDb, { cache }),
  };
}
