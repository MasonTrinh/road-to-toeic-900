// Exam finished with at least one wrong or blank answer.
import { HEAT } from './heat.js';

export const examWithMistakes = {
  [HEAT.GRUMPY]: {
    'exam-1-1': 'Thi xong rồi đấy. Xem lại câu sai đi, đừng có lướt.',
    'exam-1-2': 'Nộp bài rồi à? Giờ mới đến phần đau lòng.',
    'exam-1-3': 'Xong. Câu nào sai thì mở ra đọc lại cho tao.',
    'exam-1-4': 'Ngồi hết được bài thi là giỏi rồi. Giờ xem lại đi.',
  },
  [HEAT.SNAPPY]: {
    'exam-2-1': 'Thi xong thì xem lại câu sai, đừng hòng chuồn!',
    'exam-2-2': 'Nhìn mấy câu sai kia kìa! Mở ra xem lại ngay!',
    'exam-2-3': 'Nộp xong là phủi tay à? Quay lại xem bài!',
    'exam-2-4': 'Tao nhịn từ đầu giờ thi đến giờ đấy! Xem lại câu sai đi!',
  },
  [HEAT.SWEARING]: {
    'exam-3-1': 'Nhịn chửi cả bài thi, tức vãi! Mở câu sai ra xem ngay!',
    'exam-3-2': 'Thi xong đéo xem lại thì thi làm cái gì?',
    'exam-3-3': 'Đừng có chuồn! Câu sai còn nằm đầy ra đấy kìa!',
    'exam-3-4': 'Xong rồi! Giờ ngồi xuống, xem lại từng câu sai cho tao!',
  },
};
