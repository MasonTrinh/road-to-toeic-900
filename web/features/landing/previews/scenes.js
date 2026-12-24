// The preview of each feature, by the feature's id in packages/shared/appGuide. They are drawn live, not recorded: sharp
// at any size, they follow the palette and dark mode, and cost no download.
// A scene: `tone` (a colour of styles/landing.css), `steps` (how long, what it shows, where the cursor goes, and the data
// `draw` needs; `isTelling` marks the step shown at rest) and `draw(step, index)`.
import { ACCOUNT_SCENES } from './accountScenes';
import { PRACTICE_SCENES } from './practiceScenes';
import { STUDY_SCENES } from './studyScenes';

export const SCENES = { ...STUDY_SCENES, ...PRACTICE_SCENES, ...ACCOUNT_SCENES };
