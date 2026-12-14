// Luật của "Từ của tôi": thế nào là một đoạn bôi đen tra được, id của từ tự lưu, và câu ngữ cảnh.
// Không import gì, để server, client và test cùng dùng.

export const MY_PREFIX = 'my-';
export const MAX_SENTENCE = 400;

/** 1–4 từ tiếng Anh. Trả chuỗi đã gọn, hoặc '' nếu không tra. */
export function lookupText(raw) {
  const text = String(raw || '').replace(/\s+/g, ' ').trim().replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '');
  if (text.length < 2 || text.length > 60) return '';
  return /^[A-Za-z]+(?:['’-][A-Za-z]+)*(?: [A-Za-z]+(?:['’-][A-Za-z]+)*){0,3}$/.test(text) ? text : '';
}

export const wordId = (word) => MY_PREFIX + word.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Câu chứa đoạn bôi đen trong khối chữ, để nghĩa dịch đúng ngữ cảnh. */
export function sentenceAround(block, selected) {
  const sentences = String(block || '').replace(/\s+/g, ' ').split(/(?<=[.!?])\s+/);
  return (sentences.find((sentence) => sentence.includes(selected)) || selected).slice(0, MAX_SENTENCE);
}
