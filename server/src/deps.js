// The outside world the server talks to, in one object, so tests can replace it. `now` is the clock (ISO text).

import { adminDb } from './integrations/firebaseAdmin.js';
import { verifyIdToken } from './integrations/idToken.js';
import { askGemini } from './integrations/gemini.js';
import { findVoice } from './integrations/pronunciation.js';
import { keyRepository } from './repositories/key.repository.js';
import { wordRepository } from './repositories/word.repository.js';
import { config } from './config.js';
import { redisCache } from './integrations/redis.js';
import { contentRepository } from './repositories/content.repository.js';
import { customerRepository } from './repositories/customer.repository.js';
import { progressRepository } from './repositories/progress.repository.js';
import { themeRepository } from './repositories/theme.repository.js';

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
