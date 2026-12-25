// The speech bubble beside the help chat button, text only: never recorded. Two lines at most on a phone (about 50 letters).
import { HEAT } from './heat.js';

// By time of day, see timeSlotOf in web/features/chicken/rules/helpChatBubble.js. They must be true for anyone: the
// chicken does not know what the learner did today.
export const TIME_GREETINGS = {
  morning: {
    [HEAT.GRUMPY]: [
      'Sáng rồi. Mở mắt được thì mở bài ra luôn đi.',
      'Dậy rồi à? Tao gáy từ nãy, khản cả cổ.',
      'Chào buổi sáng. Cà phê để sau, mười từ trước đã.',
      'Sáng sớm đã vào học. Lạ đấy, cứ thế cho tao.',
    ],
    [HEAT.SNAPPY]: [
      'Sáng bảnh mắt rồi! Lướt ít thôi, vào học!',
      'Tao gáy đến lần thứ ba rồi đấy! Mở bài ra!',
      'Chào cái quái gì, sáng rồi, làm một bộ đi!',
      'Dậy sớm mà ngồi ngáp thì dậy làm quái gì! Học!',
    ],
    [HEAT.SWEARING]: [
      'Sáng bảnh mắt rồi mà vẫn đéo chịu mở bài à?',
      'Dậy sớm vãi! Đừng phí, làm luôn một bộ cho tao!',
      'Tao gáy khản cổ mà mày đéo thèm nghe à? Học!',
      'Đầu còn trống, đéo học giờ này thì giờ nào?',
    ],
  },
  noon: {
    [HEAT.GRUMPY]: [
      'Trưa rồi. Ăn đi, xong quay lại học cho tao.',
      'Vừa nhai vừa nghe Part 2 đi, mất miếng nào đâu.',
      'Nghỉ trưa thì nghỉ. Năm câu thôi rồi ngủ.',
      'Cơm thì nhớ ăn, từ vựng thì quên. Hay nhỉ.',
    ],
    [HEAT.SNAPPY]: [
      'Ăn lề mề vừa thôi! Năm câu rồi hẵng ngủ!',
      'Căng da bụng, chùng da mắt cái quái gì! Học!',
      'Bụng no rồi, đầu vẫn rỗng! Nạp mười từ vào!',
      'Trưa nắng ra đường làm quái gì, ngồi học!',
    ],
    [HEAT.SWEARING]: [
      'Ăn thì nhanh, học thì đéo thấy đâu! Mở bài ra!',
      'Cơm no rồi, đéo còn cớ gì nữa đâu! Học!',
      'Buồn ngủ vãi chứ gì? Năm câu rồi tao cho ngủ!',
      'Đéo ai bắt nhịn cơm, nhưng ăn xong thì học!',
    ],
  },
  afternoon: {
    [HEAT.GRUMPY]: [
      'Chiều rồi. Ngáp xong chưa? Xong thì vào bài.',
      'Giờ này ai cũng uể oải. Làm một bộ cho tỉnh.',
      'Sắp hết ngày rồi đấy. Tao nhắc thế thôi.',
      'Trà chiều thì nhớ, ôn từ thì chờ tao nhắc.',
    ],
    [HEAT.SNAPPY]: [
      'Chiều rồi, ngáp ngắn ngáp dài cái quái gì! Học!',
      'Định để dành đến tối à? Tao lạ quái gì mày!',
      'Trà sữa uống xong chưa? Xong thì vào bài!',
      'Ngồi thừ ra đấy làm quái gì! Làm một bộ đi!',
    ],
    [HEAT.SWEARING]: [
      'Để tối học á? Tối mày cũng đéo học! Làm luôn!',
      'Uể oải cái đéo gì! Làm một bộ là tỉnh ngay!',
      'Sắp hết ngày rồi, đéo ai học hộ mày đâu!',
      'Trà sữa thì nhanh vãi, học thì rề rà! Vào bài!',
    ],
  },
  evening: {
    [HEAT.GRUMPY]: [
      'Tối rồi. Phim còn đó, xong một bộ rồi xem.',
      'Chào buổi tối. Tao chờ từ chiều đấy, vào bài đi.',
      'Cơm nước xong chưa? Xong thì ngồi vào đây.',
      'Một bộ thôi, rồi muốn lướt gì thì lướt.',
    ],
    [HEAT.SNAPPY]: [
      'Tối rồi! Bỏ cái phim xuống, làm một bộ đã!',
      'Lướt quái gì lắm thế! Vào đây học cho tao!',
      'Phim nó chạy đi quái đâu được! Học trước đã!',
      'Hẹn tối học cơ mà! Đâu, mở bài ra xem nào!',
    ],
    [HEAT.SWEARING]: [
      'Tối rồi! Phim đéo chạy đi đâu cả, học trước!',
      'Lướt vãi cả mắt rồi, giờ học cho tao một bộ!',
      '900 điểm đéo tự mọc ra lúc mày nằm đâu!',
      'Đéo nói nhiều! Xong một bộ rồi làm gì thì làm!',
    ],
  },
  // Nags them to sleep, not to study.
  late: {
    [HEAT.GRUMPY]: [
      'Khuya rồi. Ngủ đi, từ vựng mai vẫn còn đấy.',
      'Giờ này còn thức? Xong câu đó rồi ngủ cho tao.',
      'Gà ngủ hết rồi mà mày chưa ngủ. Tắt máy đi.',
      'Học đến đây thôi. Mai tao còn phải gáy.',
    ],
    [HEAT.SNAPPY]: [
      'Khuya rồi, còn ngồi đấy làm quái gì! Ngủ đi!',
      'Mắt díp lại rồi còn cố cái quái gì! Mai học tiếp!',
      'Mai tao gáy sớm đấy! Ngủ ngay còn kịp!',
      'Học khuya thế này vào đầu được quái gì! Đi ngủ!',
    ],
    [HEAT.SWEARING]: [
      'Khuya vãi rồi! Tắt máy, ngủ, mai tao chửi tiếp!',
      'Đéo ai phát huy chương cho đứa thức khuya! Ngủ!',
      'Giờ này học đéo vào đâu! Ngủ cho tao nhờ!',
      'Mày đéo ngủ thì tao cũng đéo ngủ được! Tắt máy!',
    ],
  },
};

// After many wrong answers in a row. Each says that a tap opens the chat.
export const HELP_REMINDERS = {
  [HEAT.GRUMPY]: [
    'Sai liền mấy câu rồi. Bí thì bấm vào đây mà hỏi.',
    'Ngồi đoán mãi làm gì. Bấm vào đây, tao giảng cho.',
    'Không hiểu thì hỏi. Bấm vào đây, tao không mổ đâu.',
    'Bí rồi chứ gì? Bấm vào đây chat, tao chỉ cho.',
    'Tao đứng đây để trang trí à? Bí thì bấm vào hỏi.',
  ],
  [HEAT.SNAPPY]: [
    'Sai lắm thế mà không hỏi? Bấm vào đây nhanh!',
    'Đoán mò cái quái gì nữa! Bấm vào đây mà hỏi!',
    'Giấu dốt làm quái gì! Bấm vào đây, tao giảng!',
    'Có mồm thì hỏi! Bấm vào đây chat với tao!',
    'Ngồi vò đầu làm quái gì! Bấm vào đây tao chỉ!',
  ],
  [HEAT.SWEARING]: [
    'Sai lòi ra rồi mà đéo hỏi à? Bấm vào đây!',
    'Đéo hiểu thì bấm vào đây, tao giảng cho!',
    'Đoán bừa vãi! Bấm vào đây hỏi một câu xem nào!',
    'Sĩ diện cái đéo gì! Bí thì bấm vào đây mà hỏi!',
    'Tao đéo đọc được ý nghĩ đâu! Bí thì bấm vào hỏi!',
  ],
};

// The same for a guest, who has to sign in before asking.
export const GUEST_HELP_REMINDERS = {
  [HEAT.GRUMPY]: ['Bí thì bấm vào đây, đăng nhập Google rồi hỏi tao.', 'Muốn tao giảng thì bấm vào đây đăng nhập đã.'],
  [HEAT.SNAPPY]: [
    'Bí mà còn ngồi đoán! Bấm đây, đăng nhập rồi hỏi!',
    'Lười đăng nhập làm quái gì! Bấm đây rồi hỏi tao!',
  ],
  [HEAT.SWEARING]: [
    'Đéo đăng nhập thì tao trả lời kiểu gì? Bấm đây!',
    'Bí vãi ra rồi! Bấm đây, đăng nhập rồi hỏi tao!',
  ],
};
