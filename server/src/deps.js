// The outside world the server talks to, in one object, so tests can replace it.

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

export function realDeps() {
  return {
    verifyIdToken,
    askGemini,
    findVoice,
    keyRepository: keyRepository(adminDb),
    wordRepository: wordRepository(adminDb),
    contentRepository: contentRepository(adminDb, { cache: redisCache({ url: config.upstashUrl, token: config.upstashToken }) }),
    customerRepository: customerRepository(adminDb),
    progressRepository: progressRepository(adminDb),
  };
}
