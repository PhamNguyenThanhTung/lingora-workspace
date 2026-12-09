'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { WritingPracticeModal } from '../learn/[contextId]/[lessonId]/WritingPracticeModal.tsx';
import { WritingDueSection } from './WritingDueSection.tsx';
import { kanaRank } from './kana-order.ts';
import { HANZI_INFO, HANZI_TOPICS } from './hanzi-vi.ts';
import { ComposeSection } from './ComposeSection.tsx';
import type { FreePracticeCharacterDto } from '../../server/writing/free-practice-service.ts';

const SCRIPT_LABELS: Record<string, string> = {
  HIRAGANA: 'Hiragana',
  KATAKANA: 'Katakana',
  KANJI: 'Kanji',
  HANZI_SIMPLIFIED: 'Hán tự giản thể',
  HANZI_TRADITIONAL: 'Hán tự phồn thể',
};

function bandColor(score: number | null): string {
  if (score == null) return 'var(--color-border, #d0d5dd)';
  if (score >= 85) return '#e0a400';
  if (score >= 60) return '#7c6cf0';
  return '#c0657a';
}

/** 0 = chưa luyện, 1-3 sao theo điểm cao nhất. */
function stars(score: number | null): number {
  if (score == null) return 0;
  if (score >= 85) return 3;
  if (score >= 60) return 2;
  return 1;
}

function starText(score: number | null): string {
  const n = stars(score);
  return n === 0 ? '☆☆☆' : '★'.repeat(n) + '☆'.repeat(3 - n);
}

export function WriteHub({ contextId, characters, writingDueCount = 0 }: { contextId: string; characters: FreePracticeCharacterDto[]; writingDueCount?: number }) {
  const router = useRouter();
  const scripts = useMemo(() => Array.from(new Set(characters.map((c) => c.scriptType))), [characters]);
  const [script, setScript] = useState<string>(scripts[0] ?? '');
  const [active, setActive] = useState<FreePracticeCharacterDto | null>(null);
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState<string>('ALL');
  const [view, setView] = useState<'grid' | 'compose'>('grid');

  const isKana = script === 'HIRAGANA' || script === 'KATAKANA';
  const isHanzi = script === 'HANZI_SIMPLIFIED';
  const topicOf = (c: FreePracticeCharacterDto) => (isHanzi ? HANZI_INFO.get(c.glyph)?.topic ?? 'G' : 'ALL');
  const topicStats = useMemo(() => {
    const m = new Map<string, { total: number; mastered: number }>();
    if (!isHanzi) return m;
    for (const c of characters) {
      if (c.scriptType !== script) continue;
      const t = HANZI_INFO.get(c.glyph)?.topic ?? 'G';
      const e = m.get(t) ?? { total: 0, mastered: 0 };
      e.total += 1;
      if (stars(c.bestScore) >= 2) e.mastered += 1;
      m.set(t, e);
    }
    return m;
  }, [characters, script, isHanzi]);
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = characters.filter(
      (c) =>
        c.scriptType === script &&
        (topic === 'ALL' || !isHanzi || topicOf(c) === topic) &&
        (!q || [c.glyph, c.reading, c.romanization, c.meaning, isHanzi ? HANZI_INFO.get(c.glyph)?.hanViet : null, isHanzi ? HANZI_INFO.get(c.glyph)?.meaning : null].some((v) => v && v.toLowerCase().includes(q))),
    );
    return isKana ? [...list].sort((a, b) => kanaRank(a) - kanaRank(b) || a.strokeCount - b.strokeCount) : list;
  }, [characters, script, query, isKana, isHanzi, topic]);
  const practised = characters.filter((c) => c.attempts > 0).length;

  return (
    <div id="writeView">
      <h1 style={{ fontSize: 'var(--font-size-title)', fontWeight: 800, marginBottom: 6 }}>Luyện viết</h1>
      <p style={{ marginBottom: 14 }}>
        Chọn một chữ để xem thứ tự nét, tô theo nét mờ rồi tự viết lại. Đã luyện {practised}/{characters.length} chữ.
      </p>

      {writingDueCount > 0 && <WritingDueSection contextId={contextId} dueCount={writingDueCount} />}

      <div role="tablist" aria-label="Loại chữ" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
        {scripts.map((s) => (
          <button
            key={s}
            type="button"
            role="tab"
            aria-selected={s === script}
            className={s === script ? 'btn btn-primary' : 'btn btn-outline'}
            onClick={() => { setScript(s); setQuery(''); setTopic('ALL'); setView('grid'); }}
          >
            {SCRIPT_LABELS[s] ?? s} ({characters.filter((c) => c.scriptType === s).length})
          </button>
        ))}
      </div>

      {isHanzi && (
        <div role="tablist" aria-label="Chế độ" style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          <button type="button" role="tab" aria-selected={view === 'grid'} className={view === 'grid' ? 'btn btn-primary' : 'btn btn-outline'} onClick={() => setView('grid')}>📚 Bảng chữ</button>
          <button type="button" role="tab" aria-selected={view === 'compose'} className={view === 'compose' ? 'btn btn-primary' : 'btn btn-outline'} onClick={() => setView('compose')}>🧩 Ghép chữ</button>
        </div>
      )}

      {isHanzi && view === 'compose' ? (
        <ComposeSection characters={characters.filter((c) => c.scriptType === script)} onOpen={setActive} />
      ) : (
        <>
      {isHanzi && (
        <div aria-label="Chủ đề" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
          {[['ALL', { label: 'Tất cả', emoji: '📚' }] as const, ...Object.entries(HANZI_TOPICS)].map(([key, t]) => {
            const st = key === 'ALL'
              ? { total: characters.filter((c) => c.scriptType === script).length, mastered: characters.filter((c) => c.scriptType === script && stars(c.bestScore) >= 2).length }
              : topicStats.get(key);
            if (!st) return null;
            const done = st.total > 0 && st.mastered === st.total;
            return (
              <button
                key={key}
                type="button"
                className={topic === key ? 'btn btn-primary' : 'btn btn-outline'}
                aria-pressed={topic === key}
                onClick={() => setTopic(key)}
              >
                {t.emoji} {t.label} {done ? '✅' : `${st.mastered}/${st.total}`}
              </button>
            );
          })}
        </div>
      )}

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Tìm chữ, cách đọc hoặc nghĩa…"
        aria-label="Tìm chữ"
        style={{ width: '100%', maxWidth: 360, padding: '8px 12px', borderRadius: 10, border: '1px solid var(--color-border, #d0d5dd)', marginBottom: 14 }}
      />
      {visible.length === 0 && <p>Không tìm thấy chữ phù hợp.</p>}

      <ul
        aria-label={SCRIPT_LABELS[script] ?? script}
        style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(${isHanzi ? 104 : 84}px, 1fr))`, gap: 10 }}
      >
        {visible.map((c) => (
          <li key={c.characterId}>
            <button
              type="button"
              onClick={() => setActive(c)}
              aria-label={`Luyện viết ${c.glyph}${c.romanization ? ` (${c.romanization})` : ''}${c.bestScore != null ? `, điểm cao nhất ${c.bestScore}` : ', chưa luyện'}`}
              style={{
                width: '100%',
                padding: '10px 6px',
                borderRadius: 12,
                border: `2px solid ${bandColor(c.bestScore)}`,
                background: stars(c.bestScore) === 3 ? 'rgba(224,164,0,0.12)' : stars(c.bestScore) > 0 ? 'rgba(124,108,240,0.10)' : 'var(--color-surface, #fff)',
                opacity: c.attempts === 0 && isHanzi ? 0.85 : 1,
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 2,
              }}
            >
              <span lang={script.startsWith('HANZI') ? 'zh' : 'ja'} style={{ fontSize: 34, lineHeight: 1.1 }}>{c.glyph}</span>
              {isHanzi ? (
                <>
                  <span style={{ fontSize: 12 }}>
                    {HANZI_INFO.get(c.glyph)?.hanViet ? <strong style={{ textTransform: 'capitalize' }}>{HANZI_INFO.get(c.glyph)?.hanViet}</strong> : null}
                    {HANZI_INFO.get(c.glyph)?.hanViet ? ' · ' : ''}{c.reading || c.romanization || ''}
                  </span>
                  <span style={{ fontSize: 11, opacity: 0.8, textAlign: 'center' }}>{HANZI_INFO.get(c.glyph)?.meaning ?? c.meaning ?? ''}</span>
                  <span aria-hidden="true" style={{ fontSize: 13, color: bandColor(c.bestScore), letterSpacing: 1 }}>{starText(c.bestScore)}</span>
                </>
              ) : (
                <>
                  <span style={{ fontSize: 12 }}>{(isKana ? c.romanization || c.reading : c.reading || c.romanization) || c.meaning || ''}</span>
                  <span style={{ fontSize: 11, opacity: 0.75 }}>{c.bestScore != null ? `${c.bestScore} điểm` : `${c.strokeCount} nét`}</span>
                </>
              )}
            </button>
          </li>
        ))}
      </ul>
        </>
      )}

      {active && (
        <WritingPracticeModal
          contextId={contextId}
          character={{
            characterId: active.characterId,
            glyph: active.glyph,
            scriptType: active.scriptType,
            strokeCount: active.strokeCount,
            meaning: (active.scriptType === 'HANZI_SIMPLIFIED' ? HANZI_INFO.get(active.glyph)?.meaning : undefined) ?? active.meaning ?? undefined,
            primaryReading: active.reading ?? undefined,
            romanization: active.romanization ?? undefined,
            showStrokeAnimation: true,
            guidedWriting: true,
          }}
          onClose={() => {
            setActive(null);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
