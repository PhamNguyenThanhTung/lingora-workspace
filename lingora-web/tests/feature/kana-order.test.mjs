import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kanaRank } from '../../src/app/write/kana-order.ts';

const sortGlyphs = (glyphs) => glyphs.map((glyph) => ({ glyph })).sort((a, b) => kanaRank(a) - kanaRank(b)).map((c) => c.glyph).join('');

test('hiragana sorts in gojuon order, keeping ぢ/づ with the だ row', () => {
  assert.equal(sortGlyphs([...'づぢずじざ' , ...'あ', 'ん', 'ゃ']), 'あざじずぢづんゃ');
});

test('katakana shares the hiragana order and unknown glyphs sort last', () => {
  assert.equal(sortGlyphs([...'ヅヂズジザ', 'ン', 'ア', 'ー']), 'アザジズヂヅンー');
});
