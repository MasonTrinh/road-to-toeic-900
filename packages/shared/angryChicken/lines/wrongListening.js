// Wrong answer in a question the learner hears. Joins wrongAny.
import { HEAT } from './heat.js';

export const wrongListening = {
  [HEAT.GRUMPY]: {
    'hear-1-1': 'Sai. Nghe được mỗi chữ quen rồi bấm luôn chứ gì.',
    'hear-1-4': 'Sai rồi. Nghe thấy từ giống giống là dính bẫy ngay.',
    'hear-1-5': 'Chậm lại mà nghe. Có nút giảm tốc độ đấy.',
  },
  [HEAT.SNAPPY]: {
    'hear-2-2': 'Nghe được một chữ mà đã đòi chọn! Nghe hết câu vào!',
    'hear-2-5': 'Tao gáy mày còn nghe rõ hơn cái băng này à? Bật lại!',
    'hear-2-6': 'Dính bẫy âm giống nhau rồi! Nghe lại cho kỹ!',
  },
  [HEAT.SWEARING]: {
    'hear-3-2': 'Người ta nói rành rành ra đấy mà mày chọn cái đéo gì đây?',
    'hear-3-4': 'Đéo nghe kịp thì giảm tốc độ xuống, ai bắt mày đoán!',
    'hear-3-5': 'Nghe được đúng một chữ đã bấm! Lười vãi!',
  },
};
