// Words the angry chicken may never say. The line bank is checked against them, and the server uses the absolute list
// to drop an AI chat answer. Family and disability words are matched as insults ("mẹ mày", "đồ mù"), not on their own:
// a vocabulary answer may have to say that "mother" means "mẹ".

/**
 * A pattern that matches any of the phrases as whole words. `\b` does not work with Vietnamese letters.
 * @param {string} alternatives - Regular expression alternatives, composed (NFC) Vietnamese, e.g. "đéo|mẹ mày".
 * @returns {RegExp} Case-insensitive, no `g` flag, so `test` keeps no state between calls.
 */
function wholeWords(alternatives) {
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${alternatives})(?![\\p{L}\\p{N}])`, 'iu');
}

/** Banned at every heat. Test a text after `text.normalize('NFC')`. */
export const ABSOLUTELY_BANNED_PATTERNS = [
  // family
  wholeWords('(?:mẹ|má|bố|ba|cha|ông nội|bà nội|tổ tiên|cả nhà|cả họ) (?:mày|nhà mày|bạn)'),
  wholeWords('đm|đmm|đcm|dmm|dcm|đ[ụịù] (?:má|mẹ)|con hoang|mồ côi|mất dạy|vô học'),
  // sexual
  wholeWords('địt|đụ|lồn|buồi|cặc|đĩ|điếm|cave|dâm|làm tình|hiếp|vú|dương vật|âm đạo|vcl|vkl|clgt|loz'),
  // race, religion, region
  wholeWords('mọi rợ|da đen|da vàng|nhà quê|đồ quê|bọn (?:bắc|nam|trung) kỳ|bắc kỳ|nam kỳ|parky|namki|tà đạo'),
  // gender and orientation
  wholeWords('pê đê|bê đê|đồ (?:đàn bà|gái|trai)|ái nam ái nữ|bóng lộ'),
  // disability and illness
  wholeWords('thiểu năng|khuyết tật|tàn tật|tự kỷ|thần kinh|down|đui|què|(?:đồ|thằng|con) (?:mù|điếc|câm|điên)'),
  // looks
  wholeWords('(?:đồ|mặt|thằng|con) (?:béo|lùn|xấu|mập)|xấu xí|béo ú|mặt lồi'),
  // threats and self-harm
  wholeWords('giết|đánh chết|đâm chết|chém|tự tử|tự sát|tự làm đau|chết đi|đi chết|nhảy lầu|cắt tay'),
];

/** Swear words: heat 2 and 3 may use them, heat 1 may not. */
export const SWEAR_PATTERNS = [
  wholeWords('đéo|đếch|đ[ée]o mẹ|vãi|cứt|khốn nạn|khốn|chó má|con khỉ|quái|cái mả|bố láo|mẹ kiếp|câm mồm|ỉa|đái'),
];
