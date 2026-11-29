'use client';

import React, { useEffect, useRef, useState } from 'react';
import { resolveContentLang } from '@lingora/lesson-content';
import { useDialogFocus } from '../../../../components/learner/useDialogFocus.ts';
import type { LevelSkipAttemptDto, LevelSkipEligibilityDto, LevelSkipItemDto, LevelSkipResultDto } from '../../../../server/level-skip/dto.ts';

type Phase = 'intro' | 'running' | 'result';
type Answers = Record<string, Record<string, unknown>>;

interface Option { id: string; text: string }

const REASONS: Record<string, string> = {
  NO_NEXT_LEVEL: 'Bạn đang ở trình độ cuối cùng của lộ trình này.',
  NEXT_LEVEL_EMPTY: 'Trình độ tiếp theo chưa có bài học được phát hành.',
  NOT_ENOUGH_ITEMS: 'Trình độ hiện tại chưa đủ câu hỏi để tạo bài kiểm tra.',
  DAILY_LIMIT: 'Hết lượt hôm nay, thử lại ngày mai.',
  CONTEXT_PAUSED: 'Lộ trình học đang tạm dừng.',
};

async function api(path: string, init?: RequestInit) {
  const response = await fetch(path, init);
  const body = await response.json().catch(() => ({}));
  return { response, body };
}

const post = (path: string, payload: unknown) =>
  api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });

function answered(value: Record<string, unknown> | undefined): boolean {
  return !!value && Object.keys(value).length > 0;
}

export function LevelSkipView({
  contextId,
  eligibility,
  errorMessage,
  languageCode = null,
}: {
  contextId: string;
  eligibility: LevelSkipEligibilityDto | null;
  errorMessage?: string;
  languageCode?: string | null;
}) {
  const authored = eligibility?.source === 'AUTHORED';
  const base = `/api/learner/contexts/${contextId}/level-skip`;
  const draftKey = (attemptId: string) => `lingora:assessment-draft:${attemptId}`;
  const contentLang = resolveContentLang({ languageCode });
  const [phase, setPhase] = useState<Phase>('intro');
  const [attempt, setAttempt] = useState<LevelSkipAttemptDto | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState<LevelSkipResultDto | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const saveTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const openAttemptId = eligibility?.openAttemptId ?? null;

  useDialogFocus(confirmOpen, dialogRef, () => setConfirmOpen(false));
  useEffect(() => { headingRef.current?.focus(); }, [index, phase]);
  useEffect(() => () => { saveTimers.current.forEach(clearTimeout); }, []);

  function enter(next: LevelSkipAttemptDto) {
    setAttempt(next);
    let draft: Answers = {};
    if (authored) {
      try { draft = JSON.parse(window.sessionStorage.getItem(draftKey(next.id)) ?? '{}'); } catch { draft = {}; }
    }
    setAnswers(authored ? draft : (next.responses as Answers));
    setIndex(0);
    setPhase('running');
  }

  async function start() {
    setBusy(true);
    setError(null);
    try {
      const { response, body } = authored
        ? await post('/api/learner/assessments/attempts', { contextId, purpose: 'LEVEL_UP' })
        : await post(base, {});
      if (!response.ok) throw new Error(body.error?.message || 'Không thể bắt đầu bài kiểm tra.');
      enter(authored
        ? { id: body.data.id, status: body.data.status, startedAt: body.data.startedAt, responses: {}, fromLevel: eligibility!.fromLevel!, toLevel: eligibility!.toLevel!,
            items: body.data.items.map((it: { itemId: string; type: string; prompt: Record<string, unknown> }) => ({ exerciseId: it.itemId, type: it.type, prompt: it.prompt })) }
        : body.data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function setAnswer(item: LevelSkipItemDto, input: Record<string, unknown>) {
    if (!attempt) return;
    if (authored) {
      // Drafts stay on this device; only the final submission reaches the server.
      setAnswers(prev => {
        const next = { ...prev, [item.exerciseId]: input };
        window.sessionStorage.setItem(draftKey(attempt.id), JSON.stringify(next));
        return next;
      });
      return;
    }
    setAnswers(prev => ({ ...prev, [item.exerciseId]: input }));
    const timers = saveTimers.current;
    clearTimeout(timers.get(item.exerciseId));
    timers.set(item.exerciseId, setTimeout(() => {
      timers.delete(item.exerciseId);
      void post(`${base}/${attempt.id}/responses`, { exerciseId: item.exerciseId, input }).catch(() => undefined);
    }, 400));
  }

  async function flushPending() {
    if (!attempt) return;
    const timers = saveTimers.current;
    const pending = [...timers.keys()];
    pending.forEach(id => clearTimeout(timers.get(id)));
    timers.clear();
    await Promise.all(pending.map(id => answers[id] && post(`${base}/${attempt.id}/responses`, { exerciseId: id, input: answers[id] })));
  }

  async function submit() {
    if (!attempt) return;
    setBusy(true);
    setError(null);
    try {
      if (!authored) await flushPending();
      const keyName = `lingora:level-skip-key:${attempt.id}`;
      const submissionKey = window.sessionStorage.getItem(keyName) ?? crypto.randomUUID();
      window.sessionStorage.setItem(keyName, submissionKey);
      const { response, body } = authored
        ? await post(`/api/learner/assessments/attempts/${attempt.id}/finalize`, { submissionKey, responses: Object.fromEntries(Object.entries(answers).filter(([, v]) => answered(v))) })
        : await post(`${base}/${attempt.id}/finalize`, { submissionKey });
      setConfirmOpen(false);
      if (!response.ok) throw new Error(body.error?.message || 'Không thể nộp bài.');
      setResult(body.data);
      setPhase('result');
    } catch (err: any) {
      setConfirmOpen(false);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (errorMessage || !eligibility) {
    return (
      <div id="levelSkipView" className="alert-box is-warning" role="alert">
        <p className="alert-message">{errorMessage || 'Không thể tải bài kiểm tra.'}</p>
        <a href="/home" className="btn btn-primary" style={{ textDecoration: 'none' }}>Về lộ trình</a>
      </div>
    );
  }

  if (phase === 'result' && result) {
    return (
      <div id="levelSkipResult">
        <h1 ref={headingRef} tabIndex={-1} style={{ fontSize: 'var(--font-size-title)', fontWeight: 800 }}>
          {result.passed ? `Chúc mừng! Bạn đã lên ${result.levelUp?.to.code}` : 'Chưa đạt lần này'}
        </h1>
        <p>Điểm: <strong>{result.scorePercent}%</strong> (cần {eligibility.passPercent}% để đạt)</p>
        {result.passed ? (
          <>
            {result.xpAwarded > 0 && <p id="levelSkipXp">+{result.xpAwarded} XP</p>}
            {result.achievement && <p id="levelSkipBadge">Huy hiệu mới: {result.achievement.title}</p>}
            <a href="/home" id="levelSkipHome" className="btn btn-primary" style={{ textDecoration: 'none' }}>Tới {result.levelUp?.to.code}</a>
          </>
        ) : (
          <a href="/home" id="levelSkipHome" className="btn btn-primary" style={{ textDecoration: 'none' }}>
            Ôn lại {eligibility.fromLevel?.code}
          </a>
        )}
      </div>
    );
  }

  if (phase === 'intro') {
    const canStart = eligibility.canSkip;
    return (
      <div id="levelSkipView">
        <a href={`/learn/${contextId}/sections`}>← Các phần</a>
        <h1 ref={headingRef} tabIndex={-1} style={{ fontSize: 'var(--font-size-title)', fontWeight: 800, margin: '10px 0' }}>
          Kiểm tra để nhảy tới {eligibility.toLevel?.code ?? 'trình độ tiếp theo'}
        </h1>
        {canStart ? (
          <>
            <p>
              {eligibility.itemCount} câu hỏi {authored ? 'do giáo viên soạn' : `từ ${eligibility.fromLevel?.code}`}, đạt từ {eligibility.passPercent}% để lên cấp.
              {authored ? '' : ` Hôm nay bạn còn ${eligibility.attemptsLeftToday} lượt.`} Trong lúc làm sẽ không hiện đúng/sai.
            </p>
            {error && <p role="alert" className="alert-message">{error}</p>}
            <button type="button" id="levelSkipStart" className="btn btn-primary" onClick={start} disabled={busy}>
              {openAttemptId ? 'Làm tiếp' : 'Bắt đầu'}
            </button>
          </>
        ) : (
          <p id="levelSkipUnavailable">{REASONS[eligibility.reason] ?? 'Hiện chưa thể làm bài kiểm tra.'}</p>
        )}
      </div>
    );
  }

  if (!attempt) return null;
  const item = attempt.items[index];
  const total = attempt.items.length;
  const value = answers[item.exerciseId];
  const unanswered = attempt.items.filter(it => !answered(answers[it.exerciseId])).length;

  return (
    <div id="levelSkipRunning">
      <p id="levelSkipCounter" aria-live="polite">Câu {index + 1}/{total}</p>
      <h1 ref={headingRef} tabIndex={-1} style={{ fontSize: 'var(--font-size-title)', fontWeight: 800, margin: '4px 0 12px' }}>
        {(item.prompt as { prompt?: string }).prompt}
      </h1>
      <ExerciseInput item={item} value={value} onChange={input => setAnswer(item, input)} contentLang={contentLang} />
      {error && <p role="alert" className="alert-message" style={{ marginTop: 12 }}>{error}</p>}
      <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-outline" id="levelSkipPrev" disabled={index === 0} onClick={() => setIndex(index - 1)}>Câu trước</button>
        {index < total - 1 ? (
          <button type="button" className="btn btn-primary" id="levelSkipNext" onClick={() => setIndex(index + 1)}>Câu tiếp</button>
        ) : (
          <button type="button" className="btn btn-primary" id="levelSkipSubmit" onClick={() => setConfirmOpen(true)}>Nộp bài</button>
        )}
      </div>
      {confirmOpen && (
        <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="levelSkipConfirmTitle" id="levelSkipConfirm"
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', display: 'grid', placeItems: 'center', zIndex: 50 }}>
          <div style={{ background: 'var(--canvas-bg, #fff)', padding: 20, borderRadius: 12, maxWidth: 420 }}>
            <h2 id="levelSkipConfirmTitle">Nộp bài kiểm tra?</h2>
            <p>{unanswered > 0 ? `Còn ${unanswered} câu chưa trả lời (tính là sai).` : 'Bạn đã trả lời tất cả các câu.'} Sau khi nộp sẽ không sửa được.</p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" className="btn btn-outline" onClick={() => setConfirmOpen(false)} disabled={busy}>Quay lại</button>
              <button type="button" className="btn btn-primary" id="levelSkipConfirmSubmit" onClick={submit} disabled={busy}>{busy ? 'Đang nộp...' : 'Nộp bài'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ExerciseInput({ item, value, onChange, contentLang }: {
  item: LevelSkipItemDto;
  value: Record<string, unknown> | undefined;
  onChange: (input: Record<string, unknown>) => void;
  contentLang?: string;
}) {
  const prompt = item.prompt as { options?: Option[]; tokens?: Option[]; sentence?: string; sourceSentence?: string; targetPattern?: string; audioUrl?: string };
  if (item.type === 'MCQ' || item.type === 'LISTENING') {
    return (
      <fieldset style={{ border: 0, padding: 0 }}>
        <legend className="visually-hidden">Chọn một đáp án</legend>
        {item.type === 'LISTENING' && prompt.audioUrl && <audio controls src={prompt.audioUrl} style={{ width: '100%', marginBottom: 12 }} />}
        {(prompt.options ?? []).map(option => (
          <label key={option.id} style={{ display: 'flex', gap: 10, padding: '10px 0' }}>
            <input type="radio" name={`opt-${item.exerciseId}`} checked={value?.optionId === option.id} onChange={() => onChange({ optionId: option.id })} />
            <span lang={contentLang}>{option.text}</span>
          </label>
        ))}
      </fieldset>
    );
  }
  if (item.type === 'REORDER') {
    const chosen = (value?.tokenIds as string[] | undefined) ?? [];
    const tokens = prompt.tokens ?? [];
    return (
      <div>
        <div aria-label="Câu đã sắp xếp" style={{ minHeight: 44, display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
          {chosen.map(id => (
            <button key={id} type="button" className="btn btn-outline" lang={contentLang} onClick={() => onChange({ tokenIds: chosen.filter(t => t !== id) })}>
              {tokens.find(t => t.id === id)?.text}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {tokens.map(token => (
            <button key={token.id} type="button" className="btn" lang={contentLang} disabled={chosen.includes(token.id)} onClick={() => onChange({ tokenIds: [...chosen, token.id] })}>
              {token.text}
            </button>
          ))}
        </div>
      </div>
    );
  }
  // FILL_BLANK / GRAMMAR
  const text = typeof value?.text === 'string' ? value.text : '';
  return (
    <div>
      {item.type === 'FILL_BLANK' && <p lang={contentLang}>{(prompt.sentence ?? '').replace('____', '[ ____ ]')}</p>}
      {item.type === 'GRAMMAR' && <p lang={contentLang}>{prompt.sourceSentence} → {prompt.targetPattern}</p>}
      <label htmlFor="levelSkipText">Câu trả lời:</label>
      <input
        id="levelSkipText"
        className="practice-text-input"
        type="text"
        lang={contentLang}
        value={text}
        maxLength={4000}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        onChange={e => onChange(e.target.value.trim() ? { text: e.target.value } : {})}
      />
    </div>
  );
}
