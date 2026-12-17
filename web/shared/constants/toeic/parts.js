// THE SEVEN PARTS of the TOEIC L&R test: the single source for "what is Part n".
//
// Each Part describes four things, matching the real test:
//   · structure     how many questions, which numbers, how many groups
//   · display       what the learner sees / hears (`display`)
//   · data shape    which fields a question of this Part needs (`fields`)
//   · question types  the common kinds of question (`questionTypes`), for tagging later
//
// No React, no imports: runs directly in node. Self-practice exercises that belong to
// no Part are in practiceTypes.js; do not put them here.

/**
 * How a Part is presented to the learner.
 *   photo            picture + four spoken descriptions (Part 1)
 *   audio-response   audio only, choose A–C, no text (Part 2)
 *   audio-group      listen to a passage, answer a group of printed questions (Parts 3, 4)
 *   sentence-gap     one sentence with one blank (Part 5)
 *   passage-gap      one text with several blanks, one question each (Part 6)
 *   passage-set      one or more texts with their questions (Part 7)
 */
export const DISPLAY = Object.freeze({
  PHOTO: 'photo',
  AUDIO_RESPONSE: 'audio-response',
  AUDIO_GROUP: 'audio-group',
  SENTENCE_GAP: 'sentence-gap',
  PASSAGE_GAP: 'passage-gap',
  PASSAGE_SET: 'passage-set',
});

export const TOEIC_PARTS = Object.freeze({
  1: {
    part: 1,
    key: 'photographs',
    section: 'listening',
    label: 'Photographs',
    labelVi: 'Mô tả tranh',
    questions: 6,
    numbers: [1, 6],
    groups: null, // each question has its own picture
    choices: ['A', 'B', 'C', 'D'],
    display: {
      layout: DISPLAY.PHOTO,
      showsPhoto: true,
      optionsPrinted: false, // the four descriptions are HEARD only, not printed
      audioPer: 'question',
    },
    fields: { required: ['audio', 'image', 'answer'], optional: ['transcript'], transcriptShape: 'A-D' },
    photoKinds: ['one-person', 'several-people', 'no-people-scene'],
    questionTypes: ['action', 'state', 'position', 'scene-object'],
    tips: 'Nghe cả bốn phương án; loại câu sai chi tiết (đồ vật, hành động, vị trí) so với ảnh.',
  },
  2: {
    part: 2,
    key: 'question-response',
    section: 'listening',
    label: 'Question–Response',
    labelVi: 'Hỏi đáp',
    questions: 25,
    numbers: [7, 31],
    groups: null,
    choices: ['A', 'B', 'C'], // three options only
    display: {
      layout: DISPLAY.AUDIO_RESPONSE,
      showsPhoto: false,
      optionsPrinted: false, // question and options are both HEARD only
      audioPer: 'question',
    },
    fields: { required: ['audio', 'answer'], optional: ['transcript'], transcriptShape: 'Q-A-B-C' },
    questionTypes: [
      'wh-question', // who / what / when / where / why / how
      'yes-no-question',
      'choice-question', // A or B?
      'statement',
      'request-suggestion',
      'tag-question',
      'negative-question',
      'indirect-question',
    ],
    tips: 'Bắt từ để hỏi ở đầu câu; coi chừng đáp án gần âm hoặc lặp từ trong câu hỏi.',
  },
  3: {
    part: 3,
    key: 'conversations',
    section: 'listening',
    label: 'Conversations',
    labelVi: 'Hội thoại ngắn',
    questions: 39,
    numbers: [32, 70],
    groups: { count: 13, size: 3 }, // 13 conversations × 3 questions
    choices: ['A', 'B', 'C', 'D'],
    display: {
      layout: DISPLAY.AUDIO_GROUP,
      showsPhoto: false,
      optionsPrinted: true,
      audioPer: 'group',
      speakers: [2, 3], // two or three speakers
      mayHaveGraphic: true, // some groups come with a table/chart/map
    },
    fields: {
      required: ['audio', 'question', 'options', 'answer'],
      optional: ['image', 'transcript'],
      transcriptShape: 'conversation-text',
    },
    questionTypes: [
      'topic-purpose',
      'speaker-identity-place',
      'detail',
      'problem-concern',
      'next-action-request',
      'implied-meaning', // "What does the man mean when he says …?"
      'graphic', // match what is said with the graphic
    ],
    tips: 'Đọc trước câu hỏi và phương án; câu 1 thường là chủ đề, câu 3 thường là hành động tiếp theo.',
  },
  4: {
    part: 4,
    key: 'talks',
    section: 'listening',
    label: 'Talks',
    labelVi: 'Bài nói ngắn',
    questions: 30,
    numbers: [71, 100],
    groups: { count: 10, size: 3 }, // 10 talks × 3 questions
    choices: ['A', 'B', 'C', 'D'],
    display: {
      layout: DISPLAY.AUDIO_GROUP,
      showsPhoto: false,
      optionsPrinted: true,
      audioPer: 'group',
      speakers: [1], // one speaker
      mayHaveGraphic: true,
    },
    fields: {
      required: ['audio', 'question', 'options', 'answer'],
      optional: ['image', 'transcript'],
      transcriptShape: 'talk-text',
    },
    talkKinds: [
      'announcement',
      'telephone-message',
      'recorded-message',
      'radio-broadcast', // weather, news, traffic
      'advertisement',
      'meeting-excerpt',
      'speech-introduction',
      'tour-guide',
    ],
    questionTypes: ['topic-purpose', 'speaker-identity-place', 'detail', 'next-action-request', 'implied-meaning', 'graphic'],
    tips: 'Nhận dạng thể loại bài nói ngay câu đầu; "who is the speaker / listener" thường nằm ở câu 1.',
  },
  5: {
    part: 5,
    key: 'incomplete-sentences',
    section: 'reading',
    label: 'Incomplete Sentences',
    labelVi: 'Điền từ vào câu',
    questions: 30,
    numbers: [101, 130],
    groups: null, // each question stands alone
    choices: ['A', 'B', 'C', 'D'],
    display: {
      layout: DISPLAY.SENTENCE_GAP,
      showsPhoto: false,
      optionsPrinted: true,
      audioPer: null,
      blankMarker: '-------',
    },
    fields: { required: ['text', 'options', 'answer'], optional: ['explain', 'vi'], transcriptShape: null },
    questionTypes: [
      'part-of-speech', // part of speech / word form
      'verb-tense-voice',
      'subject-verb-agreement',
      'preposition',
      'conjunction-connector',
      'pronoun',
      'vocabulary-collocation',
      'comparison-quantifier',
    ],
    tips: 'Nhìn cấu trúc quanh chỗ trống trước; từ vựng chỉ cần khi bốn đáp án cùng loại từ.',
  },
  6: {
    part: 6,
    key: 'text-completion',
    section: 'reading',
    label: 'Text Completion',
    labelVi: 'Điền từ vào đoạn văn',
    questions: 16,
    numbers: [131, 146],
    groups: { count: 4, size: 4 }, // 4 texts × 4 blanks
    choices: ['A', 'B', 'C', 'D'],
    display: {
      layout: DISPLAY.PASSAGE_GAP,
      showsPhoto: false,
      optionsPrinted: true,
      audioPer: null,
      passageKinds: ['email', 'memo', 'notice', 'article', 'letter', 'advertisement', 'announcement'],
    },
    fields: { required: ['passage', 'text', 'options', 'answer'], optional: ['explain', 'vi'], transcriptShape: null },
    questionTypes: [
      'word-form-grammar',
      'vocabulary',
      'connector-transition',
      'sentence-insertion', // insert a WHOLE SENTENCE into a blank, one per text
    ],
    tips: 'Với câu chèn nguyên câu, đọc câu trước và sau chỗ trống để bắt mạch logic; đừng chỉ nhìn ngữ pháp.',
  },
  7: {
    part: 7,
    key: 'reading-comprehension',
    section: 'reading',
    label: 'Reading Comprehension',
    labelVi: 'Đọc hiểu',
    questions: 54,
    numbers: [147, 200],
    groups: null, // question count varies per set, see `structure`
    choices: ['A', 'B', 'C', 'D'],
    display: {
      layout: DISPLAY.PASSAGE_SET,
      showsPhoto: false,
      optionsPrinted: true,
      audioPer: null,
    },
    // The real test has three blocks, by how many passages a group of questions shares.
    structure: [
      { kind: 'single', passages: 1, questions: 29, numbers: [147, 175], questionsPerSet: [2, 4] },
      { kind: 'double', passages: 2, questions: 10, numbers: [176, 185], questionsPerSet: [5, 5] },
      { kind: 'triple', passages: 3, questions: 15, numbers: [186, 200], questionsPerSet: [5, 5] },
    ],
    passageKinds: [
      'email', 'letter', 'memo', 'notice', 'advertisement', 'article', 'form', 'web-page',
      'text-message-chain', 'online-chat', 'schedule', 'invoice-receipt', 'review', 'press-release',
    ],
    fields: { required: ['passage', 'text', 'options', 'answer'], optional: ['explain', 'vi'], transcriptShape: null },
    questionTypes: [
      'main-idea-purpose',
      'detail',
      'not-true', // "Which is NOT mentioned / true?"
      'inference',
      'vocabulary-in-context',
      'intention-line-reference', // "What does X mean when writing …?"
      'sentence-insertion', // "Where does the following sentence belong?"
      'cross-reference', // double / triple passages only: connect information across texts
    ],
    tips: 'Đọc câu hỏi trước, rà tìm từ khoá trong bài; bài đôi/ba thường cần đối chiếu giữa hai văn bản.',
  },
});

export const PART_NUMBERS = Object.freeze([1, 2, 3, 4, 5, 6, 7]);

/** Spec of a Part, or null if not a TOEIC Part (1–7). */
export const getPart = (part) => TOEIC_PARTS[part] ?? null;

export const isListeningPart = (part) => getPart(part)?.section === 'listening';
export const isReadingPart = (part) => getPart(part)?.section === 'reading';
export const partsOfSection = (section) => PART_NUMBERS.filter((n) => TOEIC_PARTS[n].section === section);

/** The Part containing question number `no` (1–200); null if out of range. */
export const partOfQuestionNumber = (no) =>
  PART_NUMBERS.find((n) => no >= TOEIC_PARTS[n].numbers[0] && no <= TOEIC_PARTS[n].numbers[1]) ?? null;
