'use client';

import React from 'react';
import { HANZI_INFO } from './hanzi-vi.ts';
import { HANZI_RECIPES } from './hanzi-compose.ts';
import type { FreePracticeCharacterDto } from '../../server/writing/free-practice-service.ts';

const KNOWN_SCORE = 60;

const chipStyle: React.CSSProperties = {
  fontSize: 28, lineHeight: 1, padding: '8px 12px', borderRadius: 10, border: '2px solid var(--color-border, #d0d5dd)', background: 'transparent',
};

/** "Ghép chữ": luyện đủ các thành phần (≥ 60 điểm) thì mở khóa chữ ghép; bấm để luyện viết chữ đó. */
export function ComposeSection({ characters, onOpen }: { characters: FreePracticeCharacterDto[]; onOpen: (c: FreePracticeCharacterDto) => void }) {
  const byGlyph = new Map(characters.map((c) => [c.glyph, c]));
  const known = (g: string) => (byGlyph.get(g)?.bestScore ?? -1) >= KNOWN_SCORE;
  const recipes = HANZI_RECIPES.filter((r) => byGlyph.has(r.result));
  const unlocked = recipes.filter((r) => r.parts.filter((p) => byGlyph.has(p)).every(known));
  const done = recipes.filter((r) => known(r.result)).length;

  return (
    <section aria-label="Ghép chữ">
      <p style={{ marginBottom: 12 }}>
        Luyện viết các thành phần để <strong>mở khóa</strong> chữ ghép. Đã mở khóa {unlocked.length}/{recipes.length} · đã viết được {done}/{recipes.length}.
      </p>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 12 }}>
        {recipes.map((r) => {
          const result = byGlyph.get(r.result)!;
          const isUnlocked = unlocked.includes(r);
          const info = HANZI_INFO.get(r.result);
          return (
            <li key={r.result} style={{ border: `2px solid ${known(r.result) ? '#e0a400' : isUnlocked ? '#7c6cf0' : 'var(--color-border, #d0d5dd)'}`, borderRadius: 14, padding: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                {r.parts.map((p, i) => {
                  const part = byGlyph.get(p);
                  return (
                    <React.Fragment key={`${p}-${i}`}>
                      {i > 0 && <span aria-hidden="true">+</span>}
                      {part ? (
                        <button type="button" lang="zh" onClick={() => onOpen(part)} aria-label={`Luyện viết ${p}`}
                          style={{ ...chipStyle, cursor: 'pointer', borderColor: known(p) ? '#2e7d32' : undefined }}>
                          {p}{known(p) ? ' ✓' : ''}
                        </button>
                      ) : (
                        <span lang="zh" style={{ ...chipStyle, opacity: 0.7 }} title="Bộ thủ / thành phần">{p}</span>
                      )}
                    </React.Fragment>
                  );
                })}
                <span aria-hidden="true">=</span>
                <button
                  type="button"
                  lang="zh"
                  disabled={!isUnlocked}
                  onClick={() => onOpen(result)}
                  aria-label={isUnlocked ? `Luyện viết ${r.result}` : `${r.result} chưa mở khóa`}
                  style={{ ...chipStyle, fontSize: 34, cursor: isUnlocked ? 'pointer' : 'not-allowed', opacity: isUnlocked ? 1 : 0.35, borderColor: known(r.result) ? '#e0a400' : undefined }}
                >
                  {isUnlocked ? r.result : '？'}
                </button>
              </div>
              <p style={{ margin: '10px 0 0', fontSize: 14 }}>
                {isUnlocked ? (
                  <>
                    <strong style={{ textTransform: 'capitalize' }}>{info?.hanViet}</strong>{info?.hanViet ? ' · ' : ''}{result.reading} · {info?.meaning}
                    <br />{r.hint}
                  </>
                ) : (
                  <>🔒 Luyện viết {r.parts.filter((p) => byGlyph.has(p) && !known(p)).join(' ')} (từ {KNOWN_SCORE} điểm) để mở khóa.</>
                )}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
