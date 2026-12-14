# Mô hình dữ liệu — Road to TOEIC 900

Tóm tắt một dòng: **nội dung là các item độc lập, mỗi buổi chỉ là một danh sách có thứ tự; app đọc một bản đóng gói cho mỗi buổi; tiến độ gắn với người học + item, không gắn với buổi.**

## 1. Nội dung (cùng đọc, chỉ script ghi)

Nguồn gốc nằm ở máy: `content/library/*` (item) + `content/days/*` (danh sách có thứ tự). `content/` bị gitignore vì có bản quyền — **phải tự sao lưu** (`npm run backup`).

| Firestore | Là gì | Ai đọc |
|---|---|---|
| `vocabulary/{id}` `theory/{id}` `listening/{id}` `exercises/{id}` `grammar/{id}` `quiz/{id}` | Mỗi item một doc, không biết mình thuộc buổi nào | Chỉ để xem/truy vấn, app không đọc |
| `manifests/{slug}` | Danh sách id có thứ tự của một buổi (sinh từ `content/days/{slug}.json`) | Script |
| `bundles/{slug}` | Cả buổi đã ráp sẵn (script kiểm tra ngưỡng 900.000 byte JSON) | **App: 1 lần đọc / buổi** |
| `days/{slug}` | Thông tin nhẹ + số lượng, dùng cho trang chủ | App |
| `days/{slug}/collections/{name}` | Dữ liệu từng phần theo định dạng cũ | App đọc khi thiếu bundle |
| `meta/days` | Danh sách slug do script xuất | Script ghi, trang chủ dùng collection `days` |
| `meta/theme` | Sự kiện đang bật cho cả trang | Server đọc qua REST, Dev zone ghi bằng Admin SDK |
| `customer/{uid}` | Tên, ảnh, điểm, Phase, ngôn ngữ và bảng màu | Mọi người đọc được cả tuỳ chọn. Chủ tài khoản cập nhật |
| `meta/vocabulary-{phase}` | Chỉ mục từ cả Phase (cho trang Vocabulary + game) | App |
| `meta/vocabulary-phase` | Bảng `{ phases: { wordId: phase } }` để biết cần tải Phase nào | App |
| `exam/{form}` | Mỗi đề thi 200 câu một doc | App |

Bundle là **bản dẫn xuất**: đổi item/danh sách → `npm run push-content` dựng lại. Không bao giờ sửa tay.

### Danh sách buổi và nội dung

`listDayMeta()` đọc collection `days`. `fetchDayIndex()` sắp xếp theo `no`.
Trang chủ tải thêm nội dung đầy đủ của các buổi thuộc Phase đang mở. App giữ
danh sách và các buổi tải thành công trong bộ nhớ đến khi tải lại trang.

`slug` là khoá đường dẫn, `no` là số hiển thị, `sourceDay` là số buổi trong tài liệu gốc.
Ví dụ `day-25` hiển thị Ngày 24. Khi gộp bài, giữ ID từ và câu hỏi, kiểm tra cả
`days/{slug}` cũ trên Firestore. `push-content` chỉ ghi các buổi được chọn nên
bỏ slug khỏi `content/days.json` vẫn có thể để lại thẻ trùng trên trang chủ.

### Nhóm câu nghe và tài liệu dùng chung

Ở Part 3–4, `features/questions/groups.js` gom các câu liên tiếp trong một bộ có cùng Part, `groupId` và URL audio khác rỗng. Bộ cũ có thể bỏ trống `groupId`. Phòng thi dùng ID bộ làm ranh giới. Mỗi nhóm giữ danh sách câu theo thứ tự gốc và khoảng chỉ số `from`–`to` (tính cả hai đầu). Vẫn lưu tiến độ theo ID từng câu. Không cần di chuyển tiến độ hay xuất lại bundle.

- Ảnh `question.image` hoặc `set.graphic` của đề thi hiển thị một lần cho cả đoạn. Có thể bổ sung `graphicTable` cùng cấp với ảnh khi đã đối chiếu các ô với bản gốc. Sơ đồ và biểu đồ giữ ảnh để phóng to.
- Part 6–7 nhóm các câu liền nhau cùng bộ và cùng `passage`. Khi chuyển sang tài liệu khác, nhóm mới bắt đầu. Part 1, 2, 5 và các bài nhập văn bản hiển thị từng câu. Phòng thi vẫn lưu một lựa chọn cho mỗi vị trí trên phiếu.
- Bài đọc có thể khai báo `passage.documents[]`. Mỗi tài liệu có `title`, `original.src` tuỳ chọn và `blocks[]` gồm đoạn văn `{type: 'paragraph', text}` hoặc bảng `{type: 'table', caption, columns, rows: [{cells: [...]}]}`. `graphicTable` dùng cùng cấu trúc bảng. Ảnh phải là URL của vùng đã cắt.
- Với `passage.text` cũ, dòng riêng gồm ít nhất ba dấu `—` phân cách tài liệu. Chỉ dựng bảng từ ít nhất hai dòng liên tiếp ngăn ô bằng ` | ` có cùng số ô và không có ô rỗng. Các dòng không chắc chắn giữ nguyên văn bản.

## 2. Tiến độ (riêng từng người, khoá theo item)

```
progress/{uid}/vocabulary/{wordId}  { status?, statusAt?, star?, starAt?, updatedAt, syncedAt }
progress/{uid}/words/{wordId}       { word, pos, ipa, meaningVi, example, voice, context, createdAt, deleted, updatedAt, syncedAt }
progress/{uid}/answers/{questionId} { picked, correct, tries, updatedAt, syncedAt }
progress/{uid}/dictation/{id}       { lines, updatedAt, syncedAt }
progress/{uid}/exams/{attemptId}    { startedAt, attempt, updatedAt, syncedAt }
```

- `words` chỉ giữ NỘI DUNG từ người học tự lưu (id `my-<từ>`, `context` là câu lúc tra, xoá ghi `deleted: true`). Đã biết / gắn sao của từ đó vẫn nằm ở `vocabulary/{wordId}` như mọi từ. Không tính vào điểm xếp hạng. Tra qua `app/api/words/lookup` (cần đăng nhập và `GEMINI_API_KEY`).
- **Không có trường `day`**: chuyển một item sang buổi khác không mất tiến độ của ai.
- `updatedAt` = giờ máy (để quyết ai thắng khi gộp). `syncedAt` = giờ server (để máy khác chỉ kéo phần mới: `where syncedAt > cursor`).
- Không xoá: bỏ sao ghi `star:false`, học lại ghi `status:null` (bia mộ) để bản cũ không sống lại.
- Quy tắc: chỉ chính chủ **và đã đăng nhập Google** (token có email). Khách lưu tiến độ trong `localStorage` và vẫn đọc nội dung công khai.

### Luật gộp (features/progress/merge.js)
Theo **từng mục**: mục nào có mốc `at` mới hơn thắng; hoà thì so JSON (đối xứng, đảo chiều ra kết quả y hệt). Riêng `listen.correct` dính (đã đúng thì giữ), `tries` lấy max.

### Đồng bộ (features/progress/engine.js + ProgressProvider.js)
1. `localStorage` là nguồn để vẽ UI — ghi ngay, chạy cả khi offline.
2. Đăng nhập: kéo doc mới hơn con trỏ (lần đầu: kéo hết), gộp, đẩy những mục máy này mới hơn/cloud chưa có.
3. Khi đã đăng nhập, app gom các mục thay đổi trong 1,2 giây rồi ghi theo lô tối đa 400 tài liệu. Ghi lỗi thì giữ các mục chờ đồng bộ.
4. Khi ẩn tab hoặc có mạng trở lại, app thử ghi phần còn chờ. Khi quay lại tab sau hơn 5 phút kể từ lần đồng bộ gần nhất, app kéo lại dữ liệu.
5. Nếu bước đọc thất bại, lượt đồng bộ đó dừng trước bước ghi. Khi đăng nhập bằng UID khác với chủ kho cục bộ, app xoá kho cũ. Tiến độ khách chưa có chủ được gộp vào tài khoản.

**Thứ tự deploy:** thêm collection mới thì deploy `firestore.rules` TRƯỚC code. Ngược lại, lượt kéo tiến độ bị từ chối và cả đồng bộ dừng.

## 3. Kiểm tra

- `npm run test:content-library` kiểm tra ID, tham chiếu và item mồ côi.
- `npm run test:progress-shape` kiểm tra chuyển đổi giữa dữ liệu cục bộ và Firestore.
- `npm run test:merge` và `node scripts/test-progress-engine.mjs` kiểm tra gộp và đồng bộ.

## 4. Quy trình vận hành

| Việc | Lệnh |
|---|---|
| Chuyển thư mục buổi đã soạn vào thư viện | `npm run migrate-content -- <slug>` rồi thêm slug vào `content/days.json` |
| Dựng lại bản xem `content/<slug>/*.json` | `node scripts/build-content.mjs` |
| Đẩy media mới và thay URL trong nguồn | `npm run push-assets` |
| Dựng và kiểm tra các buổi | `npm run validate` |
| Đẩy nội dung (item + manifest + bundle + chỉ mục) | `npm run push-content` |
| Sao lưu Firestore + `content/` | `node scripts/backup-firestore.mjs` |
| Chuyển tiến độ cũ sang dạng mới | `node scripts/migrate-progress.mjs [--dry] [--delete-old]` |

Xem [README](../README.md) để cấu hình môi trường và triển khai web, [quy trình xuất bản](publishing.md) để đẩy bài học và đề thi. Quyền truy cập nằm trong [firestore.rules](../firestore.rules).

## 5. Khi nhiều người dùng hơn
- Bundle + cache của trình duyệt giữ chi phí đọc theo số lượt mở buổi, không theo số item.
- Có thể bật persistent cache của Firestore để giảm đọc lặp (chưa bật).
- Bảng xếp hạng tính điểm ở client; muốn chống gian cần Cloud Function (chưa làm).
- Bundle gần trần 1 MiB của doc nếu một buổi phình to → tách audio/văn bản dài sang bundle thứ hai.
