// Wrong answer in a question the learner hears. Joins wrongAny.
import { HEAT } from './heat.js';

export const wrongListening = {
  [HEAT.GRUMPY]: {
    'hear-1-1': 'Sai. Nghe được mỗi chữ quen rồi bấm luôn chứ gì.',
    'hear-1-2': 'Tai để ở đâu đấy? Nghe lại từ đầu đi.',
    'hear-1-3': 'Nghe chưa hết câu đã bấm. Vội thế.',
    'hear-1-4': 'Sai rồi. Nghe thấy từ giống giống là dính bẫy ngay.',
    'hear-1-5': 'Chậm lại mà nghe. Có nút giảm tốc độ đấy.',
    'hear-1-6': 'Không phải câu đấy. Nghe lại một lần nữa xem nào.',
  },
  [HEAT.SNAPPY]: {
    'hear-2-1': 'Nghe kiểu quái gì thế? Bật lại từ đầu!',
    'hear-2-2': 'Nghe được một chữ mà đã đòi chọn! Nghe hết câu vào!',
    'hear-2-3': 'Sai bét! Người ta có nói thế đâu!',
    'hear-2-4': 'Vừa nghe vừa nghĩ đi đâu đấy? Tập trung vào!',
    'hear-2-5': 'Tao gáy mày còn nghe rõ hơn cái băng này à? Bật lại!',
    'hear-2-6': 'Dính bẫy âm giống nhau rồi! Nghe lại cho kỹ!',
  },
  [HEAT.SWEARING]: {
    'hear-3-1': 'Nghe cái đéo gì thế? Bật lại từ đầu ngay!',
    'hear-3-2': 'Người ta nói rành rành ra đấy mà mày chọn cái đéo gì đây?',
    'hear-3-3': 'Vãi cả tai! Nghe hết câu rồi hãy bấm!',
    'hear-3-4': 'Đéo nghe kịp thì giảm tốc độ xuống, ai bắt mày đoán!',
    'hear-3-5': 'Nghe được đúng một chữ đã bấm! Lười vãi!',
    'hear-3-6': 'Sai lòi! Bật lại, lần này ngậm mồm vào mà nghe!',
  },
};
