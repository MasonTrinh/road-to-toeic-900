// The two sections of the TOEIC Listening & Reading test (current format, 200 questions).
// No React, no imports, so node can run it directly in tests.

export const SECTION_KEYS = Object.freeze({ LISTENING: 'listening', READING: 'reading' });

/**
 *   Listening: 100 questions, ~45 minutes, audio plays once, no going back: Parts 1-4
 *   Reading:   100 questions,  75 minutes, you manage the time: Parts 5-7
 */
export const TOEIC_SECTIONS = Object.freeze({
  listening: { key: 'listening', label: 'Listening', parts: [1, 2, 3, 4], questions: 100, minutes: 45, timedByAudio: true },
  reading: { key: 'reading', label: 'Reading', parts: [5, 6, 7], questions: 100, minutes: 75, timedByAudio: false },
});

export const TOTAL_QUESTIONS = 200;
