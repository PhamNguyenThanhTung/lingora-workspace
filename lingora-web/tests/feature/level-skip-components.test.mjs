import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { startIsolatedServer } from './harness/isolated-server.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const PORT = 3048;
const URL_ = `http://127.0.0.1:${PORT}/?state=level-skip`;

describe('Level skip test UI', () => {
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

  test('start, answer (autosave), confirm dialog, finalize with a stable key, show pass result', async () => {
    const attemptId = randomUUID();
    const saved = [];
    const keys = [];
    const context = await browser.newContext();
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    try {
      const attempt = {
        id: attemptId, status: 'OPEN', fromLevel: { id: 'l1', code: 'N5' }, toLevel: { id: 'l2', code: 'N4' }, startedAt: new Date().toISOString(), responses: {},
        items: [
          { exerciseId: 'ex-1', type: 'MCQ', prompt: { prompt: 'Chọn nghĩa đúng', options: [{ id: 'a', text: 'Một' }, { id: 'b', text: 'Hai' }] } },
          { exerciseId: 'ex-2', type: 'FILL_BLANK', prompt: { prompt: 'Điền từ', sentence: 'わたしは____です。' } },
        ],
      };
      await page.route('**/level-skip', route => route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ data: attempt }) }));
      await page.route('**/responses', route => { saved.push(route.request().postDataJSON()); return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: { saved: true, answeredCount: saved.length } }) }); });
      await page.route('**/finalize', route => {
        keys.push(route.request().postDataJSON().submissionKey);
        return route.fulfill({
          status: 200, contentType: 'application/json',
          body: JSON.stringify({ data: { attemptId, scorePercent: 100, passed: true, levelUp: { from: { id: 'l1', code: 'N5' }, to: { id: 'l2', code: 'N4' } }, xpAwarded: 20, achievement: { code: 'LEVEL_COMPLETED', title: 'Hoàn thành trình độ', description: '', isUnlocked: true }, perItem: [] } }),
        });
      });

      await page.goto(URL_);
      await page.locator('#levelSkipStart').click();
      await page.locator('#levelSkipCounter').waitFor();
      assert.match(await page.locator('#levelSkipCounter').textContent(), /Câu 1\/2/);
      await page.getByLabel('Hai').check();
      await page.locator('#levelSkipNext').click();
      await page.locator('#levelSkipText').fill('がくせい');
      await page.locator('#levelSkipSubmit').click();
      await page.locator('#levelSkipConfirm').waitFor();
      await page.locator('#levelSkipConfirmSubmit').click();
      await page.locator('#levelSkipResult').waitFor();
      assert.match(await page.locator('#levelSkipResult h1').textContent(), /N4/);
      assert.equal(await page.locator('#levelSkipXp').textContent(), '+20 XP');
      assert.ok(await page.locator('#levelSkipBadge').isVisible());
    } finally {
      await context.close();
    }
    assert.deepEqual(saved.map(s => s.exerciseId).sort(), ['ex-1', 'ex-2']);
    assert.deepEqual(saved.find(s => s.exerciseId === 'ex-1').input, { optionId: 'b' });
    assert.equal(keys.length, 1);
  });
});
