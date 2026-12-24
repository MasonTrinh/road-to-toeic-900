// What the chicken says when a question gets no answer. No insult: a gentle chat shows these too.

const MESSAGE_BY_CODE = {
  chat_learner_minute_limit: 'Hỏi dồn dập quá. Đợi một phút rồi gửi lại.',
  chat_site_minute_limit: 'Đang đông người hỏi. Đợi một phút rồi gửi lại.',
  chat_site_day_limit: 'Hôm nay cả trang hết lượt hỏi rồi. Mai hỏi tiếp.',
  chat_provider_quota: 'Lượt AI miễn phí lúc này đã hết. Lát nữa gửi lại.',
};
const MESSAGE_BY_STATUS = {
  0: 'Không kết nối được. Kiểm tra mạng rồi gửi lại.', // offline or the API did not answer
  401: 'Phiên đăng nhập hết hạn rồi. Đăng nhập lại rồi gửi lại.', // clean-code-ok: the HTTP status is the key's name
  429: 'Nhiều câu hỏi quá. Lát nữa gửi lại.', // clean-code-ok: the HTTP status is the key's name
  502: 'AI trả lời hỏng mất rồi. Gửi lại câu đó xem.', // clean-code-ok: the HTTP status is the key's name
  503: 'Chat đang đóng cửa. Lát nữa thử lại, bài học vẫn làm bình thường.', // clean-code-ok: the HTTP status is the key's name
  504: 'AI nghĩ lâu quá nên bỏ cuộc. Gửi lại câu đó xem.', // clean-code-ok: the HTTP status is the key's name
};
const UNKNOWN_FAILURE = 'Chat đang lỗi. Lát nữa gửi lại.';

/**
 * The line for a failed question.
 * @param {{status?: number, code?: string}} error - an ApiError, e.g. {status: 429, code: "chat_site_day_limit"}
 * @returns {string} Vietnamese text
 */
export function chatErrorMessage(error) {
  return MESSAGE_BY_CODE[error?.code] || MESSAGE_BY_STATUS[error?.status] || UNKNOWN_FAILURE;
}
