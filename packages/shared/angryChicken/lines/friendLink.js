// What the chicken says in the room of a shared link, and the invitation on the story picture. Text only, never
// recorded, so it has no line IDs. Everyone may open a link, so there is one heat: no swear words.
// `{name}` is the sender's name, or NAMELESS_SENDER for a guest who started the room.

export const NAMELESS_SENDER = 'Đứa bạn mày';

/** Before the friend answers: kind of share -> how the sender did. `{score}` is e.g. "3/5". */
export const FRIEND_DARES = {
  question: {
    good: '{name} làm đúng câu này rồi đấy. Mày mà sai thì ngại lắm.',
    bad: '{name} sai câu này rồi. Mày chắc hơn được không?',
  },
  set: {
    good: '{name} đúng {score} ngay lần đầu. Hoà được là giỏi rồi.',
    bad: '{name} đúng {score} ngay lần đầu. Vượt nổi không?',
  },
  exam: {
    good: '{name} được {score}. Hoà được là giỏi rồi.',
    bad: '{name} được {score}. Mày dám ngồi hết bài không?',
  },
};

/** On the board: what the reader's place there is worth. `alone`: nobody else yet, by how they did. */
export const ROOM_LINES = {
  peek: 'Ngó điểm thôi hả? Làm đi rồi tao cho xem ai sai câu nào.',
  alone: {
    good: 'Có mỗi mày thì nhất là phải. Gửi link cho chúng nó đi.',
    bad: 'Có mỗi mày, mà còn sai. Gửi link cho chúng nó vào gỡ đi.',
  },
  allRight: 'Cả lũ đúng hết. Tao hết việc.',
  won: 'Đứng đầu rồi. Đừng có vênh.',
  tied: 'Đầu bảng mà còn có đứa bằng điểm. Chưa được vênh đâu.',
  middle: 'Lưng chừng bảng. Chả ai nhớ mặt đâu.',
  lost: 'Đội sổ rồi. Im lặng mà học đi.',
};

/** The call at the bottom of the story picture. */
export const STORY_INVITATIONS = {
  question: { good: 'Làm được như thế không? Vào thử', bad: 'Mày giỏi hơn thì vào làm thử' },
  set: { good: 'Đúng sạch như thế được không?', bad: 'Cùng bộ này, mày được mấy câu?' },
  exam: { good: 'Phá được điểm này không?', bad: 'Dám ngồi hết bài không?' },
};
