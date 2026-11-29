# Lingora — Báo cáo Nhật ký Lỗi & Vấn đề Phát hiện (Bugs & Issues Report)

> **Cập nhật 2026-11-29 — tài liệu này là ảnh chụp kiểm toán tháng 11/2026, không còn khớp hoàn toàn với mã nguồn.**
> - Trang `/review` của **Learner** (ôn từ vựng ngắt quãng, nút `#startReviewBtn`, CTA Home `#reviewNavBtn`) đã bị gỡ; hiện chỉ còn `redirect('/home')`. Ôn từ vựng chạy qua `POST /api/learner/review/start|respond`; ôn viết nằm ở `/write`. `/review` và `/review/[submissionId]` của **Admin** (hàng đợi duyệt bài) vẫn còn và không đổi.
> - Placement và level-up/level-skip của Learner **đã được triển khai** (`/learn/[contextId]/placement`, `/learn/[contextId]/level-skip`), không còn là NOT_IMPLEMENTED.
> - Các route Learner mới chưa có trong bản kiểm toán: `/write`, `/quests`, `/profile`, `/auth/verify`, `/learn/[contextId]/sections`.
> - Mục nào nhắc tới `/review` của Learner dưới đây là lịch sử, chưa được kiểm toán lại.


Tài liệu tổng hợp danh sách 10 lỗi kỹ thuật, hạn chế giao diện và khiếm khuyết trải nghiệm người dùng phát hiện được trong quá trình chạy kiểm toán tự động toàn diện bằng trình duyệt Playwright và cơ sở dữ liệu PostgreSQL thực tế.

> [!IMPORTANT]
> **Quy tắc kiểm toán:** Task này tuân thủ nghiêm ngặt nguyên tắc **AUDIT + SCREENSHOT + DOCUMENTATION**. Tuyệt đối không tự ý sửa đổi code, không refactor, không sửa schema hay chỉnh sửa CSS trong đợt bàn giao này. Mọi phát hiện dưới đây được ghi nhận trung thực để đội ngũ phát triển lập kế hoạch xử lý ở các chu kỳ tiếp theo.

---

## Danh mục 10 Vấn đề Phát hiện (BUG-001 đến BUG-010)

### BUG-001: Bảng dữ liệu Quản trị bị tràn ngang trên màn hình di động (Mobile Horizontal Scroll Overflow)
- **Mức độ (Severity)**: Cao (High)
- **Vai trò (Role)**: Admin
- **Đường dẫn (Route)**: `/audit-events`, `/review`, `/teachers`
- **Ảnh minh chứng**: `docs/ui-audit/screenshots/admin/382-audit-events-mobile.png`, `docs/ui-audit/screenshots/admin/363-review-detail-mobile.png`
- **Các bước tái hiện (Steps to Reproduce)**:
  1. Đăng nhập với tài khoản Quản trị viên (`ADMIN`).
  2. Mở trình duyệt giả lập thiết bị di động (Viewport: 390 x 844 px).
  3. Truy cập vào trang Nhật ký hệ thống `/audit-events` hoặc Hàng đợi duyệt `/review`.
  4. Quan sát cấu trúc bảng dữ liệu hiển thị.
- **Hành vi kỳ vọng (Expected Behavior)**: Bảng dữ liệu tự động chuyển đổi thành dạng danh sách thẻ (Card list view) để người dùng cuộn dọc tự nhiên, hoặc các cột phụ được ẩn bớt trên màn hình nhỏ.
- **Hành vi thực tế (Actual Behavior)**: Bảng giữ nguyên cấu trúc nhiều cột của màn hình desktop khiến thanh cuộn ngang xuất hiện, người dùng phải kéo vuốt ngang để xem các cột hành động và thời gian.
- **Khu vực nghi vấn (Suspected Area)**: Component table container tại `lingora-admin/src/app/audit-events/page.tsx` và `lingora-admin/src/app/review/page.tsx` thiếu CSS responsive media query (`hidden md:table-cell` hoặc view switch).

---

### BUG-002: Thiếu phím tắt điều khiển Flashcard SRS trên màn hình máy tính (Lack of Keyboard Shortcuts)
- **Mức độ (Severity)**: Trung bình (Medium)
- **Vai trò (Role)**: Learner
- **Đường dẫn (Route)**: `/review`
- **Ảnh minh chứng**: `docs/ui-audit/screenshots/learner/142-srs-review-revealed-desktop.png`
- **Các bước tái hiện (Steps to Reproduce)**:
  1. Đăng nhập tài khoản Học viên có thẻ từ vựng đến hạn ôn tập.
  2. Truy cập `/review` và bấm "Bắt đầu phiên ôn tập".
  3. Nhấn phím Cách (Spacebar) hoặc phím số `1`, `2`, `3`, `4` trên bàn phím máy tính.
- **Hành vi kỳ vọng (Expected Behavior)**: Phím Spacebar lật thẻ; các phím 1->4 tương ứng kích hoạt đánh giá `Again`, `Hard`, `Good`, `Easy` giúp thao tác nhanh.
- **Hành vi thực tế (Actual Behavior)**: Không có sự kiện bàn phím nào được xử lý. Người dùng bắt buộc phải rê chuột và nhấp vào từng nút bấm.
- **Khu vực nghi vấn (Suspected Area)**: Component `SrsReviewSession` tại `lingora-web/src/components/srs/` chưa đăng ký `useEffect` lắng nghe sự kiện `keydown` trên `window`.

---

### BUG-003: Ô chọn ngôn ngữ Onboarding bị khóa mờ không kèm giải thích khi học viên đã có bối cảnh học
- **Mức độ (Severity)**: Trung bình (Medium)
- **Vai trò (Role)**: Learner
- **Đường dẫn (Route)**: `/onboarding`
- **Ảnh minh chứng**: `docs/ui-audit/screenshots/learner/102-onboarding-step1-language-desktop.png`
- **Các bước tái hiện (Steps to Reproduce)**:
  1. Học viên đã tạo bối cảnh học Tiếng Anh quay trở lại trang `/onboarding` để đăng ký thêm một ngôn ngữ mới.
  2. Tại Bước 1 (Chọn ngôn ngữ), ô tùy chọn "Tiếng Anh" ở trạng thái disabled và không thể bấm chọn.
- **Hành vi kỳ vọng (Expected Behavior)**: Ô tùy chọn có nhãn hoặc tooltip giải thích rõ: "Bạn đã đang theo học ngôn ngữ này. Hãy chọn ngôn ngữ khác hoặc quay về trang chủ".
- **Hành vi thực tế (Actual Behavior)**: Ô radio card bị mờ (`opacity-50`, `pointer-events-none`) mà không có bất kỳ thông điệp nào giải thích cho học viên lý do bị khóa.
- **Khu vực nghi vấn (Suspected Area)**: Logic kiểm tra `existingContexts` tại `lingora-web/src/app/onboarding/page.tsx` chỉ vô hiệu hóa thẻ mà thiếu tooltip hướng dẫn.

---

### BUG-004: Thiếu tính năng nhận xét ghim theo từng khối nội dung bài học trong màn hình duyệt của Admin
- **Mức độ (Severity)**: Trung bình (Medium)
- **Vai trò (Role)**: Admin / Reviewer
- **Đường dẫn (Route)**: `/review/[submissionId]`
- **Ảnh minh chứng**: `docs/ui-audit/screenshots/admin/361-review-detail-content-desktop.png`, `admin/362-review-detail-approval-controls-desktop.png`
- **Các bước tái hiện (Steps to Reproduce)**:
  1. Admin mở chi tiết một bài nộp của giáo viên tại `/review/[submissionId]`.
  2. Phát hiện lỗi chính tả tại Khối hội thoại số 2 và muốn ghi chú phản hồi cho giáo viên.
- **Hành vi kỳ vọng (Expected Behavior)**: Có thể click vào khối hội thoại số 2 để thêm ghi chú nhận xét trực tiếp tại vị trí đó.
- **Hành vi thực tế (Actual Behavior)**: Admin chỉ có một khung textarea duy nhất ở cuối trang để gõ nhận xét tổng thể, gây khó khăn cho giáo viên khi phải đối chiếu lại vị trí sai sót.
- **Khu vực nghi vấn (Suspected Area)**: Schema DB và API `lesson_reviews` hiện tại chỉ lưu trường `comment: string` duy nhất thay vì mảng các `block_comments`.

---

### BUG-005: Trình soạn thảo Lesson Studio thiếu cơ chế Hoàn tác / Làm lại (Undo / Redo)
- **Mức độ (Severity)**: Cao (High)
- **Vai trò (Role)**: Teacher
- **Đường dẫn (Route)**: `/my-lessons/[lessonId]`
- **Ảnh minh chứng**: `docs/ui-audit/screenshots/teacher/221-lesson-editor-content-blocks-desktop.png`
- **Các bước tái hiện (Steps to Reproduce)**:
  1. Giáo viên mở Studio biên soạn bài học.
  2. Lỡ tay bấm xóa một khối đoạn văn lý thuyết hoặc sửa nhầm nội dung.
  3. Nhấn tổ hợp phím `Ctrl + Z` (hoặc `Cmd + Z`).
- **Hành vi kỳ vọng (Expected Behavior)**: Khối nội dung vừa bị xóa hoặc chỉnh sửa được hoàn tác trở lại trạng thái trước đó.
- **Hành vi thực tế (Actual Behavior)**: Thao tác xóa trực tiếp làm thay đổi state của mảng `blocks`, tổ hợp phím không có hiệu lực và nội dung bị mất vĩnh viễn trong phiên làm việc.
- **Khu vực nghi vấn (Suspected Area)**: State management của `LessonDraftEditor` tại `lingora-admin/src/components/lessons/` chưa tích hợp bộ đệm lịch sử thay đổi (History stack).

---

### BUG-006: Thẻ Nhiệm vụ ngày (Daily Quests) tại Trang chủ Học viên thiếu thanh phần trăm tiến độ
- **Mức độ (Severity)**: Thấp (Low)
- **Vai trò (Role)**: Learner
- **Đường dẫn (Route)**: `/home`
- **Ảnh minh chứng**: `docs/ui-audit/screenshots/learner/100-home-desktop.png`
- **Các bước tái hiện (Steps to Reproduce)**:
  1. Học viên đăng nhập vào `/home`.
  2. Nhìn vào khối "Nhiệm vụ hôm nay" bên cột phải.
- **Hành vi kỳ vọng (Expected Behavior)**: Mỗi nhiệm vụ có một thanh progress bar nhỏ thể hiện trực quan mức độ đạt được (vd: Hoàn thành 1/2 bài học - 50%).
- **Hành vi thực tế (Actual Behavior)**: Chỉ hiển thị text đơn giản kèm checkbox chưa kích thích mạnh mẽ động lực gamification của người học.
- **Khu vực nghi vấn (Suspected Area)**: Component `DailyQuestsCard` tại `lingora-web/src/components/dashboard/` chưa tích hợp thanh tiến độ `progress-bar`.

---

### BUG-007: Nút "Xem bài học mẫu" trên Landing Page không mở bài học tương tác thực sự
- **Mức độ (Severity)**: Thấp (Low)
- **Vai trò (Role)**: Guest
- **Đường dẫn (Route)**: `/`
- **Ảnh minh chứng**: `docs/ui-audit/screenshots/public/001-landing-desktop.png`
- **Các bước tái hiện (Steps to Reproduce)**:
  1. Truy cập trang chủ Lingora khi chưa đăng nhập.
  2. Click vào nút "Xem bài học mẫu" trên Hero banner.
- **Hành vi kỳ vọng (Expected Behavior)**: Mở ra một bài học mẫu tương tác thực thụ (chế độ Sandbox) để khách trải nghiệm thử chất lượng bài giảng mà không cần tạo tài khoản.
- **Hành vi thực tế (Actual Behavior)**: Trang chỉ thực hiện hiệu ứng cuộn trang xuống phần minh họa bài tập tĩnh bên dưới.
- **Khu vực nghi vấn (Suspected Area)**: Sự kiện onClick của `#heroDemoBtn` tại `lingora-web/src/app/page.tsx` chỉ gán liên kết neo `#features-demo`.

---

### BUG-008: Bảng Quản trị Khóa học và Đơn vị bài học thiếu thanh tìm kiếm nhanh (Quick Search Filter)
- **Mức độ (Severity)**: Trung bình (Medium)
- **Vai trò (Role)**: Admin
- **Đường dẫn (Route)**: `/courses`, `/courses/[courseId]`
- **Ảnh minh chứng**: `docs/ui-audit/screenshots/admin/330-courses-list-desktop.png`, `admin/331-courses-detail-units-desktop.png`
- **Các bước tái hiện (Steps to Reproduce)**:
  1. Quản trị viên truy cập vào danh mục khóa học `/courses`.
  2. Danh mục có nhiều khóa học và nhiều Unit bài học khác nhau.
- **Hành vi kỳ vọng (Expected Behavior)**: Có ô tìm kiếm nhập từ khóa để lọc ngay tức thì theo tên khóa học hoặc tên Unit.
- **Hành vi thực tế (Actual Behavior)**: Chỉ có dropdown lọc theo Ngôn ngữ và Khung năng lực, thiếu ô Search input từ khóa tự do.
- **Khu vực nghi vấn (Suspected Area)**: Giao diện lọc tại `lingora-admin/src/app/courses/page.tsx` chưa bổ sung input search client-side.

---

### BUG-009: Sự bất nhất về bo góc Card và mã màu Nút bấm giữa hai ứng dụng Web và Admin
- **Mức độ (Severity)**: Thấp (Low)
- **Vai trò (Role)**: Toàn hệ thống
- **Đường dẫn (Route)**: Xuyên suốt các trang
- **Ảnh minh chứng**: Đối chiếu giữa `learner/100-home-desktop.png` và `admin/300-admin-dashboard-desktop.png`
- **Các bước tái hiện (Steps to Reproduce)**:
  1. Mở song song ứng dụng học viên `lingora-web` và ứng dụng quản trị `lingora-admin`.
  2. So sánh bán kính bo góc của các thẻ Card và màu sắc nút CTA.
- **Hành vi kỳ vọng (Expected Behavior)**: Toàn bộ hệ sinh thái Lingora sử dụng chung một chuẩn Design Tokens (Border radius 12px, mã màu primary đồng bộ).
- **Hành vi thực tế (Actual Behavior)**: `lingora-web` sử dụng `rounded-xl` (12px) kèm màu tím xanh Indigo-600; `lingora-admin` sử dụng `rounded-lg` (8px) kèm màu xanh dương Blue-600.
- **Khu vực nghi vấn (Suspected Area)**: File cấu hình `tailwind.config.ts` của hai ứng dụng được cấu hình độc lập thay vì kế thừa chung từ một package chia sẻ (`packages/ui-tokens`).

---

### BUG-010: Đường dẫn làm bài kiểm tra đánh giá của học viên chưa được triển khai (Trả về 404)
- **Mức độ (Severity)**: Trung bình (Medium)
- **Vai trò (Role)**: Learner
- **Đường dẫn (Route)**: `/assessment`
- **Ảnh minh chứng**: `docs/ui-audit/screenshots/error/900-learner-404-desktop.png`
- **Các bước tái hiện (Steps to Reproduce)**:
  1. Quản trị viên đã lắp ghép và xuất bản phiên bản đề thi tại `/assessments`.
  2. Học viên truy cập vào URL `/assessment` hoặc bấm vào liên kết bài thi.
- **Hành vi kỳ vọng (Expected Behavior)**: Hiển thị giao diện phòng thi trực tuyến cho phép học viên bắt đầu làm bài kiểm tra tổng hợp.
- **Hành vi thực tế (Actual Behavior)**: Ứng dụng hiển thị màn hình 404 Not Found do route này chưa được xây dựng trên `lingora-web`.
- **Khu vực nghi vấn (Suspected Area)**: Phạm vi hợp đồng hiện tại chỉ yêu cầu xây dựng phân hệ Admin Assessment Blueprint & Assembly, giao diện thi của học viên chưa có file `page.tsx` trong `lingora-web/src/app/assessment`.
