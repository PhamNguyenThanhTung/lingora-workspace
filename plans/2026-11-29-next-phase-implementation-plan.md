# Plan chi tiết: các phần code còn lại (29/11/2026)

Nguồn:

- `plans/2026-11-27-learner-home-gamified-path-plan.md` (§2.3, §5, §6 đã chốt, §8);
- `plans/2026-11-27-package-c-proposal.md` (§3A EXT-04);
- code trên `origin/main` 135695c.

Mỗi luồng ghi: điều kiện bắt đầu, file sở hữu, hợp đồng (DTO/API/migration), các bước, test, tiêu chí nghiệm thu.

> Agent làm theo plan này, **không hỏi lại** các quyết định đã chốt ở Q-U1..Q-U10. Mọi migration đều additive. Mỗi migration chạy production trước khi merge code (runbook bước 3).

---

## 0. Thứ tự và phụ thuộc

| # | Luồng | Bắt đầu khi | Migration | Chạy song song với |
|---|---|---|---|---|
| A | EXT-04 bước 2: gắn `SpeakButton` | #33 và #30 đã merge | Không | D |
| B | U3: ôn SRS xen giữa bài, rồi gỡ `/review` | A đã merge (cùng sửa `PracticeSection.tsx`/`WarmUpStep.tsx`) | Không | D |
| C | U4: chuyển Writing SRS sang `/write` | B bước B1–B5 đã merge, **trước** B6 (gỡ `/review`) | Không | D |
| D | Giai đoạn 2: vượt cấp + huy hiệu `LEVEL_COMPLETED` | Bất cứ lúc nào (không đụng file của A/B/C) | **Có** | A, B, C |
| E | Giai đoạn 3: rương, avatar, cài đặt hồ sơ | D đã chạy ổn trên production | Có (E2, E3) | — |
| F | Assessment runtime (placement / level-up test do Admin soạn) | D đã merge. Admin đã có ít nhất 1 `AssessmentVersion` PUBLISHED | Không (bảng đã có) | E |

**Ai sở hữu file nào** (để hai luồng chạy song song không sửa cùng một file):

- A/B/C: `lingora-web/src/app/learn/[contextId]/[lessonId]/*`, `lingora-web/src/app/review/*`, `lingora-web/src/app/write/*`, `packages/lesson-content/src/LessonContent.ts`, `lingora-web/src/server/srs/*`.
- D: `lingora-web/src/server/level-skip/*` (mới), `lingora-web/src/app/api/learner/contexts/[contextId]/level-skip/**` (mới), `lingora-web/src/app/learn/[contextId]/sections/*`, `lingora-web/src/app/learn/[contextId]/level-skip/*` (mới), `lingora-web/src/server/gamification/*`, `lingora-web/src/server/context/level-progression.ts`, migration mới.

**Gate chung cho mọi PR:**

```
npm run typecheck && npm run test:feature && npm run test:components && npm run build
```

Ngoài gate chung, mỗi luồng chạy thêm các integration và e2e ghi trong mục của luồng đó.

---

## A. EXT-04 bước 2: gắn nút phát âm (SpeakButton) vào bài học và SRS

**Đã có (#30):** `packages/lesson-content/src/speech.ts`:

- `resolveSpeechLang`
- `pickVoice`
- `isSpeechSupported`
- `getUnavailableSpeechMessage`
- `SpeakButton({ text, languageCode, label?, ... })`

**Đã có (#33):** cột `reading` và `romanization` của từ vựng, được đưa vào `PublicVocabularyDisplaySnapshot`.

### A1. Chỗ gắn nút

| Chỗ | File | Đọc chữ gì | Ghi chú |
|---|---|---|---|
| Thẻ từ vựng trong bài | `packages/lesson-content/src/LessonContent.ts` (hàm render vocab, khoảng dòng 795–870) | `snap.reading ?? v.canonicalForm` (tiếng Nhật đọc kana để giọng TTS không đọc sai kanji) | Đặt ngay sau từ. `aria-label="Nghe phát âm: <từ>"` |
| Hội thoại | `LessonContent.ts` (khối dialogue, dòng ~250) | `line.text` | Mỗi dòng một nút nhỏ |
| Thẻ SRS sau khi lật | `WarmUpStep.tsx` (U3 đổi thành `InLessonReviewCard`), `review/ReviewView.tsx` | `canonicalForm` (hoặc `reading` khi DTO đã có) | **Chỉ hiện sau khi lật thẻ**, để không lộ đáp án ở mặt trước |
| Câu LISTENING | **Không gắn** | — | Câu này đã có audio riêng; nút TTS sẽ lộ đáp án |
| Kết quả bài tập (câu sai) | `PracticeSection.tsx`, phần hiển thị đáp án đúng | đáp án đúng | Chỉ hiện sau khi đã nộp |

### A2. Admin preview

- `LessonContent.ts` dùng chung với Admin. Thêm prop `enableSpeech?: boolean`, mặc định `false`.
- lingora-web truyền `true`. Admin không truyền, để màn duyệt không phát tiếng.

### A3. Hành vi

- Trình duyệt không hỗ trợ Web Speech hoặc không có giọng của ngôn ngữ đó:
  - nút vẫn hiện nhưng `disabled`;
  - có `title`/`aria-description` lấy từ `getUnavailableSpeechMessage(code)`;
  - **không** ném lỗi.
- Bấm lại khi đang đọc thì dừng (`speechSynthesis.cancel()`), rồi đọc từ đầu.
- Rời trang thì `cancel()` (cleanup trong effect).
- Nút không nằm trong form, `type="button"`, nên không submit câu trả lời.

### A4. Test

- `packages/lesson-content/tests/feature/speech.test.mjs`: thêm case `reading` ưu tiên hơn `canonicalForm` cho `ja`.
- `lingora-web/tests/feature/practice-components.test.mjs`:
  - nút chỉ xuất hiện sau khi lật thẻ hoặc sau khi nộp;
  - không có trong câu LISTENING.
- Component test `LessonContent`: `enableSpeech=false` thì không render nút. Đây là case của Admin.
- e2e (Playwright, journey stack): mock `window.speechSynthesis`, rồi bấm nút trên thẻ từ vựng tiếng Nhật, assert `speak` được gọi với `lang` bắt đầu bằng `ja`.

### A5. Nghiệm thu

1. Bài EN/JA/ZH: mỗi thẻ từ vựng có nút, bấm thì đọc đúng ngôn ngữ. Nhật đọc theo kana.
2. Không có nút ở mặt trước thẻ SRS và ở câu LISTENING.
3. Admin preview không có nút.
4. axe 0 lỗi mới. Nút có tên truy cập, và có focus nhìn thấy được.

---

## B. U3: ôn SRS xen giữa bài, rồi gỡ `/review`

### B0. Hiện trạng

- `PracticeSection.tsx` (dòng 187–212):
  - Trước khi bắt đầu bài, gọi `POST /api/srs/sessions { limit: WARM_UP_LIMIT=3, contextId, excludeLessonId }`.
  - Nếu có thẻ MEANING thì hiện `WarmUpStep` trước bài.
- Phiên SRS **hết hạn sau 15 phút** (`session-service.ts:617`). Bài học có thể dài hơn 15 phút.
- `createReviewSession` có thể trả thẻ WRITING cho học viên được bật cờ, mà U3 chỉ dùng MEANING.

### B1. Server: tham số chỉ lấy MEANING (không migration)

File `lingora-web/src/server/srs/session-service.ts`:

- `createSessionSchema` thêm `skills: z.array(z.enum(['MEANING','WRITING'])).optional()`. Mặc định giữ hành vi cũ.
- Khi `skills = ['MEANING']`: bỏ qua bước khởi tạo/lấy WRITING (bước 4–5 trong hàm).
- Thứ tự thẻ: `dueAt asc` (thẻ đến hạn lâu nhất trước), rồi `cardId asc` để ổn định.
- Kiểm `.strict()` vẫn giữ.

Test:

- `tests/feature/srs*.test.mjs` (unit): schema nhận `skills`, từ chối giá trị lạ.
- `test:integration:srs` (postgres): học viên có cả MEANING và WRITING đến hạn, gọi với `skills=['MEANING']`, chỉ nhận MEANING; thứ tự là `dueAt` tăng dần.

### B2. Thuật toán chèn thẻ (thuần, test được)

File mới: `lingora-web/src/app/learn/[contextId]/[lessonId]/in-lesson-review.ts`

```ts
export const IN_LESSON_REVIEW_LIMIT = 5;

/** Vị trí chèn: index của câu bài học mà thẻ ôn hiện NGAY SAU nó (0-based). */
export function planReviewSlots(attemptId: string, exerciseCount: number, cardCount: number): number[];
```

Quy tắc:

- `n = min(cardCount, IN_LESSON_REVIEW_LIMIT, exerciseCount - 1)`. Câu hỏi đầu tiên không bao giờ là thẻ ôn, và không có hai thẻ liền nhau. Vì vậy tối đa `exerciseCount - 1` thẻ, mỗi thẻ nằm sau một câu bài học khác nhau trong `0..exerciseCount-2`.
- Chọn `n` vị trí khác nhau trong `[0, exerciseCount-2]` bằng PRNG seed theo `attemptId`:
  - PRNG là mulberry32 trên hash FNV-1a của chuỗi.
  - Trả mảng đã sắp xếp tăng dần.
- Cùng `attemptId` thì luôn ra cùng kết quả, nên tải lại trang không đổi chỗ.
- Câu làm lại (câu sai đưa xuống cuối) **không** tính là vị trí chèn. Chỉ tính theo lượt đi đầu tiên của các câu gốc.

Test `tests/feature/in-lesson-review.test.mjs`:

- deterministic;
- không có vị trí 0 trước câu đầu;
- không trùng;
- `n` đúng với các biên `exerciseCount` = 1, 2, 3, 10 và `cardCount` = 0, 3, 7;
- 1000 `attemptId` ngẫu nhiên đều thoả mọi quy tắc.

### B3. Giao diện

**Đổi tên** `WarmUpStep.tsx` thành `InLessonReviewCard.tsx`, giữ phần lật thẻ, "Nhớ" và "Quên":

- Props: `{ sessionId, card, languageCode, onDone(result: 'REVIEWED'|'SKIPPED') }`.
- Một component chỉ xử lý **một thẻ**. Không tự gọi `/complete`.
- Có nhãn "Ôn lại từ cũ", để học viên phân biệt với câu của bài.
- Gắn `SpeakButton` sau khi lật (luồng A).
- Gọi `reveal` rồi `reviews` với `operationKey = crypto.randomUUID()`.
- Lỗi mạng hoặc 4xx/5xx thì `onDone('SKIPPED')`, bài vẫn chạy tiếp, không hiện lỗi chặn.

**`PracticeSection.tsx`:**

1. Bỏ `warmUpOffered`, `warmUpSession`, `handleStartPractice`. Nút "Bắt đầu" gọi thẳng `handleStartAttempt()`.
2. Sau khi có `attempt.id`, gọi ngầm `POST /api/srs/sessions { limit: IN_LESSON_REVIEW_LIMIT, contextId, excludeLessonId: lessonId, skills: ['MEANING'] }`.
   - Nhận `sessionId`, rồi lấy danh sách thẻ qua `GET /api/srs/sessions/[id]`.
   - Lưu `{ sessionId, cardIds }` vào `sessionStorage` với key `lingora:ilr:<attemptId>`.
3. `slots = planReviewSlots(attempt.id, originalExerciseCount, cards.length)`.
4. Sau khi học viên **nộp xong** câu gốc có index thuộc `slots` và bấm "Tiếp tục", hiện `InLessonReviewCard` cho thẻ kế tiếp, trước câu bài học tiếp theo.
5. Phiên SRS hết hạn (410/409 `SESSION_EXPIRED`) hoặc 404:
   - tạo phiên mới **một lần**, với `limit` bằng số thẻ còn lại;
   - nếu vẫn lỗi thì bỏ các thẻ còn lại.
6. Khi bài finalize: gọi `POST /api/srs/sessions/[id]/complete` kiểu fire-and-forget, rồi xoá key trong `sessionStorage`.
7. Thẻ ôn **không** tác động tới:
   - `attempt.progress`;
   - điểm, XP và `contributionUnits` của bài;
   - thanh tiến độ của bài. Thanh này chỉ đếm câu bài học.

**ID cho test:**

- `#inLessonReviewCard`
- `#inLessonReviewReveal`
- `#inLessonReviewRemembered`
- `#inLessonReviewForgotten`

Gỡ: `#warmUpStep`. Các test đang dùng `#warmUpStep` thì cập nhật kèm lý do trong PR.

### B4. XP và nhiệm vụ

- Thẻ ôn trong bài vẫn đi qua `submitSessionReview`, nên vẫn ghi `SRS_REVIEW` XP và đếm vào `reviewsCompletedToday` như cũ (`evaluateAndAwardSrsGamification`). Đây là XP của **SRS**, không phải của bài, nên vẫn đúng với §8.2.
- Nhiệm vụ "Ôn N từ" (`REVIEW_QUEST_ID`) đổi tiêu đề thành "Nhớ lại N từ cũ trong bài học". Sửa trong `server/gamification/metadata.ts`.

### B5. Gỡ các lối vào trang ôn

- `components/learner/helpers.ts`: bỏ `reviewHrefFor`, và mọi chỗ gọi nó (grep `reviewHrefFor`).
- `QuestPanel.tsx`: bỏ ô "Ôn ngay", chỉ giữ số "từ đã ôn" làm thống kê.
- Nút "Ôn từ vựng" trên thanh trên và "Ôn chương" trên `/home`: grep `'/review'` trong `src/`, gỡ hết.
- Nav đã không còn mục "Ôn tập" (`LearnerNav.tsx`), nên không cần sửa.

### B6. Gỡ `/review` (PR riêng, **sau** C)

- Điều kiện: B1–B5 đã merge và đã deploy. C đã chuyển xong `WritingSrsAttempt`.
- `lingora-web/src/app/review/page.tsx` chỉ còn `redirect('/home')`.
- Xoá `ReviewView.tsx`. Không còn import nào tới file này.
- Giữ nguyên API `api/srs/sessions/*`.
- Test: `GET /review` trả 307 tới `/home` (`tests/feature/lesson-pages.test.mjs` hoặc file route test tương tự).

### B7. Test và gate

- `test:integration:srs`
- `test:integration:practice`
- `test:e2e:learning`
- `test:e2e:gamification`
- e2e mới `tests/feature/in-lesson-review-e2e.test.mjs` (journey stack). Fixture: học viên có 7 thẻ MEANING đến hạn, bài có 8 câu.
  1. Thấy đúng 5 thẻ ôn, không ở trước câu 1, không liền nhau.
  2. Tải lại trang giữa bài: các thẻ còn lại vẫn ở đúng chỗ cũ.
  3. Chặn route `/api/srs/**` trả 500: bài vẫn làm hết và finalize bình thường. Điểm và XP của bài bằng đúng kịch bản không có thẻ ôn.
  4. Sau bài: 5 thẻ có `dueAt` mới, còn 2 thẻ chưa ôn.
  5. Bài tiếp theo: 2 thẻ còn lại xuất hiện.

### B8. Nghiệm thu

1. Không còn bước "Ôn nhanh" ở đầu bài.
2. Thẻ ôn chỉ là MEANING của đúng lộ trình đang học. Tối đa 5 thẻ. Không ở câu đầu, không liền nhau. Vị trí ổn định khi tải lại trang.
3. Lỗi SRS không làm hỏng bài.
4. Điểm, XP, tiến độ của bài không đổi so với khi không có thẻ.
5. `/review` chuyển về `/home` (chỉ sau B6). Không còn link nào tới `/review`.
6. axe 0 lỗi mới. Thẻ ôn có `lang` của ngôn ngữ học. Focus chuyển vào thẻ khi thẻ hiện ra.

---

## C. U4: chuyển Writing SRS sang `/write`

**Hiện trạng:**

- `/write` (`app/write/WriteHub.tsx`) đã có luyện viết tự do bằng `WritingPracticeModal`. Nav "Luyện viết" chỉ hiện cho ja/zh (`writingOnly`).
- Writing SRS (`review/WritingSrsAttempt.tsx`) vẫn nằm trong `ReviewView.tsx`.

### C1. Server

- Dùng lại `POST /api/srs/sessions` với `skills: ['WRITING']` (thêm ở B1). Logic WRITING giữ nguyên.
- Có cờ `isWritingSrsEnabled(learnerId)` và có thẻ WRITING đến hạn → trả phiên.
- Cờ tắt → trả `{ status: 'COMPLETED', currentItem: null }` như hiện tại.
- **Tuỳ chọn:** thêm `WRITING_SRS_LEARNER_IDS='*'` nghĩa là "mọi học viên", để rollout toàn bộ khi chủ dự án quyết định.
  - Code: `ids.trim() === '*' || ids.split(',').some(...)`.
  - Test: `*` bật cho mọi người; chuỗi rỗng không bật cho ai.

### C2. Giao diện

- Chuyển `app/review/WritingSrsAttempt.tsx` sang `app/write/WritingSrsAttempt.tsx` bằng `git mv`, chỉ sửa import.
- File mới `app/write/WritingDueSection.tsx`, đặt ở đầu `WriteHub`:
  - "Ký tự đến hạn ôn viết (N)", nút "Bắt đầu";
  - chạy lần lượt từng thẻ bằng `WritingSrsAttempt`;
  - xong thì gọi `/complete`.
- Cờ tắt hoặc không có thẻ đến hạn → **không render** section này. Không hiện chữ "chưa bật".
- Phần "Bảng ký tự đã học" giữ nguyên như WriteHub hiện tại.
- `ReviewView.tsx`: bỏ nhánh WRITING (dòng ~650–670), để B6 xoá file dễ dàng.

### C3. Test

- `tests/feature/write*.test.mjs` (component):
  - cờ tắt → không có `#writingDueSection`;
  - cờ bật và có thẻ → hiện đúng số thẻ.
- `test:integration:writing-srs` (hoặc file postgres hiện có của S6-10): `skills=['WRITING']` chỉ trả thẻ WRITING.
- e2e: học viên ja được bật cờ → vào `/write`, viết 1 ký tự, assert `writing-attempts` gọi thành công và `dueAt` của thẻ đổi.

### C4. Nghiệm thu

1. `/write` hiện "Ký tự đến hạn" chỉ khi cờ bật cho học viên đó.
2. Viết bằng chuột và cảm ứng (Pointer Events, `touchAction: 'none'`) chạy ở 375px và 1440px.
3. Lộ trình EN/FR không thấy mục "Luyện viết".
4. `/review` không còn phần viết.

---

## D. Giai đoạn 2: vượt cấp (skip-level) và huy hiệu `LEVEL_COMPLETED`

Quyết định đã chốt (Q-U3, Q-U4, Q-U5):

- Cách A: tự ghép đề từ bài đã publish;
- 15 câu, đạt từ 80%, tối đa 3 lượt/ngày/lộ trình;
- mỗi lần chỉ nhảy một Level;
- đạt thì +20 XP, không cộng hai lần;
- huy hiệu `LEVEL_COMPLETED` khi lên trình độ, bằng cách học xong hoặc bằng vượt cấp.

### D1. Migration: tách 2 file

Code cũ dùng `ON CONFLICT (learner_id, achievement_code)`. Postgres chỉ dùng partial index làm arbiter khi câu lệnh có `WHERE` khớp. Nếu thay index cũ bằng partial index ngay, **code cũ sẽ lỗi** `there is no unique or exclusion constraint matching the ON CONFLICT specification`.

Vì vậy tách migration thành 2 file:

- **D1a** tương thích code cũ, chạy trước.
- **D1b** chạy sau khi code mới đã deploy.

Cả hai file đều additive, `lock_timeout = '5s'`, không trigger.

**D1a** `lingora-admin/prisma/product/migrations/20261130010000_level_skip_attempts/migration.sql`:

```sql
BEGIN;
SET LOCAL lock_timeout = '5s';

CREATE TABLE app.level_skip_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  context_id uuid NOT NULL REFERENCES app.learning_contexts(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
  from_level_id uuid NOT NULL REFERENCES app.levels(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
  to_level_id uuid NOT NULL REFERENCES app.levels(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
  items jsonb NOT NULL,                          -- [{ exerciseId, lessonRevisionId }] cố định lúc bắt đầu
  responses jsonb NOT NULL DEFAULT '{}'::jsonb,  -- { [exerciseId]: input }
  score_percent integer,
  passed boolean,
  counts_toward_limit boolean NOT NULL DEFAULT true, -- false khi bị huỷ vì CONTEXT_CHANGED
  local_date date NOT NULL,                      -- ngày theo múi giờ học viên, cho giới hạn 3 lượt/ngày
  started_at timestamptz NOT NULL DEFAULT now(),
  finalized_at timestamptz,
  submission_key uuid,
  curriculum_generation_at_start bigint NOT NULL,
  context_row_version_at_start bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  row_version bigint NOT NULL DEFAULT 1,
  CONSTRAINT level_skip_attempts_score_check CHECK (score_percent IS NULL OR score_percent BETWEEN 0 AND 100),
  CONSTRAINT level_skip_attempts_final_check CHECK ((finalized_at IS NULL) = (passed IS NULL) AND (finalized_at IS NULL) = (score_percent IS NULL)),
  CONSTRAINT level_skip_attempts_levels_check CHECK (from_level_id <> to_level_id),
  CONSTRAINT level_skip_attempts_timestamps_check CHECK (isfinite(started_at) AND isfinite(created_at))
);
CREATE INDEX level_skip_attempts_context_started_idx ON app.level_skip_attempts (context_id, started_at DESC);
CREATE INDEX level_skip_attempts_context_date_idx ON app.level_skip_attempts (context_id, local_date);
-- Mỗi lộ trình chỉ có tối đa một lượt đang mở (chặn 2 request POST song song)
CREATE UNIQUE INDEX level_skip_attempts_one_open_key ON app.level_skip_attempts (context_id) WHERE finalized_at IS NULL;

REVOKE ALL ON TABLE app.level_skip_attempts FROM PUBLIC, anon, authenticated;
ALTER TABLE app.level_skip_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.level_skip_attempts FORCE ROW LEVEL SECURITY;
-- Giống xp_events/learner_achievements: không GRANT cho anon/authenticated; server dùng kết nối Prisma riêng.

-- Huy hiệu LEVEL_COMPLETED: nới CHECK + thêm unique theo source_id (chưa bỏ index cũ)
ALTER TABLE app.learner_achievements DROP CONSTRAINT learner_achievements_code_check;
ALTER TABLE app.learner_achievements ADD CONSTRAINT learner_achievements_code_check
  CHECK (achievement_code IN ('FIRST_LESSON','LESSONS_10','STREAK_7','STREAK_30','WORDS_100','PERFECT_PRACTICE','LEVEL_COMPLETED'));
CREATE UNIQUE INDEX learner_achievements_learner_code_source_key
  ON app.learner_achievements (learner_id, achievement_code, source_id);

-- XP cho vượt cấp
ALTER TABLE app.xp_events DROP CONSTRAINT xp_events_event_type_check;
ALTER TABLE app.xp_events ADD CONSTRAINT xp_events_event_type_check
  CHECK (event_type IN ('LESSON_COMPLETION','SRS_REVIEW','DAILY_QUEST','LEVEL_SKIP'));
COMMIT;
```

**D1b** `.../20261201010000_level_completed_per_level/migration.sql`. Chạy **sau** khi code D (dùng `ON CONFLICT DO NOTHING` không chỉ định arbiter) đã deploy:

```sql
BEGIN;
SET LOCAL lock_timeout = '5s';
DROP INDEX app.learner_achievements_learner_code_key;
CREATE UNIQUE INDEX learner_achievements_learner_code_key
  ON app.learner_achievements (learner_id, achievement_code) WHERE achievement_code <> 'LEVEL_COMPLETED';
COMMIT;
```

**Ghi chú:**

- Các bảng `learner_achievements` và `xp_events` đều nhỏ, nên `ADD CONSTRAINT CHECK` (quét bảng) và `CREATE UNIQUE INDEX` (không `CONCURRENTLY`, vì nằm trong transaction) chỉ khoá trong thời gian ngắn.
- Giữa D1a và D1b: huy hiệu `LEVEL_COMPLETED` đầu tiên của mỗi học viên vẫn cấp được. Từ Level thứ hai, index cũ trả "đã có", tức là không lỗi, chỉ chưa cấp. D1b mở khoá việc này. Không cần backfill, vì Level đã qua trước D1b không được cấp bù. Ghi rõ điều này trong PR.
- `xp_events` đã có unique `xp_events_learner_event_source_key`. XP vượt cấp dùng `source_id = attemptId`, `local_date` theo múi giờ học viên.
- Rollback code thì giữ nguyên bảng, vì code cũ bỏ qua bảng mới. **Không** rollback D1b khi đã có hơn 1 huy hiệu `LEVEL_COMPLETED` cho cùng học viên.

**Prisma schema:**

- Thêm `model LevelSkipAttempt` (`@@map("level_skip_attempts")`, `@@schema("app")`) cùng các relation ngược trên `LearningContext` và `Level`.
- `LearnerAchievement`: bỏ `@@unique([learnerId, achievementCode])`, vì partial unique Prisma không biểu diễn được. Ghi chú bằng comment, dùng `@@index`.
- Chạy `npm run db:product:validate`.

### D2. Server: `lingora-web/src/server/level-skip/`

| File | Nội dung |
|---|---|
| `dto.ts` | Kiểu DTO và lỗi `LevelSkipError(status, code, message)` |
| `assemble.ts` | `assembleLevelSkipItems(db, context, attemptId)`: thuần + truy vấn |
| `service.ts` | `getEligibility`, `startAttempt`, `getAttempt`, `saveResponses`, `finalizeAttempt` |

**Ghép đề** (`assemble.ts`):

- Nguồn: exercise chấm tự động (`MCQ`, `FILL_BLANK`, `REORDER`, `LISTENING`, `GRAMMAR`; không lấy WRITING) của:
  - revision đang active và PUBLISHED;
  - bài `isRequired = true`, `availability = 'AVAILABLE'`;
  - thuộc các Unit của `workingLevel` trong `context.courseId`.

  Dùng lại `loadRevisionCoreExercises` của `practice-service.ts`; export hàm này ra nếu cần.
- Chia đều theo Unit theo kiểu round-robin. PRNG seed theo `attemptId` (dùng chung helper với B2, đặt trong `lingora-web/src/lib/seeded-random.ts`).
- Lấy 15 câu. Có dưới 8 câu thì `canSkip = false`.
- Lưu `items` trong DB khi bắt đầu. Đề cố định, tải lại trang không đổi.

**Điều kiện được thi** (`getEligibility`):

- `context.status = 'ACTIVE'` và `context.learnerId = user`.
- Có Level kế tiếp: cùng `frameworkId`, `position` nhỏ nhất mà vẫn lớn hơn Level hiện tại, giống `advanceCompletedLevel`.
- Level kế tiếp có ít nhất 1 bài AVAILABLE + PUBLISHED trong course.
- Đề ghép được ít nhất 8 câu.
- Số lượt có `local_date = hôm nay (múi giờ học viên)` và `counts_toward_limit = true` nhỏ hơn 3, **hoặc** đang có lượt mở.

**API** (`lingora-web/src/app/api/learner/contexts/[contextId]/level-skip/`):

| Route | Method | Body | Trả về | Lỗi |
|---|---|---|---|---|
| `route.ts` | GET | — | `LevelSkipEligibilityDto` | 403 không sở hữu, 404 context |
| `route.ts` | POST | `{}` | `LevelSkipAttemptDto`. Có lượt đang mở thì trả lượt đó với 200, tạo mới thì 201 | 409 `NOT_ELIGIBLE` / `CONTEXT_PAUSED`; 429 `DAILY_LIMIT` |
| `[attemptId]/route.ts` | GET | — | `LevelSkipAttemptDto` (không có đáp án) | 404 không phải của mình |
| `[attemptId]/responses/route.ts` | POST | `{ exerciseId, input }` | `{ saved: true, answeredCount }` | 409 đã chốt; 400 `exerciseId` không thuộc đề |
| `[attemptId]/finalize/route.ts` | POST | `{ submissionKey: uuid }` | `LevelSkipResultDto` | 409 `CONTEXT_CHANGED` (PAUSE, `course.curriculumGeneration` hoặc `workingLevel` đổi); gửi lại cùng key thì trả lại kết quả cũ với 200 |

```ts
interface LevelSkipEligibilityDto {
  canSkip: boolean;
  reason: 'OK' | 'NO_NEXT_LEVEL' | 'NEXT_LEVEL_EMPTY' | 'NOT_ENOUGH_ITEMS' | 'DAILY_LIMIT' | 'CONTEXT_PAUSED';
  fromLevel: { id: string; code: string };
  toLevel: { id: string; code: string } | null;
  attemptsLeftToday: number;      // 0..3
  openAttemptId: string | null;
  passPercent: 80;
  itemCount: number;              // số câu sẽ có (<= 15)
}
interface LevelSkipAttemptDto {
  id: string; status: 'OPEN' | 'FINALIZED';
  fromLevel: {...}; toLevel: {...};
  items: Array<{ exerciseId: string; type: PublicExerciseType; prompt: Record<string, unknown> }>; // qua sanitizePublicPromptData, KHÔNG có gradingData
  responses: Record<string, unknown>;
  startedAt: string;
}
interface LevelSkipResultDto {
  attemptId: string; scorePercent: number; passed: boolean;
  levelUp: LevelUpDto | null;          // cùng kiểu với finalize bài học
  xpAwarded: number;                   // 20 hoặc 0
  achievement: AchievementDto | null;  // LEVEL_COMPLETED
  perItem: Array<{ exerciseId: string; correct: boolean }>; // KHÔNG trả đáp án đúng
}
```

**Finalize** (trong một transaction `Serializable`, retry tối đa 3 lần khi `P2034`):

1. Khoá lượt thi: `SELECT ... FOR UPDATE`.
   - `finalized_at` đã có và `submission_key` trùng → trả lại kết quả cũ.
   - `finalized_at` đã có nhưng key khác → 409 `ALREADY_FINALIZED`.
2. Đọc context:
   - `status != ACTIVE`, hoặc `course.curriculumGeneration != curriculum_generation_at_start`, hoặc `workingLevelId != from_level_id` → 409 `CONTEXT_CHANGED`.
   - Đánh dấu lượt `finalized_at = now`, `passed = false`, `score_percent = 0`, `counts_toward_limit = false`, rồi cho làm lại. Lượt này **không** tính vào giới hạn ngày.
3. Chấm bằng grader hiện có của `practice-service`. Grader nằm ở `server/lessons/grader.ts`, chấm từng câu. Câu chưa trả lời tính sai. `score = round(100 * đúng / tổng)`.
4. Đạt (`score >= 80`):
   - `updateMany` context `where { id, status:'ACTIVE', workingLevelId: from }`, set `workingLevelId = to`, tăng `rowVersion`. Khi `count = 0` thì xử lý như bước 2.
   - XP: `INSERT xp_events (event_type 'LEVEL_SKIP', source_id = attemptId, xp 20, local_date) ON CONFLICT (learner_id, event_type, source_id) DO NOTHING`.
   - Huy hiệu: `tryAwardLevelCompleted(tx, learnerId, fromLevelId)`. **Chốt: `source_id = from_level_id`**, nghĩa là "đã xong Level X".
5. Ghi `score_percent`, `passed`, `finalized_at`, `submission_key`.

**Sửa `server/gamification/service.ts`:**

- `ACHIEVEMENTS` thêm `LEVEL_COMPLETED: { title: 'Hoàn thành trình độ', description: 'Hoàn thành một trình độ' }`, kèm metadata trong `metadata.ts`.
- `tryAwardAchievement`: đổi `ON CONFLICT (learner_id, achievement_code) DO NOTHING` thành `ON CONFLICT DO NOTHING` (không chỉ định arbiter), để chạy được với cả index cũ lẫn partial index mới.
- Hàm mới `tryAwardLevelCompleted(tx, learnerId, levelId, at)` gọi `tryAwardAchievement(..., 'LEVEL_COMPLETED', levelId, at)`.
- `getRecentAchievement` và trang Hồ sơ: hiện "Hoàn thành N5" (tên Level lấy theo `source_id`).

**Sửa `server/context/level-progression.ts`:** khi `advanceCompletedLevel` trả `levelUp`, gọi `tryAwardLevelCompleted(tx, learnerId, from.id)` trong cùng transaction. `finalizePracticeAttempt` đưa huy hiệu này vào danh sách `achievements` của kết quả.

### D3. Giao diện

- Trang Tổng quan các phần `/learn/[contextId]/sections`: ở card Level kế tiếp, khi `eligibility.canSkip`, hiện nút "Kiểm tra để nhảy tới {toLevel.code}" (`#levelSkipButton`).
  - Khi `NEXT_LEVEL_EMPTY` hoặc `NO_NEXT_LEVEL`: không hiện nút.
  - Khi `DAILY_LIMIT`: nút `disabled` kèm dòng "Hết lượt hôm nay, thử lại ngày mai".
- Trang mới `app/learn/[contextId]/level-skip/page.tsx` và `LevelSkipView.tsx`:
  - Màn mở đầu: 15 câu, đạt 80%, còn N lượt hôm nay. Nút "Bắt đầu" (`#levelSkipStart`).
  - Từng câu dùng lại các renderer input của `PracticeSection`: tách phần render câu hỏi thành `ExerciseInput.tsx` dùng chung. Đây là refactor có kiểm soát; nếu đụng luồng A/B thì làm sau khi B merge.
  - Mỗi câu `POST responses` khi chọn hoặc gõ, debounce 400 ms. Tải lại trang thì khôi phục câu trả lời.
  - Không hiện đúng/sai từng câu trong lúc làm.
  - Nút "Nộp bài" mở dialog xác nhận (`useDialogFocus`). Finalize với `submissionKey` lưu trong `sessionStorage`, để bấm hai lần hoặc tải lại vẫn dùng cùng key.
  - Màn kết quả:
    - đạt: chúc mừng, +20 XP, huy hiệu, nút "Tới {toLevel}" về `/home`;
    - chưa đạt: điểm, số lượt còn lại, nút "Ôn lại {fromLevel}".
- Mọi chữ của câu hỏi có `lang={contentLang}`. Focus về tiêu đề khi chuyển câu.

### D4. Test

- **Unit** `tests/feature/level-skip.test.mjs`:
  - `assemble` chia đều theo Unit, có tính tất định;
  - dưới 8 câu thì `canSkip=false`;
  - DTO không chứa `gradingData`, `correct` hay `answer`, kiểm bằng cách duyệt toàn bộ khoá của JSON.
- **Integration postgres** `tests/feature/level-skip-postgres.test.mjs`, script mới `test:integration:level-skip` trong `package.json`:
  1. Đạt 80% thì `workingLevel` đổi, có 1 XP event 20, có 1 huy hiệu `LEVEL_COMPLETED` với `source_id = from`.
  2. Đạt 79% (12/15 = 80% đạt; 11/15 = 73% không đạt): Level không đổi.
  3. Lượt thứ 4 trong cùng ngày trả 429. Sang ngày mới theo múi giờ học viên (fixture `Asia/Ho_Chi_Minh`, giờ sát 00:00) thì được thi lại.
  4. POST tạo khi đang có lượt mở thì trả lại lượt đó. Unique partial index chặn khi hai request chạy đồng thời.
  5. Finalize 2 lần cùng key thì một kết quả. Khác key thì 409. Chạy song song 2 finalize (Promise.all) thì chỉ 1 lần level-up, 1 XP.
  6. Context bị PAUSE giữa chừng thì 409 `CONTEXT_CHANGED`, và lượt đó không tính vào giới hạn.
  7. Level kế tiếp không có bài publish thì `NEXT_LEVEL_EMPTY` và POST trả 409.
  8. Học viên B đọc hoặc nộp lượt của học viên A thì 404.
  9. Học xong bài bắt buộc cuối của N5 (luồng §2.2): có `LEVEL_COMPLETED` cho N5. Sau đó lên N4 rồi xong N4: có huy hiệu thứ hai, tức partial index hoạt động.
  10. Migration D1a/D1b chạy trên DB đã có dữ liệu gamification cũ không lỗi. Code cũ (`ON CONFLICT (learner_id, achievement_code)`) vẫn chạy giữa D1a và D1b.
- **e2e** `tests/feature/level-skip-e2e.test.mjs` (journey stack, 375px và 1440px):
  - vào sections, thấy nút, làm đề với đáp án đúng lấy từ fixture server-side, nộp, thấy kết quả đạt;
  - về `/home` thì chip trình độ đã đổi;
  - axe 0 lỗi.
- Gate thêm: `test:integration:gamification`, `test:integration:practice`, `test:e2e:gamification`.

### D5. Nghiệm thu

Lấy nguyên §5 "Giai đoạn 2" của plan 27/11, và thêm:

- Huy hiệu `LEVEL_COMPLETED` được cấp **một lần mỗi Level**, bằng cả hai đường: học xong hoặc vượt cấp.
- XP vượt cấp đúng 20 và không cộng hai lần.
- Không có lỗi `ON CONFLICT` trong log khi chạy giữa D1a và D1b.

**Thứ tự rollout production:**

1. Chạy D1a.
2. Merge và deploy code D.
3. Chạy D1b.
4. Nghiệm thu public.

Lệnh chạy giống runbook bước 3, mỗi file một lần `migrate deploy`. D1b nằm trong PR riêng, merge sau.

---

## E. Giai đoạn 3: hoàn thiện

Làm sau khi D đã ổn định trên production. Mỗi mục là một PR nhỏ.

### E1. Ngôn ngữ giao diện và múi giờ trong Hồ sơ (không migration)

- Cột `accounts.timezone` đã có. Thêm `PATCH /api/learner/profile` với trường `timezone`, validate bằng `isValidTimezone`.
- UI: `<select>` các múi giờ phổ biến kèm ô "Khác". Chọn xong thì streak và nhiệm vụ tính theo múi giờ mới, **kể từ ngày mai**: ghi rõ trên UI.
- Test: múi giờ không hợp lệ thì 400. Đổi múi giờ không làm mất streak của hôm nay (`home-timezone-semantics.test.mjs`).

### E2. Rương thưởng cuối chương (migration nhỏ)

- **Khi nào có rương:** hoàn thành bài bắt buộc cuối cùng của một Unit, và tất cả bài bắt buộc của Unit đó đã xong.
- **Dữ liệu:** `GemEvent` (migration `20261122010000_gem_events`).
  - Thêm `'UNIT_CHEST'` vào `gem_events_event_type_check`, cùng kiểu như D1a.
  - `source_id = unitId`. Unique `gem_events_learner_event_source_key (learner_id, event_type, source_id)` đã có, nên không cần thêm index.
- **Thưởng:** +10 kim cương. Hằng số `GEM_REWARDS.UNIT_CHEST` trong `gamification/service.ts`.
- **Server:**
  - Trong `finalizePracticeAttempt`, sau khi ghi completion, kiểm Unit đã xong chưa.
  - Nếu xong, trả `chest: { unitId, gems: 10, claimed: false }`.
  - `POST /api/learner/chests/[unitId]/open` cộng gem, idempotent. Mở lần hai thì trả `claimed: true` và 0 gem.
- **UI:**
  - Trên `/home`, nút rương nằm sau nút cuối của mỗi chương. Trạng thái: khoá / sẵn sàng / đã mở.
  - Bấm vào thì có hiệu ứng mở bằng CSS. Có `prefers-reduced-motion` thì không có animation.
- **Test:** postgres (mở 2 lần, mở song song, Unit chưa xong thì 409) và e2e.

### E3. Ảnh đại diện (migration + Supabase Storage)

- Migration: `accounts.avatar_path text NULL`.
- Storage bucket `avatars`, private:
  - policy chỉ chủ tài khoản ghi được vào `avatars/<uid>/*`;
  - đọc qua signed URL 1 giờ.
- `POST /api/learner/profile/avatar`:
  - multipart, tối đa 2 MB;
  - chỉ nhận `image/png`, `image/jpeg`, `image/webp`. Kiểm magic bytes, không tin `Content-Type`;
  - dùng `sharp` resize về 256×256 webp. Nếu đã có `sharp` trong deps thì dùng; nếu chưa thì cắt ảnh ở client bằng canvas, server chỉ kiểm kích thước.
- `DELETE` thì xoá ảnh, quay về chữ cái đầu.
- Test: file 3 MB thì 413. File `.png` giả, thực ra là text, thì 415. Người khác không đọc được path.
- **Việc của chủ dự án:** tạo bucket trên Supabase production. Ghi lệnh SQL policy vào runbook khi làm.

### E4. Hiệu ứng mở khoá bài/chương

- CSS-only: lớp `.is-just-unlocked`, chạy 1 lần.
- Nhận biết bằng `sessionStorage` (lưu danh sách nút đã thấy mở). Không cần server.
- Có `prefers-reduced-motion` thì tắt.

### E5. Nghiệm thu E

- Mỗi mục có ảnh 375px và 1440px. axe 0 lỗi.
- Tổng gem trên Hồ sơ khớp với tổng `gem_events` trong DB.

---

## F. Assessment learner runtime (đề do Admin soạn)

Schema đã có đầy đủ:

- `AssessmentBlueprint` (`purpose`, `targetLevelId`, `nextLevelId`, `config`);
- `AssessmentVersion` (`status`, `isActive`, `publishedAt`);
- `AssessmentVersionItem` (`itemRevisionId`, `position`, `weight`);
- `AssessmentAttempt` (`submissionKey`, `submissionHash`, `curriculumGenerationAtStart`, `contextRowVersionAtStart`);
- `AssessmentResponse`, `AssessmentResult` (`recommendedLevel`, `LearningContext.startResultId`).

Phía Admin đã soạn, duyệt và publish được. **Còn thiếu phía học viên.**

### F1. Phạm vi

| Mục đích (`purpose`) | Khi nào học viên làm | Kết quả |
|---|---|---|
| `PLACEMENT` | Onboarding, khi chọn "Kiểm tra trình độ" thay cho "Bắt đầu từ đầu" | `AssessmentResult.recommendedLevelId`. Context tạo với `workingLevelId` đó, và `startResultId` trỏ tới kết quả |
| `LEVEL_UP` | Thay đề tự ghép của D khi Level đó có version active | Giống D: đạt thì lên Level `nextLevelId` |

Kiểm giá trị thật của cột `purpose` trong code Admin (`lingora-admin/src/server/assessment*`) trước khi code. Nếu tên khác thì dùng đúng tên trong code.

### F2. Server: `lingora-web/src/server/assessment/`

- `resolveActiveVersion(db, { courseId, purpose, levelId })`:
  - `status = 'PUBLISHED'`, `isActive = true`, `endedAt IS NULL`;
  - có nhiều hơn 1 kết quả là lỗi dữ liệu, trả 503.
- `startAssessmentAttempt`:
  - tạo `AssessmentAttempt` với `contextRowVersionAtStart`, `curriculumGenerationAtStart`;
  - mỗi context chỉ một lượt mở cho mỗi version. Kiểm bằng truy vấn trong transaction Serializable. Nếu cần thì thêm partial unique như D1 (khi đó là migration additive).
- `getAssessmentAttempt`: trả các item theo `position`, prompt đã sanitize từ `ItemRevision`. **Không trả `gradingData`.**
- `saveAssessmentResponse`: upsert `AssessmentResponse (attemptId, assessmentVersionItemId)`.
- `finalizeAssessmentAttempt({ submissionKey })`:
  - Tính `submissionHash = sha256(responses sắp xếp theo item)`.
  - Gửi lại cùng key và cùng hash thì trả kết quả cũ. Cùng key mà khác hash thì 409.
  - Chấm theo `weight`.
  - Map điểm sang Level theo `blueprint.config` (ví dụ `{ bands: [{ minPercent, levelId }] }`). Đọc đúng định dạng mà Admin lưu.
  - `PLACEMENT`: ghi `AssessmentResult`, đặt `workingLevelId` cho context mới, hoặc cho context đang ở bước onboarding.
  - `LEVEL_UP`: dùng chung logic cập nhật Level, XP và huy hiệu của D (tách `applyLevelUp(tx, context, from, to, sourceId)` dùng chung).
- **API:** `lingora-web/src/app/api/learner/assessments/`

  ```
  POST   /attempts                      { contextId, purpose }
  GET    /attempts/[id]
  POST   /attempts/[id]/responses       { itemId, input }
  POST   /attempts/[id]/finalize        { submissionKey }
  ```

  Mã lỗi giống D: 403/404 cho quyền sở hữu, 409 khi context đổi hoặc đã chốt, 503 khi không có hoặc có nhiều version.

### F3. Tích hợp

- **Onboarding:** `entryChoiceSchema` thêm `startSource: 'PLACEMENT'`.
  - Chỉ hiện lựa chọn này khi `resolveActiveVersion(PLACEMENT)` có đề.
  - Làm xong thì `onboarding-complete` dùng `startResultId`.
- **Vượt cấp (D):** `getEligibility` ưu tiên version `LEVEL_UP` active. Không có thì dùng đề tự ghép.
  - Thêm cột `source` vào DTO: `'AUTO' | 'AUTHORED'`.
  - UI dùng chung `LevelSkipView`, tách thành `AssessmentRunner` nhận adapter.

### F4. Test

- Postgres:
  - đề PUBLISHED + active thì dùng được;
  - đề `IN_REVIEW` thì 503 hoặc dùng đề tự ghép;
  - finalize idempotent theo key + hash;
  - map band tới Level đúng các mốc biên;
  - placement tạo context đúng Level.
- Không lộ đáp án (cùng test duyệt khoá JSON như D4).
- e2e onboarding có placement: chạy `test:e2e:onboarding` với fixture có đề.

### F5. Nghiệm thu

1. Admin publish một đề placement EN: học viên mới chọn "Kiểm tra trình độ", làm xong được xếp đúng Level theo band.
2. Không có đề: onboarding không hiện lựa chọn này. Không lỗi.
3. Level có đề LEVEL_UP: vượt cấp dùng đề đó thay cho đề tự ghép.

---

## G. Ước lượng và chia agent

| Luồng | PR | Ước lượng | Có thể giao song song |
|---|---|---|---|
| A | 1 | 0,5 ngày | Có (cùng lúc với D) |
| B | 2 (B1–B5, B6) | 1,5 ngày | Sau A |
| C | 1 | 0,5 ngày | Sau B1–B5 |
| D | 3 (D1a + server + UI, D1b) | 2,5 ngày | Có (cùng lúc với A/B/C) |
| E | 4 | 2 ngày | Sau D trên production |
| F | 2 | 2 ngày | Sau D |

Mỗi PR:

- mô tả có link tới mục tương ứng trong file này;
- ghi các lệnh gate đã chạy và kết quả;
- PR có migration thì thêm dòng "Chạy production trước khi merge: có/không" và lệnh chạy tương ứng trong `docs/acceptance/2026-11-29-owner-runbook.md`.
