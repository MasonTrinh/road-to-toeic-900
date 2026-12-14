// Mọi đường dẫn Firestore của app, một chỗ duy nhất. Đổi cấu trúc DB thì sửa ở đây
// (và trong services/*), không phải đi tìm chuỗi rải khắp features/.
//
//   days/{slug}                         siêu dữ liệu một buổi (nhẹ: trang chủ đọc cả bộ)
//   bundles/{slug}                      cả buổi đã ráp sẵn — app đọc đúng doc này để mở một buổi
//   manifests/{slug}                    danh sách id có thứ tự của từng phần trong buổi
//   {vocabulary|theory|listening|exercises|grammar|quiz}/{id}   mỗi item một doc (app không đọc)
//   days/{slug}/collections/{name}      dữ liệu dự phòng khi chưa có bundle
//   exam/{form}                         một đề thi trọn vẹn
//   progress/{uid}/vocabulary/{wordId}  sao + trạng thái nhớ của MỘT từ
//   progress/{uid}/words/{wordId}       nội dung một từ người học tự lưu
//   progress/{uid}/answers/{questionId} một câu nghe / ngữ pháp đã trả lời
//   progress/{uid}/dictation/{id}       một câu chép chính tả
//   progress/{uid}/exams/{attemptId}    một lượt thi đã nộp
//     (khoá theo id item, KHÔNG theo buổi: chuyển item giữa các buổi không mất tiến độ)
//   meta/vocabulary-{phase}                  chỉ mục từ vựng của một Phase (cho game xuyên buổi)
//   meta/vocabulary-phase               bảng tra Phase theo ID từ
//   customer/{uid}                      hồ sơ xếp hạng + tuỳ chọn (Phase, ngôn ngữ, màu)

export const paths = {
  day: (slug) => ['days', slug],
  dayCollections: (slug) => ['days', slug, 'collections'],
  bundle: (slug) => ['bundles', slug],
  days: () => ['days'],
  exams: () => ['exam'],
  progressVocabulary: (uid) => ['progress', uid, 'vocabulary'],
  progressWords: (uid) => ['progress', uid, 'words'],
  progressAnswers: (uid) => ['progress', uid, 'answers'],
  progressDictation: (uid) => ['progress', uid, 'dictation'],
  progressExams: (uid) => ['progress', uid, 'exams'],
  vocabularyIndex: (phase) => ['meta', `vocabulary-${phase}`],
  vocabularyPhases: () => ['meta', 'vocabulary-phase'],
  customers: () => ['customer'],
  customer: (uid) => ['customer', uid],
};
