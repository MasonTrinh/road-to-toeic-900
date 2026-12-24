// What the chicken says to someone who opened a friend's share link, and the invitation on the story picture. Text only,
// never recorded, so it has no line IDs. Everyone may open a link, so there is one heat: no swear words.
// `{name}` is the sender's name, or NAMELESS_SENDER when it is hidden.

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

/** After the friend answered. */
export const FRIEND_VERDICTS = {
  won: 'Ờ, hơn rồi. Đừng có vênh.',
  lost: 'Thua rồi. Im lặng mà học đi.',
  bothRight: 'Hai đứa đều đúng hết. Tao hết việc.',
  tied: 'Bằng nhau. Chán thế, làm lại đi.',
};

/** The call at the bottom of the story picture. */
export const STORY_INVITATIONS = {
  question: { good: 'Làm được như thế không? Vào thử', bad: 'Mày giỏi hơn thì vào làm thử' },
  set: { good: 'Đúng sạch như thế được không?', bad: 'Cùng bộ này, mày được mấy câu?' },
  exam: { good: 'Phá được điểm này không?', bad: 'Dám ngồi hết bài không?' },
};
