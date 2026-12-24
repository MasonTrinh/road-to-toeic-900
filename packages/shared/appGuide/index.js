// The app guide: what each feature does, in plain words. ONE source, two readers:
//   1. the landing page (/) renders it;
//   2. the help chat (server/src/integrations/gemini.js) gets guideForAssistant() as its facts.
// Call the product a website in these texts, never an app: readers took "app" to mean a download.
// `checks` is not for readers: scripts/test-app-guide.mjs compares it with the code. `chatQuestionVi` is the question
// the help chat offers as a button for this entry, which must be able to answer it. How to edit: docs/features/landing.md
import { STUDY_FEATURES } from './study.js';
import { PRACTICE_FEATURES } from './practice.js';
import { ACCOUNT_FEATURES } from './account.js';

export const GUIDE_GROUPS = [
  { id: 'study', label: 'Learn words and lessons' },
  { id: 'practice', label: 'Practise and test' },
  { id: 'account', label: 'Keep and personalise' },
];

export const APP_GUIDE = [...STUDY_FEATURES, ...PRACTICE_FEATURES, ...ACCOUNT_FEATURES];

/**
 * The guide without its code checks and suggestion buttons: what the assistant reads.
 * @returns {object[]} One entry per feature: id, name, group, summary, whatItDoes, howToUse, where, signIn, limits, questions, related.
 */
export function guideForAssistant() {
  return APP_GUIDE.map(({ checks, chatQuestionVi, ...facts }) => facts);
}
