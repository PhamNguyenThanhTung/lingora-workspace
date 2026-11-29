'use client';

import React, { useRef, useState } from 'react';
import type { CandidateStrokeInput } from '@lingora/lesson-content';
import type { SrsFrontPromptCardDto, SrsWritingFrontPromptCardDto } from '../../server/srs/session-service.ts';
import { WritingSrsAttempt } from './WritingSrsAttempt.tsx';

type Rating = 'AGAIN' | 'HARD' | 'GOOD' | 'EASY';
type Phase = 'idle' | 'running' | 'done';

interface SessionSnapshot {
  sessionId: string;
  status: 'ACTIVE' | 'COMPLETED' | 'EXPIRED';
  progress: { currentIndex: number; completedCount: number; total: number };
  currentItem?: SrsFrontPromptCardDto | null;
}

const RATINGS: ReadonlyArray<readonly [Rating, string]> = [
  ['AGAIN', 'Lại'],
  ['HARD', 'Khó'],
  ['GOOD', 'Tốt'],
  ['EASY', 'Dễ'],
];

function isWritingCard(card: SrsFrontPromptCardDto | null | undefined): card is SrsWritingFrontPromptCardDto {
  return !!card && 'skill' in card && card.skill === 'WRITING';
}

/**
 * Writing spaced repetition lives in /write (it needs a drawing surface, unlike the word reviews that
 * happen inside lessons). The parent only renders this when the feature is on and `dueCount > 0`.
 */
export function WritingDueSection({ contextId, dueCount, contentLang }: { contextId: string; dueCount: number; contentLang?: string }) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [card, setCard] = useState<SrsWritingFrontPromptCardDto | null>(null);
  const [progress, setProgress] = useState({ currentIndex: 0, completedCount: 0, total: 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busyRef = useRef(false);
  const pendingAttempt = useRef<{ cardId: string; operationKey: string; characterNumber: number } | null>(null);

  function apply(data: SessionSnapshot) {
    setProgress(data.progress);
    if (data.status !== 'ACTIVE' || !isWritingCard(data.currentItem)) {
      setCard(null);
      setSessionId(null);
      setPhase('done');
      return;
    }
    setSessionId(data.sessionId);
    setCard(data.currentItem);
    setPhase('running');
  }

  async function call(path: string, init?: RequestInit) {
    const response = await fetch(path, init);
    const result = await response.json().catch(() => ({}));
    return { response, result };
  }

  async function run(action: () => Promise<void>, fallback: string) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err: any) {
      setError(err?.message || fallback);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  async function refresh(id: string) {
    const { response, result } = await call(`/api/srs/sessions/${id}`);
    if (!response.ok) throw new Error(result.error?.message || 'Không thể tải lại phiên ôn viết.');
    apply(result.data);
  }

  /** Stale / expired / conflicting operations resync with the server; anything else is surfaced. */
  async function failed(response: Response, error: { code?: string; message?: string } | undefined, id: string) {
    if (response.status === 404 || response.status === 409) {
      if (error?.code === 'SESSION_EXPIRED') {
        setCard(null);
        setSessionId(null);
        setPhase('idle');
        setError('Phiên ôn viết đã hết hạn. Hãy bắt đầu lại.');
        return;
      }
      await refresh(id);
      return;
    }
    throw new Error(error?.message || 'Không thể cập nhật phiên ôn viết.');
  }

  function start() {
    void run(async () => {
      const { response, result } = await call('/api/srs/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ limit: 20, contextId, skills: ['WRITING'] }),
      });
      if (!response.ok) throw new Error(result.error?.message || 'Không thể bắt đầu phiên ôn viết.');
      apply(result.data);
    }, 'Lỗi kết nối khi bắt đầu phiên ôn viết.');
  }

  function submit(candidateStrokes: CandidateStrokeInput[]) {
    if (!sessionId || !card || card.writing.revealedCharacters) return;
    const id = sessionId;
    const op = pendingAttempt.current ?? {
      cardId: card.cardId,
      operationKey: crypto.randomUUID(),
      characterNumber: card.writing.characterNumber,
    };
    pendingAttempt.current = op;
    void run(async () => {
      const { response, result } = await call(`/api/srs/sessions/${id}/writing-attempts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...op, candidateStrokes }),
      });
      if (!response.ok) {
        if (response.status === 400) pendingAttempt.current = null;
        return failed(response, result.error, id);
      }
      pendingAttempt.current = null;
      await refresh(id);
    }, 'Lỗi kết nối khi gửi bài viết. Hãy thử lại.');
  }

  function rate(rating: Rating) {
    if (!sessionId || !card) return;
    const id = sessionId;
    void run(async () => {
      const { response, result } = await call(`/api/srs/sessions/${id}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cardId: card.cardId, operationKey: crypto.randomUUID(), rating }),
      });
      if (!response.ok) return failed(response, result.error, id);
      await refresh(id);
    }, 'Lỗi kết nối khi lưu đánh giá. Hãy thử lại.');
  }

  function finishEarly() {
    if (!sessionId) return;
    const id = sessionId;
    void run(async () => {
      const { response, result } = await call(`/api/srs/sessions/${id}/complete`, { method: 'POST' });
      if (!response.ok) return failed(response, result.error, id);
      setCard(null);
      setSessionId(null);
      setPhase('done');
    }, 'Không thể kết thúc phiên ôn viết.');
  }

  return (
    <section id="writingDueSection" aria-labelledby="writingDueTitle" style={{ border: '1px solid var(--border-subtle)', borderRadius: 12, padding: 16, marginBottom: 20 }}>
      <h2 id="writingDueTitle" style={{ fontSize: 18, fontWeight: 800, margin: '0 0 8px' }}>
        Ký tự đến hạn ôn viết ({dueCount})
      </h2>

      {error && <div role="alert" className="alert-box is-warning" style={{ marginBottom: 10 }}>{error}</div>}

      {phase === 'idle' && (
        <button type="button" id="writingDueStart" className="btn btn-primary" onClick={start} disabled={busy}>
          {busy ? 'Đang tải...' : 'Bắt đầu'}
        </button>
      )}

      {phase === 'done' && (
        <p id="writingDueDone" role="status">Đã xong phiên ôn viết ({progress.completedCount} thẻ). Hẹn bạn lần sau!</p>
      )}

      {phase === 'running' && card && (
        <div>
          <p style={{ color: 'var(--text-muted)', margin: '0 0 8px' }}>
            Thẻ {Math.min(progress.currentIndex + 1, progress.total)}/{progress.total}
          </p>
          <div style={{ fontSize: 26, fontWeight: 700, marginBottom: 10 }}>
            {card.meaningLabels.vi || Object.values(card.meaningLabels)[0] || '(Không có nghĩa)'}
          </div>
          {card.writing.revealedCharacters ? (
            <div id="writingDueResult">
              {card.writing.revealedCharacters.map((character, index) => (
                <div key={`${character.glyph}-${index}`} style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 8 }}>
                  <span lang={contentLang} style={{ fontSize: 34, minWidth: 44, textAlign: 'center' }}>{character.glyph}</span>
                  <span>
                    <strong>Điểm {character.score}/100 · {character.passed ? 'Đạt' : 'Cần luyện thêm'}</strong>
                    <br />
                    <small>Số nét: {character.details.strokeCount.actual}/{character.details.strokeCount.expected}</small>
                  </span>
                </div>
              ))}
              <p>Tự chọn mức độ nhớ để lên lịch lần ôn tiếp theo.</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8 }}>
                {RATINGS.map(([rating, label]) => (
                  <button
                    key={rating}
                    type="button"
                    id={`writingDueRate${rating}`}
                    className={rating === 'GOOD' ? 'btn btn-primary' : 'btn btn-outline'}
                    onClick={() => rate(rating)}
                    disabled={busy}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <WritingSrsAttempt
              key={`${card.cardId}-${card.writing.characterNumber}`}
              characterNumber={card.writing.characterNumber}
              characterCount={card.writing.characterCount}
              strokeCount={card.writing.strokeCount}
              disabled={busy}
              isSubmitting={busy}
              onSubmit={submit}
            />
          )}
          <button type="button" id="writingDueFinish" className="btn btn-outline" style={{ marginTop: 12 }} onClick={finishEarly} disabled={busy}>
            Kết thúc phiên
          </button>
        </div>
      )}
    </section>
  );
}
