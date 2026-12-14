# Kịch bản video demo LINGORA

Thời lượng mục tiêu: **7–8 phút**. Quay màn hình 1920×1080, thu tiếng riêng hoặc nói trực tiếp.

- Ứng dụng học viên: https://lingora-learner-dev.vercel.app/
- Ứng dụng giáo viên và quản trị viên: https://lingora-workspace.vercel.app/

Ký hiệu: 🎬 thao tác trên màn hình · 🎙️ lời thoại · 📸 chụp ảnh màn hình cho báo cáo (dán vào chỗ `[CHÈN HÌNH …]` tương ứng).

---

## 0. Chuẩn bị trước khi quay (làm trước 1 ngày)

1. **Ba tài khoản:**
   - Quản trị viên.
   - Giáo viên đã kích hoạt.
   - Học viên A: tài khoản cũ đã học ít nhất 1 bài **từ hôm trước**, để hôm quay có thẻ ôn tập đến hạn. Thẻ SRS chỉ đến hạn sau 1 ngày.
2. **Học viên B (tài khoản demo đăng ký):** chuẩn bị một email thật chưa dùng và mở sẵn hộp thư để bấm liên kết xác nhận.
3. **Bài học "đang chờ duyệt":** trước khi quay, cho giáo viên nộp sẵn một bài để quản trị viên có bài để duyệt ngay.
4. **Trình duyệt:** dùng hai cửa sổ ẩn danh, một cho học viên và một cho quản trị/giáo viên. Tắt thông báo, zoom 110%, ẩn bookmark bar.
5. **Kiểm tra mạng:** Vercel cold start có thể mất 3–5 giây, nên mở trước mỗi trang một lần.
6. **Không để lộ mật khẩu:** gõ sẵn mật khẩu hoặc cắt đoạn gõ mật khẩu khi dựng video.

---

## Cảnh 1. Mở đầu (0:00–0:30)

🎬 Mở trang giới thiệu của ứng dụng học viên (trang `/`).

🎙️ "Xin chào thầy cô và các bạn. Nhóm em xin giới thiệu LINGORA, nền tảng học ngoại ngữ trực tuyến hỗ trợ tiếng Anh, tiếng Nhật và tiếng Trung. Hệ thống gồm hai ứng dụng: lingora-web dành cho học viên, và lingora-admin dành cho giáo viên và quản trị viên. Hai ứng dụng dùng chung một cơ sở dữ liệu PostgreSQL trên Supabase."

---

## Cảnh 2. Đăng ký và đăng nhập (0:30–1:20)

🎬 Bấm **Đăng ký** → nhập email của học viên B và mật khẩu → gửi. Chuyển sang hộp thư → bấm liên kết xác nhận → được đưa về trang `/auth/verify` rồi đăng nhập.

🎙️ "Học viên tự đăng ký bằng email và mật khẩu. Sau khi đăng ký, hệ thống gửi email xác nhận; chỉ khi bấm liên kết này tài khoản mới dùng được. Phần xác thực do Supabase Auth đảm nhận; ứng dụng chỉ lưu vai trò và trạng thái tài khoản."

🎬 (Tuỳ chọn, 5 giây) Thử đăng nhập tài khoản giáo viên vào ứng dụng học viên → bị từ chối.

🎙️ "Ứng dụng học viên chỉ chấp nhận vai trò Học viên; giáo viên và quản trị viên phải dùng ứng dụng quản trị."

---

## Cảnh 3. Khởi tạo ngữ cảnh học và kiểm tra xếp lớp (1:20–2:20)

🎬 Ở `/onboarding`: chọn ngôn ngữ (ví dụ tiếng Nhật) → khóa học → mục đích học, thời gian mỗi ngày, chủ đề quan tâm.

🎙️ "Lần đầu vào, học viên tạo một ngữ cảnh học tập: chọn ngôn ngữ, khóa học và khai báo mục tiêu. Mỗi ngôn ngữ là một ngữ cảnh riêng, tiến độ không lẫn vào nhau."

🎬 Làm nhanh 2–3 câu của bài kiểm tra xếp lớp (`/learn/…/placement`) → xem cấp độ được đề xuất.

🎙️ "Học viên có thể làm bài kiểm tra xếp lớp. Bài này không có đạt hay trượt mà chỉ đề xuất cấp độ bắt đầu phù hợp."

🎬 Về `/home`, mở phần quản lý ngữ cảnh: chỉ ra nút tạo ngữ cảnh mới, tạm dừng và tiếp tục.

📸 **Hình 4.8** — phần quản lý ngữ cảnh học tập ở trang chủ `/home` → dán vào `[CHÈN HÌNH 4.3.2a]`.

---

## Cảnh 4. Học bài và làm bài tập (2:20–3:40)

🎬 **Chuyển sang học viên A.** Trên `/home`, chọn bài tiếp theo trên bản đồ lộ trình → vào trang bài học → đọc nhanh phần nội dung (từ vựng, ngữ pháp, có audio).

🎙️ "Bài học gồm các khối nội dung do giáo viên biên soạn và quản trị viên đã duyệt. Học viên chỉ thấy nội dung đã xuất bản."

🎬 Sang phần luyện tập, làm lần lượt: một câu MCQ, một câu điền từ, một câu sắp xếp câu. **Cố tình trả lời sai một câu** → thử lại → đúng.

📸 **Hình 4.10** — màn hình đang làm bài tập → `[CHÈN HÌNH 4.3.3a]`.

🎙️ "Hệ thống có năm dạng bài tập: trắc nghiệm, điền từ, sắp xếp câu, nghe và ngữ pháp. Máy chủ chấm điểm; nếu sai ở lần đầu, học viên được thử lại một lần."

🎬 Hoàn thành bài → màn hình kết quả (điểm, XP, gem).

📸 **Hình 4.11** — màn hình kết quả và phản hồi → `[CHÈN HÌNH 4.3.3b]`.

---

## Cảnh 5. Ôn tập SRS (3:40–4:20)

🎬 Trong phiên học của học viên A, chờ thẻ ôn tập đến hạn xuất hiện → lật thẻ → chọn "Đã nhớ" hoặc "Chưa nhớ".

📸 **Hình 4.12** — thẻ ôn tập trong phiên học → `[CHÈN HÌNH 4.3.4a]`.

🎙️ "Khi hoàn thành bài, từ vựng cốt lõi được tạo thành thẻ ôn tập. Hệ thống tự tính lịch ôn theo các mốc 1, 3, 7, 14 và 30 ngày, rồi chèn thẻ đến hạn thẳng vào phiên học. Nếu học viên chọn Chưa nhớ, thẻ quay về mốc đầu."

🎬 Mở trang tiến độ (`/learn/…/sections`, hoặc phần tiến độ ở `/home`): chỉ ra số bài đã hoàn thành theo chương.

📸 **Hình 4.13** — giao diện theo dõi tiến độ → `[CHÈN HÌNH 4.3.4b]`.

---

## Cảnh 6. Luyện viết chữ và trò chơi hóa (4:20–5:10)

🎬 Mở `/write` → chọn một chữ kana hoặc kanji → viết bằng chuột → xem điểm (EXCELLENT/FAIR/POOR).

🎙️ "Với tiếng Nhật và tiếng Trung, học viên luyện viết chữ trên khung vẽ. Máy chủ chấm thứ tự, hướng và hình dạng từng nét trên thang 100 điểm; từ 75 điểm là đạt và được cộng XP."

🎬 Mở `/quests` (nhiệm vụ hằng ngày) → mở `/profile` (XP, gem, chuỗi ngày học, huy hiệu).

🎙️ "Để duy trì động lực, hệ thống có XP, gem, chuỗi ngày học, nhiệm vụ hằng ngày và huy hiệu. Mỗi phần thưởng có khóa riêng nên không bị cộng trùng."

---

## Cảnh 7. Quản trị viên: tài khoản giáo viên (5:10–5:50)

🎬 Chuyển sang cửa sổ quản trị → đăng nhập quản trị viên → `/dashboard` → `/teachers` → bấm tạo tài khoản giáo viên (nhập email) → chỉ ra trạng thái "chờ kích hoạt", nút vô hiệu hóa và mở lại.

📸 **Hình 4.7** — trang `/teachers` → `[CHÈN HÌNH 4.3.1b]`.

🎙️ "Giáo viên không tự đăng ký. Quản trị viên khởi tạo tài khoản, hệ thống gửi liên kết kích hoạt qua email. Quản trị viên cũng có thể vô hiệu hóa hoặc mở lại tài khoản."

---

## Cảnh 8. Biên soạn, kiểm duyệt và xuất bản (5:50–7:20) — trọng tâm

🎬 Quản trị viên vào `/courses` → một khóa → một unit → tạo bài học mới → phân công cho giáo viên.

🎙️ "Quản trị viên tạo bài học và phân công giáo viên biên soạn."

🎬 Đăng nhập giáo viên → `/my-lessons` → mở bài được phân công → thêm hoặc sửa một khối nội dung → lưu bản nháp → **Gửi duyệt**.

📸 **Hình 4.14** đã có sẵn, nhưng nếu muốn có thể chụp lại.

🎙️ "Giáo viên chỉ soạn trên bài được phân công. Bản nháp tách biệt với bản đã xuất bản, nên chỉnh sửa không ảnh hưởng tới học viên."

🎬 Quay lại quản trị viên → `/review` → mở bài vừa gửi (hoặc bài đã chuẩn bị) → viết nhận xét vào một khối → **Yêu cầu chỉnh sửa**. Sau đó (cắt cảnh) giáo viên sửa và gửi lại → quản trị viên **Phê duyệt** → **Xuất bản**.

📸 **Hình 4.15** — màn hình duyệt `/review/…` có nhận xét theo khối → `[CHÈN HÌNH 4.3.5b]`.

🎙️ "Quy trình đi qua các trạng thái Bản nháp, Đang xét duyệt, Yêu cầu chỉnh sửa, Đã phê duyệt và Đã xuất bản. Khi bản mới được xuất bản, bản cũ chuyển sang Đã thay thế; quản trị viên cũng có thể thu hồi."

🎬 (5 giây) Mở `/audit-events` để chỉ ra nhật ký các thao tác vừa làm.

🎙️ "Mọi thao tác quan trọng đều được ghi vào nhật ký kiểm toán."

🎬 Quay về cửa sổ học viên → tải lại → bài vừa xuất bản đã hiện.

---

## Cảnh 9. Kết (7:20–7:50)

🎬 Mở slide tổng kết (`docs/presentation/lingora-bao-ve-project1.pptx`) hoặc quay lại trang chủ.

🎙️ "Tóm lại, LINGORA đã hoàn thành các chức năng cốt lõi: học theo ngữ cảnh, năm dạng bài tập, ôn tập SRS, luyện viết chữ chấm theo nét, trò chơi hóa và quy trình kiểm duyệt nội dung. Hệ thống được kiểm thử bằng node:test và Playwright qua 12 lát cắt chức năng. Hướng phát triển tiếp theo là tích hợp AI hỗ trợ hội thoại và sửa lỗi. Cảm ơn thầy cô và các bạn đã theo dõi."

---

## Danh sách ảnh cần chụp trong lúc quay

| Ảnh trong báo cáo | Placeholder | Cảnh |
|---|---|---|
| Hình 4.7 | `[CHÈN HÌNH 4.3.1b]` trang `/teachers` | 7 |
| Hình 4.8 | `[CHÈN HÌNH 4.3.2a]` quản lý ngữ cảnh ở `/home` | 3 |
| Hình 4.10 | `[CHÈN HÌNH 4.3.3a]` đang làm bài tập | 4 |
| Hình 4.11 | `[CHÈN HÌNH 4.3.3b]` kết quả bài tập | 4 |
| Hình 4.12 | `[CHÈN HÌNH 4.3.4a]` thẻ ôn tập trong phiên học | 5 |
| Hình 4.13 | `[CHÈN HÌNH 4.3.4b]` theo dõi tiến độ | 5 |
| Hình 4.15 | `[CHÈN HÌNH 4.3.5b]` màn hình duyệt nội dung | 8 |

Khi dán ảnh: xóa dòng `[CHÈN HÌNH …]`, căn giữa ảnh, giữ nguyên dòng chú thích "Hình 4.x" ở ngay dưới.
