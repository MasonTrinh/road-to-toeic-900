# UI kit

Đọc trước khi thêm hoặc sửa giao diện. Xem chạy thật ở `http://localhost:3000/kit` (chỉ có khi chạy local). Mỗi component một trang: xem thử, code, thuộc tính. Thêm component mới thì thêm một mục vào `features/kit/registry.js`.

## Luật

1. Cần gì thì tìm trong bảng dưới trước. Thiếu một biến thể thì thêm prop vào component đó, đừng chép ra bản riêng.
2. Màu, khoảng cách, bo góc lấy từ `styles/tokens.css` (`var(--brand)`, `var(--space-4)`…). Không viết mã màu trong JS.
3. Nút chữ dùng `Button`, không tự viết `className="btn …"`. Mỗi màn chỉ một `variant="primary"`.
4. Chọn một trong nhiều dùng `Select`, không dùng `<select>` thuần.
5. Màn có tải dữ liệu phải đủ: skeleton cao đúng bằng nội dung thật, màn trống nói bước tiếp theo, lỗi có nút thử lại.
6. Xoá thì cho hoàn tác (`.undo-bar`), không bật hộp xác nhận.
7. Chữ cho người học đi qua `t()` và có trong `features/language/messages.json`.
8. `shared/ui` chỉ trình bày: không tải dữ liệu, không biết về TOEIC.
9. Kiểm ở khổ 390px và 1280px.

## Cần gì → dùng gì

| Cần | Dùng | Thư mục |
| --- | --- | --- |
| Nút, link dạng nút | `Button`, `ButtonGroup` | `shared/ui/atoms` |
| Nút chỉ có icon, gắn sao | `IconButton`, `StarToggle`, `Icon` | `shared/ui/atoms` |
| Nhập liệu | `Input`, `Textarea`, `Select`, `Switch` | `shared/ui/atoms` |
| Trạng thái | `Badge`, `Progress`; `CountBadge` cho xong/tổng | `atoms`, `molecules` |
| Khung chứa, thông báo | `Card`, `Section`, `Callout`, `Notice` | `shared/ui/atoms` |
| Đang tải | `Skeleton`, `LoadingBlock`, `NavCardSkeleton` | `atoms`, `molecules` |
| Màn trống, hoàn tác, một dòng cài đặt | `.empty-state`, `.undo-bar`, `.setting-row` | `styles/` |
| Đầu trang, danh sách, số câu, phân trang | `PageHeader`, `NavCard`, `StepList`, `Pagination` | `shared/ui/molecules` |
| Âm thanh | `Speak` (một từ), `AudioPlayer` (bài nghe) | `shared/ui/molecules` |
| Lớp phủ | `Modal`, `Drawer` | `shared/ui/organisms` |
| Bố cục màn làm việc (đầu và chân đứng yên, hai cột lăn riêng) | `ScreenLayout`, `SplitPane` | `shared/ui/templates` |
| Trang trí, không dùng cho chức năng | `LearningArt`, `StudyArt`, `RoadArt`, `LottiePiece`, `EventGreeting`, `MidAutumnScene`, `WomenDayScene`, `HaGiangScene` | `shared/ui` |

`npm run test:ui-kit` chặn: component mới chưa vào kit, `<select>` thuần, mã màu trong JS, nút tự chế.
