# Lingora — Page Inventory & Surface Audit

> **Cập nhật 2026-11-29 — tài liệu này là ảnh chụp kiểm toán tháng 11/2026, không còn khớp hoàn toàn với mã nguồn.**
> - Trang `/review` của **Learner** (ôn từ vựng ngắt quãng, nút `#startReviewBtn`, CTA Home `#reviewNavBtn`) đã bị gỡ; hiện chỉ còn `redirect('/home')`. Ôn từ vựng chạy qua `POST /api/learner/review/start|respond`; ôn viết nằm ở `/write`. `/review` và `/review/[submissionId]` của **Admin** (hàng đợi duyệt bài) vẫn còn và không đổi.
> - Placement và level-up/level-skip của Learner **đã được triển khai** (`/learn/[contextId]/placement`, `/learn/[contextId]/level-skip`), không còn là NOT_IMPLEMENTED.
> - Các route Learner mới chưa có trong bản kiểm toán: `/write`, `/quests`, `/profile`, `/auth/verify`, `/learn/[contextId]/sections`.
> - Mục nào nhắc tới `/review` của Learner dưới đây là lịch sử, chưa được kiểm toán lại.


> [!TIP]
> **HƯỚNG DẪN XEM ẢNH TRỰC QUAN:**
> - Để xem ảnh chụp màn hình thực tế hiển thị to rõ nét của toàn bộ 80 ảnh, hãy mở file [**VISUAL_GALLERY.md**](./VISUAL_GALLERY.md) và bấm vào nút **`Preview`** ở góc trên cùng bên phải thanh công cụ editor (cạnh chữ `Raw`).
> - Danh mục chỉ mục ảnh kèm link click xem nhanh có tại [**SCREENSHOT_INDEX.md**](./SCREENSHOT_INDEX.md).

Tài liệu kiểm kê chi tiết toàn bộ các trang, định tuyến (routes), giao diện và trạng thái thực tế của hệ thống Lingora trên cả 2 ứng dụng (`lingora-web` và `lingora-admin`).
Tất cả các trang được kiểm tra trực tiếp qua Playwright Chromium headless tại hai độ phân giải chuẩn:
- **Desktop**: 1440 x 900 px
- **Mobile**: 390 x 844 px

---

## Mục lục tổng hợp các trang đã kiểm kê

1. [Public: Trang chủ giới thiệu (`/`)](#page-landing-page)
2. [Auth: Đăng nhập Học viên (`/login`)](#page-learner-login)
3. [Auth: Đăng ký Học viên (`/register`)](#page-learner-register)
4. [Auth: Đăng nhập Nhân sự (`/login` - Admin)](#page-staff-login)
5. [Auth: Kích hoạt Giáo viên (`/activate-teacher`)](#page-activate-teacher)
6. [Learner: Quy trình Onboarding 7 bước (`/onboarding`)](#page-learner-onboarding)
7. [Learner: Trang chủ Học viên (`/home`)](#page-learner-home)
8. [Learner: Danh mục & Lộ trình khóa học (`/learn/[contextId]`)](#page-curriculum-catalogue)
9. [Learner: Nội dung bài học (`/learn/[contextId]/[lessonId]`)](#page-lesson-content-player)
10. [Learner: Modal Luyện viết ký tự Canvas](#page-writing-practice-modal)
11. [Learner: Luyện tập & Sửa sai Formative Practice](#page-practice-session)
12. [Learner: Ôn tập ngắt quãng SRS Flashcard (`/review`)](#page-srs-spaced-repetition)
13. [Teacher: Màn hình chờ chưa phân công (`/holding`)](#page-teacher-holding)
14. [Teacher: Danh sách bài học được giao (`/my-lessons`)](#page-teacher-assigned-lessons)
15. [Teacher: Lesson Studio soạn thảo bài học (`/my-lessons/[lessonId]`)](#page-teacher-lesson-studio)
16. [Teacher: Xem trước bài học chế độ Học viên (`/teacher-preview/[lessonId]`)](#page-teacher-preview)
17. [Admin: Bảng điều khiển Quản trị (`/dashboard`)](#page-admin-dashboard)
18. [Admin: Quản trị Ngôn ngữ (`/languages`)](#page-languages-management)
19. [Admin: Quản trị Khung năng lực (`/frameworks`)](#page-frameworks-management)
20. [Admin: Chi tiết Khung năng lực & Cấp độ (`/frameworks/[frameworkId]`)](#page-framework-detail-levels)
21. [Admin: Quản trị Khóa học (`/courses`)](#page-courses-management)
22. [Admin: Chi tiết Khóa học & Đơn vị bài học (`/courses/[courseId]`)](#page-course-detail-units)
23. [Admin: Quản trị Bài học & Phân công (`/courses/[c]/units/[u]`)](#page-unit-lessons-and-assignment)
24. [Admin: Quản lý Giáo viên (`/teachers`)](#page-teachers-management)
25. [Admin: Hàng đợi Kiểm duyệt bài học (`/review`)](#page-admin-review-queue)
26. [Admin: Chi tiết Kiểm duyệt & Xuất bản (`/review/[submissionId]`)](#page-admin-review-detail)
27. [Admin: Quản trị Đánh giá & Blueprint (`/assessments`)](#page-assessments-studio)
28. [Admin: Nhật ký hoạt động hệ thống (`/audit-events`)](#page-audit-events-viewer)
29. [Hệ thống: Trang lỗi 404 Not Found & 403 Access Denied](#page-error-and-denied-states)
30. [Chưa triển khai: Runtime bài kiểm tra đánh giá (`/assessment`)](#page-unimplemented-learner-assessment)

---

# Page: Landing Page
- **Route**: `/`
- **App**: `lingora-web`
- **Role**: Guest (Công khai)
- **Status**: PASS
- **Screenshot**: `public/001-landing-desktop.png`, `public/002-landing-mobile.png`

## Purpose
Trang giới thiệu tổng quan về Lingora dành cho khách truy cập chưa đăng nhập. Giới thiệu các tính năng độc đáo: bài học vi mô (micro-learning), flashcard SRS ngắt quãng khoa học, luyện viết chữ Hán/Kana cảm ứng, và hệ thống theo dõi tiến độ cá nhân hóa.

## Sections
- **Top Navigation Bar**: Logo Lingora, menu điều hướng nhanh (Khóa học, Phương pháp, Tính năng, FAQ), nút "Đăng nhập", nút CTA "Bắt đầu miễn phí".
- **Hero Banner**: Tiêu đề chính "Học ngôn ngữ thông minh, vững vàng từng ngày", mô tả tóm tắt, 2 nút CTA "Bắt đầu ngay" / "Xem bài học mẫu", hình ảnh/biểu họa minh họa học tập.
- **Value Propositions & Stats**: Thống kê số lượng bài học, tỷ lệ ghi nhớ SRS 95%, hỗ trợ đa ngôn ngữ (Tiếng Anh, Tiếng Nhật, v.v.).
- **Feature Showcase**: 4 khối giới thiệu: Lộ trình cá nhân hóa, SRS FSRS hiện đại, Luyện viết chữ nét bút AI, Gamification (Streak/XP).
- **Interactive Demo Teaser**: Khung xem trước dạng bài tập tương tác nhanh trên web.
- **FAQ Accordion**: 5 câu hỏi thường gặp về phương pháp học và tài khoản.
- **Footer**: Bản quyền, liên kết điều khoản, chính sách bảo mật và hỗ trợ.

## Actions
- Click nút `#ctaStartFree` / `#heroCtaBtn`: Điều hướng sang `/register`.
- Click nút `#loginLink`: Điều hướng sang `/login`.
- Click các câu hỏi FAQ: Đóng/mở câu trả lời (Accordion toggle).

## Navigation
- Tới `/register` khi muốn đăng ký mới.
- Tới `/login` khi đã có tài khoản.
- Cuộn trang tới các mục tương ứng trên landing.

## Data
- Dữ liệu tĩnh (Static content) nhúng trực tiếp trong component landing. Không gọi API phụ thuộc bên ngoài khi tải trang.

## States
- **READY**: Hiển thị đầy đủ nội dung, hình ảnh và tương tác mượt mà cả Desktop và Mobile.

## Problems
- Nút "Xem bài học mẫu" hiện đang cuộn xuống demo teaser tĩnh thay vì mở một bài học demo thực sự mà không cần đăng nhập.

## Notes
- Giao diện thiết kế theo hệ màu xanh ngọc (Indigo/Emerald) nhất quán, chuẩn bị tốt cho nhận diện thương hiệu.

---

# Page: Learner Login
- **Route**: `/login`
- **App**: `lingora-web`
- **Role**: Guest
- **Status**: PASS
- **Screenshot**: `auth/010-login-learner-desktop.png`, `auth/011-login-learner-mobile.png`

## Purpose
Cho phép học viên hiện tại xác thực vào hệ thống bằng Email và Mật khẩu để tiếp tục lộ trình học tập cá nhân.

## Sections
- **Header**: Logo Lingora kèm liên kết quay lại trang chủ.
- **Login Card**:
  - Tiêu đề "Đăng nhập Lingora".
  - Ô nhập Email (`#emailInput`).
  - Ô nhập Password (`#passwordInput`).
  - Hộp thông báo lỗi xác thực (`#authErrorMessage` - ẩn khi chưa có lỗi).
  - Nút "Đăng nhập" (`#submitLoginBtn`).
  - Liên kết "Chưa có tài khoản? Đăng ký ngay" dẫn tới `/register`.

## Actions
- Nhập form email và mật khẩu.
- Submit form bằng phím Enter hoặc click `#submitLoginBtn`.
- Bấm liên kết chuyển đổi sang trang Đăng ký.

## Navigation
- Nếu đăng nhập thành công và chưa hoàn thành Onboarding: Tự động chuyển hướng tới `/onboarding`.
- Nếu đăng nhập thành công và đã có Learning Context: Tự động chuyển hướng tới `/home`.
- Click logo chuyển hướng về `/`.

## Data
- Gửi `POST /api/auth/login` với `{ email, password, role: "LEARNER" }`.
- Thiết lập HTTP-only session cookie JWT.

## States
- **READY**: Form sẵn sàng nhận dữ liệu nhập.
- **LOADING**: Nút đăng nhập hiển thị spinner khi đang gửi yêu cầu xác thực.
- **ERROR**: Hiển thị cảnh báo đỏ khi sai mật khẩu hoặc tài khoản không tồn tại.

## Problems
- Chưa có tính năng "Quên mật khẩu" (Forgot Password flow) trên giao diện.

## Notes
- Form có client-side Zod validation ngăn chặn submit chuỗi email sai định dạng.

---

# Page: Learner Register
- **Route**: `/register`
- **App**: `lingora-web`
- **Role**: Guest
- **Status**: PASS
- **Screenshot**: `auth/012-register-learner-desktop.png`, `auth/013-register-learner-mobile.png`

## Purpose
Cho phép người dùng mới tạo tài khoản Học viên trong hệ thống Lingora.

## Sections
- **Registration Card**:
  - Tiêu đề "Tạo tài khoản học viên mới".
  - Trường Tên hiển thị (Display Name).
  - Trường Email đăng ký.
  - Trường Mật khẩu (yêu cầu tối thiểu 8 ký tự).
  - Trường Xác nhận mật khẩu.
  - Nút Đăng ký (`#submitRegisterBtn`).
  - Liên kết "Đã có tài khoản? Đăng nhập" dẫn tới `/login`.

## Actions
- Nhập thông tin tài khoản cá nhân.
- Submit form tạo tài khoản.

## Navigation
- Đăng ký thành công: Tự động đăng nhập và chuyển hướng sang `/onboarding`.

## Data
- Gửi `POST /api/auth/register` với payload `{ email, password, displayName }`.

## States
- **READY**: Form trống sẵn sàng nhập.
- **ERROR**: Báo lỗi chi tiết khi email đã tồn tại trong hệ thống hoặc mật khẩu không khớp.

## Problems
- Không có checkbox đồng ý Điều khoản sử dụng & Chính sách bảo mật bắt buộc trước khi đăng ký.

## Notes
- Mật khẩu được mã hóa an toàn qua Argon2/Bcrypt tại tầng server backend.

---

# Page: Staff Login
- **Route**: `/login`
- **App**: `lingora-admin`
- **Role**: Staff (Teacher / Admin / Reviewer)
- **Status**: PASS
- **Screenshot**: `auth/014-login-staff-desktop.png`, `auth/015-login-staff-mobile.png`

## Purpose
Cổng đăng nhập bảo mật dành riêng cho đội ngũ Giáo viên và Quản trị viên quản lý nội dung và hệ thống.

## Sections
- **Staff Card**:
  - Nhãn nhận diện: "Lingora Content Studio & Management Portal".
  - Form Email & Password.
  - Cảnh báo "Khu vực giới hạn nội bộ".
  - Nút đăng nhập quản trị.

## Actions
- Nhập thông tin đăng nhập nội bộ và submit.

## Navigation
- Nếu tài khoản có vai trò `ADMIN`: Chuyển hướng tới `/dashboard`.
- Nếu tài khoản có vai trò `TEACHER` và đã được phân công bài học: Chuyển hướng tới `/my-lessons`.
- Nếu tài khoản `TEACHER` chưa có phân công: Chuyển hướng tới `/holding`.

## Data
- Gửi `POST /api/auth/staff-login` xác thực nhân sự qua DB table `accounts`.

## States
- **READY**: Giao diện đăng nhập tiêu chuẩn.
- **ERROR**: Hiển thị thông báo khi sai quyền hoặc tài khoản bị vô hiệu hóa.

## Problems
- Không có nút chuyển đổi hoặc liên kết quay về ứng dụng học viên nếu nhân viên bấm nhầm.

## Notes
- Session tách biệt hoàn toàn giữa cookie admin và cookie học viên, đảm bảo cô lập dữ liệu.

---

# Page: Activate Teacher
- **Route**: `/activate-teacher`
- **App**: `lingora-admin`
- **Role**: Teacher được mời (Guest / Chờ kích hoạt)
- **Status**: PASS
- **Screenshot**: `auth/016-activate-teacher-desktop.png`

## Purpose
Cho phép giáo viên mới nhận email mời từ Quản trị viên kích hoạt tài khoản, nhập mã token kích hoạt và thiết lập mật khẩu truy cập lần đầu.

## Sections
- **Activation Card**:
  - Ô nhập Activation Token (tự điền nếu có tham số query `?token=...`).
  - Ô thiết lập mật khẩu mới.
  - Ô xác nhận mật khẩu mới.
  - Nút "Kích hoạt & Đăng nhập".

## Actions
- Điền token và đặt mật khẩu mới, bấm kích hoạt.

## Navigation
- Kích hoạt thành công: Tự động chuyển hướng tới `/holding` hoặc `/my-lessons`.

## Data
- Gửi `POST /api/teachers/activate` để cập nhật trạng thái giáo viên từ `INVITED` sang `ACTIVE`.

## States
- **READY**: Form hiển thị chờ token.
- **ERROR**: Báo lỗi "Token không hợp lệ hoặc đã hết hạn" khi token sai.

## Problems
- Nếu không có tham số `?token=` trên URL, không có hướng dẫn chi tiết cách yêu cầu gửi lại link kích hoạt.

## Notes
- Token kích hoạt sinh ngẫu nhiên mã hóa an toàn và có thời hạn 72 giờ.

---

# Page: Learner Onboarding
- **Route**: `/onboarding`
- **App**: `lingora-web`
- **Role**: Learner
- **Status**: PASS
- **Screenshot**: `learner/102-onboarding-step1-language-desktop.png` đến `learner/109-onboarding-step7-result-desktop.png`, `learner/108-onboarding-mobile.png`

## Purpose
Trình hướng dẫn thiết lập bối cảnh học tập cá nhân hóa (Learning Context) cho học viên mới qua chuỗi khảo sát 7 bước tương tác.

## Sections
- **Progress Stepper**: Thanh hiển thị tiến trình từ Bước 1 đến Bước 7.
- **Bước 1 - Ngôn ngữ mục tiêu**: Danh sách radio card chọn ngôn ngữ (Tiếng Anh, Tiếng Nhật, Tiếng Trung, v.v.). Vô hiệu hóa ngôn ngữ học viên đã tạo context.
- **Bước 2 - Mục đích học tập**: Chọn mục tiêu (Giao tiếp, Du lịch, Công việc, Thi cử, Sở thích cá nhân).
- **Bước 3 - Thời gian học mỗi ngày**: Chọn mức cam kết (10 phút/ngày, 15 phút/ngày, 20 phút/ngày, 30 phút/ngày).
- **Bước 4 - Sở thích & Chủ đề quan tâm**: Chọn nhiều tag chủ đề (Ẩm thực, Văn hóa, Công nghệ, Đời sống, Kinh doanh).
- **Bước 5 - Điểm bắt đầu (Starting Point)**: Lựa chọn "Học từ đầu (Beginner A1)" hoặc "Tự chọn cấp độ theo khung năng lực".
- **Bước 6 - Xem trước lộ trình (Curriculum Preview)**: Xem trước cấu trúc Khóa học, Khung năng lực áp dụng, số lượng Unit và Bài học mẫu.
- **Bước 7 - Xác nhận & Kết quả**: Tóm tắt thiết lập và nút CTA "Bắt đầu học ngay".

## Actions
- Bấm nút chọn card tương tác ở từng bước.
- Bấm nút "Tiếp tục" (`#btnStep1Next`, `#btnStep2Next`, ..., `#btnStep6Next`).
- Bấm nút "Quay lại" để điều chỉnh lựa chọn ở bước trước.
- Bấm nút "Bắt đầu hành trình" (`#btnStep7Finish`) ở bước 7 để khởi tạo context.

## Navigation
- Hoàn tất bước 7: Ghi nhận context thành công và chuyển hướng ngay về `/home`.

## Data
- Gửi `POST /api/learning-contexts` lưu trữ bối cảnh học: ngôn ngữ, khóa học, mục tiêu hàng ngày, điểm bắt đầu.

## States
- **READY**: Từng bước chuyển đổi mượt mà với hiệu ứng động.
- **DISABLED**: Nút "Tiếp tục" bị vô hiệu hóa cho đến khi người dùng chọn ít nhất một phương án hợp lệ.

## Problems
- Chưa hỗ trợ bài kiểm tra phân loại nhanh (Placement Test) ngay trong Onboarding; học viên chỉ có thể tự chọn cấp độ.

## Notes
- Toàn bộ state khảo sát được quản lý chặt chẽ ở client và kiểm tra tính toàn vẹn (integrity) tại schema DB khi submit.

---

# Page: Learner Home
- **Route**: `/home`
- **App**: `lingora-web`
- **Role**: Learner
- **Status**: PASS
- **Screenshot**: `learner/100-home-desktop.png`, `learner/101-home-mobile.png`

## Purpose
Bảng điều khiển trung tâm của học viên. Cung cấp truy cập tức thời vào bài học tiếp theo, theo dõi tiến độ tổng thể, chuỗi ngày học liên tục (Streak), điểm kinh nghiệm (XP), nhiệm vụ ngày (Daily Quests) và thẻ từ vựng cần ôn tập SRS.

## Sections
- **Top Greeting & Switcher**: Lời chào cá nhân hóa, nút chọn chuyển đổi giữa các ngôn ngữ/bối cảnh học đang tham gia.
- **Continue Learning Hero Card**: Tên bài học tiếp theo trong lộ trình, mô tả mục tiêu bài học, nút CTA nổi bật "Tiếp tục học ngay".
- **Learning Path Quick View**: Lộ trình các bài học của Unit hiện tại kèm trạng thái (Đã học / Đang học / Đang khóa).
- **Gamification & Stats Bar**:
  - Số ngày duy trì Streak liên tục (ngọn lửa).
  - Tổng số điểm XP tích lũy.
  - Cấp độ hiện tại theo khung năng lực (Level badge).
- **SRS Spaced Repetition Due Card**: Thông báo số lượng thẻ từ vựng đến hạn cần ôn tập hôm nay kèm nút "Ôn tập ngay".
- **Daily Quests Panel**: Danh sách 3 nhiệm vụ ngày (ví dụ: Hoàn thành 1 bài học, Luyện 5 thẻ SRS, Đạt 30 XP).
- **Curriculum Catalogue Link**: Liên kết xem toàn bộ danh mục bài học của khóa (`/learn/[contextId]`).

## Actions
- Bấm nút "Tiếp tục học ngay" (`#btnContinueLearning`): Điều hướng thẳng vào bài học tiếp theo.
- Bấm nút "Ôn tập ngay" (`#btnStartSrsReview`): Điều hướng tới `/review`.
- Bấm "Xem toàn bộ khóa học": Điều hướng tới `/learn/[contextId]`.

## Navigation
- Tới `/learn/[contextId]/[lessonId]` để học bài mới.
- Tới `/review` để ôn từ vựng SRS.
- Tới `/onboarding` nếu muốn thêm một ngôn ngữ học mới.

## Data
- Gọi `GET /api/learning-contexts/current` lấy trạng thái tiến độ, bài học khả dụng tiếp theo.
- Gọi `GET /api/srs/stats` lấy số lượng thẻ đến hạn ôn.
- Gọi `GET /api/gamification/summary` lấy Streak, XP và trạng thái nhiệm vụ ngày.

## States
- **READY**: Hiển thị đầy đủ số liệu và bài học khả dụng.
- **EMPTY_SRS**: Khi không có thẻ nào đến hạn, hiển thị "Tuyệt vời! Bạn đã hoàn thành hết ôn tập hôm nay".
- **NO_CONTEXT**: Nếu chưa có bối cảnh học, tự động redirect sang `/onboarding`.

## Problems
- Khu vực Nhiệm vụ ngày (Daily Quests) chưa có thanh tiến độ (progress bar) chi tiết cho từng quest nhỏ.

## Notes
- Bố cục trên Mobile (390px) tự động chuyển đổi thành dạng thẻ xếp chồng dọc rất gọn gàng và dễ thao tác bằng một tay.

---

# Page: Curriculum Catalogue
- **Route**: `/learn/[contextId]`
- **App**: `lingora-web`
- **Role**: Learner
- **Status**: PASS
- **Screenshot**: `learner/110-curriculum-catalogue-desktop.png`, `learner/111-curriculum-catalogue-mobile.png`

## Purpose
Hiển thị toàn bộ sơ đồ cấu trúc của Khóa học hiện tại: các Cấp độ (Levels), Đơn vị học (Units), và danh sách Bài học (Lessons) kèm chỉ báo trạng thái tiến độ mở khóa.

## Sections
- **Course Header**: Tên khóa học, ngôn ngữ, mô tả tổng quan, thanh tiến độ % hoàn thành toàn khóa.
- **Unit Accordion / Cards**: Danh sách các Unit trong khóa học kèm tiêu đề, chủ đề bài học và chỉ số hoàn thành (vd: 3/5 bài).
- **Lesson List within Unit**:
  - Icon phân loại bài học.
  - Tiêu đề bài học và thời lượng dự kiến (vd: 10 phút).
  - Trạng thái bài học: "Đã hoàn thành" (Check xanh), "Sẵn sàng học" (Nút hành động), "Đã khóa" (Icon ổ khóa xám).

## Actions
- Click vào bài học sẵn sàng để bắt đầu học.
- Bấm mở rộng/thu gọn Unit.

## Navigation
- Click bài học: Điều hướng tới `/learn/[contextId]/[lessonId]`.
- Bấm nút quay lại: Quay về `/home`.

## Data
- Gọi `GET /api/curriculum/contexts/[contextId]` trả về cấu trúc phân cấp cây: Course -> Units -> Lessons kèm `consumptionStatus`.

## States
- **READY**: Danh sách hiển thị đầy đủ và rõ ràng các bài học.
- **LOCKED**: Các bài học chưa đủ điều kiện tiên quyết hiển thị khóa mờ và không thể click.

## Problems
- Thiếu bộ lọc nhanh theo Unit hoặc tìm kiếm tên bài học khi khóa học có trên 30 bài.

## Notes
- Các bài học chỉ hiển thị phiên bản đã xuất bản chính thức (`PUBLISHED`), không để lộ các bản nháp đang biên tập.

---

# Page: Lesson Content Player
- **Route**: `/learn/[contextId]/[lessonId]`
- **App**: `lingora-web`
- **Role**: Learner
- **Status**: PASS
- **Screenshot**: `learner/120-lesson-content-desktop.png`, `learner/121-lesson-content-mobile.png`, `learner/122-lesson-japanese-character-desktop.png`

## Purpose
Giao diện đọc và tiếp thu nội dung bài học vi mô. Hỗ trợ hiển thị trực quan các khối nội dung ngữ liệu phong phú: đoạn văn, ngữ pháp, hội thoại hai chiều, từ vựng trọng tâm và khối ký tự nét bút (Kanji/Hiragana).

## Sections
- **Lesson Top Bar**: Nút quay lại danh mục, tiêu đề bài học, thanh tiến độ đọc (Reading Progress).
- **Content Blocks Flow**:
  - **Heading & Paragraph Blocks**: Giải thích lý thuyết và hướng dẫn ngữ cảnh.
  - **Dialogue Blocks**: Cuộc hội thoại giữa hai nhân vật kèm audio minh họa (nếu có).
  - **Grammar Callout Blocks**: Khối ghi nhớ ngữ pháp với công thức và ví dụ tương phản.
  - **Vocabulary Cards**: Thẻ từ mới gồm từ gốc, phiên âm, dịch nghĩa, phát âm mẫu.
  - **Character Blocks**: Khối hiển thị ký tự (Kanji/Kana) kèm nút kích hoạt "Luyện viết nét bút" (`.practice-writing-btn`).
- **Footer Action Bar**: Nút "Đã hiểu & Bắt đầu luyện tập" (`#completeReadingBtn` / `#startPracticeBtn`).

## Actions
- Cuộn đọc toàn bộ các khối nội dung bài học.
- Bấm vào nút "Luyện viết nét bút" tại khối ký tự để mở Modal luyện viết.
- Bấm nút "#completeReadingBtn" để ghi nhận hoàn thành đọc và chuyển sang phần Luyện tập thực hành.

## Navigation
- Bấm nút bắt đầu luyện tập: Chuyển trực tiếp sang giao diện bài tập thực hành.
- Bấm nút mũi tên quay lại: Quay về `/learn/[contextId]`.

## Data
- Gọi `GET /api/curriculum/lessons/[lessonId]/content` lấy bản dựng nội dung đã xuất bản (Content Blocks JSON).
- Gọi `POST /api/progress/lessons/[lessonId]/read` ghi nhận trạng thái đã đọc.

## States
- **READY**: Toàn bộ khối nội dung render đúng thứ tự sắp xếp và kiểu dáng typographic đẹp mắt.

## Problems
- Một số ký tự đặc biệt trong khối hội thoại chưa có nút bật/tắt hiển thị phiên âm Furigana/Pinyin theo nhu cầu người học.

## Notes
- Đảm bảo hiển thị hoàn hảo cả bài học Tiếng Anh thông thường và bài học chữ tượng hình Đông Á (Nhật/Trung).

---

# Page: Writing Practice Modal
- **Route**: Kích hoạt trên `/learn/[contextId]/[lessonId]`
- **App**: `lingora-web`
- **Role**: Learner
- **Status**: PASS
- **Screenshot**: `learner/123-writing-practice-modal-desktop.png`

## Purpose
Cung cấp canvas tương tác cảm ứng cho phép học viên tập viết từng nét chữ Hán hoặc chữ cái Kana/Hangul theo thứ tự nét chuẩn (Stroke Order) kèm phản hồi nhận diện nét vẽ.

## Sections
- **Modal Header**: Tên ký tự, âm đọc Hán-Việt / Romaji, nghĩa tiếng Việt, nút đóng modal.
- **Stroke Canvas Area**: Khung vẽ HTML5 Canvas kích thước chuẩn với lưới hướng dẫn nét (ô chữ thập mờ).
- **Stroke Order Visualizer**: Khung hiển thị hoạt họa thứ tự từng nét chuẩn cần vẽ tiếp theo.
- **Control Bar**:
  - Nút "Xóa vẽ lại" (Clear canvas).
  - Nút "Xem lại mẫu nét" (Show guide stroke).
  - Nút "Chấm điểm nét vẽ" (Submit stroke evaluation).
- **Feedback & Rating Banner**: Hiển thị độ chuẩn xác của nét bút (vd: "Xuất sắc! Nét viết đúng hướng và độ dài").

## Actions
- Vẽ nét trực tiếp trên Canvas bằng chuột hoặc cảm ứng ngón tay / bút stylus.
- Bấm xóa nét vẽ hoặc bấm kiểm tra nét.
- Đóng modal để quay lại bài học.

## Navigation
- Modal overlay hiển thị trên trang bài học hiện tại, không làm mất tiến độ đọc.

## Data
- Dữ liệu nét bút SVG/JSON từ thư viện ký tự hệ thống (`/api/characters/[code]`).
- Đánh giá hình học nét vẽ tại client engine.

## States
- **READY**: Canvas sẵn sàng nhận nét vẽ với độ nhạy cao.
- **EVALUATED**: Hiển thị viền xanh lá khi nét vẽ chính xác, viền cam khi sai thứ tự nét.

## Problems
- Trên màn hình desktop khi dùng chuột, thao tác vẽ chữ chưa tự nhiên bằng cảm ứng trên thiết bị di động hoặc máy tính bảng.

## Notes
- Một tính năng vượt trội giúp người học ngôn ngữ tượng hình ghi nhớ cơ học vận động nét chữ.

---

# Page: Practice Session
- **Route**: Kích hoạt trong `/learn/[contextId]/[lessonId]`
- **App**: `lingora-web`
- **Role**: Learner
- **Status**: PASS
- **Screenshot**: `learner/130-practice-question-desktop.png` đến `learner/135-practice-mobile.png`

## Purpose
Phân hệ làm bài tập thực hành tương tác đa dạng (Trắc nghiệm MCQ, Điền từ vào chỗ trống, Sắp xếp câu). Áp dụng phương pháp sư phạm phản hồi sửa sai (Formative Assessment & Immediate Feedback) kết hợp hàng đợi làm lại câu sai (Pass 2 Retry Queue).

## Sections
- **Practice Progress Bar**: Thanh tiến độ số lượng câu hỏi cần vượt qua.
- **Question Card Area**:
  - Đề bài và ngữ cảnh câu hỏi.
  - Danh sách phương án lựa chọn (A, B, C, D) dạng button card.
- **Feedback Bottom Drawer / Banner**:
  - Khi chọn sai: Cảnh báo màu đỏ cam, giải thích lý do sai và tự động đưa câu hỏi vào hàng đợi làm lại ("Pass 2 Retry").
  - Khi chọn đúng: Banner xanh lá chúc mừng kèm lời khen ngợi.
- **Pass 2 Retry Queue Badge**: Nhãn hiển thị khi đang làm lại các câu bị sai ở lượt đầu nhằm khắc sâu kiến thức.
- **Completion & Explanation Summary**: Bảng tổng kết số điểm đạt được, tỷ lệ đúng lần đầu, bảng giải thích toàn bộ ngữ liệu câu hỏi và nút tự động đưa từ vựng vào SRS.

## Actions
- Click chọn phương án trả lời.
- Bấm nút "Kiểm tra" (`#btnCheckAnswer`).
- Bấm nút "Tiếp tục" (`#btnNextQuestion`) sau khi xem giải thích.
- Bấm nút "Hoàn tất bài học" (`#finalizePracticeBtn`) để nhận thưởng XP và lưu tiến độ.

## Navigation
- Hoàn tất bài tập: Lưu kết quả và điều hướng về `/home` hoặc bài học tiếp theo trong lộ trình.

## Data
- Gửi `POST /api/practice/submit-answer` kiểm tra câu trả lời và nhận phản hồi sư phạm.
- Gửi `POST /api/progress/lessons/[lessonId]/complete` cập nhật trạng thái `COMPLETED` cho bài học và tự động khởi tạo Flashcard trong DB table `srs_items`.

## States
- **QUESTION**: Đang chờ người học suy nghĩ và chọn đáp án.
- **FEEDBACK_WRONG**: Hiển thị phân tích lỗi sai và lời khuyên.
- **FEEDBACK_CORRECT**: Hiển thị xác nhận câu trả lời chuẩn xác.
- **RETRY_PHASE**: Vòng lặp thứ 2 xử lý riêng các câu sai.
- **SUMMARY**: Màn hình chúc mừng hoàn tất bài tập.

## Problems
- Không có nút "Báo cáo lỗi câu hỏi" nếu học viên phát hiện đáp án bị nhầm lẫn.

## Notes
- Cơ chế buộc làm lại câu sai trước khi qua bài là điểm sáng phương pháp học rất tiến bộ của Lingora.

---

# Page: SRS Spaced Repetition
- **Route**: `/review`
- **App**: `lingora-web`
- **Role**: Learner
- **Status**: PASS
- **Screenshot**: `learner/140-srs-review-start-desktop.png` đến `learner/144-srs-review-mobile.png`

## Purpose
Phân hệ ôn tập từ vựng ngắt quãng khoa học dựa trên thuật toán FSRS (Free Spaced Repetition Scheduler). Giúp học viên chuyển từ vựng từ trí nhớ ngắn hạn sang trí nhớ dài hạn hiệu quả tối đa.

## Sections
- **Session Header**: Đếm số lượng thẻ còn lại trong phiên ôn tập (vd: 5 / 15 thẻ).
- **SRS Flashcard Container**:
  - **Mặt trước (Prompt)**: Từ vựng mục tiêu, loại từ, câu ví dụ che mờ nghĩa.
  - Nút "Hiện đáp án" (`#btnFlipCard` / `#btnShowAnswer`).
  - **Mặt sau (Revealed)**: Nghĩa tiếng Việt, phiên âm IPA/Romaji, giải thích ngữ cảnh, ví dụ hoàn chỉnh có dịch nghĩa, audio phát âm mẫu.
- **FSRS Rating Controls**: 4 nút tự đánh giá mức độ ghi nhớ:
  - Nút 1: **Again** (Quên hoàn toàn - Ôn lại ngay sau 1 phút) - Màu đỏ.
  - Nút 2: **Hard** (Nhớ khó khăn - Ôn lại sau 12 giờ) - Màu cam.
  - Nút 3: **Good** (Nhớ tốt - Ôn lại sau 1-3 ngày) - Màu xanh lam.
  - Nút 4: **Easy** (Quá dễ - Ôn lại sau 5-7 ngày) - Màu xanh lá.
- **Session Done Screen**: Màn hình chúc mừng kết thúc phiên ôn tập, tổng kết số thẻ đã nhớ và thời gian phiên ôn tiếp theo.

## Actions
- Bấm nút lật thẻ để xem đáp án.
- Bấm 1 trong 4 nút đánh giá FSRS.
- Bấm nút "Quay về trang chủ" khi hoàn tất phiên.

## Navigation
- Hoàn tất phiên: Bấm nút quay về `/home`.

## Data
- Gọi `GET /api/srs/session` lấy danh sách các thẻ `srs_items` có `next_review_at <= NOW()`.
- Gửi `POST /api/srs/review` ghi nhận đánh giá (rating) và cập nhật hệ số độ khó, độ ổn định và thời điểm ôn tập tiếp theo.

## States
- **START**: Hiển thị tổng số thẻ cần ôn và nút bắt đầu.
- **PROMPT**: Thẻ ở trạng thái gợi mở câu hỏi.
- **REVEALED**: Thẻ đã lật mở đầy đủ thông tin kèm bộ 4 nút bấm đánh giá.
- **COMPLETED**: Hết thẻ trong hàng đợi, hiển thị màn hình chúc mừng.

## Problems
- Chưa hỗ trợ phím tắt (Keyboard shortcuts 1, 2, 3, 4 hoặc Phím cách) trên phiên bản Desktop để ôn tập nhanh không cần dùng chuột.

## Notes
- Thuật toán FSRS hoạt động ổn định và chính xác trên database schema thực tế.

---

# Page: Teacher Holding
- **Route**: `/holding`
- **App**: `lingora-admin`
- **Role**: Teacher
- **Status**: PASS
- **Screenshot**: `teacher/200-teacher-holding-desktop.png`, `teacher/201-teacher-holding-mobile.png`

## Purpose
Trang chờ dành cho giáo viên đã kích hoạt tài khoản nhưng chưa được Quản trị viên phân công bài học nào để biên tập nội dung.

## Sections
- **Status Illustration & Card**:
  - Biểu tượng đồng hồ cát hoặc thông báo chờ.
  - Tiêu đề "Bạn chưa được phân công bài học nào".
  - Lời giải thích "Vui lòng liên hệ Quản trị viên để được phân quyền biên tập bài học theo khung chương trình".
  - Nút "Tải lại danh sách" (Refresh status).

## Actions
- Bấm nút tải lại trang để kiểm tra xem đã có bài học mới được giao hay chưa.
- Bấm nút Đăng xuất trên thanh menu.

## Navigation
- Khi Admin phân công bài học: Tải lại trang sẽ tự động chuyển hướng sang `/my-lessons`.

## Data
- Gọi `GET /api/teacher/assignments` kiểm tra số lượng bài học được giao.

## States
- **READY**: Hiển thị thông báo trạng thái chờ thân thiện, rõ ràng.

## Problems
- Không có nút gửi email yêu cầu trực tiếp đến Admin để xin phân công bài học.

## Notes
- Ngăn chặn giáo viên truy cập vào các chức năng quản trị cấp cao khi chưa có nhiệm vụ.

---

# Page: Teacher Assigned Lessons
- **Route**: `/my-lessons`
- **App**: `lingora-admin`
- **Role**: Teacher
- **Status**: PASS
- **Screenshot**: `teacher/210-teacher-assigned-lessons-desktop.png`, `teacher/211-teacher-assigned-lessons-mobile.png`

## Purpose
Danh sách các bài học mà giáo viên được phân công chịu trách nhiệm biên soạn hoặc chỉnh sửa nội dung.

## Sections
- **Header**: Tiêu đề "Bài học của tôi", tổng số bài được giao.
- **Filter Tabs**: Lọc theo trạng thái bài học (Tất cả, Đang biên soạn `DRAFT`, Đang chờ duyệt `IN_REVIEW`, Cần sửa đổi `REJECTED`, Đã xuất bản `PUBLISHED`).
- **Lesson Cards / Table**:
  - Tiêu đề bài học và mã bài học.
  - Tên khóa học và Unit chứa bài học.
  - Phiên bản nháp hiện tại (Revision version).
  - Huy hiệu trạng thái (Status badge).
  - Nút hành động: "Mở Studio biên soạn" (`#openStudioBtn`).

## Actions
- Bấm vào tab lọc trạng thái.
- Bấm nút mở studio biên soạn bài học tương ứng.

## Navigation
- Bấm vào bài học: Điều hướng sang `/my-lessons/[lessonId]`.

## Data
- Gọi `GET /api/teacher/lessons` trả về danh sách các bản ghi `lesson_assignments` của giáo viên hiện tại.

## States
- **READY**: Danh sách bài học hiển thị rõ ràng với huy hiệu màu sắc trực quan.
- **EMPTY**: Nếu không có bài nào khớp với bộ lọc, hiển thị thông báo rỗng.

## Problems
- Chưa có ô tìm kiếm nhanh tên bài học khi danh sách bài được giao quá dài.

## Notes
- Giáo viên chỉ nhìn thấy duy nhất các bài học thuộc thẩm quyền của mình.

---

# Page: Teacher Lesson Studio
- **Route**: `/my-lessons/[lessonId]`
- **App**: `lingora-admin`
- **Role**: Teacher
- **Status**: PASS
- **Screenshot**: `teacher/220-lesson-editor-metadata-desktop.png` đến `teacher/227-lesson-editor-mobile.png`

## Purpose
Phân hệ Content Authoring Studio chuyên sâu dành cho giáo viên. Cho phép biên tập siêu dữ liệu bài học, tạo các khối nội dung phong phú (Paragraph, Dialogue, Grammar, Character), liên kết từ vựng và thiết kế bài tập tương tác (MCQ, Fill in blank).

## Sections
- **Studio Header & Action Bar**:
  - Tiêu đề bài học và trạng thái bản nháp.
  - Nút "Lưu bản nháp" (`#btnSaveDraft`).
  - Nút "Gửi kiểm duyệt" (`#btnSubmitReview`).
  - Thông báo lưu tự động / thông báo thành công.
- **Section 1: Lesson Metadata**:
  - Tên bài học (Tiếng Việt và ngôn ngữ mục tiêu).
  - Mô tả bài học & Mục tiêu đầu ra (Learning Objectives).
  - Ước lượng thời gian học (phút).
- **Section 2: Content Blocks Builder**:
  - Danh sách các khối nội dung có thể kéo thả, sắp xếp lại thứ tự.
  - Các loại khối hỗ trợ: Paragraph (Đoạn văn giải thích), Dialogue (Hội thoại đối đáp), Callout (Hộp ngữ pháp trọng tâm), Character (Khối ký tự kèm nét vẽ).
  - Bộ nút thêm khối: "Thêm đoạn văn", "Thêm hội thoại", "Thêm khối ngữ pháp", "Thêm khối ký tự".
- **Section 3: Vocabulary Authoring**:
  - Khu vực liên kết các từ vựng trọng tâm trong bài học kèm phiên âm, dịch nghĩa và loại từ.
- **Section 4: Exercise Authoring**:
  - Soạn thảo các câu hỏi trắc nghiệm MCQ hoặc điền từ.
  - Thiết lập đáp án đúng, các phương án nhiễu (distractors) và lời giải thích chi tiết cho câu sai.
- **Section 5: Submission & Lock Warning**:
  - Khi bài học đang ở trạng thái `IN_REVIEW`, toàn bộ các ô nhập dữ liệu bị khóa (Read-only/Disabled) để bảo vệ tính toàn vẹn trong quá trình Admin đánh giá.

## Actions
- Thêm, sửa, xóa và sắp xếp các khối nội dung bài học.
- Thêm và thiết lập câu hỏi bài tập.
- Bấm `#btnSaveDraft` để lưu vào DB và LocalStorage.
- Bấm `#btnSubmitReview` để nộp bản nháp cho Admin kiểm duyệt.

## Navigation
- Nộp bài thành công: Trạng thái chuyển sang `IN_REVIEW`, có thể quay về `/my-lessons`.
- Bấm nút "Xem trước": Mở chế độ xem trước `/teacher-preview/[lessonId]`.

## Data
- Gọi `GET /api/teacher/lessons/[lessonId]/draft` nạp dữ liệu bản nháp.
- Gửi `PUT /api/teacher/lessons/[lessonId]/draft` lưu bản nháp (`lesson_revisions`).
- Gửi `POST /api/teacher/lessons/[lessonId]/submit` chuyển trạng thái nộp bài kiểm duyệt.

## States
- **DRAFT**: Trạng thái mở, cho phép chỉnh sửa mọi trường thông tin.
- **SAVING**: Hiển thị spinner khi đang lưu.
- **SAVED**: Banner thông báo lưu thành công màu xanh lá.
- **LOCKED_IN_REVIEW**: Toàn bộ form bị khóa mờ kèm banner cảnh báo đang trong hàng đợi kiểm duyệt.

## Problems
- Chưa hỗ trợ tính năng Hoàn tác / Làm lại (Undo / Redo qua phím tắt Ctrl+Z) trong trình soạn thảo khối nội dung.

## Notes
- Cơ chế kiểm soát phiên bản (Optimistic Concurrency Control) ngăn chặn ghi đè dữ liệu khi có nhiều phiên làm việc đồng thời.

---

# Page: Teacher Preview
- **Route**: `/teacher-preview/[lessonId]`
- **App**: `lingora-admin`
- **Role**: Teacher
- **Status**: PASS
- **Screenshot**: `teacher/220-lesson-editor-metadata-desktop.png` (Tích hợp trong Studio view)

## Purpose
Cho phép giáo viên xem trước trực tiếp bài học của mình dưới góc nhìn của học viên trước khi nộp bản nháp lên Quản trị viên kiểm duyệt.

## Sections
- **Preview Banner**: Cảnh báo "Chế độ xem trước nội dung bản nháp dành cho Giáo viên".
- **Learner Viewport Simulator**: Giả lập giao diện đọc bài và làm bài tập giống hệt ứng dụng học viên.

## Actions
- Bấm chuyển đổi giữa tab "Đọc bài" và "Làm thử bài tập".
- Bấm "Quay lại chỉnh sửa" để tiếp tục sửa đổi trong Studio.

## Navigation
- Quay lại `/my-lessons/[lessonId]`.

## Data
- Nạp trực tiếp dữ liệu bản nháp từ bộ nhớ hoặc DB draft của giáo viên.

## States
- **READY**: Mô phỏng trung thực giao diện người học.

## Problems
- Chưa có công cụ chuyển đổi nhanh giữa khung nhìn điện thoại và máy tính ngay trong màn hình preview.

## Notes
- Giúp giảm thiểu tối đa các lỗi hiển thị hoặc định dạng ngữ liệu trước khi gửi bài duyệt.

---

# Page: Admin Dashboard
- **Route**: `/dashboard`
- **App**: `lingora-admin`
- **Role**: Admin
- **Status**: PASS
- **Screenshot**: `admin/300-admin-dashboard-desktop.png`, `admin/301-admin-dashboard-mobile.png`

## Purpose
Bảng điều khiển trung tâm dành cho Quản trị viên hệ thống. Cung cấp tổng quan về các chỉ số KPI vận hành, số lượng ngôn ngữ, khóa học, giáo viên hoạt động, số lượng bài học đang chờ duyệt và lối tắt tới các phân hệ quản lý.

## Sections
- **KPI Metric Cards**:
  - Tổng số Ngôn ngữ đang hoạt động.
  - Tổng số Khóa học đã xuất bản.
  - Số lượng bài học đang chờ duyệt (`Pending Submissions` - Đánh dấu đỏ khi > 0).
  - Số lượng Giáo viên đang giảng dạy.
- **Pending Review Quick List**: Danh sách 5 bài nộp kiểm duyệt mới nhất kèm tên giáo viên và thời gian nộp.
- **Quick Navigation Shortcuts**: Lối tắt truy cập nhanh vào Quản trị Ngôn ngữ, Khóa học, Giáo viên, Đánh giá, và Nhật ký hệ thống.
- **Recent System Activities**: Tóm tắt 5 sự kiện nhật ký mới nhất.

## Actions
- Click vào thẻ KPI để điều hướng đến phân hệ chi tiết tương ứng.
- Click nút "Xem toàn bộ hàng đợi duyệt" để mở `/review`.

## Navigation
- Tới `/review` để duyệt bài nộp.
- Tới `/languages`, `/courses`, `/teachers`, `/assessments`, `/audit-events`.

## Data
- Gọi `GET /api/admin/metrics` tổng hợp số liệu từ các bảng trong cơ sở dữ liệu.

## States
- **READY**: Bố cục trực quan, các chỉ số hiển thị rõ ràng và cập nhật tức thời.

## Problems
- Thiếu biểu đồ trực quan hóa (chart/graph) xu hướng nộp bài và học tập theo thời gian 30 ngày qua.

## Notes
- Giao diện Admin tuân thủ tông màu Slate/Indigo chuyên nghiệp, độ tương phản cao.

---

# Page: Languages Management
- **Route**: `/languages`
- **App**: `lingora-admin`
- **Role**: Admin
- **Status**: PASS
- **Screenshot**: `admin/310-languages-list-desktop.png`, `admin/311-languages-create-modal-desktop.png`, `admin/312-languages-mobile.png`

## Purpose
Quản trị danh mục các ngôn ngữ được giảng dạy trong hệ thống Lingora (Tiếng Anh, Tiếng Nhật, Tiếng Trung, v.v.).

## Sections
- **Page Header**: Tiêu đề "Quản lý Ngôn ngữ", nút "+ Thêm ngôn ngữ mới" (`#btnCreateLanguage`).
- **Languages Data Table**:
  - Mã ngôn ngữ (Code: `en`, `ja`, `zh`, v.v.).
  - Tên tiếng Việt và Tên bản địa.
  - Hướng văn bản (LTR / RTL).
  - Trạng thái hoạt động (Active / Inactive badge).
  - Nút hành động (Sửa, Đổi trạng thái).
- **Create Language Modal**:
  - Form nhập mã ISO, tên ngôn ngữ, cờ đại diện, hướng viết.
  - Nút Hủy và nút "Lưu ngôn ngữ".

## Actions
- Bấm nút mở modal tạo ngôn ngữ mới.
- Điền form và submit tạo ngôn ngữ.
- Chuyển đổi trạng thái kích hoạt của ngôn ngữ.

## Navigation
- Giữ nguyên trang, dữ liệu bảng được cập nhật ngay lập tức sau khi lưu.

## Data
- Gọi `GET /api/languages` lấy danh sách ngôn ngữ.
- Gửi `POST /api/languages` tạo mới ngôn ngữ vào DB table `languages`.

## States
- **READY**: Bảng dữ liệu hiển thị rõ ràng.
- **MODAL_OPEN**: Modal hiển thị mượt mà trên nền mờ.

## Problems
- Không có ô tìm kiếm lọc nhanh theo mã hoặc tên ngôn ngữ trên bảng.

## Notes
- Toàn bộ mã ngôn ngữ được chuẩn hóa theo chuẩn ISO 639-1.

---

# Page: Frameworks Management
- **Route**: `/frameworks`
- **App**: `lingora-admin`
- **Role**: Admin
- **Status**: PASS
- **Screenshot**: `admin/320-frameworks-list-desktop.png`, `admin/322-frameworks-mobile.png`

## Purpose
Quản trị danh mục các Khung năng lực ngôn ngữ chuẩn quốc tế (CEFR cho Tiếng Anh/Âu, JLPT cho Tiếng Nhật, HSK cho Tiếng Trung).

## Sections
- **Page Header**: Tiêu đề "Khung năng lực chuẩn", nút "+ Thêm khung năng lực".
- **Frameworks Grid / Table**:
  - Mã khung (CEFR, JLPT, HSK).
  - Tên khung năng lực và cơ quan ban hành.
  - Ngôn ngữ áp dụng tương ứng.
  - Số lượng cấp độ (Levels count).
  - Nút "Quản lý cấp độ" (`#btnManageLevels`).

## Actions
- Bấm nút thêm khung năng lực mới.
- Click nút xem chi tiết và quản lý cấp độ của một khung năng lực.

## Navigation
- Click quản lý cấp độ: Điều hướng sang `/frameworks/[frameworkId]`.

## Data
- Gọi `GET /api/frameworks` lấy danh mục khung năng lực từ DB table `frameworks`.

## States
- **READY**: Hiển thị danh sách khung năng lực kèm số lượng cấp độ tương ứng.

## Problems
- Chưa hỗ trợ xuất dữ liệu khung năng lực ra định dạng JSON/CSV.

## Notes
- Khung năng lực là nền tảng cốt lõi định hình toàn bộ cấu trúc phân cấp bài học của Lingora.

---

# Page: Framework Detail & Levels
- **Route**: `/frameworks/[frameworkId]`
- **App**: `lingora-admin`
- **Role**: Admin
- **Status**: PASS
- **Screenshot**: `admin/321-frameworks-detail-levels-desktop.png`

## Purpose
Xem chi tiết và cấu hình thứ tự các Cấp độ (Levels: A1, A2, B1, B2, C1, C2 hoặc N5, N4, N3, N2, N1) thuộc một khung năng lực cụ thể.

## Sections
- **Framework Info Header**: Tên khung năng lực, ngôn ngữ áp dụng, mô tả.
- **Levels Ordered List / Table**:
  - Thứ tự cấp độ (Rank / Sort Order).
  - Mã cấp độ (Code: `A1`, `A2`, v.v.).
  - Tiêu đề cấp độ và mô tả yêu cầu năng lực đạt được.
  - Nút sắp xếp thứ tự (Move Up / Move Down).
  - Nút chỉnh sửa thông tin cấp độ.
- **Add Level Form / Button**: Nút thêm cấp độ mới vào khung năng lực.

## Actions
- Thêm cấp độ mới vào khung.
- Điều chỉnh thứ tự phân cấp năng lực (Sort order).
- Cập nhật tên và mô tả yêu cầu cấp độ.

## Navigation
- Bấm nút quay lại danh sách: Trở về `/frameworks`.

## Data
- Gọi `GET /api/frameworks/[frameworkId]` lấy thông tin khung và mảng `framework_levels`.
- Gửi `PUT /api/frameworks/[frameworkId]/reorder-levels` cập nhật thứ tự.

## States
- **READY**: Danh sách các cấp độ được sắp xếp chuẩn xác từ thấp đến cao.

## Problems
- Thao tác đổi thứ tự dùng nút mũi tên bấm từng bước, chưa có tính năng kéo thả trực quan (Drag & Drop).

## Notes
- Ràng buộc toàn vẹn DB đảm bảo thứ tự cấp độ không bị trùng lặp và không có khoảng trống thứ hạng.

---

# Page: Courses Management
- **Route**: `/courses`
- **App**: `lingora-admin`
- **Role**: Admin
- **Status**: PASS
- **Screenshot**: `admin/330-courses-list-desktop.png`, `admin/332-courses-mobile.png`

## Purpose
Quản lý danh mục các Khóa học trong toàn hệ thống. Cho phép tạo khóa học mới, gán ngôn ngữ và khung năng lực áp dụng.

## Sections
- **Header**: Tiêu đề "Quản lý Khóa học", nút "+ Tạo khóa học mới" (`#btnCreateCourse`).
- **Filters Bar**: Bộ lọc theo Ngôn ngữ và theo Khung năng lực.
- **Courses Grid / Cards**:
  - Tên khóa học và mã khóa học.
  - Ngôn ngữ mục tiêu và cờ đại diện.
  - Khung năng lực liên kết.
  - Số lượng Unit và tổng số bài học trong khóa.
  - Trạng thái (Bản nháp / Đã xuất bản).
  - Nút "Quản lý nội dung khóa học" (`#btnViewCourseDetail`).

## Actions
- Lọc danh sách khóa học theo tiêu chí.
- Bấm nút tạo khóa học mới qua modal.
- Bấm xem chi tiết khóa học để quản lý các Unit.

## Navigation
- Click vào khóa học: Điều hướng sang `/courses/[courseId]`.

## Data
- Gọi `GET /api/courses` với các tham số lọc `languageId`, `frameworkId`.

## States
- **READY**: Thẻ khóa học hiển thị sinh động kèm đầy đủ thông tin thống kê.
- **EMPTY**: Hiển thị thông báo khi không tìm thấy khóa học phù hợp với bộ lọc.

## Problems
- Chưa có tính năng sao chép (Duplicate) cấu trúc khóa học để tạo khóa học tương tự nhanh chóng.

## Notes
- Khóa học đóng vai trò gốc kết nối toàn bộ tiến trình học tập của học viên.

---

# Page: Course Detail & Units
- **Route**: `/courses/[courseId]`
- **App**: `lingora-admin`
- **Role**: Admin
- **Status**: PASS
- **Screenshot**: `admin/331-courses-detail-units-desktop.png`

## Purpose
Xem chi tiết một khóa học và quản lý danh sách các Đơn vị bài học (Units) bên trong khóa học đó.

## Sections
- **Course Summary Header**:
  - Tên khóa học, mô tả, ngôn ngữ, cấp độ mục tiêu.
  - Nút "Sửa thông tin khóa học".
  - Nút "+ Thêm Unit mới" (`#btnCreateUnit`).
- **Units List / Table**:
  - Số thứ tự Unit (Index).
  - Tên Unit và chủ đề trọng tâm.
  - Số lượng bài học hiện có trong Unit.
  - Trạng thái của Unit.
  - Nút hành động: "Quản lý bài học" (`#btnManageUnitLessons`), "Sửa Unit", "Xóa Unit".

## Actions
- Bấm thêm Unit mới.
- Sửa đổi tiêu đề hoặc thứ tự Unit.
- Bấm nút quản lý bài học của Unit tương ứng.

## Navigation
- Click quản lý bài học: Điều hướng sang `/courses/[courseId]/units/[unitId]`.
- Bấm nút quay lại danh mục khóa học: Về `/courses`.

## Data
- Gọi `GET /api/courses/[courseId]` lấy thông tin chi tiết khóa học và mảng các `units`.

## States
- **READY**: Danh sách Unit được xếp theo đúng lộ trình học từ dễ đến khó.

## Problems
- Chưa hiển thị tổng số từ vựng trọng tâm tích lũy trên từng Unit.

## Notes
- Mỗi Unit tập trung vào một chủ đề giao tiếp hoặc ngữ cảnh thực tế rõ rệt.

---

# Page: Unit Lessons and Assignment
- **Route**: `/courses/[courseId]/units/[unitId]`
- **App**: `lingora-admin`
- **Role**: Admin
- **Status**: PASS
- **Screenshot**: `admin/340-unit-lessons-list-desktop.png`, `admin/341-unit-lessons-assign-teacher-modal-desktop.png`, `admin/342-unit-lessons-mobile.png`

## Purpose
Quản trị danh sách các Bài học thuộc một Unit cụ thể và thực hiện phân công giáo viên chịu trách nhiệm biên soạn bài học.

## Sections
- **Unit Breadcrumb & Header**: Tên khóa học > Tên Unit, nút "+ Thêm bài học mới".
- **Lessons Table**:
  - Thứ tự bài học trong Unit.
  - Tiêu đề bài học.
  - Giáo viên được phân công (`Assigned Teacher` kèm email).
  - Phiên bản hiện tại và trạng thái bài học (`DRAFT`, `IN_REVIEW`, `PUBLISHED`).
  - Nút "Phân công giáo viên" (`#btnAssignTeacher`).
  - Nút "Xem nội dung bài học".
- **Assign Teacher Modal**:
  - Dropdown chọn giáo viên đang hoạt động trong hệ thống.
  - Ghi chú hạn hoàn thành (Deadline / Notes).
  - Nút "Xác nhận phân công".

## Actions
- Thêm bài học mới vào Unit.
- Bấm mở modal phân công giáo viên cho bài học đã chọn.
- Chọn giáo viên từ dropdown và bấm xác nhận phân công.

## Navigation
- Giữ nguyên trang, bảng bài học tự động cập nhật tên giáo viên ngay sau khi gán.
- Bấm quay lại: Trở về `/courses/[courseId]`.

## Data
- Gọi `GET /api/courses/[courseId]/units/[unitId]/lessons` lấy danh sách bài học và phân công.
- Gửi `POST /api/admin/lessons/[lessonId]/assign` gán giáo viên vào bản ghi `lesson_assignments`.

## States
- **READY**: Bảng hiển thị trực quan trạng thái phân công của từng bài học.
- **MODAL_ASSIGN**: Modal phân công mở mượt mà kèm danh sách giáo viên khả dụng.

## Problems
- Chưa có bộ lọc hiển thị riêng các bài học "Chưa được phân công" để Admin dễ dàng rà soát bài còn trống.

## Notes
- Khi phân công hoàn tất, hệ thống tự động mở quyền truy cập cho giáo viên tương ứng tại `/my-lessons`.

---

# Page: Teachers Management
- **Route**: `/teachers`
- **App**: `lingora-admin`
- **Role**: Admin
- **Status**: PASS
- **Screenshot**: `admin/350-teachers-list-desktop.png`, `admin/351-teachers-mobile.png`

## Purpose
Quản lý đội ngũ Giáo viên trong toàn bộ hệ thống Lingora: mời giáo viên mới, xem danh sách bài học đang phụ trách, và quản lý trạng thái tài khoản.

## Sections
- **Page Header**: Tiêu đề "Đội ngũ Giáo viên", nút "+ Mời giáo viên mới" (`#btnInviteTeacher`).
- **Teachers Data Table**:
  - Họ và tên giáo viên.
  - Email liên hệ.
  - Trạng thái tài khoản (Đang hoạt động `ACTIVE`, Đã gửi lời mời `INVITED`, Tạm khóa `SUSPENDED`).
  - Số lượng bài học đang phụ trách.
  - Ngày tham gia hệ thống.
  - Nút hành động: "Gửi lại email mời", "Khóa / Mở khóa tài khoản".
- **Invite Teacher Modal**:
  - Ô nhập email giáo viên.
  - Ô nhập họ tên đầy đủ.
  - Nút "Gửi lời mời".

## Actions
- Bấm nút mở modal mời giáo viên mới.
- Nhập thông tin và gửi lời mời kích hoạt tài khoản.
- Khóa hoặc mở lại tài khoản giáo viên.

## Navigation
- Giữ nguyên trang, danh sách tự cập nhật sau khi mời thành công.

## Data
- Gọi `GET /api/teachers` lấy danh sách giáo viên.
- Gửi `POST /api/teachers/invite` tạo tài khoản và sinh mã kích hoạt (Activation Token).

## States
- **READY**: Bảng dữ liệu hiển thị chi tiết thông tin giáo viên và trạng thái kích hoạt.

## Problems
- Chưa có tính năng phân quyền giáo viên theo từng chuyên môn ngôn ngữ cụ thể (vd: chỉ được biên tập Tiếng Nhật).

## Notes
- Đảm bảo quy trình tuyển dụng và cấp quyền giáo viên diễn ra minh bạch, an toàn.

---

# Page: Admin Review Queue
- **Route**: `/review`
- **App**: `lingora-admin`
- **Role**: Admin / Reviewer
- **Status**: PASS
- **Screenshot**: `admin/360-review-queue-desktop.png`

## Purpose
Hàng đợi kiểm duyệt trung tâm dành cho Quản trị viên và Ban kiểm duyệt nội dung. Hiển thị tất cả các bài nộp từ giáo viên đang chờ đánh giá chất lượng trước khi phát hành tới học viên.

## Sections
- **Page Header**: Tiêu đề "Hàng đợi kiểm duyệt bài học", tổng số bài đang chờ xử lý (`Pending Count`).
- **Filter Bar**: Lọc theo Khóa học, theo Giáo viên nộp bài, và theo thời gian nộp.
- **Submissions Data Table**:
  - Tên bài học và mã bài.
  - Khóa học & Unit liên quan.
  - Giáo viên nộp bài kèm ảnh đại diện/email.
  - Phiên bản nháp (Revision).
  - Thời điểm nộp bài (Timestamp).
  - Trạng thái kiểm duyệt (`PENDING`, `APPROVED`, `REJECTED`).
  - Nút hành động: "Mở kiểm duyệt chi tiết" (`#btnOpenReviewDetail`).

## Actions
- Lọc danh sách bài nộp theo các tiêu chí.
- Bấm vào một bài nộp để mở giao diện kiểm duyệt chuyên sâu.

## Navigation
- Click bài nộp: Điều hướng sang `/review/[submissionId]`.

## Data
- Gọi `GET /api/admin/reviews/queue` lấy danh sách các bản ghi `lesson_submissions` có trạng thái tương ứng.

## States
- **READY**: Danh sách bài nộp hiển thị rõ ràng thứ tự thời gian nộp từ cũ đến mới.
- **EMPTY**: Khi không có bài nộp nào, hiển thị "Hàng đợi sạch sẽ! Không có bài học nào đang chờ duyệt".

## Problems
- Chưa có tính năng gán bài nộp cho một Reviewer cụ thể trong trường hợp đội ngũ kiểm duyệt có nhiều người.

## Notes
- Quy trình kiểm duyệt đóng vai trò chốt chặn chất lượng học liệu số 1 của nền tảng.

---

# Page: Admin Review Detail
- **Route**: `/review/[submissionId]`
- **App**: `lingora-admin`
- **Role**: Admin / Reviewer
- **Status**: PASS
- **Screenshot**: `admin/361-review-detail-content-desktop.png`, `admin/362-review-detail-approval-controls-desktop.png`, `admin/363-review-detail-mobile.png`

## Purpose
Giao diện thẩm định nội dung chi tiết của một bài nộp cụ thể. Cho phép Quản trị viên soi xét toàn bộ khối lý thuyết, từ vựng, câu hỏi bài tập, gửi nhận xét phản hồi cho giáo viên, phê duyệt hoặc xuất bản bài học trực tiếp lên hệ thống.

## Sections
- **Review Header**: Tên bài học, tên giáo viên nộp, ngày giờ nộp bài, mã phiên bản kiểm duyệt.
- **Content Inspector Panel**:
  - Xem trước toàn bộ khối nội dung bài học được render trung thực.
  - Xem trước các thẻ từ vựng và câu hỏi bài tập kèm lời giải thích của giáo viên.
  - Xem khác biệt nội dung (Diff view) so với phiên bản đã xuất bản trước đó (nếu là bản cập nhật).
- **Reviewer Feedback Area**:
  - Khung nhập nhận xét, góp ý chi tiết cho giáo viên (`#reviewCommentTextarea`).
- **Approval & Publishing Action Bar**:
  - Nút "Yêu cầu chỉnh sửa" (`#btnReject` - Màu đỏ cam, yêu cầu bắt buộc có lý do).
  - Nút "Phê duyệt" (`#btnApprove` - Màu xanh lam).
  - Nút "Phê duyệt & Xuất bản ngay" (`#btnPublish` - Màu xanh lá nổi bật).

## Actions
- Soi xét từng khối nội dung bài học.
- Nhập phản hồi góp ý cho giáo viên.
- Bấm Duyệt bài hoặc bấm Xuất bản chính thức để học viên có thể học ngay lập tức.
- Bấm Từ chối trả bài về cho giáo viên kèm lý do chỉnh sửa.

## Navigation
- Duyệt hoặc Xuất bản thành công: Thông báo thành công và chuyển hướng về danh sách `/review`.

## Data
- Gọi `GET /api/admin/reviews/[submissionId]` lấy toàn bộ dữ liệu bài nộp và nội dung bài học.
- Gửi `POST /api/admin/reviews/[submissionId]/approve` phê duyệt bài.
- Gửi `POST /api/admin/reviews/[submissionId]/publish` kích hoạt phiên bản chính thức trên bảng `lessons` và `lesson_revisions`.

## States
- **READY**: Giao diện hiển thị đầy đủ nội dung bài học và bảng điều khiển duyệt.
- **PUBLISHING**: Nút xuất bản hiển thị hiệu ứng đang xử lý khi gửi yêu cầu.
- **PROCESSED**: Khóa các nút hành động khi bài nộp đã được xử lý xong.

## Problems
- Chưa hỗ trợ đánh dấu nhận xét trực tiếp (inline comment) trên từng đoạn văn hoặc từng câu hỏi cụ thể như Google Docs.

## Notes
- Toàn bộ hành động phê duyệt, từ chối và xuất bản đều được ghi nhận nghiêm ngặt vào Nhật ký hoạt động hệ thống (`audit_events`).

---

# Page: Assessments Studio
- **Route**: `/assessments`
- **App**: `lingora-admin`
- **Role**: Admin
- **Status**: PASS
- **Screenshot**: `admin/370-assessments-studio-blueprint-desktop.png`, `admin/371-assessments-studio-assembly-desktop.png`, `admin/372-assessments-mobile.png`

## Purpose
Phân hệ thiết kế và lắp ghép cấu trúc bài kiểm tra đánh giá năng lực tổng hợp (Assessment Blueprint & Version Assembly). Cho phép Quản trị viên cấu hình mục tiêu đánh giá, khung năng lực, độ bao phủ kỹ năng và tự động lắp ghép ngân hàng câu hỏi thành bài kiểm tra hoàn chỉnh.

## Sections
- **Assessment Blueprint Builder**:
  - Chọn Khóa học, Ngôn ngữ, và Khung năng lực mục tiêu.
  - Chọn Cấp độ đánh giá (Target Level: vd A1, A2).
  - Thiết lập mục đích đánh giá: Phân loại đầu vào (Placement), Đánh giá tiến độ (Progress), hay Đánh giá tổng kết (Summative).
  - Cấu hình tỷ lệ câu hỏi theo kỹ năng (Từ vựng, Ngữ pháp, Đọc hiểu, Nghe).
  - Nút "Lưu Blueprint cấu trúc đánh giá".
- **Version Assembly Studio**:
  - Tiêu đề lắp ghép phiên bản (`#assemblyHeading`).
  - Chọn Blueprint nguồn để tạo phiên bản bài kiểm tra.
  - Thuật toán lắp ghép câu hỏi từ ngân hàng bài tập của các bài học đã xuất bản.
  - Danh sách câu hỏi đã được lắp ghép kèm điểm số quy định.
  - Nút "Phát hành phiên bản bài kiểm tra" (`#btnPublishAssessmentVersion`).

## Actions
- Cấu hình thông số Blueprint bài kiểm tra.
- Bấm lưu Blueprint.
- Bấm lắp ghép phiên bản câu hỏi tự động.
- Xuất bản phiên bản bài kiểm tra.

## Navigation
- Giữ nguyên trên trang, chuyển đổi linh hoạt giữa cấu hình Blueprint và Lắp ghép phiên bản.

## Data
- Gọi `GET /api/assessments/blueprints` lấy danh sách blueprint.
- Gửi `POST /api/assessments/blueprints` tạo blueprint mới vào DB table `assessment_blueprints`.
- Gửi `POST /api/assessments/assemble` sinh phiên bản bài kiểm tra vào `assessment_versions`.

## States
- **READY**: Giao diện kỹ thuật chuyên sâu hiển thị đầy đủ các trường tham số cấu hình.
- **ASSEMBLED**: Hiển thị bảng chi tiết các câu hỏi được chọn vào đề kiểm tra sau khi lắp ghép.

## Problems
- Chưa có giao diện làm bài kiểm tra thực tế cho học viên ở phía `lingora-web` (chỉ mới hoàn thiện phân hệ quản trị cấu hình đề thi).

## Notes
- Hệ thống hỗ trợ sinh nhiều phiên bản đề thi khác nhau từ cùng một Blueprint để chống gian lận.

---

# Page: Audit Events Viewer
- **Route**: `/audit-events`
- **App**: `lingora-admin`
- **Role**: Admin
- **Status**: PASS
- **Screenshot**: `admin/380-audit-events-table-desktop.png`, `admin/381-audit-events-filters-desktop.png`, `admin/382-audit-events-mobile.png`

## Purpose
Nhật ký kiểm toán an ninh và truy vết hoạt động toàn hệ thống (Audit Trail Explorer). Lưu trữ bất biến mọi thay đổi quan trọng: đăng nhập, phân công bài học, xuất bản nội dung, sửa đổi điểm số và thay đổi cấu hình.

## Sections
- **Page Header**: Tiêu đề "Nhật ký Hoạt động Hệ thống", tổng số sự kiện ghi nhận.
- **Advanced Filters Bar**:
  - Khoảng thời gian (Từ ngày - Đến ngày).
  - Phân loại chủ thể thực hiện (Actor Kind: `ACCOUNT`, `SYSTEM`).
  - Hành động thực hiện (Action Type: `LOGIN`, `ASSIGN_LESSON`, `APPROVE_SUBMISSION`, `PUBLISH_LESSON`, v.v.).
  - Loại đối tượng tác động (Target Kind: `LESSON`, `COURSE`, `ACCOUNT`).
  - Kết quả thực hiện (Success / Failure).
  - Nút "Áp dụng bộ lọc" (`#btnApplyAuditFilters`) và "Đặt lại".
- **Audit Events Data Table**:
  - Dấu thời gian chính xác (Timestamp đến mili-giây).
  - Người thực hiện (Actor Email / ID).
  - Hành động (Action Badge).
  - Đối tượng chịu tác động (Target ID / Type).
  - Địa chỉ IP & Thiết bị (User Agent).
  - Chi tiết tải trọng (Payload JSON Modal view).
- **Pagination Controls**: Phân trang theo con trỏ thời gian (Cursor-based pagination) đảm bảo tốc độ truy vấn cao.

## Actions
- Chọn các tiêu chí lọc và bấm áp dụng lọc.
- Bấm vào một dòng sự kiện để xem chi tiết JSON payload ghi lại trạng thái trước và sau khi thay đổi.
- Bấm nút chuyển trang tiếp theo / trang trước.

## Navigation
- Giữ nguyên trên trang, dữ liệu bảng được truy vấn theo query params.

## Data
- Gọi `GET /api/admin/audit-events` với các tham số lọc truy vấn DB table `audit_events`.

## States
- **READY**: Bảng dữ liệu hiển thị rõ ràng, mã màu sắc phân biệt các loại hành động.
- **FILTERED**: Bảng lọc chính xác các sự kiện theo đúng tiêu chí tìm kiếm.

## Problems
- Chưa hỗ trợ tính năng xuất toàn bộ file log ra định dạng CSV phục vụ báo cáo an ninh độc lập.

## Notes
- Dữ liệu nhật ký được thiết kế theo cơ chế append-only (chỉ ghi thêm, không bao giờ sửa hoặc xóa) đáp ứng tiêu chuẩn kiểm toán doanh nghiệp.

---

# Page: Error and Denied States
- **Route**: Nhiều route khác nhau
- **App**: `lingora-web` và `lingora-admin`
- **Role**: Guest / Learner / Teacher / Admin
- **Status**: PASS
- **Screenshot**: `error/900-learner-404-desktop.png` đến `error/905-unauthorized-redirect-login.png`

## Purpose
Tập hợp các màn hình xử lý biên lỗi hệ thống, trang không tồn tại (404 Not Found), và cơ chế phòng vệ phân quyền kiểm soát truy cập (403 Access Denied & Unauthorized Redirect).

## Sections
- **Learner 404 Page (`/unknown-route`)**:
  - Minh họa phi hành gia / robot ngộ nghĩnh.
  - Tiêu đề "Không tìm thấy trang yêu cầu".
  - Nút quay về Trang chủ học viên.
- **Admin 404 Page**:
  - Thông báo lỗi đường dẫn quản trị không tồn tại.
  - Nút quay về Bảng điều khiển quản trị.
- **Teacher Access Denied View**:
  - Hiển thị khi Giáo viên cố tình truy cập vào URL quản trị như `/languages` hoặc `/dashboard`.
  - Cảnh báo màu đỏ: "Bạn không có quyền truy cập vào khu vực này. Chỉ dành riêng cho Quản trị viên".
  - Nút quay lại trang bài học của tôi (`/my-lessons`).
- **Admin Access Denied View**:
  - Hiển thị khi Quản trị viên truy cập vào URL tác nghiệp độc quyền của giáo viên (`/my-lessons`).
  - Thông báo: "Chỉ giáo viên được phân công mới có quyền truy cập khu vực này".
  - Nút quay về Dashboard quản trị.
- **Unauthorized Redirect**:
  - Khi người dùng chưa đăng nhập cố tình mở các URL được bảo vệ, hệ thống tự động chặn và redirect về đúng trang `/login` kèm tham số lưu lại URL đích.

## Actions
- Bấm các nút quay về trang chủ hoặc trang hợp lệ tương ứng với quyền của tài khoản.

## Navigation
- Điều hướng người dùng về đúng khu vực được phép hoạt động an toàn.

## Data
- Kiểm tra qua Next.js Server Middleware và Session Token Guard.

## States
- **ERROR_404**: Trang báo lỗi không tìm thấy đường dẫn.
- **ACCESS_DENIED**: Màn hình chặn truy cập phân quyền nghiêm ngặt.
- **REDIRECT**: Tự động chuyển hướng ngay lập tức.

## Problems
- Trang 404 của `lingora-admin` chưa có phong cách thiết kế đồng bộ với trang 404 của `lingora-web`.

## Notes
- Cơ chế bảo vệ đa tầng (Middleware + Server Component Check + API Route Guard) đảm bảo tuyệt đối không có lỗ hổng rò rỉ dữ liệu chéo giữa các vai trò.

---

# Page: Unimplemented Learner Assessment
- **Route**: `/assessment` hoặc `/assessments/[assessmentId]`
- **App**: `lingora-web`
- **Role**: Learner
- **Status**: NOT_IMPLEMENTED (Không triển khai trong hợp đồng hiện tại)
- **Screenshot**: Không có (Trang trả về 404 khi truy cập)

## Purpose
Giao diện dự kiến cho học viên làm bài kiểm tra đánh giá năng lực tổng hợp đã được biên tập và xuất bản từ Admin Assessment Studio.

## Sections
- *Chưa triển khai mã nguồn trên giao diện học viên*. Hiện tại học viên chỉ đánh giá tiến độ qua từng bài học và phiên ôn tập SRS.

## Actions
- Không khả dụng.

## Navigation
- Khi người dùng gõ URL `/assessment`, ứng dụng điều hướng đến màn hình 404 Not Found.

## Data
- Backend đã có API và bảng DB lưu trữ Blueprint và Version (`assessment_blueprints`, `assessment_versions`), nhưng chưa có Controller endpoint phục vụ học viên nộp bài thi tổng hợp.

## States
- **NOT_IMPLEMENTED**: Chưa có mã nguồn component trên ứng dụng web người học.

## Problems
- Cần lập kế hoạch phát triển phân hệ thi cử học viên ở giai đoạn tiếp theo của lộ trình sản phẩm.

## Notes
- Đây là phạm vi tính năng được thống nhất trì hoãn trong các hợp đồng giai đoạn đầu, không phải lỗi kỹ thuật phát sinh.
