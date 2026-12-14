# Hướng dẫn phát triển

Sau khi [cài đặt](../README.md), chạy `npm test` để kiểm tra code trên máy mới.
Chọn dòng gần nhất với thay đổi của bạn để tìm điểm bắt đầu và cách kiểm tra sâu hơn.

| Việc cần làm | Đọc trước | Kiểm tra tập trung |
| --- | --- | --- |
| Làm hoặc sửa giao diện | [Bộ kit](ui-kit.md) | `npm run test:ui-kit`, xem `/kit` ở khổ 390px và 1280px |
| Sửa màn hình, thêm route | [Phân chia tính năng](../features/README.md), [UI dùng chung](../shared/README.md), [layout](../app/%28site%29/layout.js) | `npm run test:architecture`, mở route vừa sửa trên màn hình rộng và hẹp |
| Thêm chữ trên UI | [Hàm dịch](../features/language/translate.js), [từ điển](../features/language/messages.json) | `npm run test:i18n -- --code-only` kiểm tra chuỗi tĩnh và biến thay thế |
| Sửa tiến độ, đăng nhập | [Luồng đồng bộ](data-model.md), [provider](../features/progress/ProgressProvider.js), [engine](../features/progress/engine.js) | `npm run test:merge`, `npm run test:progress-shape`, `npm run test:progress-engine` |
| Sửa điểm và hồ sơ | [Công thức điểm](../features/leaderboard/score.js), [dịch vụ hồ sơ](../services/customerService.js), [quyền đọc ghi](../firestore.rules) | `npm run test:score`, kiểm tra lúc khách đăng nhập và lúc đổi tài khoản |
| Sửa game, chép chính tả | [Luật luyện từ](../features/game/practice.js), [chấm chính tả](../features/listening/dictation.js) | `npm run test:blocks`, `npm run test:blast-motion`, `npm run test:dictation`. Test `npm run test:practice` cần dữ liệu Day 10 |
| Sửa cách tải bài hoặc chia Phase | [API bài học](../features/lesson/api.js), [truy vấn Firestore](../services/contentService.js), [phân Phase](../features/lesson/phases.js) | `npm run test:content-library` kiểm tra nguồn, `npm run test:lesson-phases` kiểm tra bản dựng |
| Sửa bài thi | [Ghép đề](../features/exam/buildExam.js), [quy tắc](../features/exam/rules.js) | `npm run test:exam` cần đề riêng. Thử chọn một Part, nộp và xem lại kết quả |
| Sửa sự kiện toàn trang | [Dịch vụ theme](../services/themeService.js), [danh sách sự kiện](../shared/lib/event.js) | `npm run test:dev-zone` |

## Chọn bộ kiểm tra

- **Code** — `npm test` chạy các kiểm tra cục bộ bằng Node 22+. Các test dùng chung với phần dữ liệu nhận cờ `--code-only`. Sau khi sửa route, import hoặc ranh giới server/client, chạy thêm `npm run build` trong workspace có thư mục `.next` riêng với dev server đang chạy.
- **Dữ liệu riêng** — `npm run check:content` cần bản sao đầy đủ của `content/`. Lệnh dựng lại `content/<slug>/` rồi chạy các test thư viện, bản dịch, game, đề và từng ngày. Các test media đọc danh sách file trên Hugging Face nếu cache đã cũ. Trước khi xuất bản, chạy thêm `npm run validate` để kiểm tra cấu trúc, đường dẫn media và trường cần duyệt.
- **Tài liệu** — `npm run test:docs` kiểm tra đích của link file Markdown, tên lệnh npm và đường dẫn script Node. Khi đổi tên file hoặc lệnh, sửa luôn link trong tài liệu và hướng dẫn agent.

Cả hai bộ code và dữ liệu in lại lệnh chạy từng test lỗi và trả mã thoát khác 0 khi có lỗi.
Khi thêm test, đăng ký trong [trình chạy](../scripts/check.mjs) theo dữ liệu cần dùng.
File `scripts/test-day-N.mjs` được tìm tự động. Test logic nên dùng dữ liệu mẫu nhỏ tự tạo.

## Lần theo lỗi

| Triệu chứng | Cách kiểm tra |
| --- | --- |
| Trang chủ trống | Kiểm tra cấu hình web Firebase và kết quả đọc collection `days`. File JSON trên máy phục vụ script tạo bài. |
| Có hai thẻ cùng số ngày | So sánh `slug` và `no` trong manifest. Nếu test thư viện qua, kiểm tra cả `days/{slug}` đã xuất bản. Test cục bộ chỉ thấy dữ liệu trên máy. |
| Sửa JSON rồi bị mất | Kiểm tra thay đổi có nằm trong `content/library/` hoặc `content/days/` trước khi chạy lại trình dựng. Xem [quy trình audio](publishing.md) nếu vừa sinh giọng đọc. |
| Tiến độ lệch giữa hai máy | Theo một ID từ [kho cục bộ](../features/progress/localStore.js) qua [dạng tài liệu](../services/progressShape.js) đến [đồng bộ](../services/progressService.js). Đối chiếu UID, thời điểm sửa, con trỏ và mục chờ ghi. |

## Tài liệu theo mục đích

- [Mô hình dữ liệu](data-model.md) và [sơ đồ Firestore](db-design.html) mô tả tài liệu, quyền truy cập và quy tắc gộp.
- [Nhập và xuất bản](publishing.md) mô tả các bước thay đổi dữ liệu. Xem thêm hướng dẫn [nhập buổi](../.claude/skills/toeic-import/SKILL.md) và [nhập đề](../.claude/skills/toeic-exam-import/SKILL.md).
- [Góc học tập](design/study-workspace.html) và [game từ vựng](design/vocabulary-arcade.html) là bản mẫu thiết kế. Đối chiếu với màn hình trong `features/` khi sửa giao diện đang chạy.
