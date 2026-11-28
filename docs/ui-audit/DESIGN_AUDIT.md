# Lingora — Báo cáo Kiểm toán Thiết kế & Giao diện (Design Audit)

Tài liệu phân tích chuyên sâu về hệ thống thiết kế (Design System), tính nhất quán giao diện (UI Consistency), trải nghiệm người dùng (UX) và khả năng thích ứng màn hình (Responsiveness) trên hai ứng dụng `lingora-web` và `lingora-admin`.

---

## 1. Thương hiệu & Nhận diện (Branding & Identity)
- **Logo & Biểu tượng**: Cả hai ứng dụng đều sử dụng logo Lingora với biểu tượng chim cú hoặc trang sách cách điệu kết hợp tone xanh chủ đạo. Tuy nhiên, kích thước hiển thị tại header `lingora-web` là `h-8 w-auto` trong khi `lingora-admin` sử dụng icon nhỏ hơn kèm chữ "Lingora Content Studio".
- **Tiêu đề ứng dụng (App Titles)**:
  - `lingora-web`: "Lingora — Học ngôn ngữ thông minh, vững vàng từng ngày".
  - `lingora-admin`: "Lingora Management Portal & Studio".
- **Giọng văn & Phong cách (Tone of Voice)**:
  - Phía học viên (`lingora-web`): Thân thiện, khích lệ tinh thần học tập, sử dụng các từ ngữ truyền cảm hứng ("Tuyệt vời!", "Cố lên!", "Tiếp tục ngay").
  - Phía quản trị/giáo viên (`lingora-admin`): Chuyên nghiệp, ngắn gọn, chuẩn mực nghiệp vụ sư phạm và quản lý.

---

## 2. Hệ thống Màu sắc (Color Consistency)
Hệ thống sử dụng Tailwind CSS với các gam màu chủ đạo:
- **Màu thương hiệu chính (Primary Brand)**:
  - `lingora-web`: Màu xanh ngọc (Indigo/Emerald) với mã hex `#4F46E5` (Indigo-600) và điểm nhấn `#10B981` (Emerald-500).
  - `lingora-admin`: Màu xanh đậm hải quân `#1E293B` (Slate-800) kết hợp `#3B82F6` (Blue-600).
- **Màu nền (Backgrounds)**:
  - `lingora-web`: Nền xám rất nhạt `#F9FAFB` (Gray-50) tạo cảm giác sáng sủa, thanh thoát cho việc đọc văn bản kéo dài.
  - `lingora-admin`: Nền xám đá `#F1F5F9` (Slate-100) phân tách rõ ràng với các card dữ liệu nền trắng tinh `#FFFFFF`.
- **Màu trạng thái ngữ nghĩa (Semantic Colors)**:
  - **Success (Thành công / Hoàn thành)**: Xanh lá cây (`#10B981` / Emerald-500 hoặc `#16A34A` / Green-600) — Áp dụng cho: Bài học hoàn thành, Câu trả lời đúng, Trạng thái `PUBLISHED`, `ACTIVE`.
  - **Warning (Cảnh báo / Làm lại)**: Vàng hổ phách / Cam (`#F59E0B` / Amber-500) — Áp dụng cho: Câu trả lời sai trong Practice, Trạng thái `IN_REVIEW`, Hard rating trong SRS.
  - **Error / Danger (Lỗi / Từ chối)**: Đỏ rực (`#EF4444` / Red-500) — Áp dụng cho: Lỗi đăng nhập, Nút Từ chối bài nộp `REJECTED`, Again rating trong SRS, Xóa dữ liệu.
  - **Info (Thông tin)**: Xanh dương lam (`#3B82F6` / Blue-500) — Áp dụng cho: Callout ngữ pháp, Trạng thái `DRAFT`, Good rating trong SRS.

---

## 3. Hệ thống Typography
- **Font chữ chính (Font Family)**: Cả hai ứng dụng đều tận dụng font sans-serif hệ thống hiện đại (`Inter`, `-apple-system`, `BlinkMacSystemFont`, `Segoe UI`, `Roboto`), đảm bảo tốc độ tải trang cực nhanh và độ sắc nét cao trên màn hình Retina/High-DPI.
- **Thang kích thước chữ (Type Scale)**:
  - **H1 (Tiêu đề trang chính)**: `text-2xl font-bold` (24px) trên mobile, tăng lên `text-3xl` hoặc `text-4xl` (36px) trên desktop.
  - **H2 (Tiêu đề mục / Thẻ)**: `text-xl font-semibold` (20px).
  - **H3 (Tiêu đề khối nội dung / Câu hỏi)**: `text-lg font-medium` (18px).
  - **Body text (Văn bản thường)**: `text-base` (16px) với `leading-relaxed` (dòng giãn 1.625) giúp tối ưu khả năng đọc bài học dài không bị mỏi mắt.
  - **Small / Metadata (Nhãn nhỏ, ghi chú)**: `text-sm` (14px) và `text-xs` (12px).
- **Hỗ trợ ký tự đa ngôn ngữ**: Khối bài học Tiếng Nhật và Tiếng Trung được bổ sung fallback font `Hiragino Sans`, `Meiryo`, `PingFang SC` giúp chữ Hán và Kana hiển thị đều đặn, không bị lệch đường cơ sở (baseline misalignment).

---

## 4. Thanh điều hướng & Header (Navigation Patterns)
- **Learner Navigation (`lingora-web`)**:
  - **Desktop (1440px)**: Header cố định trên cùng gồm Logo, Bộ chọn ngôn ngữ học (Language Switcher), Menu chính (Trang chủ, Khóa học, Ôn tập SRS), Chỉ số Gamification (Streak ngọn lửa, Điểm XP, Avatar hồ sơ).
  - **Mobile (390px)**: Header thu gọn logo và avatar; các mục chính chuyển thành thanh điều hướng dưới đáy (Bottom Navigation Bar) hoặc menu ngăn kéo (Drawer), giúp ngón tay cái dễ dàng thao tác một chạm.
- **Admin Navigation (`lingora-admin`)**:
  - **Desktop (1440px)**: Thanh Sidebar bên trái cố định (Width: 260px) phân chia khoa học các nhóm tính năng: Tổng quan, Cấu trúc đào tạo (Ngôn ngữ, Khung năng lực, Khóa học), Đội ngũ (Giáo viên, Phân công), Kiểm duyệt nội dung, Đánh giá, và Nhật ký an ninh.
  - **Mobile (390px)**: Sidebar tự động ẩn và thay thế bằng nút biểu tượng Hamburger Menu (3 gạch) mở ngăn kéo trượt từ cạnh trái màn hình.

---

## 5. Hệ thống Nút bấm (Button System)
Hệ thống nút được thiết kế đồng bộ với các biến thể (Variants) rõ rệt:
- **Primary Button**: Nền xanh thương hiệu (`bg-indigo-600` hoặc `bg-blue-600`), chữ trắng, bo tròn vừa (`rounded-lg`), hiệu ứng shadow nhẹ (`shadow-sm`), hover chuyển màu đậm hơn 1 bậc (`hover:bg-indigo-700`).
- **Secondary / Outline Button**: Nền trong suốt hoặc trắng, viền xám (`border border-gray-300`), chữ xám đậm (`text-gray-700`), hover nền xám nhạt (`hover:bg-gray-50`).
- **Danger Button**: Nền đỏ rực (`bg-red-600`), chữ trắng — Dành riêng cho các hành động không thể đảo ngược hoặc Từ chối bài nộp.
- **Ghost Button**: Không viền, chỉ có chữ và icon, hover xuất hiện nền nhạt — Dành cho nút đóng modal, nút mũi tên điều hướng.
- **Kích thước nút**:
  - `sm`: Chiều cao 32px, padding `px-3 py-1.5`, cỡ chữ `text-sm`.
  - `md`: Chiều cao 40px, padding `px-4 py-2`, cỡ chữ `text-base` (Kích thước tiêu chuẩn cho form và bảng).
  - `lg`: Chiều cao 48px, padding `px-6 py-3`, cỡ chữ `text-lg` (Dành cho nút CTA chính: "Bắt đầu học", "Nộp bài", "Lật thẻ").
- **Trạng thái (States)**:
  - `Disabled`: Độ mờ `opacity-50`, con trỏ chuột `cursor-not-allowed`, vô hiệu hóa sự kiện click.
  - `Loading`: Ẩn text hoặc hiển thị spinner xoay tròn svg đồng thời vô hiệu hóa nút để chống click đúp (Double-submission).

---

## 6. Hệ thống Thẻ & Hộp chứa (Card System)
- **Cấu trúc Thẻ tiêu chuẩn**:
  - Nền trắng tinh (`bg-white`).
  - Viền mỏng tinh tế (`border border-gray-200` hoặc `border-slate-200`).
  - Bo góc mềm mại (`rounded-xl` tương đương radius 12px trên Learner app, `rounded-lg` tương đương 8px trên Admin portal).
  - Đổ bóng nhẹ phân tầng độ sâu (`shadow-xs` hoặc `shadow-sm`).
- **Padding nội bộ**:
  - Thẻ thông thường: `p-6` (24px) trên desktop, tự động giảm xuống `p-4` (16px) trên mobile để tiết kiệm diện tích.
  - Thẻ bài tập / Flashcard: `p-8` tạo không gian thoáng đãng tập trung vào ngữ liệu.

---

## 7. Hệ thống Biểu mẫu (Form System)
- **Input Fields & Textarea**:
  - Viền xám chuẩn `border-gray-300`.
  - Focus Ring: Khi người dùng nhấp chuột vào ô nhập liệu, viền chuyển màu xanh kèm vòng sáng bên ngoài (`focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500`) báo hiệu trạng thái sẵn sàng nhập.
  - Placeholder: Màu xám nhạt `text-gray-400`.
- **Validation & Báo lỗi**:
  - Ô nhập sai quy chuẩn hiển thị viền đỏ cảnh báo (`border-red-500`, `focus:ring-red-500`).
  - Dòng thông báo lỗi cụ thể xuất hiện ngay bên dưới ô nhập bằng chữ đỏ kích thước nhỏ `text-xs text-red-600` kèm icon chấm than.
- **Radio Cards & Selection Buttons**:
  - Thay vì radio button hình tròn truyền thống nhỏ hẹp, Onboarding và MCQ sử dụng Radio Card lớn: toàn bộ khối hộp có thể click được, khi chọn xuất hiện viền xanh đậm và nền xanh nhạt nổi bật.

---

## 8. Bảng dữ liệu Quản trị (Data Tables & Grids)
- **Cấu trúc bảng tại `lingora-admin`**:
  - Dòng tiêu đề (Table Header): Nền xám nhạt (`bg-slate-50`), chữ in hoa cỡ nhỏ `text-xs font-semibold text-slate-500 uppercase tracking-wider`.
  - Dòng dữ liệu (Table Rows): Viền ngăn cách ngang `divide-y divide-slate-200`, hiệu ứng di chuột nổi bật từng hàng `hover:bg-slate-50/80 transition-colors`.
  - Căn chỉnh cột: Cột mã số và icon căn giữa; Cột tiêu đề, tên, email căn trái; Cột chỉ số số lượng và ngày tháng căn phải; Cột nút thao tác căn phải.
  - Thanh phân trang (Pagination): Đặt ở chân bảng với thông tin số bản ghi hiển thị (vd: "Hiển thị 1 - 20 trên tổng số 142 sự kiện") kèm 2 nút Previous / Next.

---

## 9. Huy hiệu Trạng thái (Status Badges & Pills)
Mọi trạng thái trong hệ thống đều được trực quan hóa bằng badge dạng viên thuốc (`rounded-full px-2.5 py-0.5 text-xs font-medium`):
- `DRAFT` (Bản nháp): Nền xám `bg-gray-100 text-gray-800`.
- `IN_REVIEW` (Chờ duyệt): Nền vàng cam `bg-amber-100 text-amber-800`.
- `PUBLISHED` (Đã xuất bản): Nền xanh lá `bg-emerald-100 text-emerald-800`.
- `REJECTED` (Yêu cầu sửa): Nền đỏ nhạt `bg-rose-100 text-rose-800`.
- `ACTIVE` (Hoạt động): Nền xanh lá `bg-green-100 text-green-800`.
- `INVITED` (Đã mời): Nền xanh dương `bg-blue-100 text-blue-800`.
- `SUSPENDED` (Tạm khóa): Nền xám đậm hoặc đỏ nhạt.

---

## 10. Trạng thái Xử lý Lỗi (Error States)
- **Lỗi toàn trang (404 Not Found)**:
  - Cung cấp hình ảnh minh họa sinh động, tiêu đề giải thích rõ ràng và nút bấm điều hướng quay trở lại trang an toàn.
- **Lỗi chặn phân quyền (403 Forbidden)**:
  - Màn hình từ chối quyền truy cập hiển thị thông điệp cảnh báo rõ ràng lý do từ chối (vd: Giáo viên cố vào trang Quản trị hoặc ngược lại) kèm nút quay về không gian làm việc chính danh của tài khoản.
- **Lỗi hệ thống hoặc mất mạng**:
  - Hiển thị banner cảnh báo đầu trang hoặc toast notification đỏ kèm nút "Thử lại ngay" (Retry).

---

## 11. Trạng thái Dữ liệu Trống (Empty States)
- Khi một bảng danh sách chưa có dữ liệu (vd: Hàng đợi duyệt trống, Giáo viên chưa được giao bài, Hết thẻ SRS đến hạn):
  - Không để lại khoảng trống trắng trơn gây hiểu lầm là trang bị treo.
  - Luôn render khối thông báo Empty State gồm: Biểu tượng minh họa dạng nét mỏng (Empty Folder, Checkmark, v.v.), Tiêu đề thân thiện ("Chưa có dữ liệu nào"), Đoạn giải thích ngắn và Nút kêu gọi hành động nếu người dùng có quyền tạo mới (vd: "+ Thêm ngôn ngữ đầu tiên").

---

## 12. Khả năng Tương thích Màn hình (Responsive Design)
So sánh đối chiếu giữa Desktop (1440 x 900 px) và Mobile (390 x 844 px):
- **Bố cục lưới (Grid Layout)**:
  - Desktop: Hiển thị 3 đến 4 cột thẻ bài học / thẻ KPI ngang hàng.
  - Mobile: Tự động co gọn thành 1 cột xếp chồng dọc (Single-column vertical stack).
- **Thanh menu điều hướng**:
  - Desktop: Menu ngang trải rộng hoặc Sidebar dọc cố định.
  - Mobile: Chuyển đổi thành Drawer trượt hoặc Bottom Navigation bar.
- **Vùng chạm cảm ứng (Touch Targets)**:
  - Các nút bấm và phương án lựa chọn trên mobile đều đạt chiều cao tối thiểu 44px - 48px theo chuẩn Apple Human Interface Guidelines và Google Material Design, đảm bảo người dùng không bị bấm nhầm khi dùng ngón tay cái.
- **Canvas luyện viết nét bút**:
  - Tự động co giãn theo tỷ lệ khung hình màn hình điện thoại mà vẫn giữ nguyên tọa độ chuẩn hóa của nét chữ.

---

## 13. Top 10 Bất nhất & Vấn đề Thiết kế Giao diện Cần Chuẩn hóa

| STT | Vị trí giao diện | Mô tả sự bất nhất / Vấn đề thiết kế | Mức độ | Đề xuất giải pháp chuẩn hóa |
|---|---|---|:---:|---|
| **01** | Bán kính bo góc Card (Border Radius) | `lingora-web` dùng bo góc lớn `rounded-xl` (12px) trong khi `lingora-admin` dùng `rounded-lg` (8px). | Trung bình | Đồng nhất token thiết kế `border-radius: 12px` cho toàn bộ thẻ card ở cả 2 app. |
| **02** | Nút CTA Primary | Ứng dụng học viên dùng mã màu Indigo-600 (`#4F46E5`), ứng dụng quản trị dùng Blue-600 (`#2563EB`). | Thấp | Thiết lập biến theme màu sắc dùng chung từ design token chung của hệ thống. |
| **03** | Modal Luyện viết chữ trên Desktop | Modal Canvas luyện viết xuất hiện khá to ở giữa màn hình desktop nhưng trải nghiệm vẽ bằng chuột chưa tối ưu bằng cảm ứng. | Trung bình | Bổ sung hướng dẫn phím tắt hoặc hiển thị gợi ý kết nối thiết bị cảm ứng khi mở trên máy tính. |
| **04** | Thanh tiến độ Nhiệm vụ ngày (Quests) | Tại Learner Home, các nhiệm vụ ngày chỉ có text mà thiếu thanh progress bar trực quan (vd: 2/5 bài). | Trung bình | Bổ sung thanh tiến độ `h-2 bg-indigo-100` với fill màu `bg-indigo-600`. |
| **05** | Bảng dữ liệu Admin trên Mobile (390px) | Một số bảng dữ liệu nhiều cột tại Admin (như Audit Events, Review Queue) phải cuộn ngang màn hình trên mobile. | Cao | Chuyển đổi bảng dữ liệu thành dạng thẻ danh sách (Card list view) khi phát hiện màn hình < 768px. |
| **06** | Ô tìm kiếm nhanh (Search Inputs) | Trang danh sách Khóa học và Ngôn ngữ thiếu ô Search input tìm nhanh theo từ khóa, gây khó khăn khi dữ liệu lớn. | Trung bình | Thêm thanh tìm kiếm dạng Debounced Search trên đầu bảng dữ liệu. |
| **07** | Nhận xét kiểm duyệt (Reviewer Comments) | Phần Review bài học chỉ có 1 ô textarea chung cuối trang, thiếu tính năng ghim nhận xét theo từng khối nội dung cụ thể. | Cao | Thiết kế thêm nút Comment trực tiếp cạnh mỗi khối nội dung (Block-level feedback). |
| **08** | Bàn phím số tắt cho Flashcard SRS | Màn hình ôn tập SRS trên Desktop buộc người dùng phải click chuột vào 4 nút đánh giá FSRS mà không hỗ trợ phím 1, 2, 3, 4 hoặc Space. | Trung bình | Lắng nghe sự kiện bàn phím (Keyboard listeners: Phím 1=Again, 2=Hard, 3=Good, 4=Easy, Space=Flip). |
| **09** | Nút Undo / Redo trong Lesson Studio | Trình soạn thảo khối nội dung bài học chưa có nút Hoàn tác/Làm lại thao tác xóa hoặc chỉnh sửa khối. | Cao | Bổ sung thanh công cụ hỗ trợ lịch sử hoàn tác thao tác biên soạn. |
| **10** | Trang 404 Not Found chưa đồng bộ hình ảnh | Trang 404 của học viên có hình ảnh minh họa phi hành gia bắt mắt, trong khi trang 404 admin chỉ có khối hộp xám đơn điệu. | Thấp | Sử dụng chung bộ hình minh họa nhận diện thương hiệu cho mọi màn hình lỗi. |
