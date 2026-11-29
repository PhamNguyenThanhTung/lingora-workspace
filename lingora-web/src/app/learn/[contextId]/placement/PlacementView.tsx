'use client';

import React, { useEffect, useRef, useState } from 'react';
import { resolveContentLang } from '@lingora/lesson-content';
import { ExerciseInput } from '../level-skip/LevelSkipView';
import type { AssessmentAttemptDto, AssessmentResultDto } from '../../../../server/assessment/dto.ts';

type Answers = Record<string, Record<string, unknown>>;

const post = async (path: string, payload: unknown) => {
  const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  return { response, body: await response.json().catch(() => ({})) };
};

/** Placement test: answers stay on this device (sessionStorage) until the single submit. */
export function PlacementView({ contextId, available, languageCode = null }: { contextId: string; available: boolean; languageCode?: string | null }) {
  const contentLang = resolveContentLang({ languageCode });
  const [attempt, setAttempt] = useState<AssessmentAttemptDto | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState<AssessmentResultDto | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => { headingRef.current?.focus(); }, [index, attempt, result]);

  async function start() {
    setBusy(true);
    setError(null);
    const { response, body } = await post('/api/learner/assessments/attempts', { contextId, purpose: 'PLACEMENT' });
    setBusy(false);
    if (!response.ok) return setError(body.error?.message || 'Không thể bắt đầu bài xếp lớp.');
    let draft: Answers = {};
    try { draft = JSON.parse(window.sessionStorage.getItem(`lingora:assessment-draft:${body.data.id}`) ?? '{}'); } catch { draft = {}; }
    setAnswers(draft);
    setAttempt(body.data);
  }

  async function submit() {
    if (!attempt) return;
    setBusy(true);
    setError(null);
    const keyName = `lingora:assessment-key:${attempt.id}`;
    const submissionKey = window.sessionStorage.getItem(keyName) ?? crypto.randomUUID();
    window.sessionStorage.setItem(keyName, submissionKey);
    const responses = Object.fromEntries(Object.entries(answers).filter(([, v]) => v && Object.keys(v).length > 0));
    const { response, body } = await post(`/api/learner/assessments/attempts/${attempt.id}/finalize`, { submissionKey, responses });
    setBusy(false);
    if (!response.ok) return setError(body.error?.message || 'Không thể nộp bài.');
    setResult(body.data);
  }

  if (result) {
    return (
      <div id="placementResult">
        <h1 ref={headingRef} tabIndex={-1} style={{ fontSize: 'var(--font-size-title)', fontWeight: 800 }}>
          Trình độ gợi ý: {result.recommendedLevel?.code ?? '—'}
        </h1>
        <p>Điểm: <strong>{result.scorePercent}%</strong></p>
        <a href="/home" id="placementHome" className="btn btn-primary" style={{ textDecoration: 'none' }}>Bắt đầu học</a>
      </div>
    );
  }
  if (!attempt) {
    return (
      <div id="placementView">
        <h1 ref={headingRef} tabIndex={-1} style={{ fontSize: 'var(--font-size-title)', fontWeight: 800 }}>Bài xếp lớp</h1>
        {available ? (
          <>
            <p>Làm bài ngắn để mình gợi ý trình độ bắt đầu phù hợp. Trong lúc làm sẽ không hiện đúng/sai.</p>
            {error && <p role="alert" className="alert-message">{error}</p>}
            <button type="button" id="placementStart" className="btn btn-primary" onClick={start} disabled={busy}>Bắt đầu</button>
          </>
        ) : (
          <p id="placementUnavailable">Hiện chưa có bài xếp lớp cho lộ trình này, hoặc bạn đã bắt đầu học.</p>
        )}
        <p><a href="/home">Bỏ qua</a></p>
      </div>
    );
  }
  const item = attempt.items[index];
  const total = attempt.items.length;
  const levelItem = { exerciseId: item.itemId, type: item.type, prompt: item.prompt };
  const unanswered = attempt.items.filter(it => !answers[it.itemId] || Object.keys(answers[it.itemId]).length === 0).length;
  return (
    <div id="placementRunning">
      <p aria-live="polite">Câu {index + 1}/{total}</p>
      <h1 ref={headingRef} tabIndex={-1} style={{ fontSize: 'var(--font-size-title)', fontWeight: 800, margin: '4px 0 12px' }}>
        {(item.prompt as { prompt?: string }).prompt}
      </h1>
      <ExerciseInput
        item={levelItem}
        value={answers[item.itemId]}
        contentLang={contentLang}
        onChange={input => setAnswers(prev => {
          const next = { ...prev, [item.itemId]: input };
          window.sessionStorage.setItem(`lingora:assessment-draft:${attempt.id}`, JSON.stringify(next));
          return next;
        })}
      />
      {error && <p role="alert" className="alert-message" style={{ marginTop: 12 }}>{error}</p>}
      <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-outline" disabled={index === 0} onClick={() => setIndex(index - 1)}>Câu trước</button>
        {index < total - 1
          ? <button type="button" className="btn btn-primary" onClick={() => setIndex(index + 1)}>Câu tiếp</button>
          : <button type="button" id="placementSubmit" className="btn btn-primary" onClick={submit} disabled={busy}>{busy ? 'Đang nộp...' : `Nộp bài${unanswered ? ` (${unanswered} câu bỏ trống)` : ''}`}</button>}
      </div>
    </div>
  );
}
