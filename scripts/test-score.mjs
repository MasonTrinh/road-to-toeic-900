#!/usr/bin/env node
// Tests leaderboard scoring (features/leaderboard/score.js).
//   npm run test:score

import assert from 'node:assert/strict';
import { scoreOfProgress as scoreOfDay, displayNameOf } from '../features/leaderboard/score.js';

const empty = { vocab: {}, star: {}, listen: {}, dictation: {} };

// 1. Counts both score sources
{
  const day = {
    ...empty,
    vocab: { a: 'known', b: 'known', c: 'unknown' },
    listen: { q1: { correct: true }, q2: { correct: false }, q3: { correct: true } },
  };
  assert.equal(scoreOfDay(day), 2 + 2);
  console.log('✓ đếm từ đã thuộc + câu nghe đúng');
}

// 2. Only 'known' counts. 'unknown' and null mean not learned, not a penalty.
{
  assert.equal(scoreOfDay({ ...empty, vocab: { a: 'unknown', b: null, c: 'known' } }), 1);
  console.log("✓ chỉ 'known' được tính, 'unknown' và null thì không");
}

// 3. Stars are NOT points: they are a study tool, not an achievement
{
  assert.equal(scoreOfDay({ ...empty, star: { a: true, b: true } }), 0);
  console.log('✓ gắn sao không đẻ ra điểm');
}

// 4. Dictation scores nothing yet: there is no notion of "done"
{
  assert.equal(scoreOfDay({ ...empty, dictation: { x: ['abc'] } }), 0);
  console.log('✓ bài chép chưa vào điểm');
}

// 5. A doc missing buckets (written before the feature existed) does not break it
{
  assert.equal(scoreOfDay({ vocab: { a: 'known' } }), 1);
  assert.equal(scoreOfDay({}), 0);
  assert.equal(scoreOfDay(null), 0);
  console.log('✓ doc thiếu bucket hoặc rỗng vẫn tính được');
}

// 6. Display name: the name if present, else the part before @
{
  assert.equal(displayNameOf({ name: 'Minh Hoàng Trịnh' }), 'Minh Hoàng Trịnh');
  assert.equal(displayNameOf({ name: '   ', email: 'abc@gmail.com' }), 'abc');
  assert.equal(displayNameOf({ email: 'abc@gmail.com' }), 'abc');
  assert.equal(displayNameOf({}), 'Guest learner');
  console.log('✓ tên hiển thị có đường lui khi thiếu tên');
}

console.log('\n6/6 pass');
