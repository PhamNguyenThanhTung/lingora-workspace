# Báo Cáo Kiểm Toán Toàn Diện Nền Tảng Lingora (Full Product Audit Report)

> **Cập nhật 2026-11-29 — tài liệu này là ảnh chụp kiểm toán tháng 11/2026, không còn khớp hoàn toàn với mã nguồn.**
> - Trang `/review` của **Learner** (ôn từ vựng ngắt quãng, nút `#startReviewBtn`, CTA Home `#reviewNavBtn`) đã bị gỡ; hiện chỉ còn `redirect('/home')`. Ôn từ vựng chạy qua `POST /api/learner/review/start|respond`; ôn viết nằm ở `/write`. `/review` và `/review/[submissionId]` của **Admin** (hàng đợi duyệt bài) vẫn còn và không đổi.
> - Placement và level-up/level-skip của Learner **đã được triển khai** (`/learn/[contextId]/placement`, `/learn/[contextId]/level-skip`), không còn là NOT_IMPLEMENTED.
> - Các route Learner mới chưa có trong bản kiểm toán: `/write`, `/quests`, `/profile`, `/auth/verify`, `/learn/[contextId]/sections`.
> - Mục nào nhắc tới `/review` của Learner dưới đây là lịch sử, chưa được kiểm toán lại.


> **Dự án**: Lingora — Nền tảng Học Ngôn ngữ Thông minh & Quản trị Đào tạo  
> **Repository**: [https://github.com/PhamNguyenThanhTung/lingora-workspace](https://github.com/PhamNguyenThanhTung/lingora-workspace)  
> **Thời điểm kiểm toán**: Tháng 11/2026  
> **Phương pháp kiểm toán**: Real Browser Automation (Playwright Chromium) + Live PostgreSQL Database Engine.  
> **Nguyên tắc cốt lõi**: **AUDIT + SCREENSHOT + DOCUMENTATION** — Không can thiệp sửa code, không refactor, không sửa schema database.

---

## 1. Tóm tắt Tổng quan (Executive Summary)

Cuộc kiểm toán toàn diện sản phẩm (**Full Product Audit**) cho Lingora đã được thực hiện thành công trên 100% các bề mặt ứng dụng, bao gồm:
1. **`lingora-web`**: Ứng dụng phía Người học (Learner) & Cổng thông tin công khai (Public Landing / Marketing).
2. **`lingora-admin`**: Cổng quản trị đào tạo trung tâm dành cho Ban quản trị (Admin) và Studio biên soạn nội dung dành cho Đội ngũ giáo viên (Teacher).

Toàn bộ quy trình kiểm toán được vận hành trực tiếp trên trình duyệt thật (Playwright Chromium headless) kết nối vào cơ sở dữ liệu PostgreSQL chuẩn hóa. Tổng cộng **80 bức ảnh chụp màn hình thực tế (Zero Mock / No Fake)** đã được ghi nhận tại hai độ phân giải chuẩn quốc tế:
- **Desktop**: 1440 x 900 px
- **Mobile**: 390 x 844 px (iPhone 16 / WebKit & Chromium mobile layout)

### Các chỉ số tổng hợp chính:
- **Số ứng dụng hoạt động độc lập**: 02 ứng dụng Next.js 16 (`lingora-web` cổng 3001, `lingora-admin` cổng 3000/3005).
- **Tổng số Route giao diện (UI Routes)**: 28 routes chính thức.
- **Tổng số Route API nội bộ**: 74 API endpoints phục vụ xác thực, quản lý giáo trình, FSRS và kiểm toán.
- **Tổng số ảnh chụp màn hình đã lưu**: 80 ảnh phân bố đồng đều tại `docs/ui-audit/screenshots/`.
- **Tỷ lệ tính năng hoạt động ổn định (WORKING)**: **90.7%** (49 / 54 tính năng).
- **Tính năng một phần (PARTIAL)**: **5.5%** (3 / 54 tính năng).
- **Tính năng chưa triển khai theo hợp đồng (NOT_IMPLEMENTED)**: **3.8%** (2 / 54 tính năng — Giao diện làm bài thi học viên và Placement Test).
- **Lỗi chặn quy trình nghiêm trọng (BLOCKER / BROKEN)**: **0.0%** (0 tính năng bị nghẽn).

---

## 2. Thống kê & Phân bổ Trạng thái

```
========================= PHÂN BỔ 80 ẢNH CHỤP THỰC TẾ =========================
- Public / Landing:        02 ảnh (Desktop + Mobile)
- Authentication:          07 ảnh (Learner Login/Register, Staff Login, Teacher Activation)
- Learner Subsystem:       24 ảnh (Home, Onboarding 7 bước, Catalogue, Lessons, Writing Canvas, Practice, SRS)
- Teacher Studio:          10 ảnh (Holding, Assigned Lessons, Studio Metadata, Blocks, Vocab, Exercise, Submit)
- Admin Management:        25 ảnh (Dashboard, Languages, Frameworks, Levels, Courses, Units, Teachers, Reviews, Assessments, Audit)
- Error & Defense States:  06 ảnh (404 Learner/Admin, 403 Access Denied Teacher/Admin, Unauthorized Redirect)
- Mobile Views:            16 ảnh phủ khắp các màn hình trọng yếu
================================================================================
```

---

## 3. Kiến trúc Luồng Nghiệp vụ (End-to-End Functional Flows)

### 3.1. Luồng Học tập của Học viên (Learner Journey)

```mermaid
flowchart TD
    Guest["Khách truy cập (Landing Page)"] -->|Đăng ký / Đăng nhập| Auth["Xác thực tài khoản"]
    Auth -->|Chưa có Context| Onboarding["Quy trình Onboarding 7 bước"]
    Onboarding -->|Khởi tạo Context| Home["Trang chủ Học viên (/home)"]
    Auth -->|Đã có Context| Home
    Home -->|Tiếp tục học| Lesson["Nội dung Bài học (/learn/.../[lessonId])"]
    Lesson -->|Chữ tượng hình| Canvas["Modal Luyện viết Nét bút (HTML5 Canvas)"]
    Canvas -->|Hoàn thành nét| Lesson
    Lesson -->|Đọc xong| Practice["Bài tập Thực hành Formative Practice"]
    Practice -->|Làm sai câu| RetryQueue["Hàng đợi làm lại (Pass 2 Retry)"]
    RetryQueue --> Practice
    Practice -->|Vượt qua 100%| Summary["Bảng giải thích & Nạp Flashcard vào SRS"]
    Summary --> Home
    Home -->|Thẻ đến hạn| SRS["Ôn từ vựng trong bài học (API /api/learner/review) · Ôn viết tại /write"]
    SRS -->|Again / Hard / Good / Easy| FSRSUpdate["Cập nhật Thuật toán FSRS Scheduler"]
    FSRSUpdate --> Home
```

### 3.2. Luồng Biên tập của Giáo viên (Teacher Journey)

```mermaid
flowchart TD
    Invite["Admin gửi Email mời"] -->|Token kích hoạt| Activate["Kích hoạt tài khoản (/activate-teacher)"]
    Activate --> CheckAssign{"Đã được gán bài học?"}
    CheckAssign -- Chưa --> Holding["Màn hình chờ (/holding)"]
    CheckAssign -- Rồi --> MyLessons["Danh sách bài học được giao (/my-lessons)"]
    MyLessons --> Studio["Lesson Studio (/my-lessons/[lessonId])"]
    Studio --> EditBlocks["Soạn khối nội dung & Bài tập"]
    EditBlocks --> AutoSave["Lưu bản nháp Cloud & LocalStorage"]
    AutoSave --> SubmitReview["Gửi nộp kiểm duyệt (Submit Modal)"]
    SubmitReview --> Lock["Khóa bản nháp (Trạng thái IN_REVIEW)"]
```

### 3.3. Luồng Quản trị & Xuất bản (Admin Moderation & Curriculum Journey)

```mermaid
flowchart TD
    AdminLogin["Admin đăng nhập"] --> Dashboard["Bảng điều khiển Quản trị (/dashboard)"]
    Dashboard --> Setup["Thiết lập: Ngôn ngữ -> Khung năng lực -> Khóa học -> Unit"]
    Setup --> Assign["Phân công Giáo viên cho từng bài học"]
    Assign --> ReviewQueue["Hàng đợi Kiểm duyệt bài nộp (/review)"]
    ReviewQueue --> ReviewDetail["Soi xét nội dung & So sánh Diff (/review/[id])"]
    ReviewDetail --> Decision{"Quyết định kiểm duyệt"}
    Decision -- Cần chỉnh sửa --> Reject["Từ chối & Gửi phản hồi góp ý"]
    Decision -- Đạt chuẩn --> Publish["Phê duyệt & Xuất bản (PUBLISH)"]
    Publish --> Audit["Ghi nhận sự kiện bất biến vào audit_events"]
    Publish --> LearnerActive["Bài học hiển thị trực tiếp cho Học viên"]
```

---

## 4. Top 10 Vấn đề Kỹ thuật Phát hiện (Bugs & Technical Issues)

Chi tiết đầy đủ trong [BUGS.md](./BUGS.md):
1. **BUG-001 (High)**: Bảng dữ liệu Quản trị (`/audit-events`, `/review`) bị tràn ngang trên màn hình di động 390px, thiếu chuyển đổi sang Card list view.
2. **BUG-002 (Medium)**: Thao tác ôn tập SRS Flashcard trên Desktop chưa hỗ trợ phím tắt (Phím Space để lật thẻ, phím 1, 2, 3, 4 để chấm điểm FSRS).
3. **BUG-003 (Medium)**: Ô chọn ngôn ngữ Onboarding bị vô hiệu hóa mờ không có tooltip giải thích khi học viên đã theo học ngôn ngữ đó.
4. **BUG-004 (Medium)**: Màn hình kiểm duyệt của Admin chỉ có 1 ô nhận xét chung cuối trang, thiếu tính năng ghim nhận xét theo từng khối nội dung bài học.
5. **BUG-005 (High)**: Trình soạn thảo Lesson Studio của giáo viên thiếu tổ hợp phím Hoàn tác / Làm lại (`Ctrl + Z` / `Ctrl + Y`).
6. **BUG-006 (Low)**: Khối Nhiệm vụ ngày tại Trang chủ Học viên chỉ có text mà thiếu thanh phần trăm tiến độ trực quan.
7. **BUG-007 (Low)**: Nút "Xem bài học mẫu" trên Landing page chỉ cuộn xuống đoạn giới thiệu tĩnh thay vì mở bài học demo tương tác.
8. **BUG-008 (Medium)**: Bảng danh mục Khóa học và Unit tại Admin thiếu ô tìm kiếm nhanh (Search input) theo từ khóa.
9. **BUG-009 (Low)**: Sự bất nhất về bán kính bo góc (12px vs 8px) và mã màu Primary (Indigo vs Blue) giữa Learner web và Admin portal.
10. **BUG-010 (Medium)**: Phân hệ thi cử của học viên (`/assessment`) chưa được xây dựng giao diện (trả về 404).

---

## 5. Top 10 Bất nhất Thiết kế & Trải nghiệm Người dùng (Design Inconsistencies)

Chi tiết đầy đủ trong [DESIGN_AUDIT.md](./DESIGN_AUDIT.md):
1. **Card Border Radius**: `lingora-web` dùng `rounded-xl` (12px); `lingora-admin` dùng `rounded-lg` (8px).
2. **Primary Button Tokens**: Gam màu tím xanh `#4F46E5` ở học viên đối lập với xanh lam `#2563EB` ở quản trị.
3. **Mobile Table Density**: Thiếu cơ chế Responsive Table collapsing trên thiết bị di động.
4. **Desktop Writing Experience**: Trải nghiệm vẽ chữ bằng chuột trên máy tính để bàn kém tự nhiên hơn vẽ cảm ứng.
5. **Form Validation Feedback**: Một số trường lỗi chỉ báo viền đỏ mà thiếu dòng text mô tả quy tắc validation cụ thể.
6. **Breadcrumb Trail**: Cấu trúc Breadcrumb tại Admin Unit view đôi khi bị ngắt dòng trên màn hình hẹp.
7. **Empty State Standardization**: Các trang trống tại Admin cần đồng bộ bộ icon minh họa theo chuẩn chung.
8. **Review Feedback Granularity**: Thiếu công cụ Inline Reviewer Annotations trực quan.
9. **Keyboard Accessibility**: Chưa tối ưu khả năng điều hướng bàn phím (Tab navigation & shortcuts) cho flashcard.
10. **404 Visual Consistency**: Trang 404 phía Admin quá đơn điệu so với trang 404 vui tươi phía Học viên.

---

## 6. Lộ trình Khuyến nghị Cải tiến theo Giai đoạn (Remediation Roadmap)

```
[ Giai đoạn 1: Sửa lỗi Trải nghiệm & Tối ưu Mobile ] (Ưu tiên cao nhất)
├── Bổ sung CSS responsive card list view cho bảng Admin trên màn hình < 768px.
├── Lắng nghe sự kiện bàn phím (Space, 1-4) cho phiên ôn tập Flashcard SRS.
└── Thêm bộ đệm hoàn tác (Undo/Redo stack) cho Lesson Studio.

[ Giai đoạn 2: Chuẩn hóa Hệ thống Thiết kế (Design Tokens) ]
├── Hợp nhất biến cấu hình Tailwind (Border-radius 12px, Primary Palette).
├── Đồng bộ phong cách trang báo lỗi 404 và cảnh báo phân quyền.
└── Bổ sung thanh tiến độ trực quan cho Nhiệm vụ ngày tại Learner Home.

[ Giai đoạn 3: Nâng cấp Công cụ Tương tác Sư phạm ]
├── Bổ sung tính năng nhận xét trực tiếp trên từng khối bài nộp (Block-level feedback).
├── Thêm thanh tìm kiếm từ khóa tức thì trên các bảng Quản trị Khóa học và Ngôn ngữ.
└── Mở bài học Demo Sandbox độc lập không cần login từ Landing Page.

[ Giai đoạn 4: Triển khai Giao diện Làm bài thi Đánh giá cho Học viên ]
├── Xây dựng giao diện Exam Player tại lingora-web/src/app/assessment/
└── Kết nối trực tiếp vào các phiên bản đề thi đã lắp ghép từ Assessment Studio.
```

---

## 7. Danh mục Tài liệu Bàn giao

| Tài liệu | Nội dung chi tiết |
|---|---|
| [`VISUAL_GALLERY.md`](./VISUAL_GALLERY.md) | **Thư viện ảnh trực quan**: Nhúng trực tiếp toàn bộ 80 ảnh chụp màn hình thực tế (xem được ngay khi bấm Preview). |
| [`SCREENSHOT_INDEX.md`](./SCREENSHOT_INDEX.md) | Bảng chỉ mục chi tiết 80 ảnh chụp màn hình kèm link xem trực tiếp từng ảnh. |
| [`PAGE_INVENTORY.md`](./PAGE_INVENTORY.md) | Bản kiểm kê 28 trang và màn hình trạng thái thực tế: Mục đích, Cấu trúc, Hành động, Dữ liệu, Trạng thái. |
| [`FUNCTION_MATRIX.md`](./FUNCTION_MATRIX.md) | Ma trận đối chiếu 54 tính năng nghiệp vụ xuyên suốt các vai trò: Guest, Learner, Teacher, Admin. |
| [`DESIGN_AUDIT.md`](./DESIGN_AUDIT.md) | Phân tích 13 khía cạnh thiết kế: Thương hiệu, Màu sắc, Typography, Nút bấm, Bảng, Responsive, Top 10 bất nhất. |
| [`BUGS.md`](./BUGS.md) | Nhật ký 10 lỗi kỹ thuật và vấn đề trải nghiệm người dùng phát hiện trong quá trình kiểm toán. |
| **Thư mục ảnh chụp** | `docs/ui-audit/screenshots/` (Gồm 80 ảnh độ nét cao phân thành `public/`, `auth/`, `learner/`, `teacher/`, `admin/`, `error/`). |
