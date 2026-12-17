#!/usr/bin/env node
// Tests the dictation grading rules (features/listening/dictation.js), where false "wrong" is easiest.
//   npm run test:dictation

import assert from 'node:assert/strict';
import { checkLine, fullLine, canGrade, spokenText } from '../web/features/listening/dictation.js';

const ANS = 'has been placed in the corner of a room';
const shown = (r) => r.reveal.filter((w) => w.shown).map((w) => w.text).join(' ');
const masked = (r) => r.reveal.filter((w) => !w.shown).map((w) => w.text).join(' ');

// 1. Typed exactly right
{
  const r = checkLine(ANS, ANS);
  assert.equal(r.status, 'correct');
  assert.equal(r.firstWrong, -1);
  assert.ok(r.typed.every((w) => w.ok));
  assert.equal(masked(r), '', 'đúng rồi thì không che gì nữa');
  console.log('✓ gõ đúng nguyên dòng → correct, lộ hết');
}

// 2. Case and punctuation do not count: this is listening dictation, not punctuation practice
{
  const r = checkLine('Has Been Placed in the corner of a Room.', ANS);
  assert.equal(r.status, 'correct');
  console.log('✓ khác hoa thường và dấu chấm cuối vẫn tính đúng');
}

// 3. One wrong word → only that word is marked, not the others
{
  const r = checkLine('has been placd in the corner of a room', ANS);
  assert.equal(r.status, 'wrong');
  assert.equal(r.firstWrong, 2);
  assert.deepEqual(
    r.typed.map((w) => w.ok),
    [true, true, false, true, true, true, true, true, true],
  );
  console.log('✓ sai 1 từ: đúng vị trí, không vạ lây từ bên cạnh');
}

// 4. Gradual reveal: up to the first wrong word, the rest masked with stars of the same length
{
  const r = checkLine('has been placd', ANS);
  assert.equal(shown(r), 'has been placed', 'mở thêm đúng một từ — từ đang sai');
  assert.equal(masked(r), '** *** ****** ** * ****');
  console.log('✓ lộ dần: mở tới từ sai đầu tiên, còn lại che theo đúng độ dài');
}

// 5. Fix that word and check again to open the next one: the learning loop must move forward
{
  const a = checkLine('has been placd', ANS);
  const b = checkLine('has been placed', ANS);
  assert.equal(shown(a), 'has been placed');
  assert.equal(shown(b), 'has been placed in', 'gõ đúng thêm thì phải mở thêm');
  console.log('✓ sửa xong chấm lại → mở thêm một từ nữa');
}

// 6. Missing words at the end is still wrong. 3 of 9 words is not done.
{
  const r = checkLine('has been placed', ANS);
  assert.equal(r.status, 'wrong');
  assert.equal(r.firstWrong, 3, 'sai bắt đầu từ chỗ bỏ trống');
  assert.ok(r.typed.every((w) => w.ok), 'nhưng 3 từ đã gõ thì không bị gạch chân');
  console.log('✓ gõ thiếu từ cuối: vẫn wrong, mà không gạch oan từ đã đúng');
}

// 7. An extra word
{
  const r = checkLine(`${ANS} today`, ANS);
  assert.equal(r.status, 'wrong');
  assert.equal(r.typed.at(-1).ok, false, 'từ thừa bị đánh dấu sai');
  console.log('✓ gõ thừa từ → wrong');
}

// 8. Extra spaces do not shift word positions
{
  const r = checkLine('  has   been    placed in the corner of a room ', ANS);
  assert.equal(r.status, 'correct');
  console.log('✓ khoảng trắng thừa không làm lệch chấm');
}

// 9. Curly and straight apostrophes are the same: iOS keyboards switch to ’
{
  assert.equal(checkLine('he’s typing', "he's typing").status, 'correct');
  console.log('✓ nháy cong ’ và thẳng \' tính như nhau');
}

// 10. Nothing typed is NOT wrong: do not scold before they try
{
  const r = checkLine('', ANS);
  assert.equal(r.status, 'empty');
  assert.equal(r.reveal.length, 0, 'chưa gõ mà đã lộ chữ thì hỏng cả bài');
  console.log('✓ ô trống → empty, không lộ gì');
}

// 11. No transcript: stay quiet, do not pretend to grade
{
  const r = checkLine('bất kỳ thứ gì', null);
  assert.equal(r.status, 'empty');
  assert.equal(canGrade({ transcript: null }), false);
  assert.equal(canGrade({ transcript: 'He is typing.' }), true);
  console.log('✓ chưa có transcript → không chấm, không báo sai');
}

// 11b. The item number ("Unit 3.") is not something to transcribe: strip it before grading,
// otherwise a perfect line is marked wrong from the very first word.
{
  assert.equal(spokenText('Unit 3. A small table has been placed.'), 'A small table has been placed.');
  assert.equal(spokenText("Unit 1 He's typing."), "He's typing.");
  assert.equal(spokenText('A woman is using a copier.'), 'A woman is using a copier.');
  console.log('✓ bỏ "Unit N" khỏi đáp án, câu không có thì để nguyên');
}

// 11c. Multiple choice: the audio reads all four options in a row, so the answer is the four
// sentences joined IN A→D ORDER. No "(A)" in between: option labels are not English to
// transcribe.
{
  const t = { A: "She's cooking a meal.", B: "She's walking around a farm.", C: "She's shopping for food.", D: "She's eating a salad." };
  assert.equal(
    spokenText(t),
    "She's cooking a meal. She's walking around a farm. She's shopping for food. She's eating a salad.",
  );
  assert.equal(checkLine(spokenText(t), spokenText(t)).status, 'correct');
  assert.equal(spokenText({ B: 'chỉ có B.' }), 'chỉ có B.', 'thiếu phương án thì bỏ qua, không đẻ ra chỗ trống');
  assert.equal(spokenText(null), '');
  console.log('✓ transcript 4 phương án nối thành một chuỗi theo thứ tự A→D');
}

// 11d. Part 2: the audio reads the question BEFORE the three options, so it comes first.
{
  const t = { Q: 'Who is the new manager?', A: 'Mr. Thompson.', B: 'Yes, I am.', C: 'It is new.' };
  assert.equal(spokenText(t), 'Who is the new manager? Mr. Thompson. Yes, I am. It is new.');
  console.log('✓ transcript Part 2: câu hỏi đứng trước ba phương án');
}

// 12. Give up: everything revealed, no stars left
{
  const f = fullLine(ANS);
  assert.ok(f.every((w) => w.shown));
  assert.equal(f.map((w) => w.text).join(' '), ANS);
  console.log('✓ xem cả câu → lộ hết, không còn sao');
}

console.log('\n15/15 pass');
