import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { startIsolatedServer } from './harness/isolated-server.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const PORT = 3047;
const URL_ = `http://127.0.0.1:${PORT}/?state=writing-due`;

function receipt(glyph) {
  return { glyph, score: 94, band: 'EXCELLENT', passed: true, details: { strokeCount: { expected: 1, actual: 1, diff: 0 }, strokeFeedback: [] } };
}

describe('Writing SRS section in /write', () => {
  let server;
  let browser;
  before(async () => {
    server = await startIsolatedServer(PORT);
    browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  });
  after(async () => {
    if (browser) await browser.close();
    if (server) await server.close();
  });

  test('runs a WRITING-only session: glyphs hidden until graded, four ratings, then done', async () => {
    const sessionId = randomUUID();
    const cardId = randomUUID();
    const operationKeys = [];
    let created;
    let attempted = 0;
    let rating;
    const context = await browser.newContext();
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    try {
      const snapshot = () => rating ? ({ data: { sessionId, status: 'COMPLETED', progress: { currentIndex: 1, completedCount: 1, total: 1 }, currentItem: null } }) : ({
        data: {
          sessionId,
          status: 'ACTIVE',
          progress: { currentIndex: 0, completedCount: 0, total: 1 },
          currentItem: {
            cardId,
            skill: 'WRITING',
            meaningLabels: { vi: 'chữ viết' },
            writing: {
              characterNumber: Math.min(attempted + 1, 2),
              characterCount: 2,
              strokeCount: 1,
              attemptedCharacters: attempted,
              revealedCharacters: attempted >= 2 ? [receipt('文'), receipt('字')] : null,
            },
          },
        },
      });
      await page.route('**/api/srs/sessions', async route => {
        created = route.request().postDataJSON();
        await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(snapshot()) });
      });
      await page.route('**/api/srs/sessions/*/writing-attempts', async route => {
        const payload = route.request().postDataJSON();
        operationKeys.push(payload.operationKey);
        assert.equal(payload.cardId, cardId);
        assert.equal(payload.characterNumber, attempted + 1);
        attempted += 1;
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snapshot()) });
      });
      await page.route(/\/api\/srs\/sessions\/[0-9a-f-]{36}$/, async route => {
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snapshot()) });
      });
      await page.route('**/api/srs/sessions/*/reviews', async route => {
        rating = route.request().postDataJSON().rating;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ data: { sessionId, status: 'COMPLETED', progress: { currentIndex: 1, completedCount: 1, total: 1 }, currentItem: null, recordedRating: rating } }),
        });
      });

      await page.goto(URL_);
      assert.match(await page.locator('#writingDueSection h2').textContent(), /Ký tự đến hạn ôn viết \(2\)/);
      await page.locator('#writingDueStart').click();
      await page.getByText('chữ viết', { exact: true }).waitFor();
      assert.deepEqual(created, { limit: 20, contextId: '11111111-1111-4111-8111-111111111112', skills: ['WRITING'] });
      assert.equal(await page.getByText('文', { exact: true }).count(), 0);

      for (let i = 0; i < 2; i++) {
        const box = await page.locator('#srs-writing-canvas').boundingBox();
        assert.ok(box);
        await page.mouse.move(box.x + 30, box.y + box.height / 2);
        await page.mouse.down();
        await page.mouse.move(box.x + box.width - 30, box.y + box.height / 2);
        await page.mouse.up();
        await page.locator('#srs-writing-submit').click();
        if (i === 0) await page.getByText('Ký tự 2/2', { exact: false }).waitFor();
      }
      await page.getByText('文', { exact: true }).waitFor();
      for (const r of ['AGAIN', 'HARD', 'GOOD', 'EASY']) {
        await page.locator(`#writingDueRate${r}`).waitFor({ state: 'visible' });
      }
      await page.locator('#writingDueRateGOOD').click();
      await page.locator('#writingDueDone').waitFor();
    } finally {
      await context.close();
    }
    assert.equal(operationKeys.length, 2);
    assert.notEqual(operationKeys[0], operationKeys[1]);
    assert.equal(rating, 'GOOD');
  });
});
