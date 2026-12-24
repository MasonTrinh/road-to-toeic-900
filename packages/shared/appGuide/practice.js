export const PRACTICE_FEATURES = [
  {
    id: 'listening-practice',
    name: 'Listening practice',
    group: 'practice',
    summary: 'TOEIC Part 1 to 4 recordings with answers checked as you go.',
    whatItDoes:
      'Play the recording, choose an answer and see at once if it is right. Try again until you get it. You can slow the audio down to 0.25×, go back 5 seconds, drag to any point and open the transcript.',
    howToUse: [
      'Open a lesson and choose Listening practice, then a set.',
      'Press play and choose an answer.',
      'If it is wrong, listen again and change your answer.',
    ],
    where: [{ label: 'Lesson → Listening practice', route: '/day/[slug]/listen' }],
    signIn: { needed: 'no', note: null },
    limits: [
      'Some sets have no official answer key. They open as dictation instead of multiple choice.',
      'Which Parts you get depends on the lesson.',
    ],
    questions: [
      {
        q: 'Can it move to the next question by itself?',
        a: 'Yes. In Settings, set Auto next question to 2, 3 or 5 seconds. It is off by default.',
      },
      { q: 'How do I stop the audio repeating?', a: 'Turn off Auto replay in Settings.' },
    ],
    related: ['dictation', 'exam-room'],
    checks: {
      docs: 'listening',
      files: ['web/features/listening/ListenSetScreen.js', 'web/features/questions/PracticeSet.js'],
      labels: [
        { file: 'web/shared/ui/molecules/AudioPlayer.js', text: 'const RATES = [0.25' },
        { file: 'web/features/settings/listeningSettings.js', text: 'AUTO_NEXT_CHOICES = [0, 2, 3, 5]' },
        { file: 'web/features/settings/tabs/GeneralTab.js', text: 'Auto replay' },
        { file: 'web/features/settings/tabs/GeneralTab.js', text: 'Auto next question' },
      ],
      numbers: [{ file: 'web/shared/ui/molecules/AudioPlayer.js', name: 'REWIND_SECONDS', value: 5 }], // clean-code-ok: compared with the code by test:app-guide
    },
  },
  {
    id: 'dictation',
    name: 'Dictation',
    group: 'practice',
    summary: 'Type what you hear and find the exact word you missed.',
    whatItDoes:
      'Write down the recording in one box. Each check marks the wrong words and reveals one more word of the answer, so you can keep working it out by ear.',
    howToUse: [
      'Open a listening set and turn on Dictation.',
      'Type what you hear and choose Check, or press Enter.',
      'Fix the marked words and check again.',
    ],
    where: [{ label: 'Lesson → Listening practice → a set', route: '/day/[slug]/listen/[setId]' }],
    signIn: { needed: 'no', note: null },
    limits: [
      'Not offered for Part 3 and 4 sets that have answers.',
      'Words are compared by position, so one missing word also marks the words after it.',
      'Dictation does not count toward progress or the leaderboard.',
    ],
    questions: [
      {
        q: 'Do capitals and commas matter?',
        a: 'No. Capital letters and punctuation at either end of a word are ignored.',
      },
    ],
    related: ['listening-practice'],
    checks: {
      docs: 'listening',
      files: ['web/features/listening/dictation.js', 'web/features/listening/DictationPanel.js'],
      labels: [{ file: 'web/features/listening/DictationPanel.js', text: 'Each check reveals one more word' }],
      numbers: [],
    },
  },
  {
    id: 'grammar-and-reading',
    name: 'Grammar and reading',
    group: 'practice',
    summary: 'Choose, get marked at once, and try again until it is right.',
    whatItDoes:
      'Each lesson can have grammar questions, reading passages, or sentences to rewrite. Multiple-choice answers are marked straight away and your tries are counted. For a rewrite, you write your own sentence and compare it with a sample answer.',
    howToUse: [
      'Open a lesson and choose Grammar quiz or Reading practice.',
      'Choose an answer. Change it if it is wrong.',
      'Use the question numbers to jump around.',
    ],
    where: [{ label: 'Lesson → Grammar quiz or Reading practice', route: '/day/[slug]/exercises' }],
    signIn: { needed: 'no', note: null },
    limits: ['Answers come without explanations.', 'Rewritten sentences are not marked or saved.'],
    questions: [{ q: 'Does Retry erase my earlier result?', a: 'No. A question you already got right stays right.' }],
    related: ['lessons', 'exam-room'],
    checks: {
      docs: 'exercises',
      files: ['web/features/exercises/ExerciseSetScreen.js', 'web/features/questions/PracticeSet.js'],
      labels: [
        { file: 'web/features/exercises/ExerciseIndexScreen.js', text: 'Reading practice' },
        { file: 'web/features/questions/QuestionCards.js', text: 'Correct on try' },
      ],
      numbers: [],
    },
  },
  {
    id: 'exam-room',
    name: 'Exam room',
    group: 'practice',
    summary: 'A full 200-question test, or just one Part, against the clock.',
    whatItDoes:
      'Take a complete Listening & Reading paper or a single Part. The listening audio plays once, in order, with no controls. Reading gives 45 seconds a question, which is 75 minutes for 100. At the end you see correct answers in total, by section and by Part, and can review what you missed.',
    howToUse: [
      'Open Exam room and choose a test.',
      'Choose "Take full test" or "Take this part".',
      'Submit, then review wrong and blank questions.',
    ],
    where: [{ label: 'Exam room', route: '/exam' }],
    signIn: { needed: 'no', note: 'Without an account, results stay in this browser only.' },
    limits: [
      'Reloading or leaving the page during a test loses that attempt.',
      'You cannot go back to Listening once Reading starts.',
      'No 10–990 score: ETS does not publish a conversion table.',
      'Only your last result for each test and Part is shown.',
    ],
    questions: [
      { q: 'Can I pause a test?', a: 'No. The clock keeps running.' },
      {
        q: 'Can I estimate my TOEIC score?',
        a: 'Not here. You see how many answers were correct, because there is no official table to convert them.',
      },
    ],
    related: ['listening-practice', 'grammar-and-reading'],
    checks: {
      docs: 'exam-room',
      files: ['web/features/exam/ExamScreen.js', 'web/features/exam/state/useSectionClock.js'],
      labels: [
        { file: 'web/features/exam/components/ExamPicker.js', text: 'Take full test' },
        { file: 'web/features/exam/components/ExamPicker.js', text: 'Take this part' },
      ],
      numbers: [{ file: 'web/features/exam/rules/parts.js', name: 'READING_SECONDS_PER_QUESTION', value: 45 }], // clean-code-ok: compared with the code by test:app-guide
    },
  },
];
