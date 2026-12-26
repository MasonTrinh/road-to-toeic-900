// The only facts about the TOEIC Listening & Reading test the help chat may state. Each was read on the ETS page or
// PDF in `source` (2026-12-24). Fees, test dates and places are not here: they depend on the local organiser.
const HANDBOOK = 'https://www.ets.org/pdfs/toeic/toeic-listening-reading-test-examinee-handbook.pdf';
const SCORE_USER_GUIDE = 'https://www.ets.org/pdfs/toeic/toeic-listening-reading-score-user-guide.pdf';

export const TOEIC_FACTS = [
  {
    id: 'format',
    fact: 'The Listening & Reading test is a two-hour multiple-choice test of 200 questions. Listening: Parts 1 to 4, 100 questions, about 45 minutes. Reading: Parts 5 to 7, 100 questions, 75 minutes.',
    source: HANDBOOK,
  },
  {
    id: 'parts',
    fact: 'Part 1 Photographs: 6 questions. Part 2 Question-Response: 25. Part 3 Conversations: 39. Part 4 Talks: 30. Part 5 Incomplete Sentences: 30. Part 6 Text Completion: 16. Part 7 Reading Comprehension: 29 on single passages and 25 on multiple passages.',
    source: HANDBOOK,
  },
  {
    id: 'score',
    fact: 'The Listening and the Reading section are each scored from 5 to 495; the total score is 10 to 990.',
    source: HANDBOOK,
  },
  { id: 'guessing', fact: 'There is no penalty for guessing, so answer every question.', source: HANDBOOK },
  {
    id: 'score-validity',
    fact: 'Scores are kept on file and reported for two years from the test date.',
    source: SCORE_USER_GUIDE,
  },
];
