// English display labels for lesson metadata, including older Firestore content.
// Learning material (meanings and translations) stays unchanged.
const LABELS = {
  'Part 1 – Tranh tả vật & tranh hỗn hợp': 'Part 1 – Objects and mixed photographs',
  'Động từ, các thì & câu bị động — Part 1, Part 3': 'Verbs, tenses, and passive voice — Parts 1 and 3',
  'Part 2 – Hỏi và Đáp (Questions & Responses)': 'Part 2 – Questions and Responses',
  'Part 2 – Câu hỏi Who, Where, When': 'Part 2 – Who, Where, and When questions',
  'Part 2 – Câu hỏi What, How, Why': 'Part 2 – What, How, and Why questions',
  'Part 2 – Câu hỏi lựa chọn (WHICH / or) & câu hỏi YES/NO':
    'Part 2 – Choice questions (WHICH / or) and YES/NO questions',
  'Part 2 – Câu hỏi kết hợp, câu trần thuật & phản hồi gián tiếp':
    'Part 2 – Embedded questions, statements, and indirect responses',
  'Luyện nghe': 'Listening practice',
  'Nghe và chép lại câu tiếng Anh mô tả bức tranh': 'Listen and transcribe the English sentence describing the picture',
  'Nghe 1 lần chọn đáp án, nghe lại điền chỗ trống':
    'Listen once to choose an answer, then listen again to fill in the blanks',
  '10 câu · có đáp án chính thức': '10 questions · official answer key',
  'Từ vựng qua hình': 'Picture vocabulary',
  'Tranh tả vật: nghe và chép nốt câu mô tả bức tranh':
    'Object photographs: listen and complete the picture description',
  'Tranh tả vật: nghe rồi điền các phương án còn thiếu':
    'Object photographs: listen and fill in the missing answer choices',
  'Tranh hỗn hợp: nghe và chép nốt câu mô tả bức tranh':
    'Mixed photographs: listen and complete the picture description',
  'Tranh hỗn hợp: nghe rồi điền các phương án còn thiếu':
    'Mixed photographs: listen and fill in the missing answer choices',
  'Practice: nghe rồi chép lại cả 4 phương án mô tả tranh':
    'Practice: listen and transcribe all four picture descriptions',
  'Homework: nghe file full 1 lần chọn đáp án, rồi nghe từng tranh và chép lại':
    'Homework: listen to the full track once and choose answers, then transcribe each picture description',
  'Part 1: nghe 1 lần chọn đáp án mô tả đúng nhất, nghe lại rồi ghi xuống đáp án đã chọn':
    'Part 1: listen once and choose the best description, then listen again and transcribe your answer',
  'Part 3: nghe hội thoại, điền nội dung còn thiếu vào chỗ trống, rồi thử dịch cả đoạn':
    'Part 3: listen to the conversation, fill in the blanks, then translate the passage',
  'Part 3: đọc câu hỏi, tìm nội dung tương ứng trong hội thoại vừa nghe và chọn 1 đáp án đúng':
    'Part 3: read the questions and choose answers based on the conversation',
  'Trắc nghiệm ngữ pháp': 'Grammar quiz',
  'Exercise 1 — Nhóm thì đơn': 'Exercise 1 — Simple tenses',
  'Chọn dạng đúng của động từ (sự hòa hợp chủ ngữ – động từ, thì đơn)':
    'Choose the correct verb form (subject–verb agreement and simple tenses)',
  'Exercise 2 — Nhóm thì tiếp diễn': 'Exercise 2 — Continuous tenses',
  'Chọn đáp án đúng để hoàn thành câu': 'Choose the correct answer to complete the sentence',
  'Exercise 3 — Nhóm thì hoàn thành': 'Exercise 3 — Perfect tenses',
  'Exercise 4 — Tổng hợp các thì & câu điều kiện': 'Exercise 4 — Tenses and conditionals',
  'Exercise 5 — Chủ động sang bị động': 'Exercise 5 — Active to passive voice',
  'Viết lại câu ở dạng bị động (Passive Voice)': 'Rewrite the sentence in the passive voice',
  'Exercise 6 — Bị động sang chủ động': 'Exercise 6 — Passive to active voice',
  'Viết lại câu ở dạng chủ động (Active Voice)': 'Rewrite the sentence in the active voice',
  'Exercise 7 — Chủ động hay bị động': 'Exercise 7 — Active or passive voice',
  'Chọn một trong hai dạng của động từ': 'Choose one of the two verb forms',
  'Exercise 8 — Chủ động, bị động (trắc nghiệm)': 'Exercise 8 — Active and passive voice quiz',
  'Nghe và chọn câu đáp phù hợp nhất (chỗ trống là từ để hỏi)':
    'Listen and choose the best response (the blank is a question word)',
  'Nghe và điền từ còn thiếu vào cặp hỏi–đáp': 'Listen and fill in the missing words in each question–response pair',
  'Nghe, điền từ còn thiếu rồi chọn câu đáp phù hợp nhất':
    'Listen, fill in the missing words, then choose the best response',
  'Câu hỏi Who: nghe và chép câu hỏi cùng các câu trả lời':
    'Who questions: listen and transcribe the question and responses',
  'Câu hỏi Where: nghe và chép câu hỏi cùng các câu trả lời':
    'Where questions: listen and transcribe the question and responses',
  'Câu hỏi When: nghe và chép câu hỏi cùng các câu trả lời':
    'When questions: listen and transcribe the question and responses',
  'Homework — Exercise 1 (Hỏi đáp)': 'Homework — Exercise 1 (Questions and responses)',
  'Nghe 1 lần chọn đáp án, nghe lại chép câu hỏi + đáp án đã chọn':
    'Listen once to choose an answer, then listen again and transcribe the question and your answer',
  'Homework — Exercise 2 (Tranh) — TEST 1': 'Homework — Exercise 2 (Photographs) — TEST 1',
  'Nghe 1 lần chọn đáp án cho tranh, nghe lại chép đầy đủ đáp án đã chọn':
    'Listen once to choose a picture description, then transcribe your full answer',
  'Homework — Exercise 2 (Tranh) — TEST 2': 'Homework — Exercise 2 (Photographs) — TEST 2',
  'Câu hỏi What: nghe rồi chép lại câu hỏi và các câu trả lời':
    'What questions: listen and transcribe the question and responses',
  'Câu hỏi How: nghe rồi chép lại câu hỏi và các câu trả lời':
    'How questions: listen and transcribe the question and responses',
  'Câu hỏi Why: nghe rồi chép lại câu hỏi và các câu trả lời':
    'Why questions: listen and transcribe the question and responses',
  '30 câu What / Why / How: nghe file lẻ, chép lại câu hỏi và đáp án đã chọn':
    '30 What / Why / How questions: listen to each track and transcribe the question and your answer',
  'Tranh: nghe chọn đáp án, rồi chép lại đầy đủ đáp án đã chọn':
    'Photographs: listen and choose an answer, then transcribe your full answer',
  'Câu hỏi lựa chọn: nghe rồi chép lại câu hỏi và các câu trả lời (câu 5–9: chọn 1 đáp án đúng A–C)':
    'Choice questions: listen and transcribe the question and responses (questions 5–9: choose A–C)',
  'Câu hỏi xác nhận thông tin: nghe rồi chép lại câu hỏi và ba phương án A–C':
    'Yes/No questions: listen and transcribe the question and all three A–C responses',
  'Homework — Exercise 1 (câu 1–15)': 'Homework — Exercise 1 (questions 1–15)',
  'Choice & Yes/No: chép toàn bộ câu hỏi + đáp án đã chọn':
    'Choice and Yes/No: transcribe the full question and your chosen response',
  'Homework — Exercise 1 (câu 16–30)': 'Homework — Exercise 1 (questions 16–30)',
  'Tranh Part 1: nghe một lần chọn đáp án, rồi nghe lại chép đáp án đã chọn':
    'Part 1 photographs: listen once to choose an answer, then listen again and transcribe it',
  'Translation — Chọn đáp án và dịch': 'Translation — Choose an answer and translate',
  'Câu hỏi kết hợp: nghe rồi chép lại câu hỏi và các câu trả lời':
    'Embedded questions: listen and transcribe the question and responses',
  'Câu trần thuật: nghe rồi chép lại câu nói và ba câu phản hồi':
    'Statements: listen and transcribe the statement and three responses',
  'Phản hồi gián tiếp: nghe rồi chép lại câu hỏi và ba câu trả lời':
    'Indirect responses: listen and transcribe the question and three responses',
  'Homework — Exercise 1 (30 câu Part 2)': 'Homework — Exercise 1 (30 Part 2 questions)',
  'Nghe + chọn đáp án, sau đó nghe lại và chép cả câu hỏi lẫn đáp án':
    'Listen and choose an answer, then listen again and transcribe the question and response',
  'Tranh Part 1: nghe rồi chép lại bốn phương án': 'Part 1 photographs: listen and transcribe all four descriptions',
  'Translation — Chọn đáp án rồi dịch cả câu': 'Translation — Choose an answer and translate the sentence',
  'Bốn yếu tố khi tả tranh người': 'Four details to check in photographs of people',
  'Bảng giới từ chỉ vị trí': 'Prepositions of place',
  'Danh từ chỉ địa điểm': 'Location nouns',
  'Trang phục': 'Clothes',
  'Giới từ chỉ vị trí': 'Prepositions of place',
  'Bài dịch': 'Translation practice',
  'DAY 2.1 — Tranh tả vật (Photographs of things)': 'DAY 2.1 — Photographs of things',
  'DAY 2.2 — Tranh hỗn hợp (Assorted photographs)': 'DAY 2.2 — Assorted photographs',
  'Ngoài danh sách': 'Extra vocabulary',
  'VERBS — Types of verbs (Các loại động từ)': 'VERBS — Types of verbs',
  'TENSES — I. Simple tenses (nhóm thì đơn)': 'TENSES — I. Simple tenses',
  'S-V agreement (sự hòa hợp giữa chủ ngữ và động từ)': 'Subject–verb agreement',
  'II. Continuous tenses (nhóm thì tiếp diễn)': 'II. Continuous tenses',
  'III. Perfect tenses (nhóm thì hoàn thành)': 'III. Perfect tenses',
  'Câu điều kiện với IF': 'IF conditionals',
  'ACTIVE & PASSIVE VOICE — Câu chủ động, câu bị động': 'ACTIVE & PASSIVE VOICE',
  'III. Công thức câu bị động ở các thì khác nhau: tobe + P2': 'III. Passive voice across tenses: be + past participle',
  'Cách chia động từ theo chủ động/ bị động': 'Choosing active or passive verb forms',
  'I. Giới thiệu chung': 'I. Introduction',
  'II. Cách trả lời': 'II. How to respond',
  'Cần đặc biệt chú ý: các cách nói “Không biết”': 'Pay attention to responses expressing uncertainty',
  'Chú ý': 'Note',
  'WHAT — khi không có từ đặc biệt': 'WHAT — questions without special keywords',
  '1. WHICH - Choice questions: Câu hỏi lựa chọn': '1. WHICH — Choice questions',
  'Cách trả lời thường gặp': 'Common response patterns',
  '2. YES / NO questions: câu hỏi xác nhận thông tin': '2. YES / NO questions',
  'I. EMBEDDED QUESTIONS (câu hỏi kết hợp)': 'I. EMBEDDED QUESTIONS',
  'III. INDIRECT RESPONSES — Các mẫu câu “Không biết” có thể đúng với nhiều loại câu hỏi':
    'III. INDIRECT RESPONSES — Uncertainty can answer many question types',
  'Các câu gián tiếp thể hiện ý "Không biết"': 'Indirect responses expressing lack of knowledge',
  'Các câu mang ý "Không chắc chắn" hoặc "Cần hỏi thêm"':
    'Responses expressing uncertainty or a need for more information',
  'Phản hồi tuỳ ngữ cảnh': 'Context-dependent responses',
  'Chose a correct answer and translate the complete sentences':
    'Choose the correct answer and translate the complete sentences',
  'Chủ thể': 'Subject',
  'Hành động': 'Action',
  'Vị trí': 'Position',
  'Địa điểm chung': 'General locations',
  'Trong toà nhà': 'Inside a building',
  'Trong phòng': 'Inside a room',
  'Quá khứ đơn': 'Simple past',
  'Hiện tại đơn': 'Simple present',
  'Tương lai đơn': 'Simple future',
  'Chủ ngữ': 'Subject',
  'Chia động từ': 'Verb form',
  'Quá khứ tiếp diễn': 'Past continuous',
  'Hiện tại tiếp diễn': 'Present continuous',
  'Tương lai tiếp diễn': 'Future continuous',
  'Quá khứ hoàn thành': 'Past perfect',
  'Hiện tại hoàn thành': 'Present perfect',
  'Tương lai hoàn thành': 'Future perfect',
  Thì: 'Tense',
  'Chủ động': 'Active voice',
  'Bị động': 'Passive voice',
  'Loại câu': 'Sentence type',
  'Ví dụ': 'Example',
  Đáp: 'Response',
  'Câu hỏi': 'Question',
  '1. Trả lời trực tiếp': '1. Direct responses',
  '2. Trả lời gián tiếp': '2. Indirect responses',
  'Dạng câu hỏi': 'Question type',
  'Dạng đáp án': 'Response type',
  'Cách trả lời thông dụng': 'Common responses',
  'Cách trả lời trực tiếp': 'Direct responses',
  'Loại câu hỏi': 'Question type',
  'Cách trả lời': 'How to respond',
  'Kiểu trả lời': 'Response type',
  'Mẫu câu': 'Sentence pattern',
};

export const englishLabel = (text) => (Object.hasOwn(LABELS, text) ? LABELS[text] : text);

export function englishMetadata(item) {
  return {
    ...item,
    ...Object.fromEntries(
      ['title', 'subtitle'].filter((key) => typeof item[key] === 'string').map((key) => [key, englishLabel(item[key])]),
    ),
  };
}
