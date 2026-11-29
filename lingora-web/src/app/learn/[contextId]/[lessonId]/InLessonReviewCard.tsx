'use client';

import React, { useEffect, useRef, useState } from 'react';
import { formatReading, getVocabularySpeechText, resolveContentLang, SpeakButton } from '@lingora/lesson-content';

export interface InLessonReviewCardDto {
  cardId: string;
  canonicalForm: string;
}

export interface InLessonReviewSessionDto {
  sessionId: string;
  status: 'ACTIVE' | 'COMPLETED' | 'EXPIRED';
  progress: { currentIndex: number; completedCount: number; total: number };
  currentItem: InLessonReviewCardDto | null;
}

interface RevealedDto {
  cardId: string;
  meaningLabels: Record<string, string>;
  phonetic: string | null;
  reading?: string | null;
  romanization?: string | null;
  partOfSpeech: string | null;
  example: string | null;
}

interface InLessonReviewCardProps {
  languageCode?: string | null;
  sessionId: string;
  card: InLessonReviewCardDto;
  /** 1-based position among this attempt's review cards, for the label. */
  ordinal: number;
  total: number;
  /**
   * Called once the card is rated (`next` = the session after rating, null when it has no
   * further reviewable card) or when it cannot continue (`outcome: 'SKIPPED'`). Never throws:
   * the lesson must go on whatever happens here.
   */
  onDone: (outcome: 'REVIEWED' | 'SKIPPED', next: InLessonReviewSessionDto | null) => void;
}

export function isMeaningCard(item: unknown): item is InLessonReviewCardDto {
  return !!item && typeof item === 'object' && !('skill' in (item as Record<string, unknown>));
}

/**
 * One old SRS card shown between two lesson questions. It talks to the existing SRS session
 * endpoints (reveal, then REMEMBERED/FORGOTTEN) and is independent of the lesson attempt, so it
 * never changes the lesson's score, XP, accuracy or progress bar. Any failure is a quiet skip.
 */
export function InLessonReviewCard({ sessionId, card, ordinal, total, onDone, languageCode = null }: InLessonReviewCardProps) {
  const contentLang = resolveContentLang({ languageCode });
  const [revealed, setRevealed] = useState<RevealedDto | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const headingRef = useRef<HTMLDivElement | null>(null);

  // Move focus into the card when it appears so keyboard / screen reader users notice it.
  useEffect(() => {
    headingRef.current?.focus();
  }, [card.cardId]);

  async function post(path: string, body?: Record<string, unknown>): Promise<any | null> {
    const response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (!response.ok) return null;
    const result = await response.json();
    return result?.data ?? null;
  }

  function handleReveal() {
    if (isBusy || revealed) return;
    setIsBusy(true);
    void (async () => {
      try {
        const data = await post(`/api/srs/sessions/${sessionId}/reveal`, { cardId: card.cardId });
        if (!data) {
          onDone('SKIPPED', null);
          return;
        }
        setRevealed(data as RevealedDto);
      } catch {
        onDone('SKIPPED', null);
      } finally {
        setIsBusy(false);
      }
    })();
  }

  function handleRate(rating: 'REMEMBERED' | 'FORGOTTEN') {
    if (isBusy || !revealed) return;
    setIsBusy(true);
    void (async () => {
      try {
        const data = await post(`/api/srs/sessions/${sessionId}/reviews`, {
          operationKey: crypto.randomUUID(),
          cardId: card.cardId,
          rating,
        });
        if (!data) {
          onDone('SKIPPED', null);
          return;
        }
        const next = data.status === 'ACTIVE' && isMeaningCard(data.currentItem) ? (data as InLessonReviewSessionDto) : null;
        onDone('REVIEWED', next);
      } catch {
        onDone('SKIPPED', null);
      } finally {
        setIsBusy(false);
      }
    })();
  }

  function handleSkip() {
    onDone('SKIPPED', null);
  }

  return (
    <div
      id="inLessonReviewCard"
      className="exercise-card"
      role="group"
      aria-labelledby="inLessonReviewLabel"
      data-card-id={card.cardId}
    >
      <div className="practice-session__header" style={{ marginBottom: '8px' }}>
        <span className="badge badge-active" id="inLessonReviewLabel" ref={headingRef} tabIndex={-1}>
          Ôn lại từ cũ
        </span>
        <span id="inLessonReviewCounter" style={{ fontSize: 'var(--font-size-sub)', color: 'var(--text-muted)' }}>
          Từ {Math.min(ordinal, total)} / {total}
        </span>
        <button
          type="button"
          id="inLessonReviewSkip"
          className="btn btn-outline"
          onClick={handleSkip}
          disabled={isBusy}
          style={{ marginLeft: 'auto' }}
        >
          Bỏ qua
        </button>
      </div>

      <p style={{ color: 'var(--text-muted)', marginTop: 0 }}>
        Nhớ lại một từ bạn đã học. Phần này không tính vào điểm bài học.
      </p>

      <div style={{ textAlign: 'center', padding: '12px 0' }}>
        <div
          className="srs-canonical-form"
          lang={contentLang}
          style={{ fontSize: '30px', fontWeight: 700, color: 'var(--text-main)' }}
        >
          {card.canonicalForm}
        </div>
      </div>

      {!revealed ? (
        <button
          type="button"
          id="inLessonReviewReveal"
          className="btn btn-outline"
          onClick={handleReveal}
          disabled={isBusy}
          style={{ width: '100%', padding: '12px', fontWeight: 600 }}
        >
          {isBusy ? 'Đang tải...' : 'Lật thẻ (Xem nghĩa)'}
        </button>
      ) : (
        <div
          id="inLessonReviewAnswer"
          style={{
            backgroundColor: 'var(--canvas-bg)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-sm, 6px)',
            padding: '16px',
          }}
        >
          <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)' }}>Ý NGHĨA</div>
          <div className="srs-meaning" style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>
            {revealed.meaningLabels?.vi ||
              Object.values(revealed.meaningLabels ?? {})[0] ||
              '(Không có nghĩa)'}
          </div>
          <div style={{ marginBottom: '8px' }}>
            <SpeakButton
              text={getVocabularySpeechText({ canonicalForm: card.canonicalForm, reading: revealed.reading }, languageCode)}
              languageCode={languageCode}
              ariaLabel={`Nghe phát âm: ${card.canonicalForm}`}
            />
          </div>
          {(() => {
            const formatted = formatReading({
              reading: revealed.reading,
              romanization: revealed.romanization,
              phonetic: revealed.phonetic,
              languageCode,
            });
            if (!formatted) return null;
            return (
              <div
                className="srs-phonetic"
                lang={formatted.source === 'reading' ? contentLang : undefined}
                style={{
                  color: 'var(--text-muted)',
                  fontFamily: formatted.source === 'reading' ? undefined : 'monospace',
                }}
              >
                <span>{formatted.primary}</span>
                {formatted.romanization && (
                  <span className="srs-romanization" style={{ fontSize: '0.85em', marginLeft: '6px', opacity: 0.85 }}>
                    ({formatted.romanization})
                  </span>
                )}
              </div>
            );
          })()}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '16px' }}>
            <button
              type="button"
              id="inLessonReviewForgotten"
              className="btn btn-secondary"
              onClick={() => handleRate('FORGOTTEN')}
              disabled={isBusy}
              style={{ minHeight: '44px', fontWeight: 600 }}
            >
              Chưa nhớ
            </button>
            <button
              type="button"
              id="inLessonReviewRemembered"
              className="btn btn-primary"
              onClick={() => handleRate('REMEMBERED')}
              disabled={isBusy}
              style={{ minHeight: '44px', fontWeight: 600 }}
            >
              Đã nhớ
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
