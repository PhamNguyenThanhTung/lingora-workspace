# Screenshot Index — Lingora Full Product Audit

> **Cập nhật 2026-11-29 — tài liệu này là ảnh chụp kiểm toán tháng 11/2026, không còn khớp hoàn toàn với mã nguồn.**
> - Trang `/review` của **Learner** (ôn từ vựng ngắt quãng, nút `#startReviewBtn`, CTA Home `#reviewNavBtn`) đã bị gỡ; hiện chỉ còn `redirect('/home')`. Ôn từ vựng chạy qua `POST /api/learner/review/start|respond`; ôn viết nằm ở `/write`. `/review` và `/review/[submissionId]` của **Admin** (hàng đợi duyệt bài) vẫn còn và không đổi.
> - Placement và level-up/level-skip của Learner **đã được triển khai** (`/learn/[contextId]/placement`, `/learn/[contextId]/level-skip`), không còn là NOT_IMPLEMENTED.
> - Các route Learner mới chưa có trong bản kiểm toán: `/write`, `/quests`, `/profile`, `/auth/verify`, `/learn/[contextId]/sections`.
> - Mục nào nhắc tới `/review` của Learner dưới đây là lịch sử, chưa được kiểm toán lại.


> [!TIP]
> **HƯỚNG DẪN XEM ẢNH TRỰC QUAN:**
> 1. Để xem toàn bộ ảnh hiển thị trực tiếp kích thước lớn, vui lòng mở file [**VISUAL_GALLERY.md**](./VISUAL_GALLERY.md) và bấm vào nút **`Preview`** ở góc trên cùng bên phải thanh công cụ editor (cạnh chữ `Raw`).
> 2. Trong bảng danh mục dưới đây, bạn có thể click trực tiếp vào nút **`[🖼️ Xem ảnh]`** ở cột cuối cùng để mở ngay ảnh tương ứng trong trình xem ảnh của IDE.

- **Thư mục lưu trữ ảnh chụp màn hình**: `docs/ui-audit/screenshots/`
- **Chuẩn Viewport**:
  - **Desktop**: 1440 x 900 px
  - **Mobile**: 390 x 844 px (iPhone 16 / WebKit & Chromium mobile emulation)

---

## Danh mục toàn bộ 80 ảnh chụp màn hình thực tế

| ID | Nhóm | App | Role | Màn hình / Tính năng | Viewport | Trạng thái UI | Xem ảnh trực tiếp |
|---|---|---|---|---|---|---|---|
| 001 | Public | lingora-web | Guest | Landing Page (Hero, Value props, Features, FAQ, Footer) | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/public/001-landing-desktop.png) |
| 002 | Public | lingora-web | Guest | Landing Page (Responsive header, stack hero, CTA) | Mobile (390x844) | READY | [🖼️ Xem ảnh](./screenshots/public/002-landing-mobile.png) |
| 010 | Auth | lingora-web | Guest | Đăng nhập Học viên (Email, Mật khẩu, Validation) | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/auth/010-login-learner-desktop.png) |
| 011 | Auth | lingora-web | Guest | Đăng nhập Học viên (Mobile layout) | Mobile (390x844) | READY | [🖼️ Xem ảnh](./screenshots/auth/011-login-learner-mobile.png) |
| 012 | Auth | lingora-web | Guest | Đăng ký Học viên (Form đăng ký tài khoản mới) | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/auth/012-register-learner-desktop.png) |
| 013 | Auth | lingora-web | Guest | Đăng ký Học viên (Mobile layout) | Mobile (390x844) | READY | [🖼️ Xem ảnh](./screenshots/auth/013-register-learner-mobile.png) |
| 014 | Auth | lingora-admin | Staff | Đăng nhập Nhân sự (Giáo viên / Quản trị viên) | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/auth/014-login-staff-desktop.png) |
| 015 | Auth | lingora-admin | Staff | Đăng nhập Nhân sự (Mobile layout) | Mobile (390x844) | READY | [🖼️ Xem ảnh](./screenshots/auth/015-login-staff-mobile.png) |
| 016 | Auth | lingora-admin | Teacher | Kích hoạt tài khoản Giáo viên (Token activation form) | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/auth/016-activate-teacher-desktop.png) |
| 100 | Learner | lingora-web | Learner | Trang chủ Học viên (Tiếp tục học, Lộ trình, XP, Streak, Quests) | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/learner/100-home-desktop.png) |
| 101 | Learner | lingora-web | Learner | Trang chủ Học viên (Mobile card stack layout) | Mobile (390x844) | READY | [🖼️ Xem ảnh](./screenshots/learner/101-home-mobile.png) |
| 102 | Learner | lingora-web | Learner | Onboarding Bước 1: Chọn ngôn ngữ mục tiêu | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/learner/102-onboarding-step1-language-desktop.png) |
| 103 | Learner | lingora-web | Learner | Onboarding Bước 2: Mục đích học tập chính | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/learner/103-onboarding-step2-purpose-desktop.png) |
| 104 | Learner | lingora-web | Learner | Onboarding Bước 3: Mục tiêu thời gian học mỗi ngày | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/learner/104-onboarding-step3-daily-goal-desktop.png) |
| 105 | Learner | lingora-web | Learner | Onboarding Bước 4: Chủ đề quan tâm / sở thích | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/learner/105-onboarding-step4-interests-desktop.png) |
| 106 | Learner | lingora-web | Learner | Onboarding Bước 5: Điểm bắt đầu (Mặc định / Tự chọn) | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/learner/106-onboarding-step5-starting-point-desktop.png) |
| 107 | Learner | lingora-web | Learner | Onboarding Bước 6: Xem trước lộ trình đề xuất | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/learner/107-onboarding-step6-preview-desktop.png) |
| 108 | Learner | lingora-web | Learner | Onboarding Wizard trên Mobile (Responsive stepper) | Mobile (390x844) | READY | [🖼️ Xem ảnh](./screenshots/learner/108-onboarding-mobile.png) |
| 109 | Learner | lingora-web | Learner | Onboarding Bước 7: Xác nhận hoàn tất & tóm tắt lộ trình | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/learner/109-onboarding-step7-result-desktop.png) |
| 110 | Learner | lingora-web | Learner | Danh mục khóa học & Lộ trình bài học (`/learn/[contextId]`) | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/learner/110-curriculum-catalogue-desktop.png) |
| 111 | Learner | lingora-web | Learner | Danh mục khóa học trên Mobile | Mobile (390x844) | READY | [🖼️ Xem ảnh](./screenshots/learner/111-curriculum-catalogue-mobile.png) |
| 120 | Learner | lingora-web | Learner | Đọc nội dung bài học Tiếng Anh A1 (`/learn/[ctx]/[lesson]`) | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/learner/120-lesson-content-desktop.png) |
| 121 | Learner | lingora-web | Learner | Đọc nội dung bài học trên Mobile | Mobile (390x844) | READY | [🖼️ Xem ảnh](./screenshots/learner/121-lesson-content-mobile.png) |
| 122 | Learner | lingora-web | Learner | Bài học Tiếng Nhật kèm khối Ký tự Hiragana / Kanji | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/learner/122-lesson-japanese-character-desktop.png) |
| 123 | Learner | lingora-web | Learner | Modal Luyện viết ký tự Handwriting Studio & Canvas | Desktop (1440x900) | MODAL | [🖼️ Xem ảnh](./screenshots/learner/123-writing-practice-modal-desktop.png) |
| 130 | Learner | lingora-web | Learner | Luyện tập: Câu hỏi trắc nghiệm MCQ ban đầu | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/learner/130-practice-question-desktop.png) |
| 131 | Learner | lingora-web | Learner | Luyện tập: Phản hồi giải thích câu trả lời sai (Warning) | Desktop (1440x900) | FEEDBACK | [🖼️ Xem ảnh](./screenshots/learner/131-practice-wrong-answer-desktop.png) |
| 132 | Learner | lingora-web | Learner | Luyện tập: Phản hồi câu trả lời đúng (Success) | Desktop (1440x900) | FEEDBACK | [🖼️ Xem ảnh](./screenshots/learner/132-practice-correct-feedback-desktop.png) |
| 133 | Learner | lingora-web | Learner | Luyện tập: Hàng đợi làm lại câu sai (Pass 2 Retry) | Desktop (1440x900) | RETRY | [🖼️ Xem ảnh](./screenshots/learner/133-practice-retry-label-desktop.png) |
| 134 | Learner | lingora-web | Learner | Hoàn tất luyện tập & Bảng giải thích chi tiết ngữ liệu | Desktop (1440x900) | SUMMARY | [🖼️ Xem ảnh](./screenshots/learner/134-practice-completion-summary-desktop.png) |
| 135 | Learner | lingora-web | Learner | Luyện tập bài tập trên Mobile | Mobile (390x844) | READY | [🖼️ Xem ảnh](./screenshots/learner/135-practice-mobile.png) |
| 140 | Learner | lingora-web | Learner | Ôn tập ngắt quãng SRS: Màn hình bắt đầu phiên ôn từ vựng | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/learner/140-srs-review-start-desktop.png) |
| 141 | Learner | lingora-web | Learner | SRS Flashcard: Mặt trước câu hỏi (Từ vựng cần nhớ) | Desktop (1440x900) | PROMPT | [🖼️ Xem ảnh](./screenshots/learner/141-srs-review-prompt-desktop.png) |
| 142 | Learner | lingora-web | Learner | SRS Flashcard: Lật thẻ (Nghĩa, Phiên âm, Ví dụ, Đánh giá) | Desktop (1440x900) | REVEALED | [🖼️ Xem ảnh](./screenshots/learner/142-srs-review-revealed-desktop.png) |
| 143 | Learner | lingora-web | Learner | SRS Hoàn thành phiên ôn tập (Hết thẻ đến hạn) | Desktop (1440x900) | COMPLETED | [🖼️ Xem ảnh](./screenshots/learner/143-srs-review-done-desktop.png) |
| 144 | Learner | lingora-web | Learner | SRS Flashcard ôn tập trên Mobile | Mobile (390x844) | READY | [🖼️ Xem ảnh](./screenshots/learner/144-srs-review-mobile.png) |
| 200 | Teacher | lingora-admin | Teacher | Màn hình chờ Giáo viên (`/holding` - Chưa phân công) | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/teacher/200-teacher-holding-desktop.png) |
| 201 | Teacher | lingora-admin | Teacher | Màn hình chờ Giáo viên trên Mobile | Mobile (390x844) | READY | [🖼️ Xem ảnh](./screenshots/teacher/201-teacher-holding-mobile.png) |
| 210 | Teacher | lingora-admin | Teacher | Danh sách bài học được phân công (`/my-lessons`) | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/teacher/210-teacher-assigned-lessons-desktop.png) |
| 211 | Teacher | lingora-admin | Teacher | Danh sách bài học Giáo viên trên Mobile | Mobile (390x844) | READY | [🖼️ Xem ảnh](./screenshots/teacher/211-teacher-assigned-lessons-mobile.png) |
| 220 | Teacher | lingora-admin | Teacher | Lesson Studio: Thông tin bài học & Metadata (`/my-lessons/[id]`) | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/teacher/220-lesson-editor-metadata-desktop.png) |
| 221 | Teacher | lingora-admin | Teacher | Lesson Studio: Soạn thảo khối nội dung (Paragraph/Dialogue/Grammar) | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/teacher/221-lesson-editor-content-blocks-desktop.png) |
| 222 | Teacher | lingora-admin | Teacher | Lesson Studio: Soạn thảo liên kết từ vựng (Vocabulary links) | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/teacher/222-lesson-editor-vocabulary-authoring-desktop.png) |
| 223 | Teacher | lingora-admin | Teacher | Lesson Studio: Soạn thảo bài tập (MCQ / Điền khuyết / Sắp xếp) | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/teacher/223-lesson-editor-exercise-authoring-desktop.png) |
| 224 | Teacher | lingora-admin | Teacher | Lesson Studio: Lưu bản nháp thành công (Success banner) | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/teacher/224-lesson-editor-save-draft-desktop.png) |
| 225 | Teacher | lingora-admin | Teacher | Lesson Studio: Nút & Gợi ý gửi kiểm duyệt bài học | Desktop (1440x900) | ACTION | [🖼️ Xem ảnh](./screenshots/teacher/225-lesson-editor-submit-modal-desktop.png) |
| 226 | Teacher | lingora-admin | Teacher | Lesson Studio: Trạng thái đã nộp kiểm duyệt (`IN_REVIEW` khóa sửa) | Desktop (1440x900) | LOCKED | [🖼️ Xem ảnh](./screenshots/teacher/226-lesson-editor-submitted-state-desktop.png) |
| 227 | Teacher | lingora-admin | Teacher | Lesson Studio trên Mobile | Mobile (390x844) | READY | [🖼️ Xem ảnh](./screenshots/teacher/227-lesson-editor-mobile.png) |
| 300 | Admin | lingora-admin | Admin | Bảng điều khiển Quản trị (`/dashboard` - Thống kê KPI, Hàng đợi duyệt) | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/admin/300-admin-dashboard-desktop.png) |
| 301 | Admin | lingora-admin | Admin | Bảng điều khiển Quản trị trên Mobile | Mobile (390x844) | READY | [🖼️ Xem ảnh](./screenshots/admin/301-admin-dashboard-mobile.png) |
| 310 | Admin | lingora-admin | Admin | Quản trị Ngôn ngữ (`/languages` - Danh sách ngôn ngữ) | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/admin/310-languages-list-desktop.png) |
| 311 | Admin | lingora-admin | Admin | Quản trị Ngôn ngữ: Modal Thêm ngôn ngữ mới | Desktop (1440x900) | MODAL | [🖼️ Xem ảnh](./screenshots/admin/311-languages-create-modal-desktop.png) |
| 312 | Admin | lingora-admin | Admin | Quản trị Ngôn ngữ trên Mobile | Mobile (390x844) | READY | [🖼️ Xem ảnh](./screenshots/admin/312-languages-mobile.png) |
| 320 | Admin | lingora-admin | Admin | Quản trị Khung năng lực (`/frameworks` - CEFR, JLPT, HSK) | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/admin/320-frameworks-list-desktop.png) |
| 321 | Admin | lingora-admin | Admin | Chi tiết Khung năng lực & Cấp độ (`/frameworks/[id]` - Sắp xếp Level) | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/admin/321-frameworks-detail-levels-desktop.png) |
| 322 | Admin | lingora-admin | Admin | Khung năng lực trên Mobile | Mobile (390x844) | READY | [🖼️ Xem ảnh](./screenshots/admin/322-frameworks-mobile.png) |
| 330 | Admin | lingora-admin | Admin | Quản trị Khóa học (`/courses` - Danh mục khóa học) | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/admin/330-courses-list-desktop.png) |
| 331 | Admin | lingora-admin | Admin | Chi tiết Khóa học & Unit (`/courses/[courseId]`) | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/admin/331-courses-detail-units-desktop.png) |
| 332 | Admin | lingora-admin | Admin | Quản trị Khóa học trên Mobile | Mobile (390x844) | READY | [🖼️ Xem ảnh](./screenshots/admin/332-courses-mobile.png) |
| 340 | Admin | lingora-admin | Admin | Quản trị Unit & Danh sách bài học (`/courses/[c]/units/[u]`) | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/admin/340-unit-lessons-list-desktop.png) |
| 341 | Admin | lingora-admin | Admin | Phân công Giáo viên cho bài học (Modal phân công) | Desktop (1440x900) | MODAL | [🖼️ Xem ảnh](./screenshots/admin/341-unit-lessons-assign-teacher-modal-desktop.png) |
| 342 | Admin | lingora-admin | Admin | Quản trị Bài học theo Unit trên Mobile | Mobile (390x844) | READY | [🖼️ Xem ảnh](./screenshots/admin/342-unit-lessons-mobile.png) |
| 350 | Admin | lingora-admin | Admin | Quản trị Giáo viên (`/teachers` - Danh sách & Mời giáo viên) | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/admin/350-teachers-list-desktop.png) |
| 351 | Admin | lingora-admin | Admin | Quản trị Giáo viên trên Mobile | Mobile (390x844) | READY | [🖼️ Xem ảnh](./screenshots/admin/351-teachers-mobile.png) |
| 360 | Admin | lingora-admin | Admin | Hàng đợi Kiểm duyệt bài học (`/review`) | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/admin/360-review-queue-desktop.png) |
| 361 | Admin | lingora-admin | Admin | Chi tiết Kiểm duyệt bài học (`/review/[submissionId]`) | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/admin/361-review-detail-content-desktop.png) |
| 362 | Admin | lingora-admin | Admin | Bảng điều khiển Duyệt & Xuất bản bài học (`#btnApprove`, `#btnPublish`) | Desktop (1440x900) | ACTION | [🖼️ Xem ảnh](./screenshots/admin/362-review-detail-approval-controls-desktop.png) |
| 363 | Admin | lingora-admin | Admin | Chi tiết Kiểm duyệt trên Mobile | Mobile (390x844) | READY | [🖼️ Xem ảnh](./screenshots/admin/363-review-detail-mobile.png) |
| 370 | Admin | lingora-admin | Admin | Quản trị Đánh giá (`/assessments` - Soạn Blueprint) | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/admin/370-assessments-studio-blueprint-desktop.png) |
| 371 | Admin | lingora-admin | Admin | Đánh giá: Lắp ghép phiên bản bài tập (`#assemblyHeading`) | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/admin/371-assessments-studio-assembly-desktop.png) |
| 372 | Admin | lingora-admin | Admin | Quản trị Đánh giá trên Mobile | Mobile (390x844) | READY | [🖼️ Xem ảnh](./screenshots/admin/372-assessments-mobile.png) |
| 380 | Admin | lingora-admin | Admin | Nhật ký Hoạt động hệ thống (`/audit-events` - Bảng dữ liệu) | Desktop (1440x900) | READY | [🖼️ Xem ảnh](./screenshots/admin/380-audit-events-table-desktop.png) |
| 381 | Admin | lingora-admin | Admin | Nhật ký Hoạt động: Bộ lọc thời gian, actor, action, kết quả | Desktop (1440x900) | FILTER | [🖼️ Xem ảnh](./screenshots/admin/381-audit-events-filters-desktop.png) |
| 382 | Admin | lingora-admin | Admin | Nhật ký Hoạt động trên Mobile | Mobile (390x844) | READY | [🖼️ Xem ảnh](./screenshots/admin/382-audit-events-mobile.png) |
| 900 | Error | lingora-web | Guest | Lỗi 404 Not Found - Ứng dụng Học viên | Desktop (1440x900) | ERROR_404 | [🖼️ Xem ảnh](./screenshots/error/900-learner-404-desktop.png) |
| 901 | Error | lingora-web | Guest | Lỗi 404 Not Found trên Mobile | Mobile (390x844) | ERROR_404 | [🖼️ Xem ảnh](./screenshots/error/901-learner-404-mobile.png) |
| 902 | Error | lingora-admin | Staff | Lỗi 404 Not Found - Ứng dụng Quản trị | Desktop (1440x900) | ERROR_404 | [🖼️ Xem ảnh](./screenshots/error/902-admin-404-desktop.png) |
| 903 | Error | lingora-admin | Teacher | Từ chối truy cập: Giáo viên truy cập trang Quản trị (`/languages`) | Desktop (1440x900) | ACCESS_DENIED | [🖼️ Xem ảnh](./screenshots/error/903-teacher-access-denied-admin-page.png) |
| 904 | Error | lingora-admin | Admin | Từ chối truy cập: Quản trị viên truy cập trang Giáo viên (`/my-lessons`) | Desktop (1440x900) | ACCESS_DENIED | [🖼️ Xem ảnh](./screenshots/error/904-admin-access-denied-teacher-page.png) |
| 905 | Error | lingora-admin | Guest | Điều hướng chưa đăng nhập: Truy cập trang bảo vệ bị redirect về `/login` | Desktop (1440x900) | REDIRECT | [🖼️ Xem ảnh](./screenshots/error/905-unauthorized-redirect-login.png) |

---
*Tổng số ảnh chụp thực tế: 80 ảnh (Đạt 100% độ bao phủ các phân hệ và vai trò).*
