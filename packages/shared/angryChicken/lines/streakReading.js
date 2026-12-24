// Third wrong answer in a row, reading: stop, and one study tip.
import { HEAT } from './heat.js';

export const streakReading = {
  [HEAT.GRUMPY]: {
    'streak-1-1': 'Sai mấy lần liền rồi. Thôi dừng bấm, đọc lại cả câu và dịch từng cụm một.',
    'streak-1-2': 'Khoan bấm đã. Tìm động từ chính của câu trước đi.',
    'streak-1-3': 'Nghỉ tay một chút. Loại dần đáp án sai rồi hãy chọn.',
  },
  [HEAT.SNAPPY]: {
    'streak-2-1': 'Dừng tay! Đọc lại cả câu, dịch từng cụm một rồi hãy chọn!',
    'streak-2-2': 'Thôi ngay cái kiểu bấm thử! Tìm động từ chính trước đã!',
    'streak-2-3': 'Bấm nữa là bấm bừa! Loại từng đáp án sai đi, rồi hãy chọn!',
  },
  [HEAT.SWEARING]: {
    'streak-3-1': 'Bỏ cái tay ra khỏi màn hình! Đéo bấm nữa! Đọc lại cả câu, dịch từng cụm một!',
    'streak-3-2': 'Dừng! Bấm bừa cái đéo gì nữa! Tìm động từ chính đi đã!',
    'streak-3-3': 'Thôi! Tao xin mày! Loại từng cái sai đi rồi hãy bấm!',
  },
};
