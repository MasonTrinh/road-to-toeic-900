export const PRACTICE_FEATURES = [
  {
    id: 'listening-practice',
    name: 'Listening practice',
    chatQuestionVi: 'Nghe nhanh quá, chỉnh chậm lại kiểu gì?',
    group: 'practice',
    summary: 'TOEIC Part 1 to 4 recordings with answers checked as you go.',
    whatItDoes:
      'Play the recording, choose an answer and see at once if it is right. Try again until you get it. The Playback speed menu beside the audio bar sets 0.25×, 0.5×, 0.75×, 1×, 1.25×, 1.5×, 1.75× or 2×. You can also go back 5 seconds, drag to any point and open the transcript.',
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
        {
          file: 'web/shared/ui/molecules/AudioPlayer.js',
          text: 'const RATES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]',
        },
        { file: 'web/shared/ui/molecules/AudioPlayer.js', text: 'Playback speed' },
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
    chatQuestionVi: 'Nghe chép chính tả làm ở đâu?',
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
    chatQuestionVi: 'Làm bài ngữ pháp ở đâu?',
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
    id: 'practice-by-part',
    name: 'Practice by Part',
    chatQuestionVi: 'Luyện riêng một Part ở đâu?',
    group: 'practice',
    summary: 'Pick the TOEIC Part you want to work on and get random questions.',
    whatItDoes:
      'Choose any Part from 1 to 7 and a round of 10 or 20 questions. The questions are drawn at random from the full tests. There is no clock, and every answer is marked at once. At the end you see how many you got right first time.',
    howToUse: [
      'Open Practice by Part and choose 10 or 20 questions.',
      'Press "Practise" beside a Part.',
      'At the end, practise the wrong ones again or get new questions.',
    ],
    where: [{ label: 'Practice by Part', route: '/practice' }],
    signIn: { needed: 'no', note: 'Without an account, answers stay in this browser only.' },
    limits: [
      'A recording or passage keeps all its questions, so a round can have a few more than you chose.',
      'Leaving or reloading the page during a round starts a new one.',
      'The recordings and pictures keep the question numbers of the original test.',
      'The questions come from the Exam room tests, so you may meet one again there.',
    ],
    questions: [
      {
        q: 'How do I know which Part I am weak at?',
        a: 'Take a full test in the Exam room: the result shows each Part, with a Practise button beside it.',
      },
      { q: 'Is there a time limit?', a: 'No. Take as long as you need and replay the audio as often as you like.' },
    ],
    related: ['exam-room', 'listening-practice', 'grammar-and-reading'],
    checks: {
      docs: 'practice-by-part',
      files: ['web/features/practice/PracticeScreen.js', 'web/features/practice/PracticeRoundScreen.js'],
      labels: [
        { file: 'web/features/practice/PracticeScreen.js', text: 'Practise' },
        { file: 'web/features/practice/components/RoundResult.js', text: 'Practise the wrong ones' },
      ],
      numbers: [],
    },
  },
  {
    id: 'exam-room',
    name: 'Exam room',
    chatQuestionVi: 'Có tạm dừng bài thi được không?',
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
      numbers: [{ file: 'packages/shared/exam/parts.js', name: 'READING_SECONDS_PER_QUESTION', value: 45 }], // clean-code-ok: compared with the code by test:app-guide
    },
  },
  {
    id: 'angry-chicken',
    name: 'Angry chicken',
    chatQuestionVi: 'Tắt con gà kiểu gì?',
    group: 'practice',
    summary: 'A rude chicken that tells you off in Vietnamese when you answer wrong.',
    whatItDoes:
      'Under the question you just answered, a chicken says a short line in Vietnamese: it insults a wrong answer, gives a study tip after the third wrong answer in a row, and praises you, sarcastically, when you get there or finish the set. It reacts in grammar, reading and listening sets, in dictation, on wrong answers in the untimed word games, and on game and exam results. It is silent while an exam or a timed game (60-second sprint, Word blast, Word blocks) is running, and speaks when the result shows. While listening audio plays it only glares. The round chicken button at the bottom right opens a small chat card over the page, where you type a question about the website, an English word or grammar, or how to study for TOEIC: the chicken answers in Vietnamese, with a rude line. It is an AI and can be wrong. Now and then that button says a line on its own: a greeting by time of day, or an offer to help after five wrong answers in a row.',
    howToUse: [
      'Open a lesson and choose a question or listening set, then answer.',
      'To hear the lines, switch Chicken voice on in Settings, General, and tap the chicken to hear one again.',
      'In Settings, set Angry chicken to 1, 2 or 3, or Off.',
      'To ask something, sign in with Google, tap the round chicken at the bottom right, type and send. New chat starts over, Chat history opens or deletes saved ones, Expand makes the card bigger, minimise puts it away.',
    ],
    where: [
      { label: 'Lesson → exercises, reading and listening sets', route: '/day/[slug]/exercises' },
      { label: 'Lesson → listening, including dictation', route: '/day/[slug]/listen' },
      { label: 'Lesson → vocabulary games', route: '/day/[slug]/game' },
      { label: 'Exam room → the result', route: '/exam' },
      { label: 'Settings → General', route: '/lessons' },
    ],
    signIn: { needed: 'partly', note: 'The reactions work for anyone. Sign in with Google to chat with the chicken.' },
    limits: [
      'Chat with the chicken: text only, up to 300 characters a question, with a shared limit per minute and per day.',
      'Chats are saved to your account and can be deleted from Chat history. Do not share personal details.',
      'No chat button during an exam or a timed game, or when Angry chicken is Off.',
      'Level 1 has no swear words. Level 3 swears.',
      'The voice is off until you turn Chicken voice on in Settings, General. A line without a recording shows as text only.',
      'No chicken while an exam, the 60-second sprint, Word blast or Word blocks is running.',
      'The choice stays on this device only.',
    ],
    questions: [
      { q: 'How do I make it stop?', a: 'In Settings, set Angry chicken to Off.' },
      {
        q: 'How do I stop the bubble beside the chicken button?',
        a: 'Press its close button: it stays quiet until 5 the next morning. To stop it for good, set Angry chicken to Off, which also removes the chat.',
      },
      { q: 'How do I mute it?', a: 'In Settings, turn Chicken voice off. The words still show.' },
      {
        q: 'Is my chat saved?',
        a: 'Yes, to your account. Open Chat history in the chat card to continue or delete one.',
      },
      { q: 'Why does it say nothing when I am right?', a: 'It stays quiet when you are right on the first try.' },
    ],
    related: ['listening-practice', 'grammar-and-reading'],
    checks: {
      docs: 'angry-chicken',
      files: ['web/features/chicken/state/useAngryChicken.js', 'web/features/questions/PracticeSet.js'],
      labels: [
        { file: 'web/features/settings/tabs/GeneralTab.js', text: 'Angry chicken' },
        { file: 'web/features/settings/tabs/GeneralTab.js', text: 'Chicken voice' },
        { file: 'web/features/chicken/components/HelpChat.js', text: 'Help chat' },
      ],
      numbers: [{ file: 'packages/shared/angryChicken/reactions.js', name: 'WRONG_STREAK_FOR_ADVICE', value: 3 }], // clean-code-ok: compared with the code by test:app-guide
    },
  },
  {
    id: 'share',
    name: 'Play with friends',
    chatQuestionVi: 'Khoe câu con gà chửi lên story kiểu gì?',
    group: 'practice',
    summary: 'Play the same questions with friends on one board, and post the words of the chicken as a story picture.',
    whatItDoes:
      'Under the chicken there is a Share button after one question, a finished set, a round of Practice by Part or a test. It makes a tall picture with the words of the chicken and your result, and a link to a room with the same questions. Friends open it, give a name or sign in with Google, answer, and everyone shows on one board.',
    howToUse: [
      'Answer until the chicken speaks, then press Share or Share my result under it.',
      'Choose mild words if you like.',
      'Press Share or the Save image button for the picture, and Copy link for your friends. Open the board shows who played.',
    ],
    where: [
      { label: 'Lesson → exercises, reading and listening sets', route: '/day/[slug]/exercises' },
      { label: 'Exam room → the result', route: '/exam' },
    ],
    signIn: { needed: 'no', note: 'Your friends can play under a typed name; signing in with Google is optional.' },
    limits: [
      'The picture and the link are sent separately.',
      'The picture never shows the question. There is no button while the chicken says nothing or is Off.',
      'First answers count. A room takes up to 50 players and its board stays open.',
    ],
    questions: [
      {
        q: 'Does the board show the right answer?',
        a: 'No. Before you play it shows names and scores only; after, also who got what wrong.',
      },
      {
        q: 'Is my name on the picture?',
        a: 'No. The board shows your account name, or Room owner when you are not signed in.',
      },
    ],
    related: ['angry-chicken', 'practice-by-part', 'exam-room'],
    checks: {
      docs: 'share',
      files: ['web/features/share/components/ShareDialog.js', 'web/features/share/SharedScreen.js'],
      labels: [
        { file: 'web/features/questions/PracticeSet.js', text: 'Share my result' },
        { file: 'web/features/share/components/ShareDialog.js', text: 'Save image' },
        { file: 'web/features/share/components/ShareDialog.js', text: 'Copy link' },
        { file: 'web/features/share/components/ShareDialog.js', text: 'Open the board' },
      ],
      numbers: [],
    },
  },
];
