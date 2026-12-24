// Wrong answer in a dictation.
import { HEAT } from './heat.js';

export const dictation = {
  [HEAT.GRUMPY]: {
    'listen-1-1': 'Nghe thiếu rồi. Nghe lại một lần nữa đi.',
    'listen-1-2': 'Tai để đâu đấy? Nghe lại đoạn đó xem.',
    'listen-1-3': 'Chưa đúng. Cho chậm lại mà nghe.',
    'listen-1-4': 'Viết theo trí tưởng tượng à? Nghe lại đi.',
  },
  [HEAT.SNAPPY]: {
    'listen-2-1': 'Nghe kiểu gì ra được chữ đấy? Bật lại!',
    'listen-2-2': 'Người ta nói một đằng, mày viết một nẻo! Nghe lại!',
    'listen-2-3': 'Tập trung vào! Nghe mà cứ nghĩ đi đâu đấy!',
    'listen-2-4': 'Bịa ra à? Bật lại, nghe từng từ một!',
  },
  [HEAT.SWEARING]: {
    'listen-3-1': 'Nghe cái đéo gì mà ra thế? Bật lại ngay!',
    'listen-3-2': 'Vãi cả nghe! Người ta có nói câu đấy đâu!',
    'listen-3-3': 'Đéo nghe ra thì cho chậm lại, bịa làm gì!',
    'listen-3-4': 'Bật lại! Lần này đéo được nghĩ sang chuyện khác!',
  },
};
