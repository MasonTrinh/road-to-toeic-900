export const ACCOUNT_FEATURES = [
  {
    id: 'progress-sync',
    name: 'Progress on every device',
    chatQuestionVi: 'Đổi máy thì có mất bài đã học không?',
    group: 'account',
    summary: 'Start as a guest. Sign in with Google when you want to switch devices.',
    whatItDoes:
      'Your answers, known words, stars and test results are saved in the browser as you go. Sign in with Google and they are also saved to your account, so another phone or laptop picks up where you left off. Progress you made as a guest moves into the account.',
    howToUse: [
      'Start studying. Nothing to set up.',
      'Choose "Sign in with Google" in the top bar when you want your progress elsewhere.',
      'Sign in with the same account on the other device.',
    ],
    where: [{ label: 'Top bar', route: '/lessons' }],
    signIn: { needed: 'partly', note: 'Studying needs no account. Moving between devices does.' },
    limits: [
      'Guest progress is lost if you clear the browser data.',
      'Signing out clears the progress on that device. The copy in your account stays.',
      'Google is the only way to sign in.',
    ],
    questions: [
      { q: 'Do I need an account to start?', a: 'No. Open a lesson and begin.' },
      { q: 'Does it cost money?', a: 'No. The website is free to use.' },
      { q: 'How do I delete my account?', a: 'There is no delete-account button on the website.' },
      {
        q: 'Do I have to install anything?',
        a: 'No. It is a website, so it runs in your browser on a phone or a computer. Only the optional Chrome extension is installed.',
      },
      {
        q: 'What happens if I go offline?',
        a: 'New answers are kept in the browser and sent when you are back online. Opening a lesson you have not loaded needs a connection.',
      },
    ],
    related: ['leaderboard', 'lessons'],
    checks: {
      docs: 'progress-sync',
      files: [
        'web/features/progress/ProgressProvider.js',
        'web/features/auth/authService.js',
        'docs/features/accounts.md',
      ],
      labels: [
        { file: 'web/features/auth/AccountMenu.js', text: 'Sign in with Google' },
        { file: 'web/features/auth/authService.js', text: 'signInAnonymously' },
      ],
      numbers: [],
    },
  },
  {
    id: 'leaderboard',
    name: 'Leaderboard',
    chatQuestionVi: 'Điểm Leaderboard tính thế nào?',
    group: 'account',
    summary: 'See how much work you have put in next to other learners.',
    whatItDoes:
      'One point for each lesson word you know and each question you have answered correctly in practice. The board shows the top 3 learners, and your own rank below them.',
    howToUse: ['Open Lessons.', 'Choose Leaderboard next to the Phases.'],
    where: [{ label: 'Lessons → Leaderboard', route: '/lessons' }],
    signIn: { needed: 'partly', note: 'Anyone can look. Sign in with Google to get a rank.' },
    limits: [
      'Your Google name and photo are visible to everyone on the board.',
      'Exam results, dictation, stars and saved words do not add points.',
      'Your score updates when you return to Lessons.',
    ],
    questions: [
      { q: 'Can my score go down?', a: 'Yes. If a known word goes back to the words to learn, its point goes too.' },
    ],
    related: ['progress-sync'],
    checks: {
      docs: 'leaderboard',
      files: ['packages/shared/score.js', 'web/features/leaderboard/useLeaderboard.js'],
      labels: [{ file: 'web/features/leaderboard/LeaderboardButton.js', text: 'Leaderboard' }],
      numbers: [{ file: 'server/src/rules/leaderboardRules.js', name: 'LEADERBOARD_ROW_COUNT', value: 3 }], // clean-code-ok: compared with the code by test:app-guide
    },
  },
  {
    id: 'appearance',
    name: 'Colours and dark mode',
    chatQuestionVi: 'Đổi màu giao diện ở đâu?',
    group: 'account',
    summary: 'Three designs and five colour palettes. Light or dark follows your device.',
    whatItDoes:
      'Choose a design: Classic, Neobrutalism or Playful Pop. Then choose a palette: Leaf green, Ocean blue, Soft violet, Warm rose or Golden amber. Both choices are remembered on this device, and in your account when you are signed in.',
    howToUse: ['Open Settings with the gear in the top bar.', 'Choose Appearance, then pick a design and a palette.'],
    where: [{ label: 'Settings → Appearance', route: '/lessons' }],
    signIn: { needed: 'no', note: null },
    limits: ['There is no light/dark switch; the site follows your device.', 'The screens are in English only.'],
    questions: [
      { q: 'Can I change the language?', a: 'No. The screens are in English; word meanings are in Vietnamese.' },
    ],
    related: [],
    checks: {
      docs: 'appearance',
      files: ['web/features/settings/tabs/AppearanceTab.js', 'docs/decisions/0012-english-only-ui.md'],
      labels: [
        ...['Leaf green', 'Ocean blue', 'Soft violet', 'Warm rose', 'Golden amber'].map((text) => ({
          file: 'web/features/appearance/palettes.js',
          text,
        })),
        ...['Classic', 'Neobrutalism', 'Playful Pop'].map((text) => ({
          file: 'web/features/appearance/designs.js',
          text,
        })),
      ],
      numbers: [],
    },
  },
];
