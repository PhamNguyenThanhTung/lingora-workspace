import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startIsolatedServer } from './harness/isolated-server.mjs';
import {
  account,
  contextRow,
  unitRow,
  lessonRow,
  lesson2Row,
  exercisesRows,
  vocabularyRows,
  fixtureEmail,
  fixturePassword,
  contextId,
  lesson1Id,
  lesson2Id,
  revision1Id,
} from './harness/learner-fixture.mjs';

const origin = 'http://127.0.0.1:3039';
let server, browser;

before(async () => {
  server = await startIsolatedServer(3039);
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
});

after(async () => {
  await browser?.close();
  await new Promise((resolve) => server?.close(resolve));
});

beforeEach(() => {
  Object.assign(server.fixture, {
    account: account(),
    contexts: [contextRow()],
    units: [unitRow()],
    lessons: [lessonRow(), lesson2Row()],
    exercises: exercisesRows(),
    vocabulary: vocabularyRows(),
    completions: [],
    consumptions: [],
    expired: false,
    dbFailure: false,
    contextFailure: false,
  });
});

async function withLearner(run) {
  const context = await browser.newContext();
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  try {
    await page.goto(`${origin}/home`);
    await page.waitForURL(`${origin}/login`);
    await page.locator('#loginEmail').fill(fixtureEmail);
    await page.locator('#loginPassword').fill(fixturePassword);
    await page.locator('#loginPassword').press('Enter');
    await page.waitForURL(`${origin}/home`);
    await page.locator('#learnerShell').waitFor();
    await run(page);
  } finally {
    await context.close();
  }
}

test('Production Navigation: /home -> enterContextBtn -> /learn/[contextId] catalogue renders units, lessons and lock states', async () => {
  await withLearner(async (page) => {
    // 1. Verify link on /home exists for actionable context
    // Plan 1.1: the context cards moved into the collapsed "Quản lý lộ trình" section.
    await page.locator('#contextManager > summary').click();
    const enterBtn = page.locator(`#enterContextBtn-${contextId}`);
    await enterBtn.waitFor({ state: 'visible' });
    await enterBtn.click();

    // 2. Navigated to /learn/[contextId]
    await page.waitForURL(`${origin}/learn/${contextId}`);
    await page.locator('#catalogueView').waitFor({ state: 'visible' });
    // Inside the learner shell the catalogue keeps its h1 and its back link; only the duplicate brand is hidden.
    assert.equal(await page.locator('#learnerShell #courseHeading').isVisible(), true);
    assert.equal(await page.locator('#learnerShell #backToHomeBtn').isVisible(), true);
    assert.equal(await page.locator('#catalogueView .brand-section').isVisible(), false);

    // Course heading
    const courseHeading = await page.locator('#courseHeading').textContent();
    assert.match(courseHeading, /Khóa học A/);

    // Unit and lessons
    await page.getByText('Chương 1: Chào hỏi').waitFor();
    await page.getByText('Bài 1: Làm quen').waitFor();
    await page.getByText('Bài 2: Tạm biệt').waitFor();

    // Lesson 1 is unlocked, Lesson 2 is locked
    const lesson1Link = page.locator(`#lessonLink-${lesson1Id}`);
    assert.equal(await lesson1Link.isVisible(), true);

    const lesson2Text = await page.locator(`[data-lesson-id="${lesson2Id}"]`).textContent();
    assert.match(lesson2Text, /Cần hoàn thành bài học trước/);
    assert.match(lesson2Text, /Đã khóa/);
  });
});

test('"Chỉnh mục tiêu" link reopens "Quản lý lộ trình" even after it was closed', async () => {
  await withLearner(async (page) => {
    const summary = page.locator('#contextManager > summary');
    const link = page.locator('#editGoalLink');
    await link.waitFor({ state: 'visible' });
    const isOpen = () => page.locator('#contextManager').evaluate((el) => el.open);

    await link.click();
    await page.waitForFunction(() => document.querySelector('#contextManager')?.open === true);
    await summary.click();
    assert.equal(await isOpen(), false);

    // Same hash is already in the URL: no hashchange fires, the click itself must reopen the section.
    await link.click();
    await page.waitForFunction(() => document.querySelector('#contextManager')?.open === true);
  });
});

test('Mutation F Control & Production Callback: "Mở nội dung" sends start -> reconciles to "Đang đọc" -> reveals content -> "Hoàn thành đọc nội dung" sends complete -> "Đã đọc"', async () => {
  await withLearner(async (page) => {
    // Capture the start call that the player makes by itself when the lesson opens
    let startCalled = false;
    page.on('request', (req) => {
      if (req.url().includes('/consumption') && req.method() === 'POST') {
        const postData = JSON.parse(req.postData() || '{}');
        if (postData.action === 'start') {
          startCalled = true;
          assert.equal(postData.expectedPublishedRevisionId, revision1Id);
        }
      }
    });

    // Navigate directly to Lesson 1 player: the lesson auto-opens (no extra "Mở nội dung" click)
    await page.goto(`${origin}/learn/${contextId}/${lesson1Id}`);
    await page.locator('#lessonPlayerView').waitFor({ state: 'visible' });
    await page.locator('#completeReadingBtn').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#startReadingBtn').count(), 0);
    assert.equal(await page.locator('#unstartedNotice').count(), 0);

    // Verify UI reconciles to "Đang đọc" and content is revealed
    await page.waitForFunction(() => {
      const badge = document.querySelector('#readingStateBadge');
      return badge?.textContent?.includes('Đang đọc');
    });
    assert.equal(startCalled, true, 'Actual production POST callback must be invoked with start action');

    await page.locator('#lessonContentContainer').waitFor({ state: 'visible' });
    await page.locator('#contentBlocksSection').waitFor({ state: 'visible' });
    await page.locator('#vocabularySection').waitFor({ state: 'visible' });
    // Exercises are only answerable in the practice section, never previewed read-only inside the lesson body
    assert.equal(await page.locator('#lessonContentContainer #exercisesSection').count(), 0);

    // Verify reading explanation is shown
    const explanation = await page.locator('#readingExplanation').textContent();
    assert.match(explanation, /Ghi nhận việc đọc nội dung, không hoàn thành bài tập hoặc mở khóa bài học tiếp theo/);

    // Verify complete button is now active
    const completeBtn = page.locator('#completeReadingBtn');
    await completeBtn.waitFor({ state: 'visible' });

    // Refresh page: state must be preserved as "Đang đọc"
    await page.reload();
    await page.locator('#lessonPlayerView').waitFor({ state: 'visible' });
    const reloadedBadge = await page.locator('#readingStateBadge').textContent();
    assert.match(reloadedBadge, /Đang đọc/);
    await page.locator('#lessonContentContainer').waitFor({ state: 'visible' });

    // Click "Hoàn thành đọc nội dung"
    let completeCalled = false;
    page.on('request', (req) => {
      if (req.url().includes('/consumption') && req.method() === 'POST') {
        const postData = JSON.parse(req.postData() || '{}');
        if (postData.action === 'complete') {
          completeCalled = true;
          assert.equal(postData.expectedPublishedRevisionId, revision1Id);
        }
      }
    });

    await page.locator('#completeReadingBtn').click();

    // Verify UI reconciles to "Đã đọc"
    await page.waitForFunction(() => {
      const badge = document.querySelector('#readingStateBadge');
      return badge?.textContent?.includes('Đã đọc');
    });
    assert.equal(completeCalled, true, 'Actual production POST callback must be invoked with complete action');
    await page.locator('#completedStateBtn').waitFor({ state: 'visible' });

    // Refresh page: state must be preserved as "Đã đọc"
    await page.reload();
    await page.locator('#lessonPlayerView').waitFor({ state: 'visible' });
    const finalBadge = await page.locator('#readingStateBadge').textContent();
    assert.match(finalBadge, /Đã đọc/);
  });
});

test('Stale publication error: 409 PUBLICATION_CHANGED displays safe reload prompt', async () => {
  await withLearner(async (page) => {
    // Simulate publication change between page render and the player's automatic start call
    await page.route('**/consumption', async (route) => {
      server.fixture.lessons[0].activeRevisionId = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
      server.fixture.lessons[0].activeRevision = {
        id: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
        lessonId: lesson1Id,
        revisionNo: 2,
        status: 'PUBLISHED',
        title: { vi: 'Bài 1: Tái bản', en: 'Lesson 1: Republished' },
        contentBlocks: [{ type: 'paragraph', text: 'Nội dung mới.' }],
      };
      await route.continue();
    });
    await page.goto(`${origin}/learn/${contextId}/${lesson1Id}`);
    await page.locator('#actionAlert').waitFor({ state: 'visible' });

    const alertText = await page.locator('#actionAlert').textContent();
    assert.match(alertText, /Nội dung bài học đã được cập nhật\. Vui lòng tải lại trang\./);
    assert.equal(await page.locator('#reloadBtn').isVisible(), true);
  });
});

test('Exercises are not previewed read-only in the lesson body before practice starts', async () => {
  await withLearner(async (page) => {
    await page.goto(`${origin}/learn/${contextId}/${lesson1Id}`);
    await page.locator('#completeReadingBtn').waitFor({ state: 'visible' });
    await page.locator('#practiceSection').waitFor({ state: 'visible' });

    assert.equal(await page.locator('#exercisesSection').count(), 0);
    assert.equal(await page.getByText('Chỉ đọc', { exact: true }).count(), 0);
    assert.equal(await page.locator('#completeReadingBtn').isVisible(), true);
  });
});

test('Gating persistence on catalogue: Completing reading on Lesson 1 does NOT unlock Lesson 2 without LessonCompletion', async () => {
  await withLearner(async (page) => {
    // 1. Mark Lesson 1 as read
    await page.goto(`${origin}/learn/${contextId}/${lesson1Id}`);
    await page.locator('#completeReadingBtn').waitFor({ state: 'visible' });
    await page.locator('#completeReadingBtn').click();
    await page.locator('#completedStateBtn').waitFor({ state: 'visible' });

    // 2. Go back to catalogue
    await page.locator('#backToCatalogueBtn').click();
    await page.waitForURL(`${origin}/learn/${contextId}`);

    // Lesson 1 shows "Đã đọc"
    const lesson1Card = page.locator(`[data-lesson-id="${lesson1Id}"]`);
    assert.match(await lesson1Card.textContent(), /Đã đọc/);

    // Lesson 2 must STILL be locked because LessonConsumption does not unlock curriculum
    const lesson2Card = page.locator(`[data-lesson-id="${lesson2Id}"]`);
    assert.match(await lesson2Card.textContent(), /Đã khóa/);
    assert.match(await lesson2Card.textContent(), /Cần hoàn thành bài học trước/);
    assert.equal(await page.locator(`#lessonLink-${lesson2Id}`).count(), 0);
  });
});


test('Next-style refresh preserves document but remounts X player for unstarted Y', async () => {
  await withLearner(async page => {
    await page.goto(`${origin}/learn/${contextId}/${lesson1Id}`);
    await page.locator('#completeReadingBtn').waitFor();
    await page.evaluate(() => { window.__sameDocument = 'retained'; });
    const X = structuredClone(server.fixture.consumptions[0]);
    const Y = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
    Object.assign(server.fixture.lessons[0], { activeRevisionId: Y, activeRevision: { ...server.fixture.lessons[0].activeRevision, id: Y, revisionNo: 2, title: {vi:'Published Y'}, contentBlocks:[{type:'paragraph',text:'Y content'}] } });
    await page.locator('#completeReadingBtn').click();
    await page.locator('#reloadBtn').waitFor();
    await page.locator('#reloadBtn').click();
    await page.getByRole('heading',{name:'Published Y',exact:true}).waitFor();
    assert.equal(await page.evaluate(()=>window.__sameDocument),'retained');
    // The remounted player opens the new publication Y by itself.
    await page.locator('#completeReadingBtn').waitFor();
    assert.equal(server.fixture.consumptions.length,2);
    assert.deepEqual(server.fixture.consumptions.find(r=>r.lessonRevisionId===revision1Id),X);
    assert.equal(server.fixture.consumptions.find(r=>r.lessonRevisionId===Y).rowVersion,1n);
  });
});

test('actual player pending/network failure → usable content → actual retry; session and disabled denial never succeed', async () => {
  await withLearner(async page => {
    await page.goto(`${origin}/learn/${contextId}/${lesson1Id}`);
    await page.locator('#completeReadingBtn').waitFor();
    let release;const held=new Promise(r=>{release=r});
    await page.route('**/consumption',async route=>{await held;await route.abort();});
    await page.locator('#completeReadingBtn').click();
    assert.equal(await page.locator('#completeReadingBtn').isDisabled(),true);
    release();await page.locator('#actionAlert').waitFor();
    assert.equal(await page.locator('#readingStateBadge').innerText(),'Đang đọc');
    assert.equal(await page.locator('#lessonContentContainer').isVisible(),true);
    await page.unroute('**/consumption');
    server.fixture.expired=true;await page.locator('#completeReadingBtn').click();await page.locator('#actionAlert').waitFor();
    assert.equal(server.fixture.consumptions[0].completedAt,null);
    server.fixture.expired=false;server.fixture.account.status='DISABLED';await page.locator('#completeReadingBtn').click();
    await page.waitForFunction(()=>document.querySelector('#actionAlert')?.textContent?.includes('Tài khoản'));
    assert.equal(server.fixture.consumptions[0].completedAt,null);
    server.fixture.account.status='ACTIVE';await page.locator('#completeReadingBtn').click();await page.locator('#completedStateBtn').waitFor();
    assert.ok(server.fixture.consumptions[0].completedAt);
  });
});

// H1/H2/H11: an optional lesson between two required ones, with a teacher-typed "Bài 4:" title.
const optionalLessonId = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const optionalRevisionId = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';

function optionalLessonFixture() {
  const unit = unitRow();
  return {
    id: optionalLessonId,
    unitId: unit.id,
    position: 2,
    isRequired: false,
    availability: 'AVAILABLE',
    activeRevisionId: optionalRevisionId,
    activeRevision: {
      id: optionalRevisionId,
      lessonId: optionalLessonId,
      revisionNo: 1,
      status: 'PUBLISHED',
      title: { vi: 'Bài 4: Một ngày của tôi', en: 'Lesson 4: My day' },
      contentBlocks: [{ type: 'paragraph', text: 'Bài học mở rộng, không bắt buộc.' }],
      topicIds: [],
      skillIds: [],
      purposeTags: ['optional'],
    },
    unit,
  };
}

test('Optional lesson stays open, completion beats the reading state, and no numbering is duplicated', async () => {
  const required2 = lesson2Row();
  required2.position = 3;
  Object.assign(server.fixture, {
    lessons: [lessonRow(), optionalLessonFixture(), required2],
    completions: [{ id: 'comp-1', contextId, lessonId: lesson1Id, completedAt: new Date() }],
  });

  await withLearner(async (page) => {
    // Home path: unit banner and lesson titles are numbered exactly once, optional node is open.
    await page.locator('#learningPathSection').waitFor({ state: 'visible' });
    const banner = await page.locator('#pathChapterBanner').textContent();
    assert.match(banner, /Chương 1/);
    assert.match(banner, /Chào hỏi/);
    // Required-only progress (SCR-L-06): 1 of the 2 required lessons is done.
    assert.match((await page.locator('#pathProgressSummary').innerText()).trim(), /^1\/2 bài đã hoàn thành$/);
    const optionalNode = page.locator(`#pathNode-${optionalLessonId}`);
    assert.equal(await optionalNode.getAttribute('data-state'), 'CURRENT');
    assert.match(await optionalNode.textContent(), /Bài 4: Một ngày của tôi/);
    assert.doesNotMatch(await optionalNode.textContent(), /Bài 2: Bài 4/);
    assert.match(await optionalNode.textContent(), /Tùy chọn/);
    // The optional lesson keeps its slot: between required lesson 1 and required lesson 3.
    assert.deepEqual(
      await page.locator('#learningPathList li[id^="pathNode-"]').evaluateAll(nodes => nodes.map(n => n.id)),
      [`pathNode-${lesson1Id}`, `pathNode-${optionalLessonId}`, `pathNode-${lesson2Id}`]
    );

    // Catalogue: same titles, "Đã hoàn thành" instead of a reading state, optional not locked.
    await page.goto(`${origin}/learn/${contextId}`);
    await page.locator('#catalogueView').waitFor({ state: 'visible' });
    assert.equal((await page.locator('.unit-heading').first().textContent()).trim(), 'Chương 1: Chào hỏi');
    const completedCard = await page.locator(`[data-lesson-id="${lesson1Id}"]`).textContent();
    assert.match(completedCard, /Đã hoàn thành/);
    assert.doesNotMatch(completedCard, /Chưa đọc/);
    const optionalCard = await page.locator(`[data-lesson-id="${optionalLessonId}"]`).textContent();
    assert.match(optionalCard, /Bài 4: Một ngày của tôi/);
    assert.match(optionalCard, /\(Tùy chọn\)/);
    assert.doesNotMatch(optionalCard, /Đã khóa/);
    assert.equal(await page.locator(`#lessonLink-${optionalLessonId}`).isVisible(), true);

    // Breadcrumb: the unit prefix is not repeated.
    await page.goto(`${origin}/learn/${contextId}/${optionalLessonId}`);
    await page.locator('#lessonPlayerView').waitFor({ state: 'visible' });
    const breadcrumb = await page.locator('nav[aria-label="Breadcrumb"]').textContent();
    assert.match(breadcrumb, /Chương 1: Chào hỏi/);
    assert.doesNotMatch(breadcrumb, /Chương 1: Chương 1/);
  });
});
