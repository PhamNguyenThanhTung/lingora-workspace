# Báo cáo tổng hợp dự án Lingora

Ngày lập: 03/12/2026
Phạm vi: mã nguồn `lingora-workspace` (nhánh hiện tại, commit `7b96755`), tài liệu trong `docs/` và `plans/`, kết quả rà soát code theo vai trò ngày 03/12/2026. Cập nhật 07–08/12/2026: các lỗi ở mục 10 đã sửa (xem mục 10.3).

---

## Mục lục

1. [Tổng quan dự án](#1-tổng-quan-dự-án)
2. [Mục tiêu và phạm vi](#2-mục-tiêu-và-phạm-vi)
3. [Đối tượng sử dụng và luồng nghiệp vụ](#3-đối-tượng-sử-dụng-và-luồng-nghiệp-vụ)
4. [Kiến trúc và công nghệ](#4-kiến-trúc-và-công-nghệ)
5. [Mô hình dữ liệu](#5-mô-hình-dữ-liệu)
6. [Tính năng đã hoàn thành](#6-tính-năng-đã-hoàn-thành)
7. [Điểm nổi bật và đột phá](#7-điểm-nổi-bật-và-đột-phá)
8. [Bảo mật và toàn vẹn dữ liệu](#8-bảo-mật-và-toàn-vẹn-dữ-liệu)
9. [Kiểm thử và đảm bảo chất lượng](#9-kiểm-thử-và-đảm-bảo-chất-lượng)
10. [Kết quả rà soát code ngày 03/12/2026](#10-kết-quả-rà-soát-code-ngày-03122026)
11. [Hạn chế và rủi ro còn tồn đọng](#11-hạn-chế-và-rủi-ro-còn-tồn-đọng)
12. [Hướng phát triển](#12-hướng-phát-triển)
13. [Số liệu dự án](#13-số-liệu-dự-án)
14. [Kết luận](#14-kết-luận)

---

## 1. Tổng quan dự án

**Lingora** là nền tảng học ngoại ngữ trên web, gồm hai ứng dụng dùng chung một cơ sở dữ liệu:

| Ứng dụng | Thư mục | Người dùng | Truy cập |
|---|---|---|---|
| Ứng dụng học viên | `lingora-web/` | Học viên | https://lingora-learner-dev.vercel.app/ |
| Ứng dụng quản trị và biên soạn | `lingora-admin/` | Giáo viên, quản trị viên | https://lingora-workspace.vercel.app/ |
| Thư viện nội dung bài học | `packages/lesson-content/` | Dùng chung cho cả hai | — |

Hệ thống hỗ trợ 3 ngôn ngữ đích theo 3 khung năng lực khác nhau:

| Ngôn ngữ | Khung năng lực | Cấp độ có nội dung lõi |
|---|---|---|
| Tiếng Anh | CEFR | A1, A2 |
| Tiếng Nhật | JLPT | N5, N4 |
| Tiếng Trung | HSK | HSK1, HSK2 |

Dự án bắt đầu từ 13/08/2026 và được phát triển theo từng lát cắt dọc (vertical slice): Database → API → giao diện. Mỗi tính năng được làm trọn vẹn và nghiệm thu trước khi sang tính năng tiếp theo.

## 2. Mục tiêu và phạm vi

### 2.1. Vấn đề

Dự án có khảo sát nhu cầu và thói quen học ngoại ngữ (`Khảo sát Nhu cầu & Thói quen Học Ngoại ngữ (Câu trả lời).xlsx`). Các tính năng đã xây dựng nhắm vào ba vấn đề sau (cần đối chiếu với số liệu khảo sát trước khi đưa vào báo cáo chính thức):

- Người học khó duy trì thói quen học đều đặn.
- Người học quên nhanh từ vựng và mặt chữ, nhất là chữ Nhật và chữ Hán.
- Nội dung học trên nhiều ứng dụng không có quy trình kiểm duyệt chất lượng rõ ràng.

### 2.2. Mục tiêu

1. Cung cấp lộ trình học cá nhân hóa theo trình độ (onboarding, kiểm tra xếp lớp, nhảy cấp).
2. Ôn tập theo phương pháp lặp lại ngắt quãng (SRS) cho cả từ vựng và chữ viết.
3. Duy trì động lực học bằng game hóa: XP, gems, chuỗi ngày học, nhiệm vụ, huy hiệu.
4. Bảo đảm chất lượng nội dung: giáo viên biên soạn, quản trị viên duyệt rồi mới xuất bản.

### 2.3. Ngoài phạm vi (giai đoạn hiện tại)

- Ứng dụng di động gốc (native). Hiện tại chỉ có web responsive.
- Chấm phát âm bằng nhận dạng giọng nói. Hiện tại chỉ có phát âm mẫu bằng TTS.
- Thanh toán và gói trả phí.

## 3. Đối tượng sử dụng và luồng nghiệp vụ

### 3.1. Quản trị viên (Admin)

| Nhóm chức năng | Mô tả |
|---|---|
| Danh mục | Quản lý Ngôn ngữ, Khung năng lực, Cấp độ, Khóa học, Chương (Unit), Bài học |
| Giáo viên | Tạo, mời, kích hoạt, vô hiệu hóa tài khoản giáo viên |
| Phân công | Giao và giao lại bài học cho giáo viên |
| Duyệt nội dung | Xem bản nộp, bình luận, yêu cầu chỉnh sửa, duyệt, xuất bản |
| Bài kiểm tra | Quản lý blueprint và phiên bản đề (xếp lớp, lên cấp), duyệt và xuất bản đề |
| Ký tự | Quản lý danh mục ký tự kana, kanji, hanzi kèm dữ liệu nét viết |
| Nhật ký | Xem nhật ký hoạt động (audit log) |

Luồng chính: **Tạo danh mục → Tạo bài học trống → Phân công giáo viên → Duyệt bản nộp → Xuất bản → Mở cho học viên**.

### 3.2. Giáo viên (Teacher)

| Nhóm chức năng | Mô tả |
|---|---|
| Kích hoạt | Nhận lời mời, xác nhận email, đặt mật khẩu lần đầu |
| Bài được giao | Xem danh sách bài học đang được phân công |
| Biên soạn | Soạn khối nội dung, bài tập, từ vựng, khối ký tự, tải audio bài nghe |
| Nộp duyệt | Nộp bản nháp, xem và xử lý bình luận của quản trị viên |
| Câu hỏi kiểm tra | Soạn câu hỏi cho bài kiểm tra theo blueprint |

Luồng chính: **Mở bài được giao → Soạn và lưu nháp → Nộp duyệt → Sửa theo góp ý → Nộp lại**.

Giáo viên **không thể** tự xuất bản và **không thể** sửa bài của giáo viên khác. Điều này đã được kiểm chứng ở tầng service, xem mục 8.

### 3.3. Học viên (Learner)

| Nhóm chức năng | Mô tả |
|---|---|
| Tài khoản | Đăng ký, xác nhận email (kể cả xác nhận trên thiết bị khác), đăng nhập |
| Onboarding | Chọn ngôn ngữ, mục tiêu, thời lượng mỗi ngày, tự đánh giá trình độ |
| Xếp lớp và nhảy cấp | Làm bài kiểm tra xếp lớp; thi nhảy cấp |
| Lộ trình | Trang chủ dạng bản đồ game hóa, bài tiếp theo, danh sách chương |
| Học bài | Đọc nội dung, nghe audio/TTS, làm bài tập được chấm ở server |
| Ôn tập | Phiên SRS cho từ vựng (nghĩa) và chữ viết |
| Luyện viết | Viết kana, kanji, hanzi theo từng nét, được chấm từng nét |
| Động lực | XP, gems, chuỗi ngày học, nhiệm vụ hằng ngày, huy hiệu, hồ sơ |

Luồng chính: **Đăng ký → Onboarding → (Kiểm tra xếp lớp) → Học bài → Ôn tập SRS → Luyện viết → Nhận thưởng → Lên cấp**.

## 4. Kiến trúc và công nghệ

### 4.1. Ngăn xếp công nghệ

| Tầng | Công nghệ |
|---|---|
| Giao diện | Next.js 16 (App Router), React 19, TypeScript |
| Kiểm tra dữ liệu | Zod |
| Truy cập dữ liệu | Prisma 6 |
| Cơ sở dữ liệu | PostgreSQL (Supabase) |
| Xác thực | Supabase Auth |
| Lưu trữ file | Supabase Storage (bucket `lingora-media`) |
| Phát âm | Web Speech API (TTS phía trình duyệt) |
| Triển khai | Vercel |
| Kiểm thử | Node test runner, Playwright, embedded-postgres, axe-core |
| CI | GitHub Actions |

### 4.2. Kiến trúc tổng thể

```
┌──────────────────────┐      ┌──────────────────────┐
│  lingora-web          │      │  lingora-admin        │
│  (Học viên)           │      │  (Giáo viên + Admin)  │
│  14 trang · 43 API    │      │  19 trang · 46 API    │
└──────────┬───────────┘      └──────────┬───────────┘
           │   packages/lesson-content    │
           │  (schema nội dung, chấm điểm,│
           │   chấm nét chữ, TTS)         │
           └──────────────┬───────────────┘
                          │ Prisma
               ┌──────────▼──────────┐
               │ PostgreSQL (Supabase)│
               │ 49 model · 26 migr.  │
               └─────────────────────┘
```

### 4.3. Nguyên tắc thiết kế

- **Kiểm tra ở backend:** quyền, trạng thái bài học và dữ liệu form đều được kiểm tra ở server bằng TypeScript và Zod. Không tin dữ liệu từ client.
- **Mỗi API tự kiểm tra quyền:** không dựa vào middleware. Mỗi route xác minh danh tính, vai trò và trạng thái tài khoản.
- **Thư viện nội dung dùng chung:** schema bài học, bộ chấm điểm và bộ chấm nét chữ nằm trong `packages/lesson-content`, nên app giáo viên và app học viên luôn hiểu nội dung giống nhau.
- **Thay đổi DB chỉ qua migration mới:** không sửa migration đã áp dụng, không xóa dữ liệu.

## 5. Mô hình dữ liệu

49 model, chia theo nhóm:

| Nhóm | Model chính |
|---|---|
| Tài khoản | `Account`, `ProvisioningRequest`, `AuditEvent`, `CommandReceipt` |
| Danh mục | `Language`, `Framework`, `Level`, `Course`, `Unit`, `Lesson` |
| Biên soạn | `ContentAssignment`, `AssignmentHistory`, `LessonRevision`, `LessonContentBlock`, `LessonExercise`, `RevisionReview`, `RevisionReviewComment` |
| Câu hỏi | `ItemIdentity`, `ItemRevision`, `ItemGradingSecret` |
| Từ vựng, media | `VocabularyConcept`, `LessonVocabularyLink`, `MediaAsset`, `MediaBinding` |
| Học tập | `LearningContext`, `LearningPlan`, `LessonConsumption`, `LessonAttempt`, `LessonResponse`, `LessonCompletion` |
| SRS | `SrsCard`, `SrsMemoryState`, `SrsReviewSession`, `SrsReviewOperation` |
| Kiểm tra | `AssessmentBlueprint`, `AssessmentVersion`, `AssessmentVersionItem`, `AssessmentAttempt`, `AssessmentResponse`, `AssessmentResult`, `LevelSkipAttempt` |
| Chữ viết | `WritingCharacter`, `CharacterStrokeData`, `VocabularyCharacter`, `WritingSession`, `WritingAttempt` |
| Game hóa | `XpEvent`, `GemEvent`, `LearnerAchievement` |

Ba quyết định thiết kế đáng chú ý:

- **Bài học có phiên bản (revision):** mỗi lần lưu tạo một `LessonRevision` mới. Bài đang xuất bản trỏ tới một revision cố định (`activeRevisionId`), nên giáo viên sửa nháp không ảnh hưởng học viên đang học.
- **Tách đáp án khỏi câu hỏi:** đáp án nằm ở bảng riêng `ItemGradingSecret` và không bao giờ gửi về trình duyệt.
- **Sự kiện thưởng không thể nhân đôi:** XP và gems được ghi thành sự kiện có khóa duy nhất theo `(học viên, loại sự kiện, nguồn)`.

Chi tiết: [04-data-model.md](../04-data-model.md), [07-data-dictionary.md](../07-data-dictionary.md).

## 6. Tính năng đã hoàn thành

| Giai đoạn | Nội dung | Trạng thái |
|---|---|---|
| Slice 1–4 | Đăng nhập staff, danh mục Ngôn ngữ / Khung / Cấp độ / Khóa học / Chương, quản lý giáo viên | Đã nghiệm thu |
| Slice 5–7 | Phân công, bản nháp có phiên bản, quy trình duyệt và xuất bản | Đã nghiệm thu |
| Slice 8–11 | Soạn đề kiểm tra, đăng nhập học viên, tiến độ, luyện tập và chấm điểm | Đã nghiệm thu |
| Slice 12 | Onboarding, xác nhận email trên thiết bị khác | Đã nghiệm thu (thiếu một ô bằng chứng ACC-04) |
| Sprint 3–6 | Lộ trình học, trang chủ game hóa, SRS v2, flashcard, Writing SRS | Nghiệm thu local; Writing SRS nằm sau cờ `WRITING_SRS_ENABLED` |
| Gói mở rộng | Danh mục ký tự, trang `/write`, nội dung lõi EN/JA/ZH, nút phát âm TTS | Đã merge |
| Plan E, F | Duyệt và xuất bản phiên bản đề; bài kiểm tra xếp lớp và lên cấp cho học viên | Đã merge, đã thử trên production |
| Nhảy cấp (level-skip) | Thi để nhảy qua một cấp độ | Đã merge (PR #48, 29/11) |

Nguồn: [báo cáo trạng thái 29/11](../acceptance/2026-11-29-project-status-report.md), [roadmap](../../plans/roadmap.md).

## 7. Điểm nổi bật và đột phá

Phần này tách rõ cái **đã có trong code** với cái **mới chỉ là hướng phát triển** (xem mục 12).

### 7.1. Luyện viết chữ có chấm từng nét và tích hợp vào SRS

Đây là điểm khác biệt rõ nhất so với các ứng dụng học từ vựng thông thường.

- Học viên viết kana, kanji, hanzi trực tiếp trên màn hình. Server chấm **từng nét**: thứ tự, hướng (phát hiện nét viết ngược) và độ khớp hình dạng (`gradeStrokeAttempt` trong `packages/lesson-content`).
- Chữ viết là một **kỹ năng riêng trong SRS**: mỗi từ có thẻ ôn cho nghĩa (MEANING) và thẻ ôn cho chữ viết. Người học không chỉ nhớ nghĩa mà còn nhớ mặt chữ.
- Có dữ liệu nét chữ cho ba hệ chữ (kana, kanji, hanzi), dùng chung cho bài học, ôn tập và luyện tự do ở `/write`.

### 7.2. Quy trình biên soạn và kiểm duyệt nội dung như một CMS chuyên nghiệp

- Có đủ các bước: phân công → nháp có phiên bản → nộp duyệt → bình luận theo revision → yêu cầu sửa → duyệt → xuất bản → lưu trữ bản cũ.
- Nội dung đang xuất bản được "đóng băng" theo revision. Nếu bài được xuất bản lại khi học viên đang làm, hệ thống trả `PUBLICATION_CHANGED` thay vì chấm theo đề đã đổi.
- Quyền được kiểm tra ở tầng service: giáo viên chỉ thao tác được trên bài đang được giao cho mình, kể cả khi bị giao lại giữa chừng (có kiểm tra `scopeGeneration`).

### 7.3. Chống gian lận: server là nguồn sự thật duy nhất

- Điểm số, XP, gems đều do server tính. Client chỉ gửi câu trả lời.
- Đáp án được tách khỏi câu hỏi (`ItemGradingSecret`), nên đọc mã nguồn trang hay request mạng không lộ đáp án.
- Nhiệm vụ hằng ngày dùng UUIDv5 tạo từ `(học viên, ngày, nhiệm vụ)`. Thưởng không thể nhận hai lần.

### 7.4. Chịu được thao tác đồng thời và gửi lặp

- Mọi thao tác ghi đều có **khóa idempotency** (`operationKey`, `submissionKey`). Gửi lại cùng yêu cầu thì nhận lại đúng kết quả cũ; cùng khóa mà khác nội dung thì bị từ chối 409.
- Các thao tác quan trọng khóa hàng (`SELECT … FOR UPDATE`) và dùng `rowVersion` để phát hiện ghi đè.
- Thời gian "hôm nay" lấy từ database theo múi giờ của học viên. Múi giờ không hợp lệ thì báo lỗi, không lặng lẽ dùng giờ server.

### 7.5. Một mô hình dữ liệu cho nhiều khung năng lực

- Cùng một mô hình `Framework → Level → Course → Unit → Lesson` phục vụ được CEFR, JLPT và HSK.
- Thêm ngôn ngữ mới chỉ cần thêm dữ liệu, không cần sửa code.

### 7.6. Hạ tầng kiểm thử nghiêm túc cho một dự án môn học

- Test tích hợp chạy trên **PostgreSQL thật, khởi tạo tạm thời** (`embedded-postgres`), không cần database ngoài.
- Có test trình duyệt (Playwright) và kiểm tra khả năng tiếp cận (axe-core): độ tương phản, focus trong hộp thoại, thuộc tính `lang`.
- Có CI chạy tự động typecheck, test tính năng, test component, test tích hợp và e2e.

## 8. Bảo mật và toàn vẹn dữ liệu

| Nội dung | Cách làm | Kết quả rà soát 03/12 |
|---|---|---|
| Xác thực | Supabase Auth; server gọi `getUser()` và đối chiếu `Account` trong DB | Đạt |
| Phân quyền | Mỗi trang và API kiểm tra vai trò + trạng thái `ACTIVE` | Đạt: 46 API admin, 43 API học viên, 33 trang |
| Truy cập dữ liệu người khác (IDOR) | Mọi truy vấn lọc theo chủ sở hữu (`learnerId`, `currentTeacherId`) | Không phát hiện lỗ hổng |
| Giả mạo yêu cầu (CSRF) | `validateSameOrigin` trên mọi API ghi dữ liệu | Thiếu ở 1 API upload audio, **đã sửa** |
| Kiểm tra dữ liệu đầu vào | Zod ở route hoặc service, giới hạn kích thước body | Đạt |
| Upload file | Nhận diện định dạng từ nội dung file, tên file do server sinh, giới hạn 4 MB | Có file mồ côi khi lỗi, **đã sửa** |
| Lộ thông tin lỗi | Không trả lỗi Prisma/SQL ra ngoài | Đạt |
| Nhật ký hoạt động | Bảng `AuditEvent` | Ngày 03/12 chỉ ghi sự kiện tài khoản; **đã bổ sung ngày 07/12** cho duyệt, xuất bản, xóa của admin |

## 9. Kiểm thử và đảm bảo chất lượng

### 9.1. Các lớp kiểm thử

| Lớp | Lệnh | Ghi chú |
|---|---|---|
| Kiểm tra kiểu | `npm run typecheck` | 3 package |
| Test tính năng | `npm run test:feature` | Logic service và route, mock DB |
| Test component | `npm run test:components` | Giao diện trong Chromium |
| Test tích hợp | `npm run test:integration:*` | PostgreSQL thật, tạm thời |
| Test e2e | `npm run test:e2e:*` | Playwright, toàn luồng |

### 9.2. Kết quả chạy ngày 03/12/2026

| Hạng mục | Kết quả |
|---|---|
| Typecheck (admin, web, lesson-content) | Đạt |
| Test tính năng `lingora-admin` (24 file) | Đạt, 0 lỗi |
| Test tính năng `lingora-web` | 451 / 451 đạt |
| Test upload audio (sau khi sửa, thêm 2 test mới) | 6 / 6 đạt |
| CI trên GitHub sau khi push (typecheck + test tính năng, test tích hợp PostgreSQL, e2e Playwright) | Đạt cả 3 bước |

## 10. Kết quả rà soát code ngày 03/12/2026

Ba luồng admin, giáo viên và học viên được rà soát song song bằng cách đọc code từ trang → API → service → truy vấn DB. Không chạy app trên trình duyệt.

### 10.1. Đã sửa

| # | Vấn đề | Tệp | Cách sửa |
|---|---|---|---|
| 1 | API upload audio không chặn yêu cầu từ trang khác (CSRF) | `lingora-admin/src/app/api/teacher/lessons/[lessonId]/audio/route.ts` | Gọi `validateSameOrigin` trước khi xác thực và đọc file |
| 2 | Upload thành công nhưng link không hợp lệ thì để lại file rác | `lingora-admin/src/server/lessons/audio-upload.ts` | Kiểm tra link trước khi upload |
| 3 | Lỗi ở `/onboarding` chuyển sang `/home`, nút "Thử lại" không chạy lại onboarding | `lingora-web/src/app/onboarding/page.tsx` | Hiện lỗi ngay tại `/onboarding` |

### 10.2. Còn mở

| Mức | Vấn đề | Vị trí |
|---|---|---|
| Nhỏ | Không có `middleware.ts`; khoảng 60 dòng kiểm tra quyền lặp lại ở mỗi route | `lingora-admin/src/app/api/**` |

### 10.3. Đã sửa ngày 07/12/2026

| Vấn đề | Cách sửa | Commit |
|---|---|---|
| Nhật ký hoạt động không ghi duyệt bài, xuất bản, xóa danh mục | Ghi `AuditEvent` trong cùng transaction với thao tác của admin | `f5aa798` |
| Phiên bản đề ở "Yêu cầu chỉnh sửa" chỉ còn nút "Rút lại" | Giữ nguyên quy trình (nội dung phiên bản đã khóa), thêm hướng dẫn trên giao diện: rút lại rồi tạo phiên bản mới | `da549c6` |
| Sửa danh mục không chống ghi đè khi hai admin cùng sửa | Gửi kèm `updatedAt` đã xem; server trả 409 `STALE_VERSION` nếu dữ liệu đã đổi (ngôn ngữ, khung, cấp độ, khóa học, chương) | `49c9cf2` |
| Upload audio đọc cả file vào RAM rồi mới kiểm tra 4 MB | Kiểm tra `Content-Length` trước khi đọc (411/413); giao diện báo giới hạn trước khi gửi | `abc4f67` |
| Mở cùng bài ở hai tab: tab lưu sau không khôi phục được bản lưu tạm | Thêm lựa chọn tải bản mới nhất nhưng giữ nội dung đang soạn; cho phép khôi phục bản lưu tạm cũ | `8aefc23` |
| Một số API kiểm tra dữ liệu trước khi kiểm tra đăng nhập | Xác thực trước, sau đó mới đọc và kiểm tra body | `5426010` |
| Lỗi trong API đề kiểm tra thành 503 mà không ghi log | Ghi log lỗi trước khi trả 503 | `5426010` |
| Hai API học viên không còn nơi gọi (`/api/learner/home`, `/api/learner/contexts/[contextId]/path`) | Xoá route và test riêng của chúng; giữ service dùng chung | `9606057` |
| Tính chuỗi ngày học tải toàn bộ ngày đã học mỗi lần mở trang chủ | PostgreSQL gom ngày liên tiếp thành từng đoạn chuỗi, server chỉ nhận số đoạn (ngày 08/12) | `ce1f743` |
| `free-practice-service.ts` dùng `any` | Dùng kiểu Prisma thật, không đổi cách chạy (ngày 08/12) | `2ced8bf` |

Tất cả đều có test. Sau khi sửa: test tính năng admin (25 file) và web (448 test), test component và typecheck đều đạt.

Ghi chú: "mỗi lần lưu tạo một revision mới" là **thiết kế có chủ đích** từ Slice 5 (giữ lịch sử, không mất bản cũ), không phải lỗi. Phần trải nghiệm khi mở hai tab đã được cải thiện ngày 07/12.

Ghi chú: việc gọi Supabase đặt mật khẩu bên trong transaction khi kích hoạt giáo viên (`lingora-admin/src/server/teachers/index.ts`) cũng là **thiết kế có chủ đích**, không phải lỗi như rà soát 03/12 ghi nhận. Transaction khóa dòng tài khoản (`FOR UPDATE`) để mật khẩu chỉ được đặt một lần và không bao giờ bị đổi sau khi tài khoản đã `ACTIVE`, kể cả khi có hai yêu cầu kích hoạt cùng lúc. Test `two simultaneous first-use requests change password once, never after ACTIVE` kiểm tra đúng điều này.

## 11. Hạn chế và rủi ro còn tồn đọng

1. **Chưa kiểm chứng trên production sau các PR mới nhất** (`PUBLIC_NOT_VERIFIED`). Chưa thử trên thiết bị thật, bộ gõ IME hay trình đọc màn hình.
2. **Một số phần chưa có test tự động riêng.** CI đã chạy test tích hợp PostgreSQL (từ PR #60, gồm cả suite bài kiểm tra) và e2e Playwright (từ PR #63), đều đạt. Tuy vậy, CI chỉ chạy trên database tạm thời, chưa thay cho việc kiểm tra trên production.
3. **Writing SRS đang tắt trên production.** Cần chủ dự án quyết định mở dần.
4. **DB production chậm** (khoảng 1 giây mỗi truy vấn). Thời gian chờ transaction đã phải nâng lên 30 giây.
5. **Lịch ôn SRS dùng khoảng cố định** (1, 3, 7, 14, 30 ngày), chưa thích ứng theo từng người học.
6. **Upload audio không chạy với Supabase local** vì quy tắc link bắt buộc `https` và tên miền thật.

## 12. Hướng phát triển

Các hướng dưới đây được chọn vì **tận dụng được nền móng đã có**, không phải làm lại từ đầu.

| Ưu tiên | Hướng | Vì sao khả thi | Tác động |
|---|---|---|---|
| 1 | **SRS thích ứng (thuật toán kiểu FSRS)** thay cho khoảng cố định 1/3/7/14/30 ngày | Đã có `SrsSchedulerContract` tách riêng và lịch sử `SrsReviewOperation`; chỉ cần thêm một bộ lập lịch mới | Ôn đúng lúc hơn cho từng người, giảm số thẻ phải ôn |
| 2 | **AI sinh bài tập, giáo viên duyệt** | Đã có sẵn quy trình nháp → duyệt → xuất bản; AI chỉ tạo bản nháp, con người vẫn duyệt | Tăng tốc soạn nội dung mà vẫn giữ chất lượng |
| 3 | **Chấm phát âm** bằng nhận dạng giọng nói | Đã có TTS mẫu (`speech.ts`) và mô hình chấm ở server | Hoàn thiện kỹ năng nói, kỹ năng hiện còn thiếu |
| 4 | **Bảng phân tích cho giáo viên**: câu hỏi nào học viên hay sai, chữ nào hay viết sai nét | Đã lưu `LessonResponse`, `WritingAttempt` và điểm từng nét | Phản hồi ngược để giáo viên cải thiện bài |
| 5 | **Học offline (PWA)** cho phiên ôn tập | Thao tác đã có khóa idempotency, nên gửi lại khi có mạng là an toàn | Học trên đường đi, không cần mạng |

Việc ngắn hạn: nghiệm thu public sau các bản cập nhật mới, quyết định mở Writing SRS.

## 13. Số liệu dự án

| Chỉ số | Giá trị |
|---|---|
| Thời gian phát triển | 13/08/2026 – 03/12/2026 |
| Số commit | 303 |
| Dòng mã TypeScript (`src`) | khoảng 91.400 |
| Số trang (page) | 19 admin + 14 học viên = 33 |
| Số API (route) | 46 admin + 40 học viên = 86 (đếm lại ngày 07/12, sau khi xoá 2 API không dùng) |
| Số model dữ liệu | 49 |
| Số migration | 26 |
| Số file test | 128 |
| Test tính năng `lingora-web` | 451 |
| Ngôn ngữ / khung năng lực | 3 / 3 (CEFR, JLPT, HSK) |
| Cấp độ có nội dung lõi | 6 (A1, A2, N5, N4, HSK1, HSK2) |

## 14. Kết luận

Lingora đã đi qua đủ ba luồng nghiệp vụ: quản trị, biên soạn và học. Phần lõi được làm chắc: phân quyền ở server, chống gian lận, chống gửi lặp và có hạ tầng kiểm thử với PostgreSQL thật.

Điểm khác biệt lớn nhất là **luyện viết chữ chấm từng nét và đưa vào lịch ôn SRS**, cùng với **quy trình biên soạn và kiểm duyệt nội dung có phiên bản**. Phần lớn ứng dụng học ngoại ngữ phổ biến không có cả hai điều này cùng lúc.

Rà soát ngày 03/12 không tìm thấy lỗ hổng nghiêm trọng về quyền truy cập. Hai lỗi có tác động thật (CSRF ở upload audio, file mồ côi) đã được sửa và có test. Ngày 07/12 đã sửa tiếp các lỗi mức trung bình còn lại, gồm nhật ký hoạt động cho admin (mục 10.3). Việc quan trọng tiếp theo:

1. Thử trên thiết bị thật, bộ gõ IME và trình đọc màn hình.
2. Nghiệm thu public sau các bản cập nhật mới nhất.
3. Bắt đầu một hướng phát triển ở mục 12. Khuyến nghị bắt đầu bằng SRS thích ứng vì chi phí thấp nhất và tác động trực tiếp tới người học.

---

**Tài liệu liên quan:** [Kiến trúc](../01-architecture.md) · [Yêu cầu](../02-requirements.md) · [Hợp đồng API](../03-api-contract.md) · [Mô hình dữ liệu](../04-data-model.md) · [Ma trận truy vết](../05-traceability-matrix.md) · [Báo cáo trạng thái 29/11](../acceptance/2026-11-29-project-status-report.md) · [Roadmap](../../plans/roadmap.md)
