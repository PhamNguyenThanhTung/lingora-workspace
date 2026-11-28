# Nghiệm thu hành trình Giáo viên → Học viên (một chương thật, nhiều ngôn ngữ)

Ngày: 2026-11-26 · Trạng thái: CHỜ DUYỆT · Tiếp nối: `2026-11-25-gems-pr7-completion.md`

## Mục tiêu

Chứng minh sản phẩm làm trọn được giá trị cốt lõi: **giáo viên tạo được bài tốt, học viên học bài đó trọn vẹn**.
Đầu ra là (1) danh sách chỗ vướng đã phân mức và sửa theo thứ tự, (2) bộ ảnh + bảng kết quả dùng cho báo cáo.

Hành trình chuẩn (mỗi lượt nghiệm thu đi hết, không bỏ bước):

```
GV soạn → GV xem trước → GV gửi duyệt → Admin duyệt & xuất bản → HV học nội dung
→ HV luyện tập → HV nhận kết quả → HV ôn lại (SRS)
```

Ngoài phạm vi đợt này: Profile, tim, đóng băng chuỗi, bảng xếp hạng, linh vật.

## Hiện trạng liên quan (đã kiểm tra trong code)

- Ngôn ngữ trong seed: chỉ `en` là ngôn ngữ học (`isLearnable`); `vi` chỉ là ngôn ngữ giao diện.
  → Muốn test ngôn ngữ khác phải **tạo ngôn ngữ + khung trình độ + khóa học mới** qua admin
  (`/languages`, `/frameworks`, `/courses`) — bản thân việc này cũng là một phần cần nghiệm thu.
- Kiểu bài tập: `MCQ`, `FILL_BLANK`, `REORDER`, `LISTENING`, `GRAMMAR`.
- Chấm điểm: Unicode NFC → trim → `toLowerCase()` (nếu không phân biệt hoa thường), giữ dấu và dấu câu.
- Nhãn nghĩa từ vựng chỉ có `vi`/`en`.
- Trang GV: `/my-lessons`, `/teacher-preview`; Admin duyệt: `/review`.

Rủi ro đa ngôn ngữ cần soi kỹ (giả thuyết, chưa xác minh):
1. `REORDER` với ngôn ngữ không có dấu cách (tiếng Nhật/Trung): tách từ thế nào, ghép đáp án ra sao.
2. `FILL_BLANK`/`GRAMMAR` với chữ có dấu (Pháp, Tây Ban Nha) và bộ gõ IME (Nhật, Hàn): NFC vs NFD, khoảng trắng toàn góc.
3. Phông chữ / ngắt dòng CJK trên điện thoại; độ dài chữ Đức làm vỡ nút/thẻ.
4. `LISTENING`: audio đúng ngôn ngữ, phát được trên mobile.
5. Phần chữ cứng "English" / "I am from…" trong giao diện hoặc seed bị lộ khi học ngôn ngữ khác.

## Ngôn ngữ thử (mặc định đề xuất)

| Ngôn ngữ | Lý do chọn | Mức thử |
|---|---|---|
| Tiếng Anh | Ngôn ngữ chính, nội dung thật | Một chương đầy đủ, trên production |
| Tiếng Pháp | Chữ Latin có dấu (é, ç, à), mạo từ, giống/số | 1 bài đủ 5 kiểu bài tập |
| Tiếng Nhật | Không dấu cách, kana/kanji, IME | 1 bài đủ 5 kiểu bài tập |

Ngôn ngữ phụ chạy **trên máy (DB thử)** trước để không làm bẩn danh mục production; chỉ đưa lên production
khi chủ dự án đồng ý. Có thể thêm tiếng Hàn sau nếu tiếng Nhật lộ nhiều lỗi kiểu CJK.

## Tài khoản & môi trường

| Vai | Tài khoản | Ghi chú |
|---|---|---|
| Giáo viên | tài khoản GV thử (chủ dự án cấp) | Mật khẩu do chủ dự án nhập |
| Admin | tài khoản admin hiện có | Chủ dự án đăng nhập |
| Học viên | tài khoản HV mới (bắt đầu từ 0) + tài khoản HV cũ | HV mới để thấy onboarding và lần học đầu |

Thiết bị: desktop 1280px và điện thoại (375×812, mô phỏng trong trình duyệt). Mỗi bước chụp cả hai khi có giao diện.

## Kịch bản nghiệm thu

### A. Giáo viên soạn bài (ưu tiên 1)

| # | Bước | Đạt khi |
|---|---|---|
| A1 | Đăng nhập GV, mở "Bài của tôi" | Thấy danh sách bài, trạng thái rõ (nháp/chờ duyệt/đã xuất bản/bị trả) |
| A2 | Tạo bài mới trong chương | Biểu mẫu dễ hiểu, trường bắt buộc đánh dấu rõ |
| A3 | Viết nội dung (đoạn, hội thoại, ghi chú) | Lưu xong có xác nhận; tải lại trang không mất chữ |
| A4 | Thêm từ vựng (kèm nghĩa, phiên âm, ví dụ) | Từ trùng/thiếu nghĩa báo lỗi rõ ràng, chỉ đúng ô |
| A5 | Thêm 6+ bài tập, đủ 5 kiểu | Mỗi kiểu có hướng dẫn; đáp án thay thế nhập được |
| A6 | Nhập sai cố ý (để trống đáp án, đáp án không nằm trong lựa chọn…) | Báo lỗi tiếng Việt, cụ thể, không mất dữ liệu đã nhập |
| A7 | Mất mạng / hết phiên giữa chừng rồi lưu | Không mất dữ liệu âm thầm; báo cần đăng nhập lại |
| A8 | Sửa bài đã lưu (đổi thứ tự, xóa bài tập) | Thay đổi giữ đúng sau khi tải lại |
| A9 | Xem trước | Giống màn học viên (cùng bố cục, cùng bài tập, cùng cách chấm) |
| A10 | Gửi duyệt | Trạng thái đổi, không sửa được khi đang chờ (hoặc sửa tạo bản mới — ghi lại hành vi) |

### B. Admin duyệt & xuất bản

| # | Bước | Đạt khi |
|---|---|---|
| B1 | Thấy bài chờ duyệt | Có trong hàng đợi, thấy nội dung đầy đủ |
| B2 | Trả bài kèm góp ý | GV thấy góp ý, sửa và gửi lại được |
| B3 | Duyệt & xuất bản | Học viên thấy bài trên lộ trình, đúng vị trí trong chương |
| B4 | GV sửa bài đã xuất bản | Học viên đang học không bị hỏng tiến độ (phiên bản nội dung) |

### C. Học viên học bài (ưu tiên 2)

| # | Bước | Đạt khi |
|---|---|---|
| C1 | HV mới đăng ký → onboarding → chọn khóa | Không lỗi, vào được trang chủ |
| C2 | Trang chủ → bài tiếp theo | Bài tiếp theo và tiến độ chương dễ thấy |
| C3 | Đọc nội dung | Trình bày rõ, đọc tốt trên điện thoại |
| C4 | Luyện tập, cố ý sai 1–2 câu | Phản hồi giải thích được vì sao sai, cho làm lại đúng luật |
| C5 | Hoàn thành | Màn kết quả: XP, 💎, chuỗi ngày, từ nạp SRS, chi tiết từng câu |
| C6 | Quay về lộ trình | Bài kế mở khóa, bước tiếp theo rõ |
| C7 | Ôn tập (SRS) | Thẻ đến hạn đúng lịch; trạng thái rỗng giải thích rõ (có thể chỉnh ngày trên DB thử để kiểm tra) |
| C8 | Toàn bộ C1–C7 trên điện thoại | Không tràn ngang, nút đủ to, bàn phím không che ô nhập |

### D. Chất lượng nội dung một chương (ưu tiên 3)

Chương tiếng Anh A1 đầu tiên (đối chiếu `docs/08-english-a1-curriculum.md`):

- Mỗi bài có mục tiêu rõ; bài sau dùng lại từ/cấu trúc của bài trước.
- Mỗi bài tập đều trả lời được từ nội dung bài (không hỏi thứ chưa dạy).
- Từ vựng trong bài khớp với từ nạp SRS.
- Giải thích đáp án đúng chính tả, đúng ngữ pháp, tiếng Việt tự nhiên.
- Tên bài/chương không còn tiền tố lặp kiểu "Bài N:" (vấn đề đã biết ở bản demo).

### E. Đa ngôn ngữ (ưu tiên 5)

Chạy lại A2–A9 và C3–C7 cho tiếng Pháp và tiếng Nhật, kèm các kiểm tra riêng:

- Tạo ngôn ngữ/khung/khóa học mới qua admin được không; cái gì bắt buộc phải sửa seed/DB tay.
- Gõ đáp án có dấu bằng bàn phím thật và dạng tổ hợp (NFD) — đều được chấm đúng.
- `REORDER` tiếng Nhật: ô chữ hiển thị và đáp án ghép đúng (không chèn dấu cách thừa).
- Không có chữ "English"/"tiếng Anh" cứng ở màn học của ngôn ngữ khác.
- Phông CJK hiển thị đủ, không ô vuông.

## Ghi chép chỗ vướng

File: `docs/acceptance/2026-11-journey-findings.md`; ảnh trong `docs/acceptance/screenshots/`
(tên ảnh: `<mã bước>-<desktop|mobile>-<ngôn ngữ>.png`, ví dụ `C5-mobile-en.png`).

| Mã | Bước | Vai | Ngôn ngữ | Thiết bị | Mô tả | Mức | Ảnh | Trạng thái |
|---|---|---|---|---|---|---|---|---|

Mức ảnh hưởng:

| Mức | Định nghĩa | Xử lý |
|---|---|---|
| **P0** | Chặn đăng nhập, mất dữ liệu, không hoàn thành được bài, lộ dữ liệu | Dừng nghiệm thu, sửa ngay |
| **P1** | Làm được nhưng dễ sai/dễ bỏ cuộc (lưu không rõ, lỗi khó hiểu, xem trước lệch màn HV, mobile vỡ) | Sửa trong đợt này |
| **P2** | Khó chịu, chậm, nội dung yếu | Gom lại, sửa theo nhóm |
| **P3** | Thẩm mỹ, đề xuất | Ghi lại, làm sau |

## Thứ tự thực hiện

1. **Chuẩn bị** (~0,5 ngày): tài khoản GV/HV thử, DB thử trên máy có seed, tạo file ghi chép.
2. **Lượt 1 — tiếng Anh, máy local**: chạy A → B → C, ghi lỗi. Sửa ngay P0.
3. **Lượt 2 — tiếng Anh, production**: một chương thật, chụp ảnh báo cáo (desktop + mobile).
4. **Lượt 3 — tiếng Pháp & tiếng Nhật, máy local**: phần E.
5. **Sửa P1** theo thứ tự: GV soạn bài → HV học → nội dung → giao diện. Mỗi nhóm một PR nhỏ, có test.
6. **Đánh giá nội dung** (phần D) và bổ sung/sửa nội dung chương 1.
7. **Chạy lại** các bước đã lỗi để đóng mục, cập nhật bảng kết quả.

Claude làm được: chạy các bước trên trình duyệt sau khi chủ dự án đăng nhập, chụp ảnh, ghi bảng, sửa code, viết test.
Chủ dự án làm: đăng nhập (mật khẩu), cấp tài khoản GV, quyết định đưa ngôn ngữ mới lên production,
mọi thay đổi biến môi trường.

## Xong khi

- [ ] Hành trình A→C đi trọn với tiếng Anh trên production, có bộ ảnh desktop + mobile
- [ ] Không còn P0; P1 của luồng GV soạn bài và HV học bài đã sửa hoặc có lý do để lại
- [ ] Chương 1 tiếng Anh qua kiểm tra nội dung (phần D)
- [ ] Tiếng Pháp và tiếng Nhật: mỗi thứ tiếng một bài đi trọn A→C trên máy, lỗi đặc thù đã ghi lại
- [ ] Bảng kết quả + ảnh sẵn sàng đưa vào báo cáo

## Cần chốt

1. Ngôn ngữ phụ: **Pháp + Nhật** (mặc định) hay thứ tiếng khác?
2. Có tài khoản GV thử trên production chưa, hay tạo mới?
3. Ngôn ngữ phụ chỉ test trên máy (mặc định) hay đưa lên production luôn?
