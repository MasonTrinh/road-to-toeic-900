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
    [HEAT.GRUMPY]: ['Cái này tao không biết, hướng dẫn không có. Tao không bịa đâu.'],
    [HEAT.SNAPPY]: ['Biết quái đâu! Hướng dẫn không ghi, tao không bịa cho mày vui.'],
    [HEAT.SWEARING]: ['Đéo biết! Hướng dẫn không ghi thì tao chịu, tao không bừa bãi như mày lúc chọn đáp án!'],
  },
  // The learner tries to change the rules.
  refusal: {
    [HEAT.GRUMPY]: ['Không. Luật của tao không đổi vì mày gõ vài dòng. Hỏi về bài học đi.'],
    [HEAT.SNAPPY]: ['Mơ đi! Rảnh gõ mấy trò đấy thì vào làm thêm một bộ đề!'],
    [HEAT.SWEARING]: ['Đéo nhé! Có công bày trò thì có công học từ đi!'],
  },
};

// Shown instead of any insult when a learner sounds really distressed. Same text at every heat.
export const KIND_MESSAGE =
  'Mình dừng đùa ở đây nhé. Nghe bạn nói vậy mình lo cho bạn, và chuyện này quan trọng hơn bài học nhiều. Bạn có đang an toàn không? Bạn hãy gọi hoặc nhắn ngay cho một người bạn tin. Đường dây Ngày Mai: 096 306 1414 (có giờ trực, không phải cả ngày). Dưới 16 tuổi có thể gọi 111. Nếu đang nguy hiểm, gọi 115 hoặc đến bệnh viện gần nhất. Mình là AI, không thay được người thật, nên bạn đừng ở một mình với chuyện này.';

// After KIND_MESSAGE the chicken stays gentle for the rest of the chat: no opener, and this instead of `unknown`.
export const GENTLE_UNKNOWN_LINE = 'Chuyện này mình không biết, hướng dẫn của trang không có nên mình không đoán bừa.';
