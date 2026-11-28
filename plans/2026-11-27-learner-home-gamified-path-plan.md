# Lingora — Plan trang chủ học viên dạng lộ trình game hoá và trang cá nhân

- Ngày: 27/11/2026. Trạng thái: **ĐÃ CHỐT** (chủ dự án chấp nhận toàn bộ mặc định Q-U1..Q-U10 ngày 27/11/2026). Chưa sửa code. Prompt giao agent ở §7.
- Code đối chiếu: `origin/main` @ `5e83429`.
- Yêu cầu của chủ dự án (27/11):
  - Trang chủ hiện tại hơi chán.
  - Cần một **trang cá nhân riêng**.
  - **Trang chủ sau khi đăng nhập** phải là lộ trình dạng game: các nút bài học xếp thành đường đi, chia theo phần.
  - Có thể **nhảy vượt** sang phần sau.
  - **Đổi ngôn ngữ ngay trên thanh trên cùng.**
  - Tham khảo cách bố trí của các app học ngôn ngữ phổ biến, nhưng **không bắt chước hoàn toàn**.
- Cách hiểu yêu cầu (cần chủ dự án xác nhận ở Q-U1):
  - **Trang chủ** chỉ hiện lộ trình học, kèm vài chỉ số nhỏ.
  - **Trang cá nhân** hiện thông tin cá nhân và thống kê, không hiện gì nhiều hơn.

> **Nguyên tắc thiết kế riêng.** Lingora dùng màu, biểu tượng và chữ của chính mình (tông indigo/tím đang có). Không dùng linh vật, hình minh hoạ, âm thanh, tên gọi ("Duolingo Score", "Section/Unit" in hoa trên banner tím) hay bộ cục y hệt app khác. Chỉ dùng **ý tưởng chung** của thể loại: các nút bài học theo đường uốn lượn, chia phần theo trình độ, kiểm tra để vượt cấp.

---

## 0. Hiện trạng trong code

| Chủ đề | Hiện trạng | File |
|---|---|---|
| Trang chủ | Một file `HomeView.tsx` dài 1.475 dòng gồm lời chào, 3 ô chỉ số (chuỗi ngày, XP, kim cương), thẻ "Tiếp tục học", mục tiêu và lịch 28 ngày, nhiệm vụ hôm nay, lộ trình dạng danh sách, rồi danh sách lộ trình ngôn ngữ ở cuối | `lingora-web/src/app/home/HomeView.tsx`, `home/page.tsx` |
| Dữ liệu trang chủ | `HomeDto`: `learner`, `contexts[]`, `selectedContextId`, `plan`, `continueLearning`, `path: PathNodeDto[]` (danh sách phẳng, mỗi nút có `unitTitle` và `unitPosition`), `reviewDue`, `streak`, `totalXp`, `totalGems`, `quests`, `recentAchievement` | `server/context/home-dto.ts`, `home-loader.ts`, `path-service.ts` |
| Cấu trúc khoá học | `Course → Framework → Level` (A1…, N5…, có `position`) `→ Unit` (thuộc một Level) `→ Lesson` (`isRequired`, `availability`) | `lingora-admin/prisma/product/schema.prisma` |
| Mở khoá bài | `loadLessonHierarchy`: Level **cao hơn** `workingLevel` thì khoá hết. Level **thấp hơn** thì mở hết. Trong Level hiện tại, bài bắt buộc mở lần lượt, bài tuỳ chọn luôn mở | `server/lessons/service.ts:48` |
| **Lên trình độ** | **Không có.** `workingLevelId` chỉ được đặt lúc onboarding (`DEFAULT` hoặc `SELF_REPORT`). Học xong hết Level hiện tại thì Level sau **vẫn khoá mãi** | `server/context/service.ts`, `onboarding-service.ts` |
| Kiểm tra vượt cấp | Bảng `AssessmentBlueprint`, `AssessmentVersion`, `AssessmentAttempt`, `AssessmentResult` đã có, nhưng **chỉ trang Admin dùng**. Phía học viên chưa có luồng làm bài kiểm tra | `lingora-admin/src/server/assessments/*` |
| Nhiều ngôn ngữ | Mỗi học viên có nhiều `LearningContext`, mỗi ngôn ngữ một cái, tối đa 2 cái đang ACTIVE. Trang chủ nhận `?contextId=` để đổi lộ trình | `api/learner/home/route.ts` |
| Hồ sơ | `Account` có `displayName`, `uiLocale`, `nativeLanguageId`, `timezone`, `avatarMediaId`, `activatedAt`. **Chưa có trang hồ sơ** | schema |
| Game hoá | Có XP (`XpEvent`), kim cương (`GemEvent`), chuỗi ngày, nhiệm vụ, thành tích (`LearnerAchievement`). Không có tim hay năng lượng | `server/gamification/*` |
| Test đang bám vào trang chủ | Các id `#streakBadge`, `#totalXpBadge`, `#totalGemsBadge`, `#continueLearningBanner`, `#learningPathSection`, `#emptyContextState`, `#contextAlert`, `pathLink-<id>` được dùng trong `home-path*.test.mjs`, `isolated-components.test.mjs`, `learning-mvp-e2e`, `onboarding-e2e`, `home-timezone-semantics` | `lingora-web/tests/feature/*` |

---

## 1. Màn hình mới

### 1.1. Khung chung (mọi trang học viên khi đã đăng nhập)

**Desktop (≥ 1024px):** ba cột.

```
┌───────────┬──────────────────────────────┬──────────────────┐
│ Lingora   │  [JA · N5 ▾]   🔥 3   ⚡ 120   💎 15  (thanh trên) │
│           ├──────────────────────────────┼──────────────────┤
│ 🏠 Học     │                              │  Nhiệm vụ hôm nay │
│ 🔁 Ôn tập  │       LỘ TRÌNH (cột giữa)     │  Ôn tập: 12 thẻ   │
│ 🎯 Nhiệm vụ│                              │  Mục tiêu tuần    │
│ 👤 Hồ sơ   │                              │                  │
└───────────┴──────────────────────────────┴──────────────────┘
```

**Mobile (< 768px):** một cột. Thanh trên dính ở đầu trang, **thanh tab ở đáy** gồm 4 mục: Học · Ôn tập · Nhiệm vụ · Hồ sơ.

- Component mới:
  - `LearnerShell`: khung chung, chứa thanh trên, sidebar hoặc tab đáy, và vùng nội dung.
  - `LearnerTopBar`: thanh trên cùng.
  - `LearnerNav`: dùng chung danh sách mục điều hướng cho sidebar và tab đáy.
- Nút "Đăng xuất" chuyển vào trang Hồ sơ.
- Không có tim hay năng lượng. Lingora không phạt học viên khi trả lời sai, và plan này giữ nguyên điều đó.

### 1.2. Thanh trên và nút đổi ngôn ngữ

- **Chip ngôn ngữ** `[JA · N5 ▾]`: mã ngôn ngữ, cạnh đó là mã trình độ hiện tại, lấy theo khung năng lực đã chốt ở G13 của spec chính.
  - Bấm vào thì mở một bảng thả xuống (desktop) hoặc bottom sheet (mobile) gồm:
    - Danh sách lộ trình của học viên. Mỗi dòng có tên ngôn ngữ, trình độ và thanh tiến độ của Level hiện tại. Lộ trình đang tạm dừng có nhãn "Tạm dừng" và nút "Tiếp tục".
    - Nút **"+ Thêm ngôn ngữ"**, dẫn tới `/onboarding`. Nếu đã đủ 2 lộ trình đang hoạt động thì nút bị tắt và có tooltip giải thích.
  - Chọn một lộ trình thì chuyển tới `/home?contextId=…`. API này đã có sẵn.
  - Lưu lựa chọn để lần sau vào thẳng lộ trình đó (xem Q-U6).
- **Chỉ số:** 🔥 chuỗi ngày, ⚡ XP, 💎 kim cương, bấm vào thì mở trang Hồ sơ. Giữ nguyên các id `#streakBadge`, `#totalXpBadge`, `#totalGemsBadge` để test cũ vẫn chạy.
- Ngôn ngữ hiển thị bằng **badge mã ngôn ngữ** (JA, EN, ZH, FR) có màu riêng, không dùng cờ quốc gia, vì một ngôn ngữ không gắn với riêng một nước (xem Q-U7).

### 1.3. Trang chủ `/home`: lộ trình game hoá

```
┌──────────────────────────────────────────┐
│ N5 · Chương 2                       [≡]  │  ← banner dính đầu, đổi theo chương đang cuộn tới
│ Giới thiệu bản thân                      │     [≡] mở danh sách bài của chương
└──────────────────────────────────────────┘
              (★)            ← COMPLETED: nút đầy màu, có điểm %
                  (★)
                      (▶)    ← CURRENT: có vòng tiến độ, bong bóng "Bắt đầu", nhịp sáng nhẹ
                  (🔒)       ← LOCKED
              (🔒)
          (◇)                ← cuối chương: nút "Ôn chương", dẫn tới /review
──────── Chương 3 · Gia đình ────────
              (🔒) …
══════════════════════════════════════════
  N4 · Phần tiếp theo            [Nhảy tới N4 →]   ← nút vượt cấp (§1.5)
```

- Các nút xếp **uốn lượn**. Độ lệch ngang lấy theo công thức sóng của `index` trong chương, nên luôn cố định, không ngẫu nhiên.
- Trạng thái nút giữ nguyên enum đang có: `COMPLETED`, `CURRENT`, `AVAILABLE`, `LOCKED`, `COMING_SOON`. Bài tuỳ chọn hiện nút nhỏ hơn, viền nét đứt, có nhãn "Tuỳ chọn".
- **Bấm vào nút** thì mở popover (mobile mở bottom sheet) gồm:
  - Tên bài, đúng như Admin đặt (Q2 đã chốt).
  - Điểm lần gần nhất, nếu có.
  - Nút **"Bắt đầu · +10 XP"** (bài đã học thì là "Học lại"), dẫn tới `node.href`.
  - Bài đang khoá thì ghi "Hoàn thành bài trước để mở khoá".
- **Banner chương** dính ở đầu và đổi theo chương đang cuộn tới (dùng `IntersectionObserver`). Nút `[≡]` mở danh sách bài của chương dạng chữ, giống lộ trình dạng danh sách hiện nay, để ai dùng trình đọc màn hình vẫn học được.
- **Nút cuối chương** "Ôn chương" dẫn tới `/review?contextId=…`. Chỉ hiện khi đã học xong ít nhất một bài trong chương. Giai đoạn 1 chưa có rương thưởng (xem §4, giai đoạn 3).
- **Ngăn cách giữa các phần (Level):** hiện tên trình độ kế tiếp và nút **"Nhảy tới N4"** (§1.5).
- Mở trang thì tự cuộn tới nút CURRENT.
- Các trạng thái đặc biệt `PAUSED`, `COURSE_INACTIVE`, `NO_WORKING_LEVEL`, `EMPTY_CURRICULUM` giữ nguyên nội dung thông báo hiện nay, chỉ đổi cách trình bày.
  - Riêng `NO_WORKING_LEVEL` giữ thẻ "Chọn trình độ để bắt đầu", vì ảnh chụp màn hình cho thấy đang có tài khoản ở trạng thái này.
- **Những gì bỏ khỏi trang chủ:**
  - Lời chào lớn.
  - Lịch 28 ngày: chuyển sang Hồ sơ.
  - Danh sách lộ trình: chuyển vào chip ngôn ngữ.
  - Nhiệm vụ: chuyển sang cột phải ở desktop và tab Nhiệm vụ ở mobile.
- **Những gì giữ lại:**
  - `#continueLearningBanner` thu gọn thành một nút nổi "Tiếp tục: <tên bài>" ở mobile.
  - `#learningPathSection` đổi thành vùng chứa lộ trình mới.
  - Link `pathLink-<id>` vẫn còn trong popover và trong danh sách dạng chữ.

### 1.4. Trang Tổng quan các phần `/learn/[contextId]/sections`

Mở từ chip trình độ hoặc nút "Xem tất cả phần". Mỗi phần (Level) là một thẻ:

| Trạng thái phần | Hiện gì |
|---|---|
| Đã xong | Tên trình độ, thanh tiến độ đầy, "Đã hoàn thành" |
| Đang học | Thanh tiến độ (số bài bắt buộc đã xong / tổng), nút "Tiếp tục" |
| Phần ngay sau phần đang học | Có khoá, nút **"Nhảy tới đây"** dẫn tới màn vượt cấp (§1.5) |
| Xa hơn | Có khoá, ghi "Hoàn thành <phần trước> để mở" |
| Chưa có bài publish | "Sắp ra mắt" |

### 1.5. Vượt cấp: kiểm tra để nhảy tới phần sau

- **Màn giới thiệu** `/learn/[contextId]/level-skip/[levelId]`:
  - Tiêu đề: "Nhảy tới N4?"
  - Giải thích: "Làm bài kiểm tra ngắn khoảng 15 câu. Đạt từ 80% trở lên thì mở khoá N4. Các bài của N5 vẫn mở để bạn học lại bất cứ lúc nào."
  - Hai nút: "Làm bài kiểm tra" và "Để sau".
- **Làm bài:** dùng lại giao diện câu hỏi của `PracticeSection` (chọn đáp án, sắp xếp, điền từ, nghe), nhưng **không hiện đúng/sai sau từng câu**. Có thanh tiến độ và nút thoát.
- **Kết quả:**
  - Đạt: hiện hiệu ứng vui, chuyển trình độ sang N4, quay lại trang chủ và cuộn tới N4. Có thể tặng XP (xem Q-U4).
  - Chưa đạt: hiện "Bạn đạt X%. Cần 80%", gợi ý ôn tiếp, và cho biết khi nào làm lại được.
- Chỉ nhảy **một phần mỗi lần**, sang phần ngay sau phần đang học. Muốn đi xa hơn thì làm liên tiếp nhiều lần (Q-U4).
- Phần bị bỏ qua vẫn mở. `loadLessonHierarchy` vốn đã mở hết các Level thấp hơn `workingLevel`, nên không phải sửa gì thêm.

### 1.6. Trang Hồ sơ `/profile`

Hiện thông tin cá nhân, không thêm gì nhiều:

- Avatar: chữ cái đầu của tên trên nền màu. Phần tải ảnh avatar để sau, dù `avatarMediaId` đã có sẵn.
- Tên hiển thị, có nút sửa (Q-U8). Ngày tham gia, lấy từ `activatedAt`.
- **Ngôn ngữ đang học:** badge mã ngôn ngữ kèm trình độ cho từng lộ trình.
- **Tổng quan:** chuỗi ngày hiện tại và dài nhất, tổng XP, kim cương, số bài đã hoàn thành, số từ đang ôn (số `SrsCard`).
- **Thành tích:** lưới các huy hiệu đã đạt (`LearnerAchievement`) và các huy hiệu chưa đạt (hiện mờ).
- Lịch học 28 ngày, chuyển từ trang chủ sang.
- Cài đặt: múi giờ và ngôn ngữ giao diện (chỉ xem ở giai đoạn 1), và nút **Đăng xuất**.
- Không có bạn bè, theo dõi hay bảng xếp hạng. Các tính năng xã hội không nằm trong phạm vi MVP.

### 1.7. Tab Nhiệm vụ `/quests` (mobile), cột phải (desktop)

Gồm nhiệm vụ hôm nay (`quests`), số thẻ cần ôn (`reviewDue`) kèm nút "Ôn ngay", và mục tiêu ngày (`plan`). Desktop dùng chung component `QuestPanel` này cho cột phải.

---

## 2. Thay đổi phía server

### 2.1. Chia lộ trình theo phần (không cần migration)

Mở rộng `PathResult` và `HomeDto`. **Giữ trường `path` phẳng** để các test và màn hình cũ vẫn chạy trong lúc chuyển đổi.

```ts
export interface PathSectionDto {
  levelId: string;
  levelCode: string;            // "N5", "A1"
  levelLabel: string;           // nhãn đã dịch
  position: number;
  state: 'COMPLETED' | 'CURRENT' | 'NEXT' | 'LOCKED' | 'COMING_SOON';
  progress: { requiredDone: number; requiredTotal: number };
  canSkipTo: boolean;           // true khi state === 'NEXT', có bài đã publish và đủ câu cho bài kiểm tra
  units: Array<{
    unitId: string;
    position: number;
    title: string;
    progress: { done: number; total: number };
    nodes: PathNodeDto[];       // dùng lại type đang có
  }>;
}
// HomeDto thêm: sections: PathSectionDto[]; currentLevel: { code: string; label: string } | null
```

- `loadLessonHierarchy` đã sắp theo `level.position → unit.position → lesson.position`. Chỉ cần nhóm lại kết quả và thêm `level` vào phần `unitSelect`.
- `LearningContextSummaryDto` thêm `levelCode` và `requiredProgress` để chip ngôn ngữ hiện được tiến độ.

### 2.2. Tự lên trình độ khi học xong (sửa lỗi đang có, không cần migration)

- Khi chốt lượt học (`finalize`) và tạo `LessonCompletion`, kiểm tra **trong cùng transaction**:
  - Mọi bài bắt buộc **đã publish** của `workingLevel` đều đã hoàn thành.
  - Có Level kế tiếp với ít nhất một bài đã publish.
  - Nếu cả hai đúng thì cập nhật `workingLevelId` sang Level kế tiếp và tăng `row_version`.
- Thao tác này **idempotent**: chạy lại cũng không nhảy thêm cấp. Bảo vệ bằng `rowVersion`, hoặc `UPDATE … WHERE working_level_id = <cũ>`.
- Trả về cờ `levelUp: { from, to }` trong kết quả finalize để màn kết thúc bài hiện thông báo "Mở khoá N4!".
- Thêm `XpEvent`/`LearnerAchievement` loại `LEVEL_COMPLETED` nếu chủ dự án muốn (Q-U5). Khoá unique `(learnerId, eventType, sourceId = levelId)` đảm bảo không cộng hai lần.
- Bài do Admin publish thêm vào Level cũ sau đó **không kéo học viên quay lại** Level đó. Những bài này vẫn hiện và vẫn mở vì thuộc Level thấp hơn.

### 2.3. Kiểm tra vượt cấp

Có hai cách. **Đề xuất cách A cho MVP** (Q-U3).

| | A. Tự ghép đề từ bài đã publish (đề xuất) | B. Dùng `AssessmentBlueprint` do Admin soạn |
|---|---|---|
| Nguồn câu hỏi | Bài tập chấm tự động (không gồm WRITING) trong các bài **bắt buộc đã publish** của Level đang học | Admin hoặc Teacher soạn đề riêng cho mỗi Level, sau đó duyệt và publish |
| Công soạn đề | Không cần | Mỗi Level cần một đề, mà hiện chưa có đề nào |
| Code | Service ghép đề, dùng lại `grader.ts` | Phải làm phần chạy đề phía học viên (assembly, attempt, result) cho một hệ thống đang khá phức tạp |
| Migration | **Có**, thêm 1 bảng `level_skip_attempts` (additive) | Không, vì bảng đã có |
| Rủi ro | Câu hỏi có thể trùng với bài học viên đã làm, nhưng không sao vì đó là các Level phía dưới | Phải chờ có nội dung đề, nên có thể trễ |

**Cách A, chi tiết:**

- **Bảng mới** `app.level_skip_attempts`, migration chỉ thêm, không dùng trigger:
  - `id`, `context_id`, `from_level_id`, `to_level_id`.
  - `item_revision_ids` (`jsonb`, cố định đề lúc bắt đầu), `responses` (`jsonb`).
  - `score_percent`, `passed`.
  - `started_at`, `finalized_at`, `submission_key` (idempotent).
  - `curriculum_generation_at_start`.
  - Index `(context_id, started_at desc)`.
- **Ghép đề:** lấy 15 câu chấm tự động, chia đều theo các Unit của Level đang học.
  - Seed ngẫu nhiên theo `attemptId`, để tải lại trang vẫn ra đúng đề cũ.
  - Không đủ 8 câu thì `canSkipTo = false`.
- **API** (đặt dưới `api/learner/contexts/[contextId]/level-skip/`):
  - `POST` tạo lượt làm bài. Chỉ được nhảy tới Level `position = working + 1`. Bị giới hạn thì trả 409 hoặc 429.
  - `GET [attemptId]`: trả đề **không kèm đáp án**.
  - `POST [attemptId]/responses`: lưu câu trả lời, ghi đè được trước khi chốt.
  - `POST [attemptId]/finalize`: chấm ở server. Nếu đạt thì cập nhật `workingLevelId` theo cách idempotent như §2.2. Gửi lại thì trả đúng kết quả cũ.
- **Giới hạn:** tối đa 3 lượt mỗi ngày cho mỗi lộ trình, tính theo múi giờ của học viên. Có lượt đang mở thì tiếp tục lượt đó, không tạo lượt mới.
- **Bất biến:**
  - Không đọc đáp án ở client.
  - Kiểm `learnerId` sở hữu context.
  - Nếu context bị PAUSE hoặc `curriculumGeneration` đổi giữa chừng thì finalize trả 409 và cho làm lại.

### 2.4. Hồ sơ

- `GET /api/learner/profile`, hoặc tải ở server component `profile/page.tsx` qua `loadLearnerProfile`. Trả về:
  - `displayName`, `activatedAt`, `uiLocale`, `timezone`.
  - Tóm tắt các lộ trình.
  - `totals { xp, gems, lessonsCompleted, srsCards }`.
  - `streak { current, longest }`.
  - `achievements[]`.
  - `calendar28`: dùng lại phần đang chạy cho lịch 28 ngày ở trang chủ.
- `PATCH /api/learner/profile` **chỉ đổi `displayName`**: Zod kiểm tra 1–40 ký tự, đã trim, không có ký tự điều khiển. Dùng `rowVersion` vì bảng `Account` đã có cột này (Q-U8).

---

## 3. Bản đồ file

| Nhóm | File | Ghi chú |
|---|---|---|
| Khung | `components/learner/LearnerShell.tsx`, `LearnerTopBar.tsx`, `LearnerNav.tsx`, `LanguageSwitcher.tsx` | Mỗi `page.tsx` (`home`, `review`, `learn/[contextId]`, `profile`, `quests`) tự bọc `LearnerShell`. Không di chuyển thư mục, không dùng route group (xem §4 và Q-U10). Trang làm bài `learn/[contextId]/[lessonId]` **không** bọc khung, để giữ màn học toàn màn hình |
| Trang chủ | `app/home/HomeView.tsx` (viết lại, tách nhỏ), `components/learner/path/PathMap.tsx`, `PathNode.tsx`, `UnitBanner.tsx`, `SectionDivider.tsx`, `NodePopover.tsx` | CSS để trong `*.module.css` mới, **không thêm vào `globals.css`**, để tránh xung đột với C4 bước 2 |
| Các phần và vượt cấp | `app/learn/[contextId]/sections/page.tsx`, `app/learn/[contextId]/level-skip/[levelId]/page.tsx`, `LevelSkipView.tsx` | Dùng lại component câu hỏi trong `PracticeSection` (có thể cần tách ra một component dùng chung) |
| Hồ sơ và nhiệm vụ | `app/profile/page.tsx`, `ProfileView.tsx`, `app/quests/page.tsx`, `components/learner/QuestPanel.tsx` | |
| Server | `server/context/home-dto.ts`, `path-service.ts`, `home-loader.ts`, `dto.ts` (context summary), `server/lessons/practice-service.ts` (finalize, chỗ `INSERT INTO app.lesson_completions` ở khoảng dòng 916, gọi hàm lên trình độ), `server/context/level-progression.ts` (mới), `server/level-skip/*` (mới), `server/profile/*` (mới) | |
| API | `api/learner/profile/route.ts`, `api/learner/contexts/[contextId]/level-skip/**` | |
| DB | `lingora-admin/prisma/product/schema.prisma` thêm `LevelSkipAttempt`, migration `2026112901xxxx_level_skip_attempts` | Chỉ ở giai đoạn 2 |
| Test | Sửa `home-path.test.mjs`, `home-path-e2e`, `isolated-components`, `learning-mvp-e2e`, `onboarding-e2e`, `home-timezone-semantics`. Thêm `level-progression-postgres`, `level-skip-postgres`, `level-skip-e2e`, `profile*.test.mjs`, component test cho `PathMap`, `LanguageSwitcher`, `ProfileView` | Test mới phải được thêm vào script `test:components` và các script integration |

---

## 4. Giai đoạn và cách chia agent

| Giai đoạn | Nội dung | Migration | Ghi chú |
|---|---|---|---|
| **1. Khung, lộ trình và hồ sơ** | §1.1–§1.4 (trang Tổng quan các phần chỉ xem, chưa có nút nhảy), §1.6, §1.7, §2.1, §2.2, §2.4 | Không | Thay đổi người dùng thấy rõ nhất. Đồng thời sửa luôn lỗi không lên được trình độ |
| **2. Vượt cấp** | §1.5, §2.3 | **Có** (1 bảng) | Cần chốt Q-U3 và Q-U4 trước |
| **3. Hoàn thiện** | Rương thưởng cuối chương (cộng kim cương qua `GemEvent` với khoá unique), hiệu ứng mở khoá, tải ảnh avatar, sửa ngôn ngữ giao diện và múi giờ trong Hồ sơ, nút "Ôn chương" chỉ lấy thẻ của chương | Có thể | Làm sau khi giai đoạn 1 và 2 đã ổn định trên production |

**Chia luồng cho giai đoạn 1 (chạy song song được):**

| Luồng | Việc | File sở hữu | Phụ thuộc |
|---|---|---|---|
| U1 server | §2.1, §2.2, §2.4 và test server | `server/context/*`, `server/profile/*`, `server/lessons/practice-service.ts` (chỉ phần finalize), `api/learner/profile/*`, test postgres | Chốt hợp đồng DTO §2.1 trước |
| U2 giao diện | §1.1–§1.4, §1.6, §1.7 | `app/(learner)/**`, `components/learner/**`, `app/home/*`, `app/profile/*`, `app/quests/*`, `*.module.css`, test component | Code theo DTO §2.1 với dữ liệu giả, sau đó nối với dữ liệu thật khi U1 đã merge |

- **Thứ tự merge:** U1 trước, U2 sau.
- **Va chạm với gói C:**
  - C1 và C4 sửa `WarmUpStep.tsx`, `ReviewView.tsx` và `LessonContent.ts`. U2 chỉ **di chuyển** `review/` vào route group (sửa import, không sửa nội dung).
  - Nên **chạy U2 sau khi C1 và C4 đã merge**, hoặc không di chuyển `review/` mà bọc khung bằng một component trong chính `review/page.tsx`. **Đề xuất cách thứ hai**: không dùng route group, mỗi `page.tsx` tự bọc `LearnerShell`. Cách này không chạm file của C1 và C4, trừ `review/page.tsx`, một file C1/C4 không sửa.
  - U1 sửa `practice-service.ts`. C1 sửa `srs/*` chứ không sửa `practice-service.ts`, nên hai luồng không xung đột.

---

## 5. Tiêu chí nghiệm thu (giai đoạn 1)

1. Đăng nhập thì vào `/home` và thấy lộ trình uốn lượn của lộ trình đang chọn. Trang tự cuộn tới nút CURRENT.
2. Banner chương đổi đúng tên khi cuộn qua chương khác. Nút `[≡]` mở được danh sách bài dạng chữ, dùng được bằng bàn phím.
3. Chip ngôn ngữ hiện đúng mã ngôn ngữ và trình độ (ví dụ JA · N5). Đổi lộ trình thì lộ trình mới hiện đúng. "+ Thêm ngôn ngữ" bị tắt khi đã có 2 lộ trình đang hoạt động.
4. Nút đang khoá bấm được nhưng không vào bài. Popover giải thích lý do. Bài tuỳ chọn luôn mở được.
5. **Lên trình độ:** học viên trong fixture học xong bài bắt buộc cuối cùng của N5 thì `workingLevel` chuyển sang N4 và chương đầu của N4 mở. Finalize lại cùng lượt thì không nhảy thêm. Không có Level kế tiếp thì không đổi gì.
6. `/profile` hiện đúng tên, ngày tham gia, các con số tổng quan (đối chiếu với DB fixture) và thành tích. Đổi tên với chuỗi rỗng hoặc dài 41 ký tự thì trả 400. Đổi tên hợp lệ thì thanh trên cập nhật theo.
7. Mobile 375px: không tràn ngang (lỗi tràn ngang đang là một trong 5 finding của PR #29). Tab đáy luôn hiện. Popover không bị che.
8. Nút và chữ đạt độ tương phản WCAG AA (cũng là finding của PR #29). Focus nhìn thấy được. Popover và bottom sheet giữ focus bên trong và đóng được bằng Esc (finding "focus modal" của PR #29).
9. Chữ tiếng Nhật trong lộ trình có `lang="ja"` (finding "`lang`" của PR #29).
10. Các id cũ (`#streakBadge`, `#totalXpBadge`, `#totalGemsBadge`, `#learningPathSection`, `#continueLearningBanner`, `#emptyContextState`, `pathLink-*`) vẫn còn, hoặc test được cập nhật kèm theo lý do.
11. Gate: `npm run typecheck`, `test:feature`, `test:components`, `test:integration:lessons`, `test:integration:practice`, `test:integration:onboarding`, `test:integration:gamification`, `test:e2e:learning`, `test:e2e:onboarding`, `test:e2e:gamification`, `build`. Có ảnh chụp desktop 1440px và mobile 375px cho `/home`, `/profile`, `/quests` và trang Tổng quan các phần.

**Giai đoạn 2:**

- Đạt từ 80% trở lên thì mở Level kế tiếp. Dưới 80% thì không mở, và lượt thứ 4 trong ngày trả 429.
- Gửi finalize hai lần chỉ có một kết quả.
- Client không bao giờ nhận đáp án.
- Lộ trình bị PAUSE giữa chừng thì trả 409.
- Level kế tiếp chưa có bài publish thì không hiện nút nhảy.

---

## 6. Câu hỏi cần chủ dự án chốt

| # | Câu hỏi | Mặc định đề xuất |
|---|---|---|
| Q-U1 | Hiểu như vậy có đúng không: trang chủ chỉ hiện lộ trình và vài chỉ số, còn thông tin cá nhân nằm ở trang Hồ sơ riêng? | **Đúng** |
| Q-U2 | "Phần" tương ứng một **trình độ** (A1, N5…), còn "chương" tương ứng một **Unit**? | **Đúng**, vì khớp với cấu trúc DB, không cần thêm bảng |
| Q-U3 | Đề kiểm tra vượt cấp: tự ghép từ bài đã có (A) hay Admin soạn đề riêng (B)? | **A** cho MVP. Có thể chuyển sang B khi Admin đã soạn đề |
| Q-U4 | Ngưỡng đạt, số lượt và phần thưởng khi vượt cấp? | **80%, 15 câu, 3 lượt mỗi ngày, mỗi lần một phần, +20 XP khi đạt** (cộng qua `XpEvent`, không cộng hai lần) |
| Q-U5 | Học xong một phần thì có tự lên trình độ không? Có thưởng không? | **Có tự lên.** Thưởng huy hiệu `LEVEL_COMPLETED`, chưa cộng kim cương |
| Q-U6 | Lần sau vào trang chủ thì mở lộ trình nào? | **Lộ trình dùng gần nhất**, lưu trong cookie `lingora_ctx`, không cần migration |
| Q-U7 | Hiển thị ngôn ngữ bằng cờ quốc gia hay badge mã ngôn ngữ? | **Badge mã ngôn ngữ** (JA, EN, ZH, FR), mỗi ngôn ngữ một màu |
| Q-U8 | Giai đoạn 1 có cho sửa tên hiển thị không? | **Có, chỉ sửa tên.** Avatar và các cài đặt khác để giai đoạn 3 |
| Q-U9 | Giai đoạn 1 có làm trang Tổng quan các phần không? | **Có**, chỉ xem. Nút "Nhảy tới" bật ở giai đoạn 2 |
| Q-U10 | Làm giao diện song song với gói C hay đợi C1 và C4 merge xong? | **Song song**, mỗi `page.tsx` tự bọc `LearnerShell`, không di chuyển thư mục `review/` (§4) |

> **Đã chốt 27/11/2026:** chấp nhận toàn bộ cột mặc định Q-U1..Q-U10. Agent làm theo cột này, không hỏi lại.

---

## 8. Thay đổi sau khi chốt (27/11/2026)

### 8.1. Hoãn huy hiệu LEVEL_COMPLETED (U1 báo BLOCKED)

- **Vướng gì:** migration `20261113000000_gamification_xp_achievements` (dòng 53) có ràng buộc CHECK chỉ cho phép một danh sách mã huy hiệu cố định. Khoá unique của `LearnerAchievement` lại chỉ gồm `(learnerId, achievementCode)`. Hai điều này khiến không cấp được `LEVEL_COMPLETED`, và cũng không cấp được cùng một loại huy hiệu cho nhiều Level.
- **Quyết định:** giai đoạn 1 vẫn **không có migration**. U1 chỉ làm phần tự lên trình độ và trả `levelUp { from, to }`, **không cấp huy hiệu**. Huy hiệu chuyển sang giai đoạn 2, làm chung migration với `level_skip_attempts`: nới ràng buộc CHECK và thêm khoá unique theo `sourceId` (migration additive).

### 8.2. Bỏ hẳn trang ôn riêng, SRS chỉ ôn trong bài học

Quyết định này thay cho lựa chọn "kết hợp" ngày 26/11 (tức là "Ôn nhanh" 3 thẻ ở đầu bài cộng với trang `/review`).

- **Chèn thẻ vào bài:** khi làm bài, các thẻ **meaning** đến hạn của **đúng lộ trình đang học** được chèn **ngẫu nhiên vào giữa các câu**:
  - Không đặt ở câu đầu tiên.
  - Không đặt hai thẻ liền nhau.
  - Vị trí cố định theo `attemptId`, nên tải lại trang không bị đổi chỗ.
- **Giới hạn:** tối đa **5 thẻ mỗi bài** (hằng số `IN_LESSON_REVIEW_LIMIT = 5`, đổi được). Thẻ đến hạn lâu nhất được ưu tiên. Thẻ dư thì dồn sang bài sau, không có chỗ ôn nào khác.
- **Cách chấm:** giữ cơ chế SRS hiện có (lật thẻ, rồi chọn "Nhớ" hoặc "Quên") và dùng các endpoint `api/srs/sessions/*` hiện có.
  - **Không tính** vào điểm bài, XP của bài hay `contributionUnits`.
  - Lỗi SRS thì bỏ qua thẻ đó, bài vẫn tiếp tục.
- **Bỏ:**
  - Bước "Ôn nhanh" ở đầu bài (`WarmUpStep` đổi thành component thẻ xen giữa bài).
  - Nút "Ôn từ vựng" ở thanh trên.
  - Tab "Ôn tập".
  - Nút "Ôn chương" (§1.3).
  - Ô "Ôn ngay" trong cột nhiệm vụ (§1.7).
  - Từ "ôn" trong tên nhiệm vụ, nếu có nhiệm vụ nào gắn với trang ôn.
- **Route `/review`:** **chỉ gỡ sau khi** tính năng ôn trong bài đã merge, để học viên không có lúc nào mất chỗ ôn. Khi gỡ thì `/review` chuyển hướng về `/home`.
- **Thứ tự:** việc này sửa `WarmUpStep.tsx`, `LessonPlayerView.tsx`, `PracticeSection.tsx` và `ReviewView.tsx`, mà C1 và C4 đang sửa đúng các file này. Vì vậy luồng **U3 chạy sau khi C1 và C4 merge**.

### 8.3. Trang Luyện viết riêng cho ngôn ngữ có chữ riêng (ja, zh)

- **Viết bằng gì:** canvas dùng Pointer Events kèm `touchAction: 'none'` (`WritingPracticeModal.tsx`, `review/WritingSrsAttempt.tsx`), nên viết được bằng **chuột, cảm ứng và bút**. Không cần sửa gì.
- **Trang mới `/write`** (mục nav "Luyện viết") **chỉ hiện khi lộ trình đang chọn là `ja` hoặc `zh`**. Ngôn ngữ khác không thấy mục này. Trang gồm:
  1. **Ký tự đến hạn ôn viết** (Writing SRS): chuyển `WritingSrsAttempt` từ trang ôn cũ sang đây. Phần này vẫn bị chặn bởi `WRITING_SRS_ENABLED` và `WRITING_SRS_LEARNER_IDS`, và cờ trên production vẫn TẮT (EXT-03).
  2. **Bảng ký tự đã học:** các ký tự xuất hiện trong bài đã hoàn thành, nhóm theo hiragana, katakana, kanji (hoặc hanzi). Bấm vào một ký tự thì luyện viết tự do, dùng lại `WritingPracticeModal` và API `api/writing/sessions/*` hiện có.
  3. **Tiến độ:** số ký tự đã luyện và số ký tự đã thuộc.
- Ký tự nào chưa có dữ liệu nét chữ (phụ thuộc EXT-02 và Q-C4) thì hiện mờ, ghi "Chưa có nét mẫu".

### 8.4. Điều hướng mới

Thay cho §1.1:

- **Học · Luyện viết** (chỉ ja/zh) **· Nhiệm vụ · Hồ sơ**.
- Không còn mục "Ôn tập".

### 8.5. Luồng thêm

| Luồng | Việc | Chạy khi |
|---|---|---|
| U3 | Ôn SRS xen giữa bài (§8.2), rồi gỡ `/review` | Sau khi C1 và C4 merge |
| U4 | Trang `/write` (§8.3), chuyển `WritingSrsAttempt` sang | Sau khi U2 merge (cần `LearnerShell`). Phần chuyển `WritingSrsAttempt` làm sau khi C3 merge |
