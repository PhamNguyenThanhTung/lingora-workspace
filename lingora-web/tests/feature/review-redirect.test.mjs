import { test } from 'node:test';
import assert from 'node:assert/strict';

test('B6: /review only redirects to /home', async () => {
  const { default: ReviewPage } = await import('../../src/app/review/page.ts');
  let thrown;
  try {
    ReviewPage();
  } catch (error) {
    thrown = error;
  }
  assert.ok(thrown, 'the page must redirect');
  assert.match(String(thrown.digest ?? thrown.message), /NEXT_REDIRECT.*\/home/);
});
