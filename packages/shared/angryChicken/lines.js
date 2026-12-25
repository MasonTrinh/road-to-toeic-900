// Every line the angry chicken says, one file per situation in ./lines/. Import from here.
//
// To add a line: open the file of its situation, add `'<new ID>': '<text>'` under its heat, then record it with
// scripts/voice-chicken.mjs. The ID is also the name of the recording (<ID>.mp3): never reuse one, and give a changed
// text a new ID.
// To add a situation: new file in ./lines/, then add it below.
// Rules for new lines: mock the mistake and the laziness, never the person's race, gender, religion, region, disability,
// looks or family; nothing sexual, no threats, nothing about self-harm. The GRUMPY heat has no swear words.
import { wrongAny } from './lines/wrongAny.js';
import { wrongReading } from './lines/wrongReading.js';
import { wrongListening } from './lines/wrongListening.js';
import { wrongTrending } from './lines/wrongTrending.js';
import { wrongAgain } from './lines/wrongAgain.js';
import { right } from './lines/right.js';
import { streakReading } from './lines/streakReading.js';
import { streakListening } from './lines/streakListening.js';
import { dictation } from './lines/dictation.js';
import { setDone } from './lines/setDone.js';
import { examWithMistakes } from './lines/examWithMistakes.js';
import { examPerfect } from './lines/examPerfect.js';

export { HEAT } from './lines/heat.js';
export { SCREEN_LINES } from './lines/screens.js';
export { FRIEND_DARES, NAMELESS_SENDER, ROOM_LINES, STORY_INVITATIONS } from './lines/friendLink.js';
export {
  CHAT_LINES,
  CONTACT_SENTENCES,
  EXAM_ADMIN_SENTENCE,
  FALLBACK_CLARIFYING_QUESTION,
  GENTLE_LINES,
  GENTLE_UNKNOWN_LINE,
  KIND_MESSAGE,
} from './lines/helpChat.js';
export { GUEST_HELP_REMINDERS, HELP_REMINDERS, TIME_GREETINGS } from './lines/helpChatBubble.js';

// situation -> heat -> { line ID: text }
export const SPOKEN_LINES = {
  wrongAny,
  wrongReading,
  wrongListening,
  wrongTrending,
  wrongAgain,
  right,
  streakReading,
  streakListening,
  dictation,
  setDone,
  examWithMistakes,
  examPerfect,
};
