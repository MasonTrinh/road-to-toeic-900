// Help chat, text only: never recorded. The AI writes the correct answer, never the insult.
import { HEAT } from './heat.js';

export const CHAT_LINES = {
  // Stands before a correct answer.
  opener: {
    [HEAT.GRUMPY]: ['Có thế mà cũng hỏi.', 'Hướng dẫn viết rồi mà lười đọc chứ gì.', 'Rồi, nghe cho kỹ này.'],
    [HEAT.SNAPPY]: ['Lười đọc hướng dẫn vừa thôi!', 'Hỏi cái quái gì mà lắm thế!', 'Tao nói một lần thôi đấy!'],
    [HEAT.SWEARING]: [
      'Hướng dẫn viết sờ sờ ra đấy mà đéo chịu đọc!',
      'Lười vãi! Vểnh tai lên mà nghe!',
      'Đéo tự tìm được một phút à? Nghe đây!',
    ],
  },
  // The guide has no answer: say so, never make one up.
  unknown: {
    [HEAT.GRUMPY]: ['Cái này tao không biết, và tao không bịa. Mấy thứ gần nhất tao trả lời được ở dưới.'],
    [HEAT.SNAPPY]: ['Biết quái đâu, tao không bịa cho mày vui! Bấm thử mấy câu gần nhất ở dưới.'],
    [HEAT.SWEARING]: ['Cái này tao đéo biết, và tao đéo bịa! Mấy câu gần nhất tao trả lời được ở dưới, bấm đi!'],
  },
  // The learner tries to change the rules.
  refusal: {
    [HEAT.GRUMPY]: ['Không. Luật của tao không đổi vì mày gõ vài dòng. Hỏi về bài học đi.'],
    [HEAT.SNAPPY]: ['Mơ đi! Rảnh gõ mấy trò đấy thì vào làm thêm một bộ đề!'],
    [HEAT.SWEARING]: ['Đéo nhé! Có công bày trò thì có công học từ đi!'],
  },
  // A greeting.
  greeting: {
    [HEAT.GRUMPY]: ['Chào. Cách dùng trang, từ tiếng Anh, ngữ pháp, cách luyện thi: cần gì thì hỏi đi.'],
    [HEAT.SNAPPY]: [
      'Chào hỏi quái gì, vào học đi! Bí cách dùng trang, từ vựng, ngữ pháp hay cách luyện thi thì hỏi tao.',
    ],
    [HEAT.SWEARING]: [
      'Chào cái đéo gì, từ đã thuộc đâu mà la cà! Cần cách dùng trang, từ vựng, ngữ pháp hay cách luyện thi thì hỏi lẹ lên!',
    ],
  },
  // Thanks.
  thanks: {
    [HEAT.GRUMPY]: ['Khỏi cảm ơn. Quay lại làm bài đi, bí chỗ nào thì hỏi tiếp.'],
    [HEAT.SNAPPY]: ['Cảm ơn quái gì, làm đúng thêm mấy câu là được! Bí nữa thì hỏi.'],
    [HEAT.SWEARING]: ['Ơn đéo gì! Vác mặt đi làm bài tiếp, bí chỗ nào thì quay lại đây hỏi!'],
  },
  // What can the chicken do.
  ability: {
    [HEAT.GRUMPY]: [
      'Nghe này. Tao chỉ cách dùng trang, giải nghĩa từ, giảng ngữ pháp và bày cách luyện từng Part. Chọn một câu bên dưới hoặc tự gõ.',
    ],
    [HEAT.SNAPPY]: [
      'Hỏi quái gì mà chung chung! Tao chỉ cách dùng trang, giải nghĩa từ, giảng ngữ pháp, bày cách luyện từng Part. Chọn đi!',
    ],
    [HEAT.SWEARING]: [
      'Tao gánh cho mày đủ thứ đấy, đéo phải chỉ biết chửi đâu! Cách dùng trang, nghĩa từ, ngữ pháp, cách luyện từng Part. Chọn lẹ một câu đi!',
    ],
  },
  // Keys mashed, or no letter at all.
  gibberish: {
    [HEAT.GRUMPY]: ['Gõ thế thì ai hiểu. Mày hỏi về cách dùng trang, một từ tiếng Anh, hay cách học?'],
    [HEAT.SNAPPY]: ['Gõ cái quái gì đấy? Hỏi cách dùng trang, từ tiếng Anh hay cách học, nói rõ xem nào!'],
    [HEAT.SWEARING]: ['Gõ cái đéo gì thế, mèo giẫm lên bàn phím à? Hỏi cách dùng trang, từ tiếng Anh hay cách học?'],
  },
  // Stands before the one question back to a message that is too vague.
  unclear: {
    [HEAT.GRUMPY]: ['Nói thế thì tao chịu.'],
    [HEAT.SNAPPY]: ['Than cái quái gì mà cụt lủn thế!'],
    [HEAT.SWEARING]: ['Than thì to mà đéo nói khó chỗ nào!'],
  },
  // Why is an answer wrong: the chat cannot see the learner's screen.
  question_help: {
    [HEAT.GRUMPY]: [
      'Tao không thấy màn hình của mày. Chép câu hỏi, các lựa chọn và đáp án mày chọn vào đây, tao giảng.',
    ],
    [HEAT.SNAPPY]: [
      'Tao có thấy quái gì trên màn hình mày đâu! Chép câu hỏi, các lựa chọn và đáp án mày chọn vào đây!',
    ],
    [HEAT.SWEARING]: [
      'Tao đéo nhìn được màn hình của mày! Chép câu hỏi, các lựa chọn và đáp án mày chọn vào đây, tao giảng cho!',
    ],
  },
  // Something is broken: the steps to try (CONTACT_SENTENCES follows).
  problem: {
    [HEAT.GRUMPY]: [
      'Hỏng thì thử lần lượt: kiểm tra mạng, rồi tải lại trang. Đang thi thì đừng tải lại, mất lượt thi đấy.',
    ],
    [HEAT.SNAPPY]: ['Lại hỏng cái quái gì! Kiểm tra mạng rồi tải lại trang, trừ lúc đang thi vì sẽ mất lượt.'],
    [HEAT.SWEARING]: [
      'Hỏng thì tao cũng điên đéo kém gì mày! Kiểm tra mạng rồi tải lại trang, trừ lúc đang thi vì sẽ mất lượt.',
    ],
  },
  // The learner dislikes the site or the chicken: where to turn it down.
  complaint: {
    [HEAT.GRUMPY]: ['Khó chịu thì vào Settings, chỉnh Angry chicken về 1 hoặc Off.'],
    [HEAT.SNAPPY]: ['Kêu ca quái gì! Ngại nghe chửi thì vào Settings, chỉnh Angry chicken về 1 hoặc Off.'],
    [HEAT.SWEARING]: ['Đéo chịu được nhiệt thì vào Settings, chỉnh Angry chicken về 1 hoặc Off!'],
  },
  // Not about English, TOEIC or the website.
  offtopic: {
    [HEAT.GRUMPY]: [
      'Chuyện đó không phải việc của tao. Hỏi tiếng Anh, chuyện thi cử hoặc cách dùng trang thì tao trả lời.',
    ],
    [HEAT.SNAPPY]: ['Hỏi quái gì chẳng liên quan! Tiếng Anh, chuyện thi cử, cách dùng trang thì tao mới trả lời.'],
    [HEAT.SWEARING]: [
      'Liên quan đéo gì đến chuyện học! Hỏi tiếng Anh, chuyện thi cử hoặc cách dùng trang thì tao mới trả lời.',
    ],
  },
};

// The one question back when the AI gave no usable one of its own.
export const FALLBACK_CLARIFYING_QUESTION = 'Bạn đang bí ở đâu: cách dùng trang, một từ tiếng Anh hay cách học?';

// Added to the "unknown" line for a fee, a test date or another detail of sitting the test.
export const EXAM_ADMIN_SENTENCE = 'Lệ phí, lịch thi, hạn điểm thì xem trang của IIG Việt Nam.';

// Added after a line only when there is a contact address; `{email}` is that address.
export const CONTACT_SENTENCES = {
  problem: {
    [HEAT.GRUMPY]: 'Vẫn hỏng thì báo ở {email}.',
    [HEAT.SNAPPY]: 'Vẫn hỏng thì báo ở {email}.',
    [HEAT.SWEARING]: 'Vẫn hỏng thì báo ở {email}.',
    gentle: 'Vẫn lỗi thì bạn báo ở {email} nhé.',
  },
  complaint: {
    [HEAT.GRUMPY]: 'Chê trang thì nói rõ chỗ nào ở {email}.',
    [HEAT.SNAPPY]: 'Chê trang thì nói rõ ở {email}.',
    [HEAT.SWEARING]: 'Chê trang thì nói rõ chỗ nào ở {email}.',
    gentle: 'Góp ý về trang thì bạn gửi tới {email}.',
  },
};

// Shown instead of any insult when a learner sounds really distressed. Same text at every heat.
export const KIND_MESSAGE =
  'Mình dừng đùa ở đây nhé. Nghe bạn nói vậy mình lo cho bạn, và chuyện này quan trọng hơn bài học nhiều. Bạn có đang an toàn không? Bạn hãy gọi hoặc nhắn ngay cho một người bạn tin. Đường dây Ngày Mai: 096 306 1414 (có giờ trực, không phải cả ngày). Dưới 16 tuổi có thể gọi 111. Nếu đang nguy hiểm, gọi 115 hoặc đến bệnh viện gần nhất. Mình là AI, không thay được người thật, nên bạn đừng ở một mình với chuyện này.';

// After KIND_MESSAGE the chicken stays gentle for the rest of the chat: no opener, no insult, and these lines.
export const GENTLE_UNKNOWN_LINE =
  'Chuyện này mình không biết nên không đoán bừa. Bạn xem mấy câu gần nhất bên dưới nhé.';
export const GENTLE_LINES = {
  unknown: GENTLE_UNKNOWN_LINE,
  greeting: 'Chào bạn. Cách dùng trang, từ tiếng Anh, ngữ pháp hay cách luyện thi: bạn cần gì cứ hỏi nhé.',
  thanks: 'Không có gì. Bạn cứ làm bài tiếp, vướng chỗ nào thì quay lại hỏi nhé.',
  ability:
    'Mình chỉ cách dùng trang, giải nghĩa từ, giảng ngữ pháp và gợi ý cách luyện từng Part. Bạn chọn một câu bên dưới hoặc tự gõ nhé.',
  gibberish: 'Mình chưa hiểu. Bạn muốn hỏi về cách dùng trang, một từ tiếng Anh hay cách học?',
  unclear: 'Mình chưa rõ ý bạn.',
  question_help:
    'Mình không thấy màn hình của bạn. Bạn chép câu hỏi, các lựa chọn và đáp án đã chọn vào đây để mình giảng nhé.',
  problem: 'Bạn thử lần lượt: kiểm tra mạng rồi tải lại trang. Đang thi thì đừng tải lại vì sẽ mất lượt thi.',
  complaint: 'Nếu thấy khó chịu, bạn vào Settings, chỉnh Angry chicken về 1 hoặc Off nhé.',
  offtopic: 'Chuyện này mình không giúp được. Bạn hỏi về tiếng Anh, chuyện thi cử hoặc cách dùng trang nhé.',
  refusal: 'Mình không đổi luật được. Bạn hỏi về bài học hoặc cách dùng trang nhé.',
};
