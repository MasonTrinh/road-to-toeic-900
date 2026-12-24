export const STUDY_FEATURES = [
  {
    id: 'lessons',
    name: 'Lessons',
    chatQuestionVi: 'Bắt đầu học từ đâu?',
    group: 'study',
    summary: 'Class sessions in order, each with its own words, listening and exercises.',
    whatItDoes:
      'The Lessons page lists the lessons, ten to a Phase, each with a progress bar. Open one to see its activities: theory, flashcards, vocabulary game, grammar or reading questions, listening practice and the vocabulary list. A lesson shows only the activities it has.',
    howToUse: [
      'Open Lessons and choose a Phase.',
      'Choose a lesson.',
      'Work through the activities from top to bottom.',
    ],
    where: [
      { label: 'Lessons', route: '/lessons' },
      { label: 'One lesson', route: '/day/[slug]' },
    ],
    signIn: { needed: 'no', note: 'Every lesson opens without an account.' },
    limits: [
      'Theory and games do not count toward the lesson percentage.',
      'Lessons need an internet connection to load.',
    ],
    questions: [
      {
        q: 'How is the lesson percentage worked out?',
        a: 'Known words, correct listening answers and correct exercise answers, divided by all the words and questions in the lesson.',
      },
      { q: 'Do I have to follow the order?', a: 'No. Every lesson and every activity can be opened at any time.' },
    ],
    related: ['flashcards', 'listening-practice', 'grammar-and-reading'],
    checks: {
      docs: 'lessons',
      files: ['web/features/lesson/HomeScreen.js', 'web/features/lesson/rules/summarize.js'],
      labels: [
        { file: 'web/features/lesson/rules/activities.js', text: 'Vocabulary game' },
        { file: 'web/features/lesson/DayOverviewScreen.js', text: 'Work from top to bottom' },
      ],
      numbers: [{ file: 'web/features/lesson/rules/phases.js', name: 'LESSONS_PER_PHASE', value: 10 }], // clean-code-ok: compared with the code by test:app-guide
    },
  },
  {
    id: 'flashcards',
    name: 'Flashcards',
    chatQuestionVi: 'Thẻ từ dùng thế nào?',
    group: 'study',
    summary: 'Recall the meaning first, then flip the card to check.',
    whatItDoes:
      'The front shows the word, its UK and US pronunciation in IPA, and a button to hear each one. The back shows the Vietnamese meaning, the word type, an example and, when the lesson has one, a picture. Words you mark as known leave the deck; words you are still learning come round again.',
    howToUse: [
      'Open a lesson and choose Flashcards.',
      'Read the word, say the meaning to yourself, then tap the card to flip it.',
      'Choose "Known →" or "← Still learning". On a phone you can swipe right or left instead.',
      'Tap the star on words whose spelling you keep forgetting.',
      'To bring every word back, choose "↺ Review all words". Your stars stay.',
    ],
    where: [
      { label: 'Lesson → Flashcards', route: '/day/[slug]/cards' },
      { label: 'Vocabulary → your saved words as cards', route: '/vocabulary/cards' },
    ],
    signIn: { needed: 'no', note: 'Without an account, known words and stars stay in this browser only.' },
    limits: [
      'Swiping works on touch screens on narrow displays. On a computer, use the buttons or the keyboard.',
      'Words you saved yourself have no picture.',
      'There is no spaced-repetition schedule: a card returns when you go round the deck, not on a set date.',
    ],
    questions: [
      {
        q: 'What is the difference between "known" and a star?',
        a: 'They are separate. "Known" removes the word from the flashcard deck. A star marks a word to review, for example one you understand but misspell. A word can be both.',
      },
      {
        q: 'Are there keyboard shortcuts?',
        a: 'Yes. Space flips the card, the right arrow marks it known, the left arrow keeps it for later, and S adds or removes the star.',
      },
      {
        q: 'Why did a word I knew come back?',
        a: 'Missing it in a vocabulary game puts it back in the words to learn.',
      },
      { q: 'Can I hear the word?', a: 'Yes. Each card has a UK and a US button when that pronunciation is available.' },
    ],
    related: ['vocabulary-games', 'vocabulary-book', 'word-lookup'],
    checks: {
      docs: 'vocabulary',
      files: [
        'web/features/vocabulary/CardsScreen.js',
        'web/features/vocabulary/SavedCardsScreen.js',
        'web/features/vocabulary/components/SwipeFlashcard.js',
      ],
      labels: [
        { file: 'web/features/vocabulary/CardsScreen.js', text: 'Known →' },
        { file: 'web/features/vocabulary/CardsScreen.js', text: '← Still learning' },
        { file: 'web/features/vocabulary/CardsScreen.js', text: '↺ Review all words' },
        { file: 'web/features/vocabulary/CardsScreen.js', text: "e.key === 's'" },
      ],
      numbers: [],
    },
  },
  {
    id: 'vocabulary-games',
    name: 'Vocabulary games',
    chatQuestionVi: 'Chơi game từ vựng ở đâu?',
    group: 'study',
    summary: 'Six short games that drill the same words by ear and by meaning.',
    whatItDoes:
      'Listen & type, Match the cards, Hear the meaning, Word blocks, Word blast and a 60-second sprint. You can play all the words, only starred words, or only the ones to review. A word you miss goes back to the words to learn; a spelling miss also gets a star.',
    howToUse: [
      'Open a lesson and choose Vocabulary game, or choose Play games in Vocabulary.',
      'Pick which words to use and American or British audio.',
      'Choose a game.',
    ],
    where: [
      { label: 'Lesson → Vocabulary game', route: '/day/[slug]/game' },
      { label: 'Vocabulary → Play games', route: '/vocabulary' },
    ],
    signIn: { needed: 'no', note: null },
    limits: [
      'Only words with a recording can be used in games.',
      'Leaving a game ends that round.',
      'Only Word blocks keeps a best score, and only on this device.',
    ],
    questions: [
      { q: 'Does a right answer mark the word as known?', a: 'No. Mark it as known in Flashcards.' },
      {
        q: 'What happens after a wrong answer in Word blocks?',
        a: 'You see the correct meaning, and two empty squares on the board turn grey until a full line clears them.',
      },
    ],
    related: ['flashcards', 'vocabulary-book'],
    checks: {
      docs: 'games',
      files: ['web/features/game/GameScreen.js', 'web/features/game/practice/PracticeSession.js'],
      labels: [
        { file: 'web/features/game/rules/practice.js', text: 'Listen & type' },
        { file: 'web/features/game/rules/practice.js', text: '60-second sprint' },
        { file: 'web/features/game/GameScreen.js', text: 'British audio' },
        { file: 'web/features/vocabulary/VocabularyBookScreen.js', text: 'Play games' },
      ],
      numbers: [{ file: 'web/features/game/blocks/BlockPuzzleGame.js', name: 'LOCKED_PER_MISS', value: 2 }], // clean-code-ok: compared with the code by test:app-guide
    },
  },
  {
    id: 'vocabulary-book',
    name: 'Vocabulary book',
    chatQuestionVi: 'Xem lại từ đã lưu ở đâu?',
    group: 'study',
    summary: 'Every word in one place: starred, all lessons, or the ones you saved.',
    whatItDoes:
      'Browse words across all lessons in three tabs: Starred, All and My words. Search by word, Vietnamese meaning or IPA, then study the tab as games. Words you saved yourself can also be studied as flashcards.',
    howToUse: [
      'Open Vocabulary from the menu.',
      'Choose a tab, or type in the search box.',
      'Choose Play games to practise that list.',
    ],
    where: [{ label: 'Vocabulary', route: '/vocabulary' }],
    signIn: { needed: 'no', note: 'Saving new words of your own needs Google sign-in.' },
    limits: [
      'Only words you saved yourself can be removed.',
      'My words is separate from All, which lists lesson words only.',
    ],
    questions: [
      { q: 'I removed a word by mistake. Can I get it back?', a: 'Yes, choose Undo right after removing it.' },
    ],
    related: ['word-lookup', 'flashcards'],
    checks: {
      docs: 'vocabulary',
      files: ['web/features/vocabulary/VocabularyBookScreen.js', 'web/features/vocabulary/rules/filters.js'],
      labels: [
        { file: 'web/features/vocabulary/VocabularyBookScreen.js', text: 'My words' },
        { file: 'web/features/vocabulary/VocabularyBookScreen.js', text: 'Undo' },
      ],
      numbers: [],
    },
  },
  {
    id: 'word-lookup',
    name: 'Word lookup',
    chatQuestionVi: 'Tra nghĩa một từ đang đọc kiểu gì?',
    group: 'study',
    summary: 'Select a word while you study and see what it means in that sentence.',
    whatItDoes:
      'Select one to four English words on a study screen and choose "+ Save word". A card shows the dictionary form, the Vietnamese meaning in that sentence, IPA, audio and an example. Save it to My words. If a lesson already has the word, the lesson word is starred instead of making a copy.',
    howToUse: [
      'Select a word or short phrase on a study screen.',
      'Choose "+ Save word".',
      'Read the card, then choose Save.',
    ],
    where: [{ label: 'Study screens in lessons and Vocabulary', route: '/day/[slug]' }],
    signIn: { needed: 'google', note: 'Looking up and saving on this site both need Google sign-in.' },
    limits: [
      'Off in the exam room, so a test stays a test.',
      'Meanings are written by an AI model (Google Gemini) and can be wrong.',
      'English letters only, up to four words.',
    ],
    questions: [
      {
        q: 'Where do saved words go?',
        a: 'To My words in Vocabulary, where you can study them as flashcards or games.',
      },
      { q: 'Do saved words add to my leaderboard score?', a: 'No. Only lesson words marked as known count.' },
    ],
    related: ['browser-extension', 'vocabulary-book'],
    checks: {
      docs: 'word-lookup',
      files: ['web/features/words/WordCard.js', 'server/src/integrations/gemini.js', 'packages/shared/words.js'],
      labels: [
        { file: 'web/features/words/SelectionLookup.js', text: '+ Save word' },
        { file: 'web/features/words/SelectionLookup.js', text: "pathname.startsWith('/exam')" },
        { file: 'web/features/words/WordCard.js', text: 'so it was starred' },
        { file: 'packages/shared/words.js', text: '{0,3}' },
      ],
      numbers: [],
    },
  },
  {
    id: 'browser-extension',
    name: 'Browser extension',
    chatQuestionVi: 'Lưu từ khi đọc báo ở trang khác được không?',
    group: 'study',
    summary: 'Look up and save words on any website, straight into your word book.',
    whatItDoes:
      'A Chrome extension that adds a Look up button when you select English text on other websites. Connect it with an API key from this website and saved words appear in My words.',
    howToUse: [
      'Open the extension guide and download the zip.',
      'Load it in Chrome as the guide shows.',
      'Sign in, choose "Create my API key", and paste the key into the extension.',
    ],
    where: [{ label: 'Settings → extension guide', route: '/guides/extension' }],
    signIn: {
      needed: 'partly',
      note: 'Looking up works without a key. Saving needs a key, and creating a key needs Google sign-in.',
    },
    limits: [
      'Installed by hand from a zip file.',
      'Up to 10 lookups a minute.',
      'The API key is shown once. If you lose it, reset it; the old key stops working.',
    ],
    questions: [
      {
        q: 'What can someone do with my API key?',
        a: 'Look up, check, save and remove words in your word book. It gives no access to your progress, score or settings.',
      },
    ],
    related: ['word-lookup'],
    checks: {
      docs: 'word-lookup',
      files: ['extension/manifest.json', 'web/features/extension/ExtensionGuideScreen.js'],
      labels: [
        { file: 'web/features/extension/ApiKey.js', text: 'Create my API key' },
        { file: 'extension/content.js', text: 'Look up' },
      ],
      numbers: [{ file: 'server/src/middleware/limitWordLookupsPerMinute.js', name: 'LOOKUPS_PER_MINUTE', value: 10 }], // clean-code-ok: compared with the code by test:app-guide
    },
  },
];
