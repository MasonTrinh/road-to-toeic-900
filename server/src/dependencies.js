// The outside world the server talks to, in one object, so tests can replace it. `now` is the clock (ISO text), `random` the dice.

import { getAdminFirestore } from './integrations/firebaseAdmin.js';
import { verifyFirebaseIdToken } from './integrations/idToken.js';
import { askGeminiToAnswerChatQuestion, askGeminiToExplainWord } from './integrations/gemini.js';
import { findPronunciationAudioUrls } from './integrations/pronunciation.js';
import { chatRepository } from './repositories/chatRepository.js';
import { apiKeyRepository } from './repositories/apiKeyRepository.js';
import { wordRepository } from './repositories/wordRepository.js';
import { config } from './config.js';
import { createRedisCounter, createRedisSharedCache } from './integrations/redis.js';
import { contentRepository } from './repositories/contentRepository.js';
import { customerRepository } from './repositories/customerRepository.js';
import { progressRepository } from './repositories/progressRepository.js';
import { themeRepository } from './repositories/themeRepository.js';
import { roomRepository } from './repositories/roomRepository.js';

/**
 * The real outside world: Firestore repositories (content and theme behind the shared Redis cache), the
 * sign-in token check, Gemini, the Redis counter of the chat and room limits, the dictionary and the clock. Tests pass fakes of the same shape instead.
 * @returns {{ verifyFirebaseIdToken: Function, now: () => string, random: () => number, askGeminiToExplainWord: Function,
 *   findPronunciationAudioUrls: Function, askGeminiToAnswerChatQuestion: Function, chatCounter: { countOneMore: Function },
 *   limitCounter: { countOneMore: Function }, roomRepository: object,
 *   chatRepository: object, apiKeyRepository: object, wordRepository: object, contentRepository: object,
 *   customerRepository: object, progressRepository: object, themeRepository: object }} `now()` gives ISO-8601 text
 * @typedef {ReturnType<typeof createRealDependencies>} Dependencies
 */
export function createRealDependencies() {
  const cache = createRedisSharedCache({ url: config.upstashUrl, token: config.upstashToken }); // one client for content, theme and rooms
  const redisCounter = createRedisCounter({ url: config.upstashUrl, token: config.upstashToken });
  return {
    verifyFirebaseIdToken,
    now: () => new Date().toISOString(),
    random: Math.random,
    askGeminiToExplainWord,
    findPronunciationAudioUrls,
    askGeminiToAnswerChatQuestion,
    chatCounter: redisCounter,
    limitCounter: redisCounter, // the same counter, for limits outside the chat
    apiKeyRepository: apiKeyRepository(getAdminFirestore),
    chatRepository: chatRepository(getAdminFirestore),
    wordRepository: wordRepository(getAdminFirestore),
    contentRepository: contentRepository(getAdminFirestore, { cache }),
    customerRepository: customerRepository(getAdminFirestore),
    progressRepository: progressRepository(getAdminFirestore),
    themeRepository: themeRepository(getAdminFirestore, { cache }),
    roomRepository: roomRepository(getAdminFirestore, { cache }),
  };
}
