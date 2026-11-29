# Lingora — Thư Viện Ảnh Chụp Màn Hình Trực Quan (Visual Gallery)

> **Cập nhật 2026-11-29 — tài liệu này là ảnh chụp kiểm toán tháng 11/2026, không còn khớp hoàn toàn với mã nguồn.**
> - Trang `/review` của **Learner** (ôn từ vựng ngắt quãng, nút `#startReviewBtn`, CTA Home `#reviewNavBtn`) đã bị gỡ; hiện chỉ còn `redirect('/home')`. Ôn từ vựng chạy qua `POST /api/learner/review/start|respond`; ôn viết nằm ở `/write`. `/review` và `/review/[submissionId]` của **Admin** (hàng đợi duyệt bài) vẫn còn và không đổi.
> - Placement và level-up/level-skip của Learner **đã được triển khai** (`/learn/[contextId]/placement`, `/learn/[contextId]/level-skip`), không còn là NOT_IMPLEMENTED.
> - Các route Learner mới chưa có trong bản kiểm toán: `/write`, `/quests`, `/profile`, `/auth/verify`, `/learn/[contextId]/sections`.
> - Mục nào nhắc tới `/review` của Learner dưới đây là lịch sử, chưa được kiểm toán lại.


> **Hướng dẫn xem**: Trong trình xem Markdown của IDE hoặc GitHub, bấm vào nút **`Preview`** ở góc trên cùng bên phải để xem toàn bộ 80 ảnh chụp màn hình thực tế được nhúng trực tiếp bên dưới.

---

## 1. Phân hệ Công khai (Public & Marketing)

### 001. Landing Page (Desktop — 1440 x 900)
- **Role**: Guest
- **URL**: `/`
- **Mô tả**: Hero banner, slogan giới thiệu, tính năng vi mô, tỷ lệ ghi nhớ SRS 95%, FAQ và chân trang.

![001 Landing Page Desktop](./screenshots/public/001-landing-desktop.png)

---

### 002. Landing Page (Mobile — 390 x 844)
- **Role**: Guest
- **URL**: `/`
- **Mô tả**: Giao diện responsive trên màn hình di động, menu điều hướng co gọn, hero stack dọc.

![002 Landing Page Mobile](./screenshots/public/002-landing-mobile.png)

---

## 2. Xác thực & Tài khoản (Authentication)

### 010. Đăng nhập Học viên (Desktop — 1440 x 900)
- **Role**: Guest
- **URL**: `/login`
- **Mô tả**: Cổng đăng nhập cho học viên bằng Email & Mật khẩu.

![010 Đăng nhập Học viên Desktop](./screenshots/auth/010-login-learner-desktop.png)

---

### 011. Đăng nhập Học viên (Mobile — 390 x 844)
- **Role**: Guest
- **URL**: `/login`

![011 Đăng nhập Học viên Mobile](./screenshots/auth/011-login-learner-mobile.png)

---

### 012. Đăng ký Học viên mới (Desktop — 1440 x 900)
- **Role**: Guest
- **URL**: `/register`
- **Mô tả**: Form tạo tài khoản học viên mới kèm validation mật khẩu an toàn.

![012 Đăng ký Học viên Desktop](./screenshots/auth/012-register-learner-desktop.png)

---

### 013. Đăng ký Học viên mới (Mobile — 390 x 844)
- **Role**: Guest
- **URL**: `/register`

![013 Đăng ký Học viên Mobile](./screenshots/auth/013-register-learner-mobile.png)

---

### 014. Đăng nhập Cổng Nhân sự Quản trị & Giáo viên (Desktop — 1440 x 900)
- **Role**: Staff (Teacher / Admin)
- **URL**: `lingora-admin/login`
- **Mô tả**: Cổng đăng nhập tách biệt an toàn dành riêng cho ban quản trị và giáo viên.

![014 Đăng nhập Nhân sự Desktop](./screenshots/auth/014-login-staff-desktop.png)

---

### 015. Đăng nhập Cổng Nhân sự (Mobile — 390 x 844)
- **Role**: Staff
- **URL**: `lingora-admin/login`

![015 Đăng nhập Nhân sự Mobile](./screenshots/auth/015-login-staff-mobile.png)

---

### 016. Kích hoạt Tài khoản Giáo viên (Desktop — 1440 x 900)
- **Role**: Teacher
- **URL**: `/activate-teacher`
- **Mô tả**: Màn hình nhập token bảo mật và thiết lập mật khẩu đầu tiên khi nhận email mời từ Admin.

![016 Kích hoạt Giáo viên](./screenshots/auth/016-activate-teacher-desktop.png)

---

## 3. Phân hệ Học viên: Quy trình Khảo sát Onboarding (7 Bước)

### 102. Onboarding Bước 1: Chọn Ngôn ngữ Mục tiêu
- **Role**: Learner
- **URL**: `/onboarding`
- **Mô tả**: Chọn thứ tiếng muốn học (Tiếng Anh, Tiếng Nhật, Tiếng Trung, v.v.).

![102 Onboarding Bước 1](./screenshots/learner/102-onboarding-step1-language-desktop.png)

---

### 103. Onboarding Bước 2: Mục đích Học tập Chính
- **Role**: Learner
- **URL**: `/onboarding`
- **Mô tả**: Lựa chọn mục đích: Giao tiếp, Du lịch, Công việc, Thi cử, Sở thích.

![103 Onboarding Bước 2](./screenshots/learner/103-onboarding-step2-purpose-desktop.png)

---

### 104. Onboarding Bước 3: Cam kết Thời gian Mỗi ngày
- **Role**: Learner
- **URL**: `/onboarding`
- **Mô tả**: Lựa chọn thời gian học hàng ngày (10, 15, 20 hoặc 30 phút/ngày).

![104 Onboarding Bước 3](./screenshots/learner/104-onboarding-step3-daily-goal-desktop.png)

---

### 105. Onboarding Bước 4: Chủ đề Quan tâm & Sở thích
- **Role**: Learner
- **URL**: `/onboarding`
- **Mô tả**: Chọn các chủ đề sở thích cá nhân để tối ưu bài học đề xuất.

![105 Onboarding Bước 4](./screenshots/learner/105-onboarding-step4-interests-desktop.png)

---

### 106. Onboarding Bước 5: Xác định Điểm Xuất phát
- **Role**: Learner
- **URL**: `/onboarding`
- **Mô tả**: Chọn bắt đầu từ con số 0 (Beginner A1) hoặc tự chọn cấp độ theo khung năng lực.

![106 Onboarding Bước 5](./screenshots/learner/106-onboarding-step5-starting-point-desktop.png)

---

### 107. Onboarding Bước 6: Xem trước Lộ trình Đề xuất
- **Role**: Learner
- **URL**: `/onboarding`
- **Mô tả**: Xem trước tổng quan khóa học, số lượng Unit và các bài học tiêu biểu.

![107 Onboarding Bước 6](./screenshots/learner/107-onboarding-step6-preview-desktop.png)

---

### 108. Onboarding Wizard trên Thiết bị Di động (Mobile — 390 x 844)
- **Role**: Learner
- **URL**: `/onboarding`

![108 Onboarding Mobile](./screenshots/learner/108-onboarding-mobile.png)

---

### 109. Onboarding Bước 7: Xác nhận Hoàn tất & Khởi tạo Lộ trình
- **Role**: Learner
- **URL**: `/onboarding`
- **Mô tả**: Tóm tắt thiết lập và nút CTA bắt đầu hành trình học tập.

![109 Onboarding Bước 7](./screenshots/learner/109-onboarding-step7-result-desktop.png)

---

## 4. Phân hệ Học viên: Bảng Điều Khiển & Lộ Trình Học

### 100. Trang chủ Học viên (Desktop — 1440 x 900)
- **Role**: Learner
- **URL**: `/home`
- **Mô tả**: Hero card "Tiếp tục học ngay", chuỗi ngày học Streak, điểm XP, thẻ từ vựng cần ôn SRS, và nhiệm vụ ngày.

![100 Trang chủ Học viên Desktop](./screenshots/learner/100-home-desktop.png)

---

### 101. Trang chủ Học viên (Mobile — 390 x 844)
- **Role**: Learner
- **URL**: `/home`
- **Mô tả**: Giao diện responsive trên di động dạng thẻ xếp chồng dọc tiện thao tác 1 tay.

![101 Trang chủ Học viên Mobile](./screenshots/learner/101-home-mobile.png)

---

### 110. Danh mục Khóa học & Lộ trình Bài học (Desktop — 1440 x 900)
- **Role**: Learner
- **URL**: `/learn/[contextId]`
- **Mô tả**: Cây phân cấp Units và danh sách bài học kèm trạng thái Đã học, Sẵn sàng và Đang khóa.

![110 Danh mục Khóa học](./screenshots/learner/110-curriculum-catalogue-desktop.png)

---

### 111. Danh mục Khóa học trên Di động (Mobile — 390 x 844)
- **Role**: Learner
- **URL**: `/learn/[contextId]`

![111 Danh mục Khóa học Mobile](./screenshots/learner/111-curriculum-catalogue-mobile.png)

---

## 5. Phân hệ Học viên: Trải nghiệm Bài Học & Luyện Viết Nét Bút

### 120. Đọc Nội dung Bài học Tiếng Anh A1 (Desktop — 1440 x 900)
- **Role**: Learner
- **URL**: `/learn/[contextId]/[lessonId]`
- **Mô tả**: Khối lý thuyết giải thích, khối hội thoại đối đáp 2 chiều, ghi chú ngữ pháp callout.

![120 Đọc Nội dung Bài học](./screenshots/learner/120-lesson-content-desktop.png)

---

### 121. Đọc Nội dung Bài học trên Di động (Mobile — 390 x 844)
- **Role**: Learner
- **URL**: `/learn/[contextId]/[lessonId]`

![121 Đọc Bài học Mobile](./screenshots/learner/121-lesson-content-mobile.png)

---

### 122. Bài học Tiếng Nhật kèm Khối Ký tự Nét bút (Desktop — 1440 x 900)
- **Role**: Learner
- **URL**: `/learn/[contextId]/[lessonId]`
- **Mô tả**: Khối hiển thị ký tự Kanji/Hiragana kèm nút kích hoạt "Luyện viết nét bút".

![122 Bài học Tiếng Nhật kèm Ký tự](./screenshots/learner/122-lesson-japanese-character-desktop.png)

---

### 123. Modal Luyện Viết Ký tự Handwriting Studio & Canvas HTML5
- **Role**: Learner
- **Mô tả**: Bảng vẽ cảm ứng HTML5 Canvas, minh họa thứ tự nét bút, kiểm tra và chấm điểm nét vẽ.

![123 Modal Luyện Viết Chữ](./screenshots/learner/123-writing-practice-modal-desktop.png)

---

## 6. Phân hệ Học viên: Luyện Tập Bài Tập & Sửa Sai (Practice Engine)

### 130. Bài tập Trắc nghiệm Lựa chọn Phương án (MCQ)
- **Role**: Learner
- **Mô tả**: Giao diện câu hỏi trắc nghiệm tương tác dạng button card.

![130 Câu hỏi Trắc nghiệm](./screenshots/learner/130-practice-question-desktop.png)

---

### 131. Phản hồi Giải thích Câu trả lời Sai (Formative Warning)
- **Role**: Learner
- **Mô tả**: Banner cảnh báo cam giải thích cặn kẽ tại sao sai và đưa câu hỏi vào hàng đợi làm lại.

![131 Phản hồi Câu trả lời Sai](./screenshots/learner/131-practice-wrong-answer-desktop.png)

---

### 132. Phản hồi Câu trả lời Đúng (Success Feedback)
- **Role**: Learner
- **Mô tả**: Banner xanh lá chúc mừng kèm lời khen ngợi.

![132 Phản hồi Câu Đúng](./screenshots/learner/132-practice-correct-feedback-desktop.png)

---

### 133. Hàng đợi Làm lại Câu sai (Pass 2 Retry Queue)
- **Role**: Learner
- **Mô tả**: Nhãn "Làm lại câu sai" bắt buộc người học làm lại các câu bị sai ở lượt đầu để khắc sâu kiến thức.

![133 Hàng đợi Làm lại Câu sai](./screenshots/learner/133-practice-retry-label-desktop.png)

---

### 134. Hoàn tất Luyện tập, Bảng Giải thích Chi tiết & Tự động Nạp SRS
- **Role**: Learner
- **Mô tả**: Tổng kết điểm số, bảng giải thích toàn bộ ngữ liệu và tự động ghi nhận thẻ từ vựng vào SRS.

![134 Hoàn tất Luyện tập](./screenshots/learner/134-practice-completion-summary-desktop.png)

---

### 135. Luyện tập Bài tập trên Di động (Mobile — 390 x 844)
- **Role**: Learner

![135 Luyện tập Mobile](./screenshots/learner/135-practice-mobile.png)

---

## 7. Phân hệ Học viên: Ôn Tập Ngắt Quãng SRS (Spaced Repetition Flashcard)

### 140. Màn hình Bắt đầu Phiên Ôn tập Từ vựng SRS (Desktop — 1440 x 900)
- **Role**: Learner
- **URL**: `/review`
- **Mô tả**: Đếm số lượng thẻ từ vựng đến hạn cần ôn trong ngày.

![140 Bắt đầu Phiên Ôn tập SRS](./screenshots/learner/140-srs-review-start-desktop.png)

---

### 141. Thẻ Flashcard SRS: Mặt trước Gợi mở (Prompt)
- **Role**: Learner
- **URL**: `/review`
- **Mô tả**: Từ vựng mục tiêu, loại từ, câu ví dụ che mờ và nút "Hiện đáp án".

![141 Mặt trước Flashcard SRS](./screenshots/learner/141-srs-review-prompt-desktop.png)

---

### 142. Thẻ Flashcard SRS: Lật Thẻ Đáp án & Bộ 4 Nút Đánh giá FSRS
- **Role**: Learner
- **URL**: `/review`
- **Mô tả**: Lật mở nghĩa, phiên âm, ví dụ hoàn chỉnh kèm 4 nút tự đánh giá: Again (Đỏ), Hard (Cam), Good (Lam), Easy (Xanh lá).

![142 Lật Thẻ Flashcard & FSRS Rating](./screenshots/learner/142-srs-review-revealed-desktop.png)

---

### 143. Hoàn thành Phiên Ôn tập SRS (Session Done)
- **Role**: Learner
- **URL**: `/review`
- **Mô tả**: Màn hình chúc mừng khi đã ôn hết toàn bộ thẻ đến hạn hôm nay.

![143 Hoàn thành Phiên SRS](./screenshots/learner/143-srs-review-done-desktop.png)

---

### 144. Ôn tập SRS trên Di động (Mobile — 390 x 844)
- **Role**: Learner
- **URL**: `/review`

![144 Ôn tập SRS Mobile](./screenshots/learner/144-srs-review-mobile.png)

---

## 8. Phân hệ Giáo viên (Teacher Studio & Content Authoring)

### 200. Màn hình Chờ Giáo viên Chưa Được Phân Công (Desktop — 1440 x 900)
- **Role**: Teacher
- **URL**: `/holding`
- **Mô tả**: Thông báo giáo viên chờ Quản trị viên phân công bài giảng theo khung chương trình.

![200 Màn hình Chờ Giáo viên](./screenshots/teacher/200-teacher-holding-desktop.png)

---

### 201. Màn hình Chờ Giáo viên trên Di động (Mobile — 390 x 844)
- **Role**: Teacher
- **URL**: `/holding`

![201 Màn hình Chờ Mobile](./screenshots/teacher/201-teacher-holding-mobile.png)

---

### 210. Danh sách Bài học Được Phân Công (Desktop — 1440 x 900)
- **Role**: Teacher
- **URL**: `/my-lessons`
- **Mô tả**: Bảng bài học phụ trách, lọc theo trạng thái Draft, In Review, Published.

![210 Danh sách Bài học Được Giao](./screenshots/teacher/210-teacher-assigned-lessons-desktop.png)

---

### 211. Danh sách Bài học Giáo viên trên Di động (Mobile — 390 x 844)
- **Role**: Teacher
- **URL**: `/my-lessons`

![211 Danh sách Bài học Mobile](./screenshots/teacher/211-teacher-assigned-lessons-mobile.png)

---

### 220. Lesson Studio: Biên tập Siêu Dữ Liệu Bài Học (Metadata)
- **Role**: Teacher
- **URL**: `/my-lessons/[lessonId]`
- **Mô tả**: Tiêu đề bài học, mục tiêu đầu ra, thời lượng dự kiến.

![220 Lesson Studio Metadata](./screenshots/teacher/220-lesson-editor-metadata-desktop.png)

---

### 221. Lesson Studio: Biên soạn Khối Nội dung Bài Học (Content Blocks)
- **Role**: Teacher
- **URL**: `/my-lessons/[lessonId]`
- **Mô tả**: Thêm, xóa, sắp xếp khối Đoạn văn, Khối hội thoại, Khối ngữ pháp callout.

![221 Lesson Studio Khối Nội dung](./screenshots/teacher/221-lesson-editor-content-blocks-desktop.png)

---

### 222. Lesson Studio: Biên soạn Liên kết Từ Vựng (Vocabulary Authoring)
- **Role**: Teacher
- **URL**: `/my-lessons/[lessonId]`
- **Mô tả**: Nhập từ vựng trọng tâm, phiên âm, dịch nghĩa và loại từ.

![222 Lesson Studio Từ vựng](./screenshots/teacher/222-lesson-editor-vocabulary-authoring-desktop.png)

---

### 223. Lesson Studio: Biên soạn Câu hỏi Bài tập (Exercise Authoring)
- **Role**: Teacher
- **URL**: `/my-lessons/[lessonId]`
- **Mô tả**: Thiết lập câu hỏi trắc nghiệm MCQ, đáp án đúng, phương án nhiễu và lời giải thích.

![223 Lesson Studio Soạn Bài tập](./screenshots/teacher/223-lesson-editor-exercise-authoring-desktop.png)

---

### 224. Lesson Studio: Lưu Bản Nháp Thành Công (Save Draft Banner)
- **Role**: Teacher
- **URL**: `/my-lessons/[lessonId]`
- **Mô tả**: Banner thông báo lưu an toàn vào DB đám mây và LocalStorage.

![224 Lesson Studio Lưu Nháp](./screenshots/teacher/224-lesson-editor-save-draft-desktop.png)

---

### 225. Lesson Studio: Nút & Gợi ý Gửi Kiểm duyệt (Submit Modal)
- **Role**: Teacher
- **URL**: `/my-lessons/[lessonId]`
- **Mô tả**: Modal kiểm tra điều kiện tối thiểu trước khi gửi nộp lên Admin.

![225 Lesson Studio Nộp Duyệt](./screenshots/teacher/225-lesson-editor-submit-modal-desktop.png)

---

### 226. Lesson Studio: Trạng thái Khóa Bản Nháp Khi Đang Kiểm Duyệt (Locked In-Review)
- **Role**: Teacher
- **URL**: `/my-lessons/[lessonId]`
- **Mô tả**: Banner thông báo bài học đang chờ duyệt, toàn bộ form chuyển sang Read-only chống sửa đổi.

![226 Lesson Studio Khóa Bản Nháp](./screenshots/teacher/226-lesson-editor-submitted-state-desktop.png)

---

### 227. Lesson Studio trên Di động (Mobile — 390 x 844)
- **Role**: Teacher
- **URL**: `/my-lessons/[lessonId]`

![227 Lesson Studio Mobile](./screenshots/teacher/227-lesson-editor-mobile.png)

---

## 9. Phân hệ Quản trị Viên: Cấu Trúc Đào Tạo & Điều Phối (Admin Operations)

### 300. Bảng Điều Khiển Quản Trị (Admin Dashboard — 1440 x 900)
- **Role**: Admin
- **URL**: `/dashboard`
- **Mô tả**: Thống kê số lượng Ngôn ngữ, Khóa học, Giáo viên và Hàng đợi bài nộp chờ duyệt.

![300 Admin Dashboard](./screenshots/admin/300-admin-dashboard-desktop.png)

---

### 301. Bảng Điều Khiển Quản Trị trên Di động (Mobile — 390 x 844)
- **Role**: Admin
- **URL**: `/dashboard`

![301 Admin Dashboard Mobile](./screenshots/admin/301-admin-dashboard-mobile.png)

---

### 310. Quản trị Danh mục Ngôn ngữ (Languages Management)
- **Role**: Admin
- **URL**: `/languages`
- **Mô tả**: Bảng danh sách ngôn ngữ giảng dạy, mã chuẩn ISO, cờ đại diện.

![310 Quản trị Ngôn ngữ](./screenshots/admin/310-languages-list-desktop.png)

---

### 311. Quản trị Ngôn ngữ: Modal Thêm Ngôn ngữ Mới
- **Role**: Admin
- **URL**: `/languages`
- **Mô tả**: Form thêm ngôn ngữ mới kèm mã ISO và hướng viết LTR/RTL.

![311 Modal Thêm Ngôn ngữ](./screenshots/admin/311-languages-create-modal-desktop.png)

---

### 312. Quản trị Ngôn ngữ trên Di động (Mobile — 390 x 844)
- **Role**: Admin
- **URL**: `/languages`

![312 Quản trị Ngôn ngữ Mobile](./screenshots/admin/312-languages-mobile.png)

---

### 320. Quản trị Khung Năng Lực Quốc Tế (Frameworks: CEFR, JLPT, HSK)
- **Role**: Admin
- **URL**: `/frameworks`
- **Mô tả**: Danh mục khung năng lực chuẩn quốc tế liên kết với từng ngôn ngữ.

![320 Quản trị Khung Năng lực](./screenshots/admin/320-frameworks-list-desktop.png)

---

### 321. Chi tiết Khung Năng Lực & Cấu hình Cấp độ (Levels Ordering: A1 $\rightarrow$ C2)
- **Role**: Admin
- **URL**: `/frameworks/[frameworkId]`
- **Mô tả**: Sắp xếp thứ bậc năng lực và mô tả chuẩn đầu ra từng cấp độ.

![321 Chi tiết Cấp độ Khung Năng lực](./screenshots/admin/321-frameworks-detail-levels-desktop.png)

---

### 322. Khung Năng Lực trên Di động (Mobile — 390 x 844)
- **Role**: Admin
- **URL**: `/frameworks`

![322 Khung Năng lực Mobile](./screenshots/admin/322-frameworks-mobile.png)

---

### 330. Quản trị Khóa Học (Courses Management)
- **Role**: Admin
- **URL**: `/courses`
- **Mô tả**: Danh mục các khóa học, bộ lọc theo ngôn ngữ và khung năng lực.

![330 Quản trị Khóa học](./screenshots/admin/330-courses-list-desktop.png)

---

### 331. Chi tiết Khóa Học & Đơn vị Bài Học (Units Management)
- **Role**: Admin
- **URL**: `/courses/[courseId]`
- **Mô tả**: Quản lý danh sách các Unit bên trong từng khóa học.

![331 Chi tiết Unit Khóa học](./screenshots/admin/331-courses-detail-units-desktop.png)

---

### 332. Quản trị Khóa Học trên Di động (Mobile — 390 x 844)
- **Role**: Admin
- **URL**: `/courses`

![332 Quản trị Khóa học Mobile](./screenshots/admin/332-courses-mobile.png)

---

### 340. Quản trị Bài Học theo Unit (Unit Lessons Management)
- **Role**: Admin
- **URL**: `/courses/[c]/units/[u]`
- **Mô tả**: Danh sách bài học và trạng thái giáo viên được phân công.

![340 Quản trị Bài học theo Unit](./screenshots/admin/340-unit-lessons-list-desktop.png)

---

### 341. Phân Công Giáo Viên cho Bài Học (Assign Teacher Modal)
- **Role**: Admin
- **URL**: `/courses/[c]/units/[u]`
- **Mô tả**: Modal chọn giáo viên từ hệ thống để giao quyền biên soạn bài giảng.

![341 Phân công Giáo viên](./screenshots/admin/341-unit-lessons-assign-teacher-modal-desktop.png)

---

### 342. Quản trị Bài Học theo Unit trên Di động (Mobile — 390 x 844)
- **Role**: Admin
- **URL**: `/courses/[c]/units/[u]`

![342 Quản trị Bài học Mobile](./screenshots/admin/342-unit-lessons-mobile.png)

---

### 350. Quản lý Đội ngũ Giáo viên (Teachers Management)
- **Role**: Admin
- **URL**: `/teachers`
- **Mô tả**: Danh sách giáo viên, trạng thái tài khoản và nút mời giáo viên mới qua email.

![350 Quản lý Giáo viên](./screenshots/admin/350-teachers-list-desktop.png)

---

### 351. Quản lý Giáo viên trên Di động (Mobile — 390 x 844)
- **Role**: Admin
- **URL**: `/teachers`

![351 Quản lý Giáo viên Mobile](./screenshots/admin/351-teachers-mobile.png)

---

## 10. Phân hệ Kiểm Duyệt & Xuất Bản Bài Học (Review & Publish Gate)

### 360. Hàng đợi Kiểm duyệt Bài nộp (Review Queue — 1440 x 900)
- **Role**: Admin / Reviewer
- **URL**: `/review`
- **Mô tả**: Danh sách các bài nộp từ giáo viên đang chờ Admin phê duyệt.

![360 Hàng đợi Kiểm duyệt](./screenshots/admin/360-review-queue-desktop.png)

---

### 361. Chi tiết Kiểm duyệt: Soi xét Nội dung & Bài tập (Review Detail)
- **Role**: Admin / Reviewer
- **URL**: `/review/[submissionId]`
- **Mô tả**: Soi xét từng khối nội dung bài học, thẻ từ vựng và câu hỏi bài tập.

![361 Chi tiết Kiểm duyệt Nội dung](./screenshots/admin/361-review-detail-content-desktop.png)

---

### 362. Bảng Điều Khiển Duyệt & Xuất Bản Bài Học (`#btnApprove`, `#btnPublish`)
- **Role**: Admin / Reviewer
- **URL**: `/review/[submissionId]`
- **Mô tả**: Khung nhận xét phản hồi cho giáo viên, nút Yêu cầu sửa, Duyệt bài và Xuất bản chính thức.

![362 Bảng Điều khiển Duyệt & Xuất bản](./screenshots/admin/362-review-detail-approval-controls-desktop.png)

---

### 363. Chi tiết Kiểm duyệt trên Di động (Mobile — 390 x 844)
- **Role**: Admin / Reviewer
- **URL**: `/review/[submissionId]`

![363 Chi tiết Kiểm duyệt Mobile](./screenshots/admin/363-review-detail-mobile.png)

---

## 11. Phân hệ Đánh Giá & Nhật Ký Kiểm Toán (Assessments & Audit Trail)

### 370. Quản trị Đánh giá: Thiết kế Blueprint Cấu trúc Đề thi
- **Role**: Admin
- **URL**: `/assessments`
- **Mô tả**: Cấu hình mục tiêu đánh giá, cấp độ và tỷ lệ câu hỏi theo kỹ năng.

![370 Thiết kế Blueprint Đánh giá](./screenshots/admin/370-assessments-studio-blueprint-desktop.png)

---

### 371. Đánh giá: Lắp ghép Phiên bản Đề thi Tự động (Assembly Studio)
- **Role**: Admin
- **URL**: `/assessments`
- **Mô tả**: Thuật toán tự động lắp ghép ngân hàng câu hỏi thành phiên bản đề thi chính thức.

![371 Lắp ghép Phiên bản Đề thi](./screenshots/admin/371-assessments-studio-assembly-desktop.png)

---

### 372. Quản trị Đánh giá trên Di động (Mobile — 390 x 844)
- **Role**: Admin
- **URL**: `/assessments`

![372 Quản trị Đánh giá Mobile](./screenshots/admin/372-assessments-mobile.png)

---

### 380. Nhật Ký Hoạt Động Toàn Hệ Thống (Audit Events Table)
- **Role**: Admin
- **URL**: `/audit-events`
- **Mô tả**: Bảng lưu trữ bất biến các sự kiện đăng nhập, phân công bài học, duyệt bài và xuất bản.

![380 Bảng Nhật ký Hoạt động](./screenshots/admin/380-audit-events-table-desktop.png)

---

### 381. Nhật Ký Hoạt Động: Bộ lọc Nâng cao (Thời gian, Actor, Action, Target)
- **Role**: Admin
- **URL**: `/audit-events`
- **Mô tả**: Bộ lọc đa tiêu chí và phân trang con trỏ (cursor pagination).

![381 Bộ lọc Nhật ký Hoạt động](./screenshots/admin/381-audit-events-filters-desktop.png)

---

### 382. Nhật Ký Hoạt Động trên Di động (Mobile — 390 x 844)
- **Role**: Admin
- **URL**: `/audit-events`

![382 Nhật ký Hoạt động Mobile](./screenshots/admin/382-audit-events-mobile.png)

---

## 12. Trạng Thái Lỗi & Cơ Chế Phòng Vệ Quyền Truy Cập (Error & Security Defense)

### 900. Lỗi 404 Not Found — Ứng dụng Học viên (Desktop)
- **Role**: Guest / Learner
- **URL**: `/unknown-route`
- **Mô tả**: Hình minh họa thân thiện và nút quay về trang chủ khi đường dẫn không tồn tại.

![900 Học viên 404 Desktop](./screenshots/error/900-learner-404-desktop.png)

---

### 901. Lỗi 404 Not Found trên Di động (Mobile — 390 x 844)
- **Role**: Guest / Learner
- **URL**: `/unknown-route`

![901 Học viên 404 Mobile](./screenshots/error/901-learner-404-mobile.png)

---

### 902. Lỗi 404 Not Found — Cổng Quản trị Admin
- **Role**: Staff
- **URL**: `lingora-admin/unknown-route`

![902 Quản trị 404 Desktop](./screenshots/error/902-admin-404-desktop.png)

---

### 903. Từ chối Truy cập: Giáo viên cố vào Trang Quản trị (`/languages`)
- **Role**: Teacher
- **Mô tả**: Màn hình 403 Forbidden chặn giáo viên truy cập chức năng cấp cao của Admin.

![903 Giáo viên Bị Chặn Trang Quản trị](./screenshots/error/903-teacher-access-denied-admin-page.png)

---

### 904. Từ chối Truy cập: Quản trị viên cố vào Trang Biên soạn của Giáo viên (`/my-lessons`)
- **Role**: Admin
- **Mô tả**: Màn hình 403 Forbidden phân định rõ trách nhiệm nghiệp vụ giữa Admin và Teacher.

![904 Admin Bị Chặn Trang Giáo viên](./screenshots/error/904-admin-access-denied-teacher-page.png)

---

### 905. Chuyển hướng Người Chưa Đăng nhập (Unauthorized Redirect)
- **Role**: Guest
- **Mô tả**: Cố mở trang bảo vệ tự động bị middleware chặn và chuyển hướng về cổng đăng nhập `/login`.

![905 Chuyển hướng Đăng nhập](./screenshots/error/905-unauthorized-redirect-login.png)

---
*Toàn bộ 80 ảnh chụp màn hình thực tế đã được nhúng đầy đủ và sẵn sàng để xem trực tiếp.*
