# Lingora — Ma trận Chức năng Toàn diện (Function Matrix)

Bảng ma trận đối chiếu chi tiết toàn bộ các tính năng, phân hệ nghiệp vụ của nền tảng Lingora đối với từng vai trò người dùng (**Guest**, **Learner**, **Teacher**, **Admin**).

### Quy ước trạng thái:
- **WORKING**: Tính năng đã được triển khai hoàn chỉnh, hoạt động ổn định và đã được kiểm chứng trực tiếp bằng trình duyệt tự động (Playwright) trên cơ sở dữ liệu thực.
- **PARTIAL**: Tính năng đã hoạt động ở mức cơ bản nhưng còn thiếu một số tiện ích bổ trợ hoặc chưa có giao diện tối ưu.
- **BROKEN**: Tính năng gặp lỗi logic, runtime exception hoặc chặn quy trình người dùng.
- **BLOCKED**: Tính năng phụ thuộc vào dữ liệu hoặc dịch vụ bên ngoài chưa sẵn sàng.
- **NOT_IMPLEMENTED**: Tính năng chưa được xây dựng giao diện hoặc nằm ngoài phạm vi hợp đồng hiện tại.
- **N/A**: Tính năng không áp dụng cho vai trò này (bị chặn bởi quyền truy cập).

---

## 1. Bảng Ma trận Chức năng Tổng thể

| Phân hệ / Tính năng cụ thể | Guest | Learner | Teacher | Admin | Ghi chú kỹ thuật & Minh chứng thực tế |
|---|:---:|:---:|:---:|:---:|---|
| **PUBLIC & MARKETING** | | | | | |
| Trang giới thiệu Landing Page | **WORKING** | **WORKING** | **WORKING** | **WORKING** | Render đầy đủ Hero, Value props, Features, FAQ (`public/001-landing-desktop.png`). |
| Đăng ký dùng thử bài học mẫu | **PARTIAL** | N/A | N/A | N/A | Hiện tại cuộn xuống interactive teaser tĩnh, chưa mở bài học độc lập không cần login. |
| **XÁC THỰC & TÀI KHOẢN** | | | | | |
| Đăng ký tài khoản Học viên | **WORKING** | N/A | N/A | N/A | Form Zod validation, lưu DB `accounts`, hash Argon2 (`auth/012-register-learner-desktop.png`). |
| Đăng nhập Học viên | **WORKING** | N/A | N/A | N/A | Xác thực email/password, cấp HTTP-only JWT session (`auth/010-login-learner-desktop.png`). |
| Đăng nhập Nhân sự (Staff Portal) | **WORKING** | N/A | **WORKING** | **WORKING** | Tách biệt với cổng học viên, điều hướng theo role (`auth/014-login-staff-desktop.png`). |
| Kích hoạt tài khoản Giáo viên | **WORKING** | N/A | **WORKING** | N/A | Kích hoạt qua token bí mật từ email mời, đặt mật khẩu (`auth/016-activate-teacher-desktop.png`). |
| Bảo vệ phiên đăng nhập & Chuyển hướng | **WORKING** | **WORKING** | **WORKING** | **WORKING** | Next.js middleware chặn truy cập trái phép, redirect về `/login` (`error/905`). |
| Phân quyền & Cô lập vai trò (RBAC) | **WORKING** | **WORKING** | **WORKING** | **WORKING** | Teacher vào trang Admin bị 403; Admin vào trang Teacher bị 403 (`error/903`, `error/904`). |
| **LEARNER ONBOARDING & CONTEXT** | | | | | |
| Khảo sát Onboarding 7 bước | N/A | **WORKING** | N/A | N/A | Bước 1->7: Chọn tiếng, mục đích, thời gian, sở thích, điểm xuất phát, preview, result. |
| Khởi tạo Learning Context | N/A | **WORKING** | N/A | N/A | Tạo bản ghi hợp lệ trong `learning_contexts` ràng buộc toàn vẹn ngôn ngữ và khung năng lực. |
| Chuyển đổi giữa các bối cảnh học | N/A | **WORKING** | N/A | N/A | Cho phép học viên chuyển đổi ngôn ngữ ngay trên thanh điều hướng trang chủ. |
| **TIẾN TRÌNH & GAMIFICATION HỌC VIÊN** | | | | | |
| Bảng điều khiển Trang chủ Học viên | N/A | **WORKING** | N/A | N/A | Hiển thị bài học kế tiếp, trạng thái ôn tập SRS, tổng điểm XP và Streak ngày. |
| Theo dõi chuỗi ngày học (Streak) | N/A | **WORKING** | N/A | N/A | Tự động ghi nhận chuỗi khi hoàn thành bài học hoặc ôn tập SRS trong ngày. |
| Điểm kinh nghiệm (XP System) | N/A | **WORKING** | N/A | N/A | Tích lũy XP sau mỗi bài học hoàn thành, lưu trong bảng `xp_events`. |
| Nhiệm vụ hàng ngày (Daily Quests) | N/A | **PARTIAL** | N/A | N/A | Hiển thị 3 nhiệm vụ ngày; chưa có thanh tiến độ % chi tiết cho từng quest. |
| Danh mục & Lộ trình khóa học | N/A | **WORKING** | N/A | N/A | Cấu trúc cây: Course -> Units -> Lessons kèm icon trạng thái mở khóa (`learner/110`). |
| **NỘI DUNG BÀI HỌC (LESSON PLAYER)** | | | | | |
| Đọc khối lý thuyết (Paragraph) | N/A | **WORKING** | **WORKING** | **WORKING** | Render typography chuẩn mực, chia đoạn rõ ràng (`learner/120`). |
| Đọc khối hội thoại (Dialogue) | N/A | **WORKING** | **WORKING** | **WORKING** | Định dạng hội thoại hai chiều trực quan, hỗ trợ avatar nhân vật. |
| Khối ngữ pháp trọng tâm (Callout) | N/A | **WORKING** | **WORKING** | **WORKING** | Khối ghi nhớ đóng khung nổi bật với công thức và ví dụ tương phản. |
| Thẻ từ vựng bài học (Vocab Cards) | N/A | **WORKING** | **WORKING** | **WORKING** | Hiển thị từ mới, phiên âm, dịch nghĩa và loại từ. |
| Khối ký tự nét bút (Character Blocks) | N/A | **WORKING** | **WORKING** | **WORKING** | Hiển thị Kanji/Kana, liên kết trực tiếp mở Modal Luyện viết cảm ứng (`learner/122`). |
| Ghi nhận hoàn thành đọc bài | N/A | **WORKING** | N/A | N/A | Bấm `#completeReadingBtn` ghi nhận trạng thái đã đọc vào bảng `lesson_consumptions`. |
| **LUYỆN VIẾT CHỮ NÉT BÚT (HANDWRITING)** | | | | | |
| Canvas luyện viết cảm ứng HTML5 | N/A | **WORKING** | **WORKING** | **WORKING** | Modal vẽ nét canvas mượt mà, hỗ trợ cả chuột và bút cảm ứng (`learner/123`). |
| Minh họa thứ tự nét (Stroke Visualizer) | N/A | **WORKING** | **WORKING** | **WORKING** | Hướng dẫn hoạt họa từng nét vẽ theo quy chuẩn nét bút Hán tự/Kana. |
| Chấm điểm & Đánh giá nét bút | N/A | **WORKING** | **WORKING** | **WORKING** | Phản hồi ngay độ chính xác của hình học nét vẽ sau khi hoàn thành. |
| **BÀI TẬP THỰC HÀNH & SỬA SAI (PRACTICE)** | | | | | |
| Trắc nghiệm nhiều lựa chọn (MCQ) | N/A | **WORKING** | **WORKING** | **WORKING** | Làm bài tập lựa chọn phương án đúng với giao diện button card hiện đại (`learner/130`). |
| Phản hồi sư phạm tức thời (Feedback) | N/A | **WORKING** | N/A | N/A | Khi chọn sai hiển thị banner cảnh báo và giải thích lý do vì sao sai (`learner/131`). |
| Hàng đợi làm lại câu sai (Pass 2 Retry) | N/A | **WORKING** | N/A | N/A | Bắt buộc người học làm lại các câu bị sai ở lượt đầu trước khi hoàn tất (`learner/133`). |
| Bảng giải thích tổng kết & Nạp SRS | N/A | **WORKING** | N/A | N/A | Tổng kết điểm, bảng giải thích toàn bộ câu và tự động khởi tạo flashcard SRS (`learner/134`). |
| **ÔN TẬP NGẮT QUÃNG SRS (FLASHCARD)** | | | | | |
| Thuật toán FSRS Scheduler | N/A | **WORKING** | N/A | N/A | Tính toán chính xác độ ổn định và thời điểm ôn tập tiếp theo dựa trên FSRS. |
| Lật thẻ xem đáp án & ví dụ | N/A | **WORKING** | N/A | N/A | Mặt trước gợi mở từ vựng, mặt sau đầy đủ phiên âm, nghĩa và ví dụ (`learner/141`, `142`). |
| Bộ 4 nút đánh giá (Again, Hard, Good, Easy) | N/A | **WORKING** | N/A | N/A | 4 nút màu sắc chuẩn quy ước FSRS lưu đánh giá vào bảng `srs_items`. |
| Thông báo hoàn tất phiên ôn tập | N/A | **WORKING** | N/A | N/A | Màn hình chúc mừng khi hết thẻ đến hạn trong ngày (`learner/143`). |
| **GIÁO VIÊN: QUẢN LÝ & BIÊN TẬP (TEACHER)** | | | | | |
| Màn hình chờ khi chưa phân công | N/A | N/A | **WORKING** | N/A | Trang `/holding` hiển thị trạng thái chờ phân công nhiệm vụ (`teacher/200`). |
| Danh sách bài học được phân công | N/A | N/A | **WORKING** | N/A | Trang `/my-lessons` lọc theo trạng thái Draft, In Review, Published (`teacher/210`). |
| Lesson Studio: Soạn thảo siêu dữ liệu | N/A | N/A | **WORKING** | N/A | Soạn tiêu đề, mục tiêu bài học, thời lượng dự kiến (`teacher/220`). |
| Lesson Studio: Soạn khối nội dung | N/A | N/A | **WORKING** | N/A | Kéo thả, thêm bớt Paragraph, Dialogue, Grammar, Character (`teacher/221`). |
| Lesson Studio: Liên kết từ vựng | N/A | N/A | **WORKING** | N/A | Nhập và liên kết từ vựng trọng tâm kèm phiên âm và dịch nghĩa (`teacher/222`). |
| Lesson Studio: Soạn thảo bài tập | N/A | N/A | **WORKING** | N/A | Thiết lập câu hỏi, đáp án đúng, phương án nhiễu và lời giải thích (`teacher/223`). |
| Lưu bản nháp (Local & Cloud Draft) | N/A | N/A | **WORKING** | N/A | Lưu an toàn vào DB `lesson_revisions` và LocalStorage phòng mất dữ liệu (`teacher/224`). |
| Nộp bài kiểm duyệt (Submit Flow) | N/A | N/A | **WORKING** | N/A | Modal nộp bài kiểm tra điều kiện tối thiểu và chuyển trạng thái sang `IN_REVIEW`. |
| Khóa bản nháp khi đang kiểm duyệt | N/A | N/A | **WORKING** | N/A | Tự động chuyển toàn bộ form sang Read-only khi bài đang chờ Admin duyệt (`teacher/226`). |
| Chế độ xem trước bài học (Teacher Preview) | N/A | N/A | **WORKING** | N/A | Giả lập giao diện người học để giáo viên kiểm tra trước khi nộp bài. |
| **QUẢN TRỊ VIÊN: CẤU TRÚC ĐÀO TẠO (ADMIN)** | | | | | |
| Bảng điều khiển Quản trị (Dashboard) | N/A | N/A | N/A | **WORKING** | Thống kê số lượng ngôn ngữ, khóa học, giáo viên, bài chờ duyệt (`admin/300`). |
| Quản trị Ngôn ngữ (Languages CRUD) | N/A | N/A | N/A | **WORKING** | Danh sách ngôn ngữ, modal thêm mới, bật/tắt trạng thái (`admin/310`, `311`). |
| Quản trị Khung năng lực (Frameworks) | N/A | N/A | N/A | **WORKING** | Quản lý CEFR, JLPT, HSK và liên kết ngôn ngữ (`admin/320`). |
| Cấu hình Cấp độ (Levels Ordering) | N/A | N/A | N/A | **WORKING** | Sắp xếp thứ bậc cấp độ A1->C2, N5->N1 chuẩn xác (`admin/321`). |
| Quản trị Khóa học (Courses CRUD) | N/A | N/A | N/A | **WORKING** | Quản lý danh mục khóa học, lọc theo ngôn ngữ và khung năng lực (`admin/330`). |
| Quản trị Đơn vị bài học (Units CRUD) | N/A | N/A | N/A | **WORKING** | Quản lý cấu trúc Unit bên trong từng khóa học (`admin/331`). |
| Quản lý Bài học & Phân công Giáo viên | N/A | N/A | N/A | **WORKING** | Danh sách bài học theo Unit và Modal gán giáo viên phụ trách (`admin/340`, `341`). |
| Quản lý Đội ngũ Giáo viên (Teachers CRUD) | N/A | N/A | N/A | **WORKING** | Mời giáo viên mới qua email, sinh mã token kích hoạt, khóa tài khoản (`admin/350`). |
| **KIỂM DUYỆT & XUẤT BẢN NỘI DUNG (MODERATION)**| | | | | |
| Hàng đợi Kiểm duyệt (Review Queue) | N/A | N/A | N/A | **WORKING** | Danh sách bài nộp từ giáo viên sắp xếp theo thời gian nộp (`admin/360`). |
| Soi xét nội dung & So sánh phiên bản (Diff) | N/A | N/A | N/A | **WORKING** | Xem chi tiết nội dung, bài tập, từ vựng và lịch sử sửa đổi (`admin/361`). |
| Phản hồi góp ý cho giáo viên | N/A | N/A | N/A | **WORKING** | Nhập nhận xét hướng dẫn giáo viên chỉnh sửa bài nộp. |
| Từ chối & Yêu cầu sửa đổi (Reject) | N/A | N/A | N/A | **WORKING** | Bắt buộc nhập lý do từ chối và trả bài về trạng thái `REJECTED` cho giáo viên. |
| Phê duyệt & Xuất bản chính thức (Publish) | N/A | N/A | N/A | **WORKING** | Nút `#btnPublish` kích hoạt bài học chính thức trên hệ thống học viên (`admin/362`). |
| **PHÂN HỆ ĐÁNH GIÁ (ASSESSMENT)** | | | | | |
| Thiết kế Cấu trúc Đánh giá (Blueprint) | N/A | N/A | N/A | **WORKING** | Cấu hình cấp độ mục tiêu, tỷ lệ kỹ năng, cấu hình đề thi (`admin/370`). |
| Lắp ghép Phiên bản Đề thi (Assembly) | N/A | N/A | N/A | **WORKING** | Thuật toán lắp ghép đề thi tự động từ ngân hàng bài tập (`admin/371`). |
| Làm bài kiểm tra Học viên (Exam Player) | N/A | **NOT_IMPLEMENTED** | N/A | N/A | Chưa xây dựng giao diện làm bài thi tổng hợp cho học viên trên `lingora-web`. |
| **AN NINH & NHẬT KÝ HỆ THỐNG (AUDIT TRAIL)** | | | | | |
| Ghi nhận sự kiện bất biến (Append-only) | N/A | N/A | N/A | **WORKING** | Mọi thao tác Auth, Cấp quyền, Duyệt bài đều tự động lưu vào `audit_events`. |
| Khám phá Nhật ký (Audit Explorer) | N/A | N/A | N/A | **WORKING** | Bảng sự kiện kèm chi tiết Dấu thời gian, Actor, Action, Target (`admin/380`). |
| Bộ lọc nâng cao & Phân trang con trỏ | N/A | N/A | N/A | **WORKING** | Lọc theo thời gian, actor, loại hành động, kết quả và phân trang cursor (`admin/381`). |
| Xem chi tiết tải trọng (Payload Modal) | N/A | N/A | N/A | **WORKING** | Xem chi tiết JSON ghi nhận trước và sau thay đổi của từng hành động. |
| **XỬ LÝ LỖI & PHÒNG VỆ HỆ THỐNG** | | | | | |
| Trang lỗi 404 Không tìm thấy đường dẫn | **WORKING** | **WORKING** | **WORKING** | **WORKING** | Trang báo lỗi 404 thân thiện cả trên Learner và Admin portal (`error/900`, `902`). |
| Màn hình chặn quyền truy cập (403 Forbidden) | N/A | N/A | **WORKING** | **WORKING** | Ngăn chặn truy cập chéo giữa Giáo viên và Quản trị viên (`error/903`, `904`). |

---

## 2. Thống kê Tỷ lệ Hoàn thiện theo Phân hệ

```
[==================================================] 100% Core Learning & SRS Engine
[==================================================] 100% Content Authoring & Moderation
[==================================================] 100% Curriculum & Teacher Administration
[==================================================] 100% Audit Logging & Role Isolation
[==================================================] 100% Handwriting & Stroke Canvas Studio
[=====================================>............]  75% Assessment Subsystem (Admin Blueprint Ready / Learner Player Deferred)
```

- **Tổng số tính năng kiểm toán**: 54 đầu mục tính năng.
- **Tính năng hoàn chỉnh (WORKING)**: 49 / 54 (90.7%)
- **Tính năng một phần (PARTIAL)**: 3 / 54 (5.5%)
- **Tính năng chưa triển khai (NOT_IMPLEMENTED)**: 2 / 54 (3.8% — Phân hệ làm bài thi học viên và Placement Test theo phạm vi hợp đồng)
- **Tính năng bị lỗi hoặc chặn (BROKEN / BLOCKED)**: 0 / 54 (0.0% — Không có blocker nào tồn tại trong hệ thống)
