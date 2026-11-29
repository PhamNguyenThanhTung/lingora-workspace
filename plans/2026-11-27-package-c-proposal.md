# Lingora — Đề xuất triển khai gói C (EXT-01, EXT-02, EXT-03, EXT-04)

- Ngày: 27/11/2026. Trạng thái: **ĐÃ CHỐT** (chủ dự án chấp nhận toàn bộ mặc định Q-C1..Q-C11 ngày 27/11/2026). Chưa sửa code, chưa tạo migration. Brief giao agent ở §7.
- Code dùng để đối chiếu: `origin/main` @ `5e83429`, sau khi đợt A (#22–#27) đã merge.
- Spec gốc: `plans/2026-11-27-mvp-acceptance-and-gamified-ui-spec.md`, gồm §12 (EXT), §3.1 (quyết định đã chốt), §15.3 (bất biến) và §16 (lệnh test). Lưu ý: file spec này mới có trong workspace và **chưa được commit lên main**.
- Quy tắc áp dụng cho cả gói: migration chỉ được thêm (additive), không sửa migration đã chạy, không tự bật cờ tính năng trên production, quyền phải kiểm ở server bằng Zod/Prisma. Bài đã xuất bản không bị sửa ngầm.

---

## Tóm tắt một trang

| Phần | Làm gì | Có migration? | Khối lượng |
|---|---|---|---|
| EXT-01 | Thêm 2 ô tuỳ chọn cho từ vựng: **cách đọc kana** (ví dụ `がくせい`) và **romaji** (ví dụ `gakusei`). Ô `phonetic` cũ giữ nguyên. Chưa làm furigana gắn từng chữ kanji. | **Có**, 1 migration thêm 2 cột nullable | Vừa |
| EXT-02 | Thêm trang và API để Admin xem/tìm/thêm ký tự (kana/kanji/hanzi) cho catalogue. Teacher vẫn chọn ký tự như bây giờ. Chưa cho tải nét chữ lên. | **Không** (bảng đã có sẵn) | Vừa |
| EXT-03 | Không viết tính năng mới. Chạy nghiệm thu local, bổ sung vài test còn thiếu, viết quy trình bật cho một nhóm học viên thử. Production giữ cờ TẮT cho tới khi chủ dự án đồng ý. | Không | Nhỏ |

| EXT-04 | Nút 🔊 đọc từ vựng bằng giọng đọc có sẵn của trình duyệt (Web Speech API) ở thẻ từ trong bài, warm-up và ôn tập SRS. Không gọi dịch vụ ngoài, không lưu file audio. | Không | Nhỏ |

Bốn phần gần như độc lập. C1–C3 chạy song song được. C4 phải gắn nút vào file C1 cũng sửa, nên tách thành hai bước (xem §4).

---

## 1. EXT-01 — Trường cách đọc tiếng Nhật

### 1.1. Hiện trạng trong code

- Từ vựng được lưu ở bảng `VocabularyConcept` (`lingora-admin/prisma/product/schema.prisma:330`). Bảng này **dùng chung cho mọi bài**. Hiện chỉ có một ô `phonetic` (văn bản tự do, tối đa 300 ký tự).
- Mỗi bài lưu một bản chụp (snapshot) của từ vào `LessonVocabularyLink.displaySnapshot` (JSON). Bản chụp được kiểm bằng `vocabularySnapshotSchema` (`lingora-admin/src/server/lessons/snapshot.ts:44`), và schema này là **strict**: gặp khoá lạ là báo lỗi.
- Bản chụp sai schema sẽ làm `unsupportedChildren()` trả về `true`, tức là **chặn việc tạo bản nháp kế tiếp (successor)**. Vì vậy phải thêm field mới vào schema **trước** khi có bản chụp nào chứa field đó.
- **SRS và warm-up không đọc bản chụp.** Chúng đọc thẳng `vocabulary.phonetic` từ bảng dùng chung (`lingora-web/src/server/srs/service.ts:56,116,231,389` và `session-service.ts:847`). Nếu chỉ nhét cách đọc vào JSON của bản chụp thì SRS sẽ không thấy.
- Phía học viên, schema bản chụp là `z.object` không strict (`lingora-web/src/server/lessons/content.ts:27`). Nó **lặng lẽ bỏ** mọi khoá không khai báo. `toPublicVocabularyDto` (`packages/lesson-content/src/dto.ts:237`) cũng chỉ copy các field đã biết. Field mới phải được thêm ở cả hai chỗ, nếu không nó sẽ biến mất mà không báo lỗi.
- Khi Teacher tạo một từ trùng với từ đã có, server so từng field (`index.ts:2951` và `sameVocabularyMetadata` trong `snapshot.ts:100`) và trả lỗi 409 `VOCABULARY_IDENTITY_CONFLICT` nếu có field khác nhau. Field mới phải được đưa vào phép so này.
- Trigger `guard_vocabulary_frozen` chỉ khoá canonical form, sense key, nghĩa và ngôn ngữ, không khoá `phonetic`. Field mới cũng không cần khoá. Hiện không có đường nào UPDATE concept, nên giá trị chỉ được ghi đúng một lần lúc tạo.
- `formatPhonetic` (`packages/lesson-content/src/language.ts:208`) với ja/zh trả nguyên văn, với en/fr thì bọc `/…/`.
- Mỗi ký tự trong catalogue đã có `primaryReading` và `romanization` riêng (bảng `WritingCharacter`), và bản chụp từ vựng có mảng `characters[]`. Đây là cách đọc **của từng chữ riêng lẻ**, không phải cách đọc của cả từ (ví dụ `今日` đọc là `きょう`, không phải `こん+にち`). Vì vậy không thể dùng mảng này để thay cho trường cách đọc của từ.

### 1.2. Đề xuất

**Thêm cột (migration additive), không dùng JSON có sẵn**, vì SRS và warm-up đọc bảng dùng chung chứ không đọc bản chụp.

| Field (Prisma / DB) | Kiểu | Dùng cho | Kiểm tra (Zod) |
|---|---|---|---|
| `reading` / `reading` | `String? @db.Text` | Cách đọc kana của cả từ | Tối đa 300 ký tự; với ja chỉ nhận hiragana, katakana, `ー`, `・` và khoảng trắng |
| `romanization` / `romanization` | `String? @db.Text` | Romaji tuỳ chọn | Tối đa 300 ký tự; chỉ ký tự Latin, dấu nối và khoảng trắng |

- `phonetic` giữ nguyên. Dữ liệu cũ vẫn hiển thị như hiện nay.
- Không backfill và không tự suy kana từ kanji hay romaji.
- Ô nhập trên form soạn bài chỉ hiện khi khoá học là tiếng Nhật (`normalizeLanguageCode` ra `ja`). Ngôn ngữ khác không thấy ô này, và server bỏ qua hoặc từ chối giá trị gửi lên (xem Q-C3).
- Hiển thị: nếu có `reading` thì hiện `reading` (kèm `romanization` nhỏ bên cạnh nếu có), nếu không thì fallback về `formatPhonetic(phonetic)` như hiện nay. Nên gom logic này vào một helper chung trong `packages/lesson-content/src/language.ts` (ví dụ `formatReading`) để admin và web cùng dùng một hàm, không mỗi bên tự viết một bản.
- Bản chụp vẫn giữ `schemaVersion: 1`, chỉ thêm 2 khoá optional. Bản chụp cũ (không có khoá mới) vẫn hợp lệ.

**Cố ý không làm:**
- Furigana/ruby gắn từng chữ kanji (`<ruby>`) để sau. Nó cần dữ liệu dạng phân đoạn và UI nhập khác hẳn.
- Không sửa concept cũ để bổ sung cách đọc, vì hiện không có luồng sửa concept. Muốn có cách đọc cho từ cũ thì tạo nét nghĩa (sense) mới hoặc chờ một luồng Admin riêng (Q-C2).
- Không thêm cách đọc cho câu ví dụ hay đoạn văn, và không thay đổi cách chấm điểm.

### 1.3. File sẽ đổi

| Nhóm | File |
|---|---|
| Migration (mới) | `lingora-admin/prisma/product/migrations/20261128010000_vocabulary_reading_fields/migration.sql`, chỉ gồm `ALTER TABLE app.vocabulary_concepts ADD COLUMN reading text NULL, ADD COLUMN romanization text NULL;` |
| Prisma | `lingora-admin/prisma/product/schema.prisma` (model `VocabularyConcept`) |
| Zod (admin) | `lingora-admin/src/server/lessons/content.ts` (`vocabularyCreateSchema`), `snapshot.ts` (`vocabularySnapshotSchema`, `sameVocabularyMetadata`) |
| Lưu nháp / successor / publish | `lingora-admin/src/server/lessons/index.ts`: phép so trùng (~2951), tạo concept và `baseSnapshot` (~3460, ~3499, ~3519), đọc bản chụp (~700), DTO tra cứu `VocabularyOptionDto` (~111, ~2107); `workflow.ts` (~158) |
| Form soạn bài | `lingora-admin/src/components/LessonDraftEditor.tsx` (state, ô nhập, chọn từ có sẵn, hiển thị ~2520) |
| Preview / review (staff) | `lesson-studio/StudioPreview.tsx`, `StudioLayout.tsx`, `ReviewDetailView.tsx` (~922), `app/teacher-preview/[lessonId]/page.tsx` |
| Renderer chung | `packages/lesson-content/src/dto.ts` (type và `toPublicVocabularyDto`), `LessonContent.ts` (~800), `language.ts` (helper hiển thị) |
| Học viên | `lingora-web/src/server/lessons/content.ts` (schema bản chụp), `dto.ts` |
| SRS / warm-up | `lingora-web/src/server/srs/dto.ts`, `service.ts` (3 câu `select` và `toPromptCardDto`), `session-service.ts` (~135, ~847), `app/learn/[contextId]/[lessonId]/WarmUpStep.tsx`, `app/review/ReviewView.tsx` |
| Test | `packages/lesson-content/tests/renderer.test.mjs`, `lingora-admin/tests/feature/slice6-content.test.mjs`, `character-draft-save-postgres.test.mjs` hoặc `studio-postgres`, `lingora-web/tests/feature/srs*.test.mjs`, `lessons.test.mjs`, fixtures `lessons-fixture.mjs` và `learner-fixture.mjs` |

### 1.4. Tiêu chí nghiệm thu

1. Teacher (khoá tiếng Nhật) nhập từ `学生`, reading `がくせい`, romaji `gakusei`. Lưu, reload, ô vẫn còn đủ giá trị.
2. Submit, Admin review thấy cách đọc, approve rồi publish. Học viên thấy cách đọc ở bài học, warm-up và SRS.
3. Tạo successor từ bài đã publish: field không mất (có test cụ thể cho việc copy revision).
4. Bản chụp cũ, không có field mới: bài cũ vẫn mở được, vẫn tạo successor được, và vẫn hiển thị `phonetic` như trước.
5. Từ trùng với từ đã có nhưng khác reading thì trả 409 `VOCABULARY_IDENTITY_CONFLICT`.
6. Reading chứa chữ Latin hoặc kanji thì server trả 400. Khoá học tiếng Anh/Pháp không hiện ô nhập.
7. Migration chạy được trên DB disposable. Quay lại code cũ vẫn chạy bình thường (code cũ chỉ bỏ qua 2 cột nullable), không cần xoá cột.

**Lệnh test:**
```bash
npm run db:product:generate
npm run typecheck
npm run typecheck -w @lingora/lesson-content
npm run test:feature -w @lingora/lesson-content
npm run test:feature
npm run test:components
npm run test:integration:studio
npm run test:integration:character-draft-save
npm run test:integration:character-workflow
npm run test:integration:lessons
npm run test:integration:srs
npm run test:e2e:srs
npm run test:integration:japanese
npm run build
```

---

## 2. EXT-02 — Admin quản lý danh mục ký tự (G8)

### 2.1. Hiện trạng trong code

- Đã có: bảng `WritingCharacter` (unique theo `languageId + glyph`), bảng `CharacterStrokeData` (bắt buộc có `source`, `license`, `provenance`) và `VocabularyCharacter`.
- `lingora-admin/src/server/characters/`:
  - `catalogue.ts` có `createCharacter`, `getCharacterById`, `getCharacterByGlyph`, `listCharacters` (phân trang, tối đa 100 mỗi trang, tìm kiếm theo từ khoá);
  - `validator.ts` có `createWritingCharacterSchema` (glyph NFC, `scriptType` thuộc HIRAGANA/KATAKANA/KANJI/HANZI_*, `strokeCount` 1–128, metadata gồm onyomi/kunyomi/jlptLevel N1–N5…);
  - `strokes.ts` có `seedCharacterStrokeData`. Hàm này idempotent: gọi lại với dữ liệu khác thì báo xung đột;
  - `fixtures.ts` có **8 ký tự mẫu** (`一 二 十 い` và `一 二 十 人`). Nét chữ là hình học tự vẽ, giấy phép CC0. Chỉ test gọi tới fixtures này.
- Teacher đã có route `GET /api/teacher/lessons/[lessonId]/character-options`. Route này kiểm role TEACHER, tài khoản ACTIVE, phân công và ngôn ngữ của khoá học.
- **Còn thiếu:** không có trang Admin, không có API Admin nào gọi `createCharacter`/`listCharacters`, không có mục menu. Nghĩa là hiện chỉ test và script mới thêm được ký tự. Chưa rõ production đang có bao nhiêu ký tự (Q-C6).

### 2.2. Đề xuất

1. **API Admin** theo đúng mẫu `app/api/languages/route.ts`: `verifyStaffIdentity({ requiredRole: 'ADMIN' })`, tài khoản ACTIVE, header `no-store`.
   - `GET /api/characters?languageId=&scriptType=&search=&limit=&offset=` gọi `listCharacters`.
   - `POST /api/characters` gọi `createCharacter`. Lỗi validation trả 400, trùng glyph (Prisma P2002) trả 409 `CHARACTER_DUPLICATE`, ngôn ngữ không tồn tại hoặc không hợp với `scriptType` (ví dụ HIRAGANA cho khoá tiếng Trung) trả 400. Không trả lỗi Prisma thô ra ngoài.
2. **Trang Admin** `app/characters/page.tsx`: lọc theo ngôn ngữ và loại chữ, ô tìm kiếm, phân trang, form thêm ký tự. Bỏ qua kết quả trả về muộn khi người dùng đổi bộ lọc nhanh. Mỗi dòng ghi rõ "Có nét chữ" hoặc "Chưa có nét chữ, chỉ hiển thị tĩnh".
3. Teacher không đổi luồng: vẫn tra cứu qua `character-options`. Chỉ thêm test chứng minh ký tự do Admin vừa tạo xuất hiện cho Teacher đúng ngôn ngữ và không xuất hiện ở ngôn ngữ khác.
4. Ký tự chưa có nét chữ thì phía học viên chỉ hiển thị tĩnh, không bật animation hay luyện viết, không tạo nét giả. Cần kiểm lại `WritingPracticeModal` và route `api/characters/[characterId]` để chắc chắn đã chặn đúng.
5. **Sửa hoặc xoá ký tự: chưa làm.** Ký tự đã nằm trong bài publish hoặc phiên luyện viết không được đổi ngầm. Nếu Admin nhập sai thì tạm xử lý bằng dữ liệu mới. Luồng sửa (chỉ cho ký tự chưa được dùng) để sau (Q-C7).

**Cố ý không làm:** không upload SVG hoặc nét chữ tuỳ ý, không nhập cả bộ dữ liệu bên ngoài (KanjiVG, Make Me a Hanzi…), không cho Teacher hay Learner ghi vào catalogue, không đổi schema.

### 2.3. File sẽ đổi (không có migration)

| Nhóm | File |
|---|---|
| API mới | `lingora-admin/src/app/api/characters/route.ts` |
| Service | `lingora-admin/src/server/characters/catalogue.ts` (map lỗi trùng, kiểm ngôn ngữ tồn tại), `validator.ts` (nếu cần ràng buộc scriptType theo mã ngôn ngữ), `index.ts` (export) |
| Trang và menu | `lingora-admin/src/app/characters/page.tsx` (mới), component mới `lingora-admin/src/components/CharacterCatalogue.tsx`, `Sidebar.tsx` và `NavigationIcon.tsx` (thêm mục Admin) |
| Test | `lingora-admin/tests/feature/characters-catalogue-postgres.test.mjs`, test route mới (mẫu từ `character-options-route.test.mjs`), component test cho trang catalogue, thêm một ca vào `character-workflow-postgres.test.mjs`: Admin tạo, Teacher chọn, publish, học viên đọc đúng bản chụp |

### 2.4. Tiêu chí nghiệm thu

1. Admin ACTIVE tạo `日` (ja, KANJI, 4 nét). Teacher của khoá tiếng Nhật tìm thấy và chọn được, lưu rồi reload vẫn còn. Sau submit, review và publish, học viên thấy đúng `日` trong bản chụp.
2. Teacher, Admin PENDING hoặc Learner gọi `POST /api/characters` đều bị trả 403/401.
3. Trùng glyph cùng ngôn ngữ trả 409. Cùng glyph ở ngôn ngữ khác (ja và zh) vẫn tạo được.
4. Glyph chưa chuẩn NFC được chuẩn hoá. Glyph nhiều ký tự hoặc rỗng trả 400.
5. Teacher khoá tiếng Trung không thấy ký tự tiếng Nhật.
6. Phân trang ổn định. Phản hồi tới muộn không ghi đè kết quả của bộ lọc mới.
7. Ký tự chưa có nét: học viên không thấy nút luyện viết hay animation.
8. Bài đã publish có tham chiếu tới ký tự thì không bị đổi hay xoá.

**Lệnh test:**
```bash
npm run test:integration:characters
npm run test:integration:strokes
npm run test:integration:character-options
npm run test:integration:character-draft-save
npm run test:integration:character-workflow
npm run test:e2e:character-studio
npm run test:feature
npm run test:components
npm run build
```

### 2.5. Nguồn nét chữ và giấy phép (chủ dự án phải chốt)

Bảng `CharacterStrokeData` bắt buộc ghi `source` và `license`. Hiện chỉ có 8 ký tự mẫu tự vẽ (CC0). Muốn luyện viết thật thì phải chọn nguồn, xem Q-C4 và Q-C5. Ghi chú cho chủ dự án: KanjiVG dùng giấy phép CC BY-SA 3.0, phải ghi công và chia sẻ lại theo cùng giấy phép. Make Me a Hanzi có phần dữ liệu theo giấy phép kiểu LGPL hoặc Arphic. Agent **không tự quyết** và không nhập các bộ này. Đề xuất mặc định là EXT-02 chỉ làm phần thông tin ký tự (metadata), còn nét chữ là một gói riêng làm sau khi đã chốt nguồn.

---

## 3. EXT-03 — Nghiệm thu và rollout Writing SRS

### 3.1. Hiện trạng trong code

- `isWritingSrsEnabled(learnerId)` ở `lingora-web/src/server/srs/session-service.ts:186` bật khi `WRITING_SRS_ENABLED === 'true'` **và** learner UUID có trong `WRITING_SRS_LEARNER_IDS` (danh sách phân tách bằng dấu phẩy, không phân biệt hoa thường). Biến môi trường được đọc ở mỗi request, tức là đổi biến xong redeploy là có hiệu lực ngay.
- Cờ được kiểm ở: tạo phiên (~496, ~571), lấy thẻ kế tiếp (~735), nộp lượt viết (~933) và chọn mức ôn (~1193). Ngoài allowlist thì trả 404 `NOT_FOUND`.
- `.env.example` mặc định `false` và để trống danh sách.
- Test đã có: `srs-sessions-postgres.test.mjs` (61 chỗ dùng cờ, có ca tắt rồi bật), `srs-writing-scheduler.test.mjs`, `writing-practice-e2e.test.mjs`, `writing-session-integrity-postgres.test.mjs`, route test cho writing sessions/attempts.
- Luyện viết **trong bài học** (`lingora-web/src/server/writing/`) **không dùng cờ này**. Cờ chỉ áp dụng cho phần ôn Writing trong SRS.

### 3.2. Đề xuất

**Bước 1. Nghiệm thu local** (agent làm được):
- Chạy các suite ở §3.4 với `WRITING_SRS_ENABLED=true` và `WRITING_SRS_LEARNER_IDS=<UUID fixture>`.
- Bổ sung test nếu còn thiếu, mỗi ca phải chứng minh được bằng test:
  1. Học viên ngoài allowlist: không có thẻ WRITING trong phiên, gọi thẳng `POST /api/srs/sessions/[id]/writing-attempts` thì nhận 404.
  2. `WRITING_SRS_ENABLED=false` dù có tên trong danh sách thì vẫn tắt.
  3. Học viên trong allowlist ôn hết một vòng, đủ 4 mức đánh giá, lịch ôn MEANING không bị ảnh hưởng.
  4. Gửi lại cùng một lượt viết (retry hoặc double-submit) không ghi hai lần.
  5. Đang giữa phiên mà bị gỡ khỏi allowlist: thẻ WRITING bị bỏ qua, không lỗi 500, không mất tiến độ MEANING.
- Chụp ảnh màn hình mobile và desktop của màn ôn viết. Ghi kết quả vào `docs/acceptance/`.

**Bước 2. Cohort thử nghiệm** (chủ dự án quyết):
- Chọn 1–3 tài khoản học viên **thử** (ví dụ tài khoản của chủ dự án) có thẻ SRS tiếng Nhật và dùng ký tự **đã có nét chữ**.
- Bật cờ trên **Preview deployment** trước, không bật ngay trên production.

**Bước 3. Điều kiện trước khi bật trên production** (chủ dự án tự đặt biến trên Vercel, agent không làm):
- [ ] Bước 1 PASS trên đúng SHA sẽ deploy.
- [ ] Các ký tự trong bài của cohort đều có nét chữ với nguồn và giấy phép đã duyệt (phụ thuộc Q-C4).
- [ ] Đã ghi lại danh sách UUID cohort, deployment ID và ngày bật.
- [ ] Đã kiểm trên production: tài khoản ngoài allowlist không thấy tính năng, tài khoản trong allowlist ôn hết một vòng, retry không ghi đôi.
- [ ] Có cách tắt: đặt `WRITING_SRS_ENABLED=false` rồi redeploy. Dữ liệu `SrsMemoryState` của WRITING vẫn giữ nguyên, không cần xoá.

Trạng thái ghi trong hồ sơ: chưa bật thì ghi `LOCAL_PASS / PUBLIC_NOT_ACCEPTED / FLAG_OFF`. Chỉ ghi `PUBLIC_PASS` hoặc `ROLLED_OUT` khi có bằng chứng thật trên production. Chưa bật cũng **không chặn** việc release UI hay meaning SRS.

**Cố ý không làm:** không thay biến môi trường bằng bảng cohort trong DB, không làm màn bật/tắt cho Admin, không mở cho mọi học viên, không đổi thuật toán lịch ôn (`FSRS_6_TS_FSRS_5_4_2`).

### 3.3. File sẽ đổi (không có migration)

Chỉ test và tài liệu: `lingora-web/tests/feature/srs-sessions-postgres.test.mjs` hoặc `writing-session-integrity-postgres.test.mjs` (các ca ở §3.2 nếu còn thiếu), `docs/acceptance/2026-11-xx-ext03-writing-srs.md` (mới). Chỉ sửa code nếu test tìm ra lỗi thật, và khi đó sẽ báo lại trước.

### 3.4. Lệnh test

```bash
npm run test:feature
npm run test:components
npm run test:integration:srs
npm run test:e2e:srs
npm run test:integration:writing
npm run test:e2e:writing
```
Biến cờ trong test được đặt và khôi phục ngay trong file test. Không dùng credential production.

---

## 3A. EXT-04 — Nút nghe phát âm bằng giọng đọc của trình duyệt

### 3A.1. Hiện trạng trong code

- Audio hiện chỉ có ở bài LISTENING. Giáo viên dán `audioUrl`, học viên nghe bằng `<audio>` (`PracticeSection.tsx:444`, renderer `LessonContent.ts:1119`).
- Từ vựng không có audio. `VocabularyConcept` chỉ có `phonetic` dạng chữ.
- `SrsPromptCardDto.audioUrl` (`lingora-web/src/server/srs/dto.ts:19`) đã khai báo nhưng chưa nơi nào gán giá trị.
- Có ba chỗ hiện từ vựng cho học viên:
  - Thẻ từ trong bài: `packages/lesson-content/src/LessonContent.ts` (khoảng dòng 790–815, `lingora-vocab-card`).
  - Warm-up: `lingora-web/src/app/learn/[contextId]/[lessonId]/WarmUpStep.tsx` (dòng 155 hiện từ, dòng 186 hiện phiên âm).
  - Ôn tập SRS: `lingora-web/src/app/review/ReviewView.tsx` (dòng 592–604 là mặt trước thẻ, dòng 705 là phần phiên âm sau khi lật).
- Chưa có code nào dùng `speechSynthesis`.

### 3A.2. Đề xuất

- Thêm nút 🔊 cạnh từ vựng. Bấm nút thì trình duyệt đọc `canonicalForm` qua Web Speech API (`speechSynthesis`). Không gọi dịch vụ ngoài, không tốn phí, không thêm migration, không lưu file.
- Mã giọng lấy từ ngôn ngữ của khoá học, qua `normalizeLanguageCode` có sẵn:

  | Mã khoá học | Giọng đọc |
  |---|---|
  | `ja` | `ja-JP` |
  | `zh` | `zh-CN` |
  | `en` | `en-US` |
  | `fr` | `fr-FR` |

  Chọn giọng đầu tiên có `voice.lang` khớp mã đầy đủ. Nếu không có thì chọn giọng khớp mã gốc (`ja`).
- **Máy không có giọng phù hợp:** không phát bằng giọng sai ngôn ngữ. Nút chuyển sang trạng thái tắt, tooltip/aria ghi “Thiết bị chưa có giọng đọc tiếng Nhật”. Trình duyệt không hỗ trợ `speechSynthesis` thì ẩn nút.
- `getVoices()` có thể trả mảng rỗng ở lần gọi đầu, nên phải nghe sự kiện `voiceschanged`. Mỗi lần bấm, gọi `cancel()` trước rồi mới `speak()` để các lần đọc không chồng lên nhau. Tốc độ mặc định `rate = 0.9`.
- **Không làm lộ đáp án:**
  - Thẻ SRS loại WRITING (mặt trước hiện nghĩa, học viên phải viết từ): chỉ hiện nút sau khi lật thẻ.
  - Thẻ SRS thường (mặt trước hiện từ): hiện nút ngay.
  - Không thêm nút vào câu hỏi, lựa chọn hay token của bài luyện tập, kể cả LISTENING. LISTENING vẫn dùng file audio của giáo viên.
- **Code dùng chung:** tạo mới `packages/lesson-content/src/speech.ts`, gồm:
  - `resolveSpeechLang(code)`: đổi mã khoá học sang mã giọng đọc.
  - `pickVoice(voices, lang)`: chọn giọng theo quy tắc ở trên.
  - `isSpeechSupported()`: kiểm tra `typeof window` để không lỗi khi render phía server (SSR).
  - `SpeakButton`: component client, có `aria-label` ví dụ “Nghe phát âm: 学生”, có trạng thái đang đọc và trạng thái tắt.
- Không có cờ tính năng. Nút chỉ đọc sẵn chữ trên màn hình và không ghi gì vào DB, nên rủi ro thấp. Nếu chủ dự án muốn tắt nhanh thì xem Q-C11.
- Để sau:
  - Audio do Admin tải lên cho từng từ (cần cột `audioUrl` và nơi lưu file).
  - TTS trên cloud.
  - Đọc câu ví dụ.

### 3A.3. File sẽ đổi (không có migration)

- Mới: `packages/lesson-content/src/speech.ts`, export trong `index.ts` của package, test `packages/lesson-content/tests/feature/speech*.test.mjs`.
- Gắn nút vào màn hình (**chạm file của C1**, xem §4):
  - `LessonContent.ts`, phần thẻ từ.
  - `WarmUpStep.tsx`.
  - `ReviewView.tsx`.
  - Thêm style nút trong `globals.css`.

### 3A.4. Tiêu chí nghiệm thu

1. Unit test `resolveSpeechLang` cho `ja`, `zh`, `en`, `fr`, mã viết hoa hoặc dạng vùng (`ja_JP`, `JA`), và mã rỗng.
2. Unit test `pickVoice`:
   - Có giọng khớp mã đầy đủ.
   - Chỉ có giọng khớp mã gốc.
   - Không có giọng nào khớp: trả `null`, không lấy giọng mặc định khác ngôn ngữ.
3. Component test với `speechSynthesis` giả lập:
   - Bấm nút gọi `cancel` rồi `speak`, `utterance.lang` đúng ngôn ngữ, đọc đúng `canonicalForm`.
   - Không có giọng phù hợp: nút tắt và có thông báo.
   - Không có API: nút không render.
   - Render phía server không lỗi.
4. Thẻ SRS WRITING không hiện nút trước khi lật và hiện sau khi lật. Thẻ thường hiện nút ngay.
5. Bài luyện tập (mọi loại) không có nút 🔊.
6. Dùng được bằng bàn phím: Tab tới nút, Enter/Space để đọc, có `aria-label`.
7. Kiểm tay trên Chrome desktop và một máy Android hoặc iOS với khoá tiếng Nhật. Ghi trong báo cáo máy nào có giọng `ja-JP` và máy nào không. Mục này không chặn merge.
8. Gate: `npm run typecheck`, `npm run test:feature -w @lingora/lesson-content`, `npm run test:components -w lingora-web`. Lưu ý: script `test:components` của lingora-web chạy một danh sách file cố định. Test mới phải nằm trong file đã có (`review-components`, `lesson-pages`) hoặc được thêm vào script, nếu không CI sẽ không chạy.

---

## 4. Thứ tự làm và phần chạy song song

| Luồng | Phần | File sở hữu (chỉ luồng này được sửa) | Phụ thuộc |
|---|---|---|---|
| C1 | EXT-01 | `prisma/product/schema.prisma` và migration mới, `server/lessons/*`, `LessonDraftEditor.tsx`, `lesson-studio/*`, `ReviewDetailView.tsx`, `packages/lesson-content/src/*`, `lingora-web/src/server/lessons/*`, `lingora-web/src/server/srs/service.ts` và `dto.ts`, phần đọc từ vựng trong `session-service.ts`, `WarmUpStep.tsx`, `ReviewView.tsx` | Q-C1, Q-C2, Q-C3 |
| C2 | EXT-02 | `server/characters/*`, `app/api/characters/*`, `app/characters/*`, `CharacterCatalogue.tsx`, `Sidebar.tsx`, `NavigationIcon.tsx`, test characters | Q-C6, Q-C7 (Q-C4 chỉ ảnh hưởng nét chữ) |
| C3 | EXT-03 | Test writing và SRS phía web, `docs/acceptance/*ext03*` | Bước 2–3 cần Q-C4, Q-C8 |
| C4 | EXT-04 | Bước 1: chỉ file mới `packages/lesson-content/src/speech.ts`, export trong `index.ts`, test `speech*`. Bước 2: gắn nút vào `LessonContent.ts`, `WarmUpStep.tsx`, `ReviewView.tsx`, `globals.css` | Bước 2 chạy **sau khi C1 merge**. Q-C10, Q-C11 |

- **C1, C2, C3 chạy song song được.** Không có hai luồng nào sửa chung file nguồn. **C4 bước 1** cũng chạy song song được vì chỉ tạo file mới. Riêng `index.ts` của package có thể xung đột nhẹ với C1, lúc đó rebase là xong. **C4 bước 2** chờ C1 merge rồi rebase lên main, vì C1 sửa đúng ba màn hình đó.
- Có hai điểm có thể giẫm chân nhau:
  - C1 và C3 cùng chạm vùng SRS. C1 sửa phần đọc từ vựng, C3 chỉ thêm test. Nếu C3 phát hiện cần sửa `session-service.ts` thì phải phối hợp với C1.
  - C2 và C1 có thể cùng chạm `character-workflow-postgres.test.mjs`. Giao file này cho C2, C1 viết test ở file khác.
- Thứ tự merge đề xuất: **C3 trước** (ít rủi ro, chỉ test và tài liệu), sau đó **C2**, sau đó **C1** (có migration), cuối cùng **C4** (bước 2 gắn nút lên code đã có `reading` của C1). Migration của C1 cần chạy trên DB disposable rồi mới tới production. Chủ dự án là người chạy `prisma migrate deploy` trên production.
- Trong C1, làm theo thứ tự: migration và Prisma, rồi Zod và schema bản chụp (cả admin và web, để field không bị strict chặn hay lặng lẽ bỏ), rồi lưu nháp, successor và publish, rồi renderer, SRS và warm-up, và cuối cùng là form.

---

## 5. Rủi ro

| Rủi ro | Phần | Cách giảm |
|---|---|---|
| Schema bản chụp strict ở admin từ chối khoá mới: nếu deploy code ghi field mới trước code đọc field mới thì successor bị chặn | C1 | Thêm field optional vào mọi schema đọc trong **cùng** PR. Test successor với bản chụp có field mới và bản chụp cũ |
| Schema phía web không strict nên field mới bị bỏ mà không có lỗi | C1 | Test end-to-end khẳng định học viên nhận đúng `reading` |
| Concept dùng chung: Teacher không thêm được cách đọc cho từ cũ, mà tạo từ "trùng nhưng có reading" thì bị 409 | C1 | Thông báo lỗi hướng dẫn đổi nét nghĩa. Luồng sửa concept để sau (Q-C2) |
| Migration production chạy lệch thời điểm với deploy code | C1 | Cột nullable: code cũ chạy được khi đã có cột mới. Chạy migration **trước**, deploy code **sau** |
| Admin nhập ký tự sai mà chưa có luồng sửa | C2 | Form xác nhận trước khi lưu. Luồng sửa ký tự chưa dùng để sau (Q-C7) |
| Dùng nét chữ có giấy phép không phù hợp | C2/C3 | Không nhập dữ liệu ngoài khi chưa chốt Q-C4. Bắt buộc ghi `source`/`license` (đã có ràng buộc trong bảng) |
| Bật cờ production nhầm phạm vi (để trống danh sách hoặc dán sai UUID) | C3 | Code yêu cầu UUID khớp chính xác, danh sách trống nghĩa là không ai được bật. Có checklist ở §3.2 bước 3. Chỉ chủ dự án đặt biến |
| Bị gỡ khỏi allowlist khi đang giữa phiên | C3 | Có test ở §3.2 ca 5 |
| Máy học viên không có giọng tiếng Nhật/Trung (hay gặp trên Android cũ, Linux), hoặc trình duyệt đọc bằng giọng tiếng Anh | C4 | Chỉ phát khi có giọng khớp ngôn ngữ. Không có thì tắt nút và giải thích. Không bao giờ phát bằng giọng sai |
| Phát âm kanji sai cách đọc (ví dụ đọc on'yomi thay vì kun'yomi) | C4 | Ghi rõ đây là giọng máy. Nếu Q-C10 chọn đọc theo `reading` (kana của EXT-01) thì cách đọc sẽ chuẩn hơn |
| Nút 🔊 làm lộ đáp án | C4 | Thẻ WRITING chỉ hiện nút sau khi lật. Bài luyện tập không có nút. Có test ở §3A.4 ca 4–5 |
| `getVoices()` rỗng ở lần đầu, nhất là trên Chrome | C4 | Nghe `voiceschanged`. Có test giả lập |

---

## 6. Câu hỏi chủ dự án cần chốt

> **Đã chốt 27/11/2026:** chủ dự án chấp nhận **toàn bộ cột mặc định** cho Q-C1..Q-C11. Agent làm theo cột mặc định, không hỏi lại.

| ID | Câu hỏi | Đề xuất mặc định | Nếu chưa chốt thì |
|---|---|---|---|
| Q-C1 | Cách đọc tiếng Nhật cần những loại nào: kana của cả từ, romaji, hay furigana gắn từng chữ kanji? | **Kana và romaji (tuỳ chọn). Furigana từng chữ để sau** | Không bắt đầu C1 |
| Q-C2 | Từ vựng cũ (đã có `phonetic`) có cần bổ sung cách đọc không? | **Không backfill.** Từ cũ vẫn hiện `phonetic`. Từ mới mới có `reading` | C1 vẫn làm được, từ cũ giữ như hiện nay |
| Q-C3 | Ô reading/romaji chỉ dành cho tiếng Nhật, hay mở cho cả tiếng Trung (pinyin)? | **Chỉ tiếng Nhật.** Tiếng Trung tiếp tục dùng `phonetic` | Làm theo mặc định |
| Q-C4 | Lấy nét chữ (stroke data) từ đâu, theo giấy phép nào? (tự vẽ CC0, KanjiVG CC BY-SA, nguồn khác) | **Chưa nhập nguồn ngoài.** EXT-02 chỉ làm thông tin ký tự. Nét chữ là gói riêng sau khi chọn nguồn | Ký tự mới chỉ hiển thị tĩnh, Writing SRS không bật production được |
| Q-C5 | Bộ ký tự ban đầu gồm những gì? (ví dụ hiragana, katakana và kanji N5) | **Hiragana, katakana và khoảng 80 kanji N5**, do Admin nhập dần qua trang mới | Admin tự nhập theo nhu cầu |
| Q-C6 | Production hiện đã có ký tự nào trong `writing_characters` chưa? Có cần seed 8 ký tự mẫu lên không? | **Kiểm tra số lượng (chỉ đọc) trước, không seed tự động** | C2 vẫn làm được ở local |
| Q-C7 | Admin có cần sửa hoặc xoá ký tự không? | **Chưa làm trong gói này.** Sau này chỉ cho sửa ký tự chưa được bài publish hay phiên luyện nào dùng | Nhập sai thì báo agent hoặc chủ dự án xử lý thủ công |
| Q-C8 | Nhóm thử Writing SRS gồm ai? Bật trên Preview hay production? | **1–3 tài khoản thử của chủ dự án, bật trên Preview trước.** Production chỉ bật khi đủ checklist §3.2 | Giữ `FLAG_OFF`, ghi `LOCAL_PASS` |
| Q-C9 | Chạy ba luồng C1/C2/C3 song song hay lần lượt? | **Song song theo bảng §4, merge theo thứ tự C3 → C2 → C1** | Làm lần lượt C3 → C2 → C1 |
| Q-C10 | Với tiếng Nhật, nút 🔊 đọc theo chữ nào: `canonicalForm` (có thể là kanji) hay `reading` kana (EXT-01) khi đã có? | **Đọc `reading` nếu có, không có thì đọc `canonicalForm`** | Chỉ đọc `canonicalForm` |
| Q-C11 | Có cần cờ để tắt nút 🔊 nhanh không? | **Không cần cờ.** Nút chỉ đọc chữ trên màn hình. Muốn bỏ thì revert PR | Thêm biến `NEXT_PUBLIC_VOCAB_TTS_ENABLED`, mặc định bật |

---

## 7. Brief giao agent (đã chốt mặc định)

Áp dụng cho **mọi luồng**:

- Tạo worktree riêng từ `origin/main` (hiện ở `5e83429`). Chạy lệnh từ `lingora-workspace` và không dùng thư mục `lingora-workspace` làm chỗ code, vì thư mục đó đang có WIP của chủ dự án.
- Đọc `AGENTS.md`, file này (§1–§6) và spec chính `/home/tung/workspace/school/project1/lingora-workspace/plans/2026-11-27-mvp-acceptance-and-gamified-ui-spec.md` §15.3 (bất biến) và §16 (DB disposable, lệnh test).
  - Hai file plan này **chưa được commit**, nên worktree mới không có chúng. Đọc bằng đường dẫn tuyệt đối trong `lingora-workspace`, chỉ đọc, không sửa và không commit chúng.
- **Không được làm:**
  - Merge PR, deploy, hay chạy `prisma migrate deploy` trên production.
  - Ghi hay sửa dữ liệu production.
  - Đặt biến môi trường trên Vercel, hay bật cờ trên production.
  - Đăng ký bằng email thật, cấu hình SMTP, hay đổi mật khẩu Admin.
  - Nhập dữ liệu nét chữ từ nguồn ngoài.
- Migration chỉ được thêm (additive), không dùng SQL trigger. Không sửa migration đã có.
- Chỉ sửa file thuộc luồng của mình (bảng §4). Cần chạm file của luồng khác thì dừng lại và báo.
- Khi xong: push, mở PR vào `main`, và báo cáo theo spec chính §19.2. Báo cáo gồm PR, SHA, lệnh đã chạy kèm PASS/FAIL, việc chưa làm và lý do, ảnh nếu có. Dùng đúng nhãn trạng thái (CODED, LOCAL_PASS, NOT_RUN…). Không ghi PUBLIC_PASS nếu chưa có bằng chứng trên production.

Thứ tự merge (chủ dự án merge): **C3 → C2 → C1 → C4**.

### C3 — EXT-03 Writing SRS (nghiệm thu, Sonnet là đủ)

```text
Worktree: git worktree add ../lingora-c3 -b test/ext03-writing-srs origin/main
Đọc /home/tung/workspace/school/project1/lingora-workspace/plans/2026-11-27-package-c-proposal.md §3 và §7.
Việc: làm Bước 1 ở §3.2. Chạy các suite ở §3.4 với WRITING_SRS_ENABLED=true và
WRITING_SRS_LEARNER_IDS=<UUID của fixture>. Viết thêm test cho ca 1–5 nếu còn thiếu.
Đặt cờ trong chính file test và khôi phục sau khi chạy.
Chụp màn ôn viết trên mobile và desktop. Ghi kết quả vào docs/acceptance/2026-11-27-ext03-writing-srs.md,
gồm checklist Bước 3 (chủ dự án sẽ tự tick) và trạng thái LOCAL_PASS / PUBLIC_NOT_ACCEPTED / FLAG_OFF.
Chỉ sửa test và docs. Nếu test tìm ra lỗi trong code (ví dụ session-service.ts) thì DỪNG và báo,
không tự sửa, vì C1 cũng chạm file này.
Không đặt biến trên Vercel/Preview. Chủ dự án tự bật Preview cho 1–3 tài khoản thử (Q-C8).
Gate: npm run test:feature, npm run test:components, npm run test:integration:srs, npm run test:e2e:srs,
npm run test:integration:writing, npm run test:e2e:writing.
```

### C2 — EXT-02 Danh mục ký tự cho Admin

```text
Worktree: git worktree add ../lingora-c2 -b feat/ext02-character-catalogue origin/main
Đọc /home/tung/workspace/school/project1/lingora-workspace/plans/2026-11-27-package-c-proposal.md §2 và §7. Không có migration (bảng đã có).
Việc: làm API GET/POST lingora-admin/src/app/api/characters/route.ts, chỉ role ADMIN.
Kiểm quyền ở server, input dùng Zod. Trùng ký tự trả 409.
Làm trang /characters (xem, tìm, lọc theo ngôn ngữ và scriptType, thêm mới có bước xác nhận) và mục Admin trong Sidebar.
Chốt: chưa có sửa/xoá (Q-C7). Không upload nét chữ, không nhập nguồn ngoài (Q-C4).
Không seed tự động (Q-C6). Nếu có kịch bản đếm số ký tự trên production thì chỉ được SELECT, và để chủ dự án tự chạy.
File sở hữu: bảng §4 dòng C2, và character-workflow-postgres.test.mjs thuộc C2.
Tiêu chí: §2.4. Gate: npm run typecheck, npm run test:feature, npm run test:components,
npm run test:integration:characters, npm run test:integration:character-workflow,
npm run test:integration:character-options, npm run build.
Chụp trang /characters trên desktop và mobile.
```

### C1 — EXT-01 Cách đọc tiếng Nhật (có migration, giao agent mạnh nhất)

```text
Worktree: git worktree add ../lingora-c1 -b feat/ext01-japanese-reading origin/main
Đọc /home/tung/workspace/school/project1/lingora-workspace/plans/2026-11-27-package-c-proposal.md §1 và §7.
Chốt: thêm 2 cột reading và romanization (nullable). Không backfill (Q-C2). Chỉ cho tiếng Nhật (Q-C3).
Furigana gắn từng chữ để sau (Q-C1).
Thứ tự: migration 20261128010000_vocabulary_reading_fields (chỉ ADD COLUMN NULL) và Prisma
→ Zod và schema bản chụp ở CẢ admin lẫn web, trong cùng PR
→ lưu nháp, successor, publish
→ helper formatReading trong packages/lesson-content/src/language.ts
→ renderer, SRS, warm-up
→ form soạn bài.
File sở hữu: bảng §4 dòng C1. Không sửa character-workflow-postgres.test.mjs (thuộc C2); viết test ở file khác.
Không tạo packages/lesson-content/src/speech.ts (thuộc C4).
Migration chỉ chạy trên DB disposable theo spec chính §16, không đụng production.
Trong PR ghi rõ: "chủ dự án chạy migrate deploy trên production TRƯỚC, rồi mới deploy code".
Tiêu chí: §1.4 ca 1–7. Gate: các lệnh ở §1.4.
```

### C4 — EXT-04 Nút 🔊 (Sonnet là đủ, chia 2 bước)

```text
Bước 1 (chạy song song với C1–C3 ngay):
Worktree: git worktree add ../lingora-c4 -b feat/ext04-vocab-tts origin/main
Đọc /home/tung/workspace/school/project1/lingora-workspace/plans/2026-11-27-package-c-proposal.md §3A và §7.
Việc: tạo packages/lesson-content/src/speech.ts gồm resolveSpeechLang, pickVoice, isSpeechSupported
và component SpeakButton ('use client', có aria-label, trạng thái đang đọc và trạng thái tắt,
gọi cancel() trước speak(), nghe voiceschanged, rate 0.9). Thêm export vào index.ts. Viết test §3A.4 ca 1–3, 6.
Không có giọng khớp ngôn ngữ thì nút tắt kèm thông báo. Không có API thì không render. Không gọi dịch vụ ngoài.
Chưa sửa LessonContent.ts, WarmUpStep.tsx, ReviewView.tsx (thuộc C1).
Gate: npm run typecheck, npm run typecheck -w @lingora/lesson-content, npm run test:feature -w @lingora/lesson-content.
Push và mở PR dạng draft, ghi "bước 2 chờ C1 merge".

Bước 2 (chỉ làm khi chủ dự án báo C1 đã merge):
Rebase lên origin/main. Gắn SpeakButton vào thẻ từ trong LessonContent.ts, WarmUpStep.tsx, ReviewView.tsx
và thêm style trong globals.css.
Chốt Q-C10: tiếng Nhật đọc reading nếu có, không có thì đọc canonicalForm. Q-C11: không thêm cờ.
Thẻ SRS loại WRITING chỉ hiện nút sau khi lật. Bài luyện tập không có nút.
Test §3A.4 ca 4–5 đặt trong review-components / lesson-pages, hoặc thêm file mới vào script test:components.
Kiểm tay trên Chrome desktop và một máy điện thoại với khoá tiếng Nhật, ghi máy nào có giọng ja-JP.
Gate: §3A.4 ca 8 và npm run test:components.
```
