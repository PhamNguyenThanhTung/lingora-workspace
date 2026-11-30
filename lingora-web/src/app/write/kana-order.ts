export const HIRAGANA_ORDER =
  'あいうえおかきくけこがぎぐげごさしすせそざじずぜぞたちつてとだぢづでどなにぬねのはひふへほばびぶべぼぱぴぷぺぽまみむめもやゆよらりるれろわゐゑをんゔ';

// Katakana letters share the hiragana order (code point offset 0x60); anything else (small kana, ー...) sorts last.
export function kanaRank(c: { glyph: string }): number {
  const ch = Array.from(c.glyph)[0] ?? '';
  const code = ch.codePointAt(0) ?? 0;
  const hira = code >= 0x30a1 && code <= 0x30f6 ? String.fromCodePoint(code - 0x60) : ch;
  const i = HIRAGANA_ORDER.indexOf(hira);
  return i === -1 ? HIRAGANA_ORDER.length : i;
}
