'use client';

import { exerciseTypeLabel } from '@lingora/lesson-content/LessonContent';
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { SessionLostModal } from './SessionLostModal';
import { AccessDeniedView } from './AccessDeniedView';
import { getWorkflowStatusLabel } from '@/server/lessons/workflow-status';
import type {
  LessonDetailDto,
  TeacherLessonDetailDto,
  TeacherExerciseDto,
  TeacherVocabularyDto,
  VocabularyOptionDto,
} from '@/server/lessons';
import type { ExerciseType } from '@/server/lessons/content';
import type { AssessmentBlueprintDto, TeacherAssessmentItemDto } from '@/server/assessments/types';
import {
  characterBlockAuthorInputContentSchema,
  characterBlockAuthorInputSchema,
  formatReading,
  getBaseLanguageCode,
  isValidJapaneseReading,
  isValidRomanization,
  normalizeLanguageCode,
  type LessonBlock,
} from '@lingora/lesson-content';
import type { ReviewCommentDto } from '@/server/lessons/comments';
import { StudioLayout, StudioPreview } from './lesson-studio';
import { generateBlockKey } from './lesson-studio/block-operations';
import { studioCss } from './lesson-studio/studio-styles';
import { AudioPreviewPlayer } from './AudioPreviewPlayer';
import { AUDIO_TOO_LARGE_MESSAGE, MAX_AUDIO_BYTES } from '@/server/lessons/audio-limits';
import {
  classifyVocabularyCandidateMatch,
  isValidAudioReferenceUrl,
} from '@/server/lessons/vocabulary-candidates';

export interface LessonDraftEditorProps {
  initialLesson: LessonDetailDto | TeacherLessonDetailDto;
  previewOnly?: boolean;
  account: {
    id: string;
    role: string;
    status: string;
    displayName: string | null;
  };
}

export interface StagedExercise {
  localId: string;
  sourceExerciseId?: string;
  position: number;
  isCore: boolean;
  type: ExerciseType;
  promptData: any;
  gradingData: any;
  feedbackData?: { explanation?: string };
}

export interface StagedVocabulary {
  localId: string;
  sourceLinkId?: string;
  vocabularyId?: string;
  create?: {
    canonicalForm: string;
    senseKey: string;
    meaningLabels: { vi?: string; en?: string };
    phonetic?: string;
    reading?: string;
    romanization?: string;
    partOfSpeech?: string;
    example?: string;
  };
  position: number;
  isCore: boolean;
  displayInfo: {
    canonicalForm: string;
    senseKey?: string | null;
    meaningVi?: string | null;
    meaningEn?: string | null;
    phonetic?: string | null;
    reading?: string | null;
    romanization?: string | null;
    partOfSpeech?: string | null;
    example?: string | null;
  };
}

export function LessonDraftEditor({
  initialLesson,
  previewOnly = false,
  account,
}: LessonDraftEditorProps) {
  const [lesson, setLesson] = useState<TeacherLessonDetailDto>(initialLesson as TeacherLessonDetailDto);
  const courseLanguageCode = normalizeLanguageCode(
    lesson.courseContext?.languageCode ?? lesson.presentation?.languageCode
  );
  const isJapaneseCourse = getBaseLanguageCode(courseLanguageCode) === 'ja';

  // Form input state initialized from currentDraft
  const initialTitle = initialLesson.currentDraft?.title || {};
  const [titleVi, setTitleVi] = useState(initialTitle.vi || '');
  const [titleEn, setTitleEn] = useState(initialTitle.en || '');

  const initialBlocks = initialLesson.currentDraft?.contentBlocks || [];
  const [paragraphs, setParagraphs] = useState<Array<{ type: 'paragraph'; text: string }>>(
    initialBlocks.map((b) => ({ type: 'paragraph', text: b.text }))
  );

  const initialV1Blocks: any[] =
    ((initialLesson as any).blocks as any[]) ||
    ((initialLesson.currentDraft as any)?.blocks as any[]) ||
    [];

  const initialIsV1 =
    (initialLesson as any).contentSchemaVersion === 1 ||
    (initialLesson.currentDraft as any)?.contentSchemaVersion === 1;

  const [useV1Studio, setUseV1Studio] = useState<boolean>(initialIsV1);
  // F5: bản xem trước cho chế độ soạn thảo cũ (danh sách đoạn văn)
  const [legacyPreviewOpen, setLegacyPreviewOpen] = useState(false);
  const [blocks, setBlocks] = useState<any[]>(() => {
    if (initialV1Blocks.length > 0) {
      return initialV1Blocks;
    }
    if (initialBlocks.length > 0) {
      return initialBlocks.map((b, idx) => ({
        blockKey: generateBlockKey('TEXT'),
        type: 'TEXT' as const,
        position: idx + 1,
        schemaVersion: 1,
        content: {
          nodes: [
            {
              type: 'paragraph' as const,
              runs: [{ text: b.text }],
            },
          ],
        },
      }));
    }
    return [];
  });

  // Staged Exercises & Vocabulary
  const initExercises = (initialLesson as TeacherLessonDetailDto).exercises || [];
  const [exercises, setExercises] = useState<StagedExercise[]>(() =>
    initExercises.map((ex) => ({
      localId: ex.id || Math.random().toString(),
      sourceExerciseId: ex.id,
      position: ex.position,
      isCore: ex.isCore,
      type: ex.type,
      promptData: ex.promptData ? JSON.parse(JSON.stringify(ex.promptData)) : {},
      gradingData: ex.gradingData ? JSON.parse(JSON.stringify(ex.gradingData)) : {},
      feedbackData: ex.feedbackData ? JSON.parse(JSON.stringify(ex.feedbackData)) : undefined,
    }))
  );

  const initVocabulary = (initialLesson as TeacherLessonDetailDto).vocabulary || [];
  const [vocabulary, setVocabulary] = useState<StagedVocabulary[]>(() =>
    initVocabulary.map((v) => ({
      localId: v.id || Math.random().toString(),
      sourceLinkId: v.id,
      vocabularyId: v.vocabularyId,
      position: v.position,
      isCore: v.isCore,
      displayInfo: {
        canonicalForm: v.displaySnapshot?.canonicalForm || '',
        senseKey: v.displaySnapshot?.senseKey || 'default',
        meaningVi: v.displaySnapshot?.meaningLabels?.vi,
        meaningEn: v.displaySnapshot?.meaningLabels?.en,
        phonetic: v.displaySnapshot?.phonetic,
        reading: v.displaySnapshot?.reading,
        romanization: v.displaySnapshot?.romanization,
        partOfSpeech: v.displaySnapshot?.partOfSpeech,
        example: v.displaySnapshot?.example,
      },
    }))
  );

  const [changeSummary, setChangeSummary] = useState('');
  const [isPending, setIsPending] = useState(false);
  const [isReloading, setIsReloading] = useState(false);

  const [generalError, setGeneralError] = useState<string | null>(null);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [isStaleConflict, setIsStaleConflict] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [sessionLost, setSessionLost] = useState(false);
  const [forbidden, setForbidden] = useState(false);
  const [isSuccessorEditing, setIsSuccessorEditing] = useState(false);

  // Comments (T10) & Local Backup (T11)
  const [comments, setComments] = useState<ReviewCommentDto[]>([]);
  const [availableBackup, setAvailableBackup] = useState<{
    timestamp: number;
    data: any;
  } | null>(null);

  // Derived revision & workflow state
  const revisions = Array.isArray(lesson.revisions) ? lesson.revisions : [];
  const sortedRevisions = [...revisions].sort((a, b) => b.revisionNo - a.revisionNo);
  const highestRev = sortedRevisions[0] || lesson.highestRevision || null;
  const currentStatus = highestRev ? highestRev.status : 'DRAFT';

  const editorActuallyEditable = !previewOnly && (lesson.isEditable || isSuccessorEditing) && !isPending && !isReloading && !sessionLost;

  // Baseline state for dirty checking
  const [persistedBaseline, setPersistedBaseline] = useState(() => ({
    titleVi: initialTitle.vi || '',
    titleEn: initialTitle.en || '',
    paragraphs: initialBlocks.map((b) => b.text),
    blocksJson: JSON.stringify(initialV1Blocks),
    exerciseFingerprints: initExercises.map((ex) =>
      JSON.stringify({
        pos: ex.position,
        core: ex.isCore,
        type: ex.type,
        prompt: ex.promptData,
        grading: ex.gradingData,
        feedback: ex.feedbackData?.explanation ? { explanation: ex.feedbackData.explanation } : undefined,
      })
    ),
    vocabFingerprints: initVocabulary.map((v) =>
      JSON.stringify({
        pos: v.position,
        core: v.isCore,
        id: v.vocabularyId,
        display: {
          schemaVersion: v.displaySnapshot?.schemaVersion || 1,
          languageId: v.displaySnapshot?.languageId || (initialLesson as TeacherLessonDetailDto).courseContext.languageId,
          canonicalForm: v.displaySnapshot?.canonicalForm || '',
          senseKey: v.displaySnapshot?.senseKey || 'default',
          meaningLabels: {
            ...(v.displaySnapshot?.meaningLabels?.vi ? { vi: v.displaySnapshot.meaningLabels.vi } : {}),
            ...(v.displaySnapshot?.meaningLabels?.en ? { en: v.displaySnapshot.meaningLabels.en } : {}),
          },
          phonetic: v.displaySnapshot?.phonetic || null,
          reading: v.displaySnapshot?.reading || null,
          romanization: v.displaySnapshot?.romanization || null,
          partOfSpeech: v.displaySnapshot?.partOfSpeech || null,
          example: v.displaySnapshot?.example || null,
        },
      })
    ),
  }));

  const isDirty = (
    titleVi !== persistedBaseline.titleVi ||
    titleEn !== persistedBaseline.titleEn ||
    changeSummary.trim().length > 0 ||
    (useV1Studio
      ? JSON.stringify(blocks) !== persistedBaseline.blocksJson
      : (paragraphs.length !== persistedBaseline.paragraphs.length ||
         paragraphs.some((p, i) => p.text !== persistedBaseline.paragraphs[i]))) ||
    exercises.length !== persistedBaseline.exerciseFingerprints.length ||
    exercises.some((ex, i) => {
      const currentFp = JSON.stringify({
        pos: ex.position,
        core: ex.isCore,
        type: ex.type,
        prompt: ex.promptData,
        grading: ex.gradingData,
        feedback: ex.feedbackData?.explanation ? { explanation: ex.feedbackData.explanation } : undefined,
      });
      return currentFp !== persistedBaseline.exerciseFingerprints[i];
    }) ||
    vocabulary.length !== persistedBaseline.vocabFingerprints.length ||
    vocabulary.some((v, i) => {
      const currentFp = JSON.stringify({
        pos: v.position,
        core: v.isCore,
        id: v.vocabularyId,
        display: {
          schemaVersion: 1,
          languageId: (initialLesson as any).courseContext?.languageId || '',
          canonicalForm: v.displayInfo.canonicalForm,
          senseKey: v.displayInfo.senseKey || 'default',
          meaningLabels: {
            ...(v.displayInfo.meaningVi ? { vi: v.displayInfo.meaningVi } : {}),
            ...(v.displayInfo.meaningEn ? { en: v.displayInfo.meaningEn } : {}),
          },
          phonetic: v.displayInfo.phonetic || null,
          reading: v.displayInfo.reading || null,
          romanization: v.displayInfo.romanization || null,
          partOfSpeech: v.displayInfo.partOfSpeech || null,
          example: v.displayInfo.example || null,
        },
      });
      return currentFp !== persistedBaseline.vocabFingerprints[i];
    })
  );

  // Exercise Modal State
  const [exerciseModalOpen, setExerciseModalOpen] = useState(false);
  const [assessmentMode, setAssessmentMode] = useState(false);
  const [assessmentBlueprints, setAssessmentBlueprints] = useState<AssessmentBlueprintDto[]>([]);
  const [assessmentItems, setAssessmentItems] = useState<TeacherAssessmentItemDto[]>([]);
  const [assessmentBlueprintId, setAssessmentBlueprintId] = useState('');
  const [assessmentSourceItemId, setAssessmentSourceItemId] = useState<string | null>(null);
  const [assessmentLoadError, setAssessmentLoadError] = useState<string | null>(null);
  const [assessmentSavePending, setAssessmentSavePending] = useState(false);
  const [assessmentSavedMessage, setAssessmentSavedMessage] = useState<string | null>(null);
  const [editingExerciseIndex, setEditingExerciseIndex] = useState<number | null>(null);
  const [exType, setExType] = useState<ExerciseType>('MCQ');
  const [exPosition, setExPosition] = useState(1);
  const [exIsCore, setExIsCore] = useState(true);
  const [exPrompt, setExPrompt] = useState('');
  const [exExplanation, setExExplanation] = useState('');
  // MCQ state
  const [mcqOptions, setMcqOptions] = useState<Array<{ id: string; text: string }>>([
    { id: 'opt_1', text: '' },
    { id: 'opt_2', text: '' },
  ]);
  const [mcqCorrectId, setMcqCorrectId] = useState('');
  // FILL_BLANK state
  const [fbSentence, setFbSentence] = useState('');
  const [fbAnswers, setFbAnswers] = useState('');
  const [fbCaseSensitive, setFbCaseSensitive] = useState(false);
  // REORDER state
  const [roCorrectOrder, setRoCorrectOrder] = useState('');
  const [roTokens, setRoTokens] = useState<Array<{ id: string; text: string }>>([
    { id: 'tok_1', text: '' },
    { id: 'tok_2', text: '' },
  ]);
  // LISTENING state
  const [lisAudioUrl, setLisAudioUrl] = useState('');
  const [lisUploading, setLisUploading] = useState(false);
  const [lisUploadError, setLisUploadError] = useState('');
  const [lisOptions, setLisOptions] = useState<Array<{ id: string; text: string }>>([
    { id: 'opt_1', text: '' },
    { id: 'opt_2', text: '' },
  ]);
  const [lisCorrectId, setLisCorrectId] = useState('opt_1');
  const [lisTranscript, setLisTranscript] = useState('');
  // GRAMMAR state
  const [grSource, setGrSource] = useState('');
  const [grTarget, setGrTarget] = useState('');
  const [grAnswers, setGrAnswers] = useState('');
  const [grCaseSensitive, setGrCaseSensitive] = useState(false);
  const [exerciseModalError, setExerciseModalError] = useState<string | null>(null);

  // Vocabulary Modal State
  const [vocabModalOpen, setVocabModalOpen] = useState(false);
  const [vocabTab, setVocabTab] = useState<'search' | 'create'>('search');
  const [vocabPosition, setVocabPosition] = useState(1);
  const [vocabIsCore, setVocabIsCore] = useState(true);
  // Search tab
  const [vocabSearchQuery, setVocabSearchQuery] = useState('');
  const [submitConfirmOpen, setSubmitConfirmOpen] = useState(false);
  const [vocabSearchResults, setVocabSearchResults] = useState<VocabularyOptionDto[]>([]);
  // Last query that completed a search, so the modal can show a "no results" state.
  const [vocabSearchedQuery, setVocabSearchedQuery] = useState<string | null>(null);
  const [isSearchingVocab, setIsSearchingVocab] = useState(false);
  const vocabSearchGeneration = useRef(0);
  const searchingVocabRef = useRef(false);
  const vocabSearchComposingRef = useRef(false);
  const [selectedVocabId, setSelectedVocabId] = useState<string | null>(null);
  const [selectedVocabOption, setSelectedVocabOption] = useState<VocabularyOptionDto | null>(null);
  // Create tab
  const [vocabCanonicalForm, setVocabCanonicalForm] = useState('');
  const [vocabSenseKey, setVocabSenseKey] = useState('default');
  const [vocabMeaningVi, setVocabMeaningVi] = useState('');
  const [vocabMeaningEn, setVocabMeaningEn] = useState('');
  const [vocabPhonetic, setVocabPhonetic] = useState('');
  const [vocabReading, setVocabReading] = useState('');
  const [vocabRomanization, setVocabRomanization] = useState('');
  const [vocabPartOfSpeech, setVocabPartOfSpeech] = useState('');
  const [vocabExample, setVocabExample] = useState('');
  const [vocabModalError, setVocabModalError] = useState<string | null>(null);
  // G16 duplicate warning candidates in Create tab
  const [vocabDuplicateCandidates, setVocabDuplicateCandidates] = useState<VocabularyOptionDto[]>([]);
  const [isCheckingVocabDuplicates, setIsCheckingVocabDuplicates] = useState(false);
  const [vocabDuplicateConfirmed, setVocabDuplicateConfirmed] = useState(false);
  const vocabDuplicateGeneration = useRef(0);

  useEffect(() => {
    setVocabDuplicateConfirmed(false);
  }, [vocabCanonicalForm, vocabSenseKey, vocabTab, vocabModalOpen]);

  useEffect(() => {
    if (!vocabModalOpen || vocabTab !== 'create') {
      vocabDuplicateGeneration.current++;
      setVocabDuplicateCandidates([]);
      setIsCheckingVocabDuplicates(false);
      return;
    }
    const q = vocabCanonicalForm.trim();
    if (!q) {
      vocabDuplicateGeneration.current++;
      setVocabDuplicateCandidates([]);
      setIsCheckingVocabDuplicates(false);
      return;
    }
    const generation = ++vocabDuplicateGeneration.current;
    const timer = setTimeout(async () => {
      setIsCheckingVocabDuplicates(true);
      try {
        const res = await fetch(
          `/api/teacher/lessons/${lesson.id}/vocabulary-options?q=${encodeURIComponent(q)}`,
          { headers: { Origin: window.location.origin } }
        );
        if (!res.ok) return;
        const data = await res.json();
        if (generation !== vocabDuplicateGeneration.current) return;
        const list = Array.isArray(data?.data) ? (data.data as VocabularyOptionDto[]) : [];
        setVocabDuplicateCandidates(
          list.filter((opt) => classifyVocabularyCandidateMatch(q, opt.canonicalForm) !== null)
        );
      } catch {
        // Non-blocking advisory check; ignore transient network errors.
      } finally {
        if (generation === vocabDuplicateGeneration.current) {
          setIsCheckingVocabDuplicates(false);
        }
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [vocabModalOpen, vocabTab, vocabCanonicalForm, lesson.id]);

  useEffect(() => {
    if (!sessionLost) return;
    const container = document.getElementById('appContainer');
    container?.setAttribute('inert', '');
    return () => container?.removeAttribute('inert');
  }, [sessionLost]);

  useEffect(() => {
    if ((!exerciseModalOpen && !vocabModalOpen) || sessionLost || forbidden) return;
    const dialog = document.getElementById(exerciseModalOpen ? 'exerciseModal' : 'vocabModal');
    const previous = document.activeElement as HTMLElement | null;
    const selector = 'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled)';
    (dialog?.querySelector(selector) as HTMLElement | null)?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isPendingRef.current && !assessmentSavePending) { event.preventDefault(); setExerciseModalOpen(false); setVocabModalOpen(false); }
      if (event.key !== 'Tab') return;
      const elements = Array.from(dialog?.querySelectorAll<HTMLElement>(selector) || []);
      const first = elements[0], last = elements.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener('keydown', keydown);
    return () => { document.removeEventListener('keydown', keydown); previous?.focus(); };
  }, [exerciseModalOpen, vocabModalOpen, sessionLost, forbidden, assessmentSavePending]);

  const isPendingRef = useRef(false);
  useEffect(() => {
    isPendingRef.current = isPending || isReloading;
  }, [isPending, isReloading]);

  const courseName = lesson.courseContext.names.vi || lesson.courseContext.names.en || 'Khóa học';
  const unitName = lesson.unitContext.names.vi || lesson.unitContext.names.en || lesson.unitContext.code;

  const handleAddParagraph = () => {
    if (paragraphs.length >= 50) return;
    setParagraphs((prev) => [...prev, { type: 'paragraph', text: '' }]);
  };

  const handleRemoveParagraph = (index: number) => {
    setParagraphs((prev) => prev.filter((_, i) => i !== index));
  };

  const handleParagraphChange = (index: number, text: string) => {
    setParagraphs((prev) => {
      const next = [...prev];
      next[index] = { type: 'paragraph', text };
      return next;
    });
  };

  // F5: chuyển các đoạn văn đang soạn (chưa lưu) thành khối TEXT để dùng chung
  // bộ render phía học viên (LessonContent) với Lesson Studio.
  const legacyPreviewBlocks: LessonBlock[] = useMemo(
    () =>
      paragraphs.map((p, idx) => ({
        blockKey: `legacy-preview-${idx + 1}`,
        type: 'TEXT' as const,
        position: idx + 1,
        schemaVersion: 1,
        content: {
          nodes: [
            {
              type: 'paragraph' as const,
              runs: [{ text: p.text }],
            },
          ],
        },
      })),
    [paragraphs]
  );

  const authFailed = (res: Response) => {
    if (res.status === 401) { setSessionLost(true); return true; }
    if (res.status === 403) { setForbidden(true); return true; }
    return false;
  };

  useEffect(() => {
    if (previewOnly) return;
    let active = true;
    const loadAssessmentAuthoring = async () => {
      setAssessmentLoadError(null);
      try {
        const [blueprintResponse, itemsResponse] = await Promise.all([
          fetch(`/api/teacher/lessons/${lesson.id}/assessment-blueprints`, { cache: 'no-store' }),
          fetch(`/api/teacher/lessons/${lesson.id}/assessment-items`, { cache: 'no-store' }),
        ]);
        if (!active) return;
        if (authFailed(blueprintResponse) || authFailed(itemsResponse)) return;
        const [blueprintBody, itemsBody] = await Promise.all([
          blueprintResponse.json().catch(() => ({})),
          itemsResponse.json().catch(() => ({})),
        ]);
        if (!blueprintResponse.ok || !itemsResponse.ok) {
          setAssessmentLoadError(blueprintBody?.error?.message || itemsBody?.error?.message || 'Không thể tải bài tập đánh giá.');
          return;
        }
        if (!active) return;
        const blueprints = Array.isArray(blueprintBody?.data) ? blueprintBody.data : [];
        setAssessmentBlueprints(blueprints);
        setAssessmentItems(Array.isArray(itemsBody?.data) ? itemsBody.data : []);
        setAssessmentBlueprintId((current) => current || blueprints[0]?.id || '');
      } catch {
        if (active) setAssessmentLoadError('Lỗi kết nối khi tải bài tập đánh giá.');
      }
    };
    void loadAssessmentAuthoring();
    return () => { active = false; };
  }, [lesson.id, lesson.highestRevision?.id, previewOnly]);

  const reconcile = (next: TeacherLessonDetailDto) => {
    if (!next || next.id !== lesson.id || !Array.isArray(next.revisions)) throw new Error('Invalid lesson response');
    setLesson(next);
    setTitleVi(next.currentDraft?.title.vi || '');
    setTitleEn(next.currentDraft?.title.en || '');
    setParagraphs(next.currentDraft?.contentBlocks.map((block) => ({ ...block })) || []);
    setChangeSummary('');

    const nextIsV1 =
      (next as any).contentSchemaVersion === 1 ||
      (next.currentDraft as any)?.contentSchemaVersion === 1;

    const nextBlocks: any[] = nextIsV1
      ? ((next as any).blocks as any[]) ||
        ((next.currentDraft as any)?.blocks as any[]) ||
        []
      : [];

    if (nextIsV1) {
      setBlocks(nextBlocks);
      setUseV1Studio(true);
    }

    if (Array.isArray(next.exercises)) {
      setExercises(
        next.exercises.map((ex) => ({
          localId: ex.id,
          sourceExerciseId: ex.id,
          position: ex.position,
          isCore: ex.isCore,
          type: ex.type,
          promptData: ex.promptData ? JSON.parse(JSON.stringify(ex.promptData)) : {},
          gradingData: ex.gradingData ? JSON.parse(JSON.stringify(ex.gradingData)) : {},
          feedbackData: ex.feedbackData ? JSON.parse(JSON.stringify(ex.feedbackData)) : undefined,
        }))
      );
    }
    if (Array.isArray(next.vocabulary)) {
      setVocabulary(
        next.vocabulary.map((v) => ({
          localId: v.id,
          sourceLinkId: v.id,
          vocabularyId: v.vocabularyId,
          position: v.position,
          isCore: v.isCore,
          displayInfo: {
            canonicalForm: v.displaySnapshot?.canonicalForm || '',
            senseKey: v.displaySnapshot?.senseKey || 'default',
            meaningVi: v.displaySnapshot?.meaningLabels?.vi,
            meaningEn: v.displaySnapshot?.meaningLabels?.en,
            phonetic: v.displaySnapshot?.phonetic,
            reading: v.displaySnapshot?.reading,
            romanization: v.displaySnapshot?.romanization,
            partOfSpeech: v.displaySnapshot?.partOfSpeech,
            example: v.displaySnapshot?.example,
          },
        }))
      );
    }

    setPersistedBaseline({
      titleVi: next.currentDraft?.title.vi || '',
      titleEn: next.currentDraft?.title.en || '',
      paragraphs: (next.currentDraft?.contentBlocks || []).map((b) => b.text),
      blocksJson: JSON.stringify(nextBlocks),
      exerciseFingerprints: (next.exercises || []).map((ex) =>
        JSON.stringify({
          pos: ex.position,
          core: ex.isCore,
          type: ex.type,
          prompt: ex.promptData,
          grading: ex.gradingData,
          feedback: ex.feedbackData?.explanation ? { explanation: ex.feedbackData.explanation } : undefined,
        })
      ),
      vocabFingerprints: (next.vocabulary || []).map((v) =>
        JSON.stringify({
          pos: v.position,
          core: v.isCore,
          id: v.vocabularyId,
          display: {
            schemaVersion: v.displaySnapshot?.schemaVersion || 1,
            languageId: v.displaySnapshot?.languageId || next.courseContext.languageId,
            canonicalForm: v.displaySnapshot?.canonicalForm || '',
            senseKey: v.displaySnapshot?.senseKey || 'default',
            meaningLabels: {
              ...(v.displaySnapshot?.meaningLabels?.vi ? { vi: v.displaySnapshot.meaningLabels.vi } : {}),
              ...(v.displaySnapshot?.meaningLabels?.en ? { en: v.displaySnapshot.meaningLabels.en } : {}),
            },
            phonetic: v.displaySnapshot?.phonetic || null,
            reading: v.displaySnapshot?.reading || null,
            romanization: v.displaySnapshot?.romanization || null,
            partOfSpeech: v.displaySnapshot?.partOfSpeech || null,
            example: v.displaySnapshot?.example || null,
          },
        })
      ),
    });
    setIsSuccessorEditing(false);
  };

  // --- Local Draft Backup & Recovery (T11) ---
  async function uploadListeningAudio(file: File | undefined) {
    if (!file) return;
    setLisUploadError('');
    // Check the size before sending so an oversize file fails instantly instead of after a long upload.
    if (file.size > MAX_AUDIO_BYTES) {
      setLisUploadError(AUDIO_TOO_LARGE_MESSAGE);
      return;
    }
    setLisUploading(true);
    try {
      const body = new FormData();
      body.append('file', file);
      const res = await fetch(`/api/teacher/lessons/${lesson.id}/audio`, { method: 'POST', body });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.url) {
        setLisUploadError(json?.error?.message || 'Không tải được tệp âm thanh. Vui lòng thử lại.');
        return;
      }
      setLisAudioUrl(json.url);
    } catch {
      setLisUploadError('Không tải được tệp âm thanh. Kiểm tra kết nối và thử lại.');
    } finally {
      setLisUploading(false);
    }
  }

  const backupStorageKey = `lingora_draft_backup_${account.id}_${lesson.id}`;
  // Timestamp of the backup this tab last wrote; another tab editing the same lesson shares the key.
  const lastBackupTimestampRef = useRef<number | null>(null);
  const backupMatchesCurrentRevision = Boolean(
    availableBackup &&
    availableBackup.data.baseRowVersion === lesson.rowVersion &&
    availableBackup.data.baseRevisionId === (lesson.highestRevision?.id || null)
  );

  // Check on mount for unsaved local backup
  useEffect(() => {
    if (typeof window === 'undefined' || !window.localStorage || previewOnly) return;
    try {
      const raw = window.localStorage.getItem(backupStorageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const isDifferent =
          (parsed.titleVi !== undefined && parsed.titleVi !== initialTitle.vi) ||
          (parsed.titleEn !== undefined && parsed.titleEn !== initialTitle.en) ||
          (typeof parsed.changeSummary === 'string' && parsed.changeSummary.trim().length > 0) ||
          (Array.isArray(parsed.blocks) && JSON.stringify(parsed.blocks) !== JSON.stringify(initialV1Blocks)) ||
          (Array.isArray(parsed.paragraphs) && JSON.stringify(parsed.paragraphs) !== JSON.stringify(initialBlocks)) ||
          (Array.isArray(parsed.exercises) && JSON.stringify(parsed.exercises) !== JSON.stringify(initExercises.map((ex) => ({
            localId: ex.id,
            sourceExerciseId: ex.id,
            position: ex.position,
            isCore: ex.isCore,
            type: ex.type,
            promptData: ex.promptData || {},
            gradingData: ex.gradingData || {},
            feedbackData: ex.feedbackData ? JSON.parse(JSON.stringify(ex.feedbackData)) : undefined,
          })))) ||
          (Array.isArray(parsed.vocabulary) && JSON.stringify(parsed.vocabulary) !== JSON.stringify(initVocabulary.map((v) => ({
            localId: v.id,
            sourceLinkId: v.id,
            vocabularyId: v.vocabularyId,
            position: v.position,
            isCore: v.isCore,
            displayInfo: {
              canonicalForm: v.displaySnapshot?.canonicalForm || '',
              senseKey: v.displaySnapshot?.senseKey || 'default',
              meaningVi: v.displaySnapshot?.meaningLabels?.vi,
              meaningEn: v.displaySnapshot?.meaningLabels?.en,
              phonetic: v.displaySnapshot?.phonetic,
              reading: v.displaySnapshot?.reading,
              romanization: v.displaySnapshot?.romanization,
              partOfSpeech: v.displaySnapshot?.partOfSpeech,
              example: v.displaySnapshot?.example,
            },
          }))));
        if (isDifferent && (
          Array.isArray(parsed.blocks) || Array.isArray(parsed.paragraphs) ||
          Array.isArray(parsed.exercises) || Array.isArray(parsed.vocabulary) ||
          typeof parsed.titleVi === 'string' || typeof parsed.titleEn === 'string' ||
          typeof parsed.changeSummary === 'string'
        )) {
          setAvailableBackup({
            timestamp: parsed.timestamp || Date.now(),
            data: parsed,
          });
        }
      }
    } catch {
      // Ignore corrupted localStorage
    }
  }, [backupStorageKey, previewOnly]);

  // Debounced auto-save backup when dirty
  useEffect(() => {
    if (typeof window === 'undefined' || !window.localStorage || previewOnly) return;
    if (!editorActuallyEditable || !isDirty) return;

    const timer = setTimeout(() => {
      try {
        const backupData = {
          timestamp: Date.now(),
          lessonId: lesson.id,
          baseRowVersion: lesson.rowVersion,
          baseRevisionId: lesson.highestRevision?.id || null,
          useV1Studio,
          titleVi,
          titleEn,
          blocks,
          paragraphs,
          exercises,
          vocabulary,
          changeSummary,
        };
        window.localStorage.setItem(backupStorageKey, JSON.stringify(backupData));
        lastBackupTimestampRef.current = backupData.timestamp;
      } catch {
        // LocalStorage quota or access error
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [backupStorageKey, lesson.id, lesson.rowVersion, lesson.highestRevision?.id, previewOnly, editorActuallyEditable, isDirty, useV1Studio, titleVi, titleEn, blocks, paragraphs, exercises, vocabulary, changeSummary]);

  const handleRestoreBackup = () => {
    if (!availableBackup?.data) return;
    const { data } = availableBackup;

    let restoredBlocks: TeacherLessonDetailDto['blocks'];
    if (Array.isArray(data.blocks)) {
      restoredBlocks = [];
      const serverBlocks = lesson.blocks ?? lesson.currentDraft?.blocks ?? [];
      const trustedLabels = new Map(
        serverBlocks
          .filter((block) => block.type === 'CHARACTER' && block.selectedLabel)
          .map((block) => [block.content.characterId.toLowerCase(), block.selectedLabel])
      );

      for (const block of data.blocks) {
        if (block?.type !== 'CHARACTER') {
          restoredBlocks.push(block);
          continue;
        }

        const { blockKey, type, position, schemaVersion, content } = block;
        const parsed = characterBlockAuthorInputSchema.safeParse({ blockKey, type, position, schemaVersion, content });
        if (!parsed.success) {
          handleDiscardBackup();
          setGeneralError('Bản sao lưu cục bộ chứa khối nội dung không hợp lệ hoặc đã bị lỗi. Đã khôi phục về trạng thái an toàn từ máy chủ.');
          return;
        }

        const selectedLabel = trustedLabels.get(parsed.data.content.characterId.toLowerCase());
        restoredBlocks.push({ ...parsed.data, selectedLabel });
      }
    }

    if (typeof data.titleVi === 'string') setTitleVi(data.titleVi);
    if (typeof data.titleEn === 'string') setTitleEn(data.titleEn);
    if (typeof data.useV1Studio === 'boolean') setUseV1Studio(data.useV1Studio);
    if (restoredBlocks) setBlocks(restoredBlocks);
    if (Array.isArray(data.paragraphs)) setParagraphs(data.paragraphs);
    if (Array.isArray(data.exercises)) setExercises(data.exercises);
    if (Array.isArray(data.vocabulary)) setVocabulary(data.vocabulary);
    if (typeof data.changeSummary === 'string') setChangeSummary(data.changeSummary);
    // The restored backup now belongs to this tab, so a successful save may clear it.
    lastBackupTimestampRef.current = typeof data.timestamp === 'number' ? data.timestamp : null;
    setAvailableBackup(null);
    setSuccessMessage('Đã khôi phục dữ liệu từ bản sao lưu cục bộ.');
  };

  const clearOwnBackup = () => {
    try {
      const raw = window.localStorage.getItem(backupStorageKey);
      const stored = raw ? JSON.parse(raw) : null;
      if (!stored || stored.timestamp === lastBackupTimestampRef.current) {
        window.localStorage.removeItem(backupStorageKey);
      }
    } catch {
      // Browser storage can be unavailable or hold corrupted data.
    }
    lastBackupTimestampRef.current = null;
    setAvailableBackup(null);
  };

  const handleDiscardBackup = () => {
    try {
      window.localStorage.removeItem(backupStorageKey);
    } catch {
      // Browser storage can be unavailable.
    }
    setAvailableBackup(null);
  };

  // Keyboard shortcut Ctrl+S / Cmd+S (T11)
  useEffect(() => {
    const handleSaveShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (
          !isPendingRef.current &&
          !isStaleConflict &&
          !sessionLost &&
          !forbidden &&
          editorActuallyEditable
        ) {
          const form = document.getElementById('lessonDraftForm') as HTMLFormElement | null;
          if (form) {
            form.requestSubmit();
          }
        }
      }
    };
    window.addEventListener('keydown', handleSaveShortcut);
    return () => window.removeEventListener('keydown', handleSaveShortcut);
  }, [editorActuallyEditable, isStaleConflict, sessionLost, forbidden]);

  // --- Review Comments (T10) ---
  const fetchComments = async () => {
    try {
      const res = await fetch(`/api/lessons/${lesson.id}/comments`, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        setComments(json.comments || json.data || []);
      }
    } catch {
      // Non-blocking
    }
  };

  useEffect(() => {
    if (!previewOnly) {
      void fetchComments();
    }
  }, [lesson.id, previewOnly]);

  const handleResolveComment = async (commentId: string, expectedRowVersion: string) => {
    try {
      const res = await fetch(`/api/lessons/${lesson.id}/comments/${commentId}/resolve`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Origin: window.location.origin,
        },
        body: JSON.stringify({ expectedRowVersion }),
      });
      if (res.ok) {
        const json = await res.json();
        const updated = json.data;
        setComments((prev) =>
          prev.map((c) => (c.id === commentId ? { ...c, ...updated, status: 'RESOLVED' } : c))
        );
      } else {
        const json = await res.json().catch(() => ({}));
        alert(json.error?.message || 'Không thể đánh dấu đã xử lý.');
        void fetchComments();
      }
    } catch {
      alert('Lỗi kết nối khi đánh dấu đã xử lý.');
    }
  };

  const handleReopenComment = async (commentId: string, expectedRowVersion: string) => {
    try {
      const res = await fetch(`/api/lessons/${lesson.id}/comments/${commentId}/reopen`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Origin: window.location.origin,
        },
        body: JSON.stringify({ expectedRowVersion }),
      });
      if (res.ok) {
        const json = await res.json();
        const updated = json.data;
        setComments((prev) =>
          prev.map((c) => (c.id === commentId ? { ...c, ...updated, status: 'OPEN' } : c))
        );
      } else {
        const json = await res.json().catch(() => ({}));
        alert(json.error?.message || 'Không thể mở lại nhận xét.');
        void fetchComments();
      }
    } catch {
      alert('Lỗi kết nối khi mở lại nhận xét.');
    }
  };

  // H8: ask for confirmation first — submitting locks the editor until review ends.
  const handleRequestSubmitForReview = () => {
    if (previewOnly || isPendingRef.current) return;
    if (isDirty) {
      setGeneralError('Vui lòng lưu bản nháp trước khi nộp duyệt.');
      return;
    }
    if (!highestRev) {
      setGeneralError('Chưa có bản sửa đổi nào để nộp duyệt.');
      return;
    }
    setSubmitConfirmOpen(true);
  };

  const handleSubmitForReview = async () => {
    if (previewOnly || isPendingRef.current) return;
    if (isDirty) {
      setGeneralError('Vui lòng lưu bản nháp trước khi nộp duyệt.');
      return;
    }
    if (!highestRev) {
      setGeneralError('Chưa có bản sửa đổi nào để nộp duyệt.');
      return;
    }

    setSubmitConfirmOpen(false);
    isPendingRef.current = true;
    setIsPending(true);
    setGeneralError(null);
    setSuccessMessage(null);
    setIsStaleConflict(false);

    try {
      const revVersion = (highestRev as any).rowVersion || '1';
      const res = await fetch(`/api/teacher/lessons/${lesson.id}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: window.location.origin,
        },
        body: JSON.stringify({
          revisionId: highestRev.id,
          expectedLessonRowVersion: lesson.rowVersion,
          expectedRevisionRowVersion: String(revVersion),
        }),
      });

      if (authFailed(res)) {
        setIsPending(false);
        isPendingRef.current = false;
        return;
      }

      const resData = await res.json().catch(() => ({}));
      if (!res.ok) {
        setIsPending(false);
        isPendingRef.current = false;
        if (res.status === 409) {
          setIsStaleConflict(true);
          setGeneralError(resData?.error?.message || 'Dữ liệu bài học đã bị thay đổi bởi tác vụ khác. Vui lòng tải lại dữ liệu mới nhất.');
          return;
        }
        setGeneralError(resData?.error?.message || 'Không thể nộp bài học để kiểm duyệt.');
        return;
      }

      setIsPending(false);
      isPendingRef.current = false;
      if (resData.data) {
        reconcile(resData.data);
      }
      setSuccessMessage('Đã nộp bài học để kiểm duyệt thành công.');
    } catch {
      setIsPending(false);
      isPendingRef.current = false;
      setGeneralError('Lỗi kết nối máy chủ khi nộp kiểm duyệt. Vui lòng thử lại.');
    }
  };

  // keepLocal=true only adopts the server's latest version token and keeps what the teacher typed,
  // so a save from a second tab can deliberately replace the other tab's change instead of losing its own.
  const handleReloadLatestToken = async (keepLocal = false) => {
    if (previewOnly || isPendingRef.current) return;
    isPendingRef.current = true;
    setIsReloading(true);
    setGeneralError(null);

    try {
      const res = await fetch(`/api/teacher/lessons/${lesson.id}`, {
        method: 'GET',
        headers: { Origin: window.location.origin },
      });

      if (authFailed(res)) return;
      if (!res.ok) {
        setGeneralError('Không thể tải dữ liệu mới nhất. Vui lòng thử lại sau.');
        setIsReloading(false);
        return;
      }

      const data = await res.json();
      const updatedLesson: TeacherLessonDetailDto = data.data;

      if (keepLocal) {
        if (!updatedLesson || updatedLesson.id !== lesson.id) throw new Error('Invalid lesson response');
        setLesson(updatedLesson);
      } else {
        reconcile(updatedLesson);
      }
      setIsStaleConflict(false);
      setGeneralError(null);
      setIsReloading(false);
      setSuccessMessage(keepLocal
        ? 'Đã cập nhật phiên bản mới nhất nhưng giữ nguyên nội dung bạn đang soạn. Khi bấm Lưu, nội dung này sẽ thay thế thay đổi từ phiên làm việc khác.'
        : 'Đã tải nội dung mới nhất. Hãy kiểm tra và chỉnh sửa trước khi lưu.');
    } catch {
      setGeneralError('Lỗi kết nối khi đồng bộ phiên bản mới nhất.');
      setIsReloading(false);
    } finally {
      isPendingRef.current = false;
      setIsReloading(false);
    }
  };

  // --- Exercise Handlers ---
  const handleOpenAddExercise = () => {
    if (isPendingRef.current || !editorActuallyEditable) return;
    setAssessmentMode(false);
    setAssessmentSourceItemId(null);
    setEditingExerciseIndex(null);
    setExType('MCQ');
    setRoCorrectOrder('');
    setExPosition(exercises.length + 1);
    setExIsCore(true);
    setExPrompt('');
    setExExplanation('');
    setMcqOptions([
      { id: 'opt_1', text: '' },
      { id: 'opt_2', text: '' },
    ]);
    setMcqCorrectId('');
    setExerciseModalError(null);
    setExerciseModalOpen(true);
  };

  const handleOpenEditExercise = (index: number) => {
    if (isPendingRef.current || !editorActuallyEditable) return;
    setAssessmentMode(false);
    setAssessmentSourceItemId(null);
    const ex = exercises[index];
    setEditingExerciseIndex(index);
    setExType(ex.type);
    setExPosition(ex.position);
    setExIsCore(ex.isCore);
    setExPrompt(ex.promptData?.prompt || '');
    setExExplanation(ex.feedbackData?.explanation || '');
    setExerciseModalError(null);

    // Populate type-specific fields
    if (ex.type === 'MCQ') {
      setMcqOptions(ex.promptData?.options || [{ id: 'opt_1', text: '' }, { id: 'opt_2', text: '' }]);
      setMcqCorrectId(ex.gradingData?.correctOptionId || 'opt_1');
    } else if (ex.type === 'FILL_BLANK') {
      setFbSentence(ex.promptData?.sentence || '');
      setFbAnswers(Array.isArray(ex.gradingData?.acceptedAnswers) ? ex.gradingData.acceptedAnswers.join('\n') : '');
      setFbCaseSensitive(!!ex.gradingData?.caseSensitive);
    } else if (ex.type === 'REORDER') {
      setRoTokens(ex.promptData?.tokens || [{ id: 'tok_1', text: '' }, { id: 'tok_2', text: '' }]);
      setRoCorrectOrder((ex.gradingData?.correctOrder || []).join('\n'));
    } else if (ex.type === 'LISTENING') {
      setLisAudioUrl(ex.promptData?.audioUrl || '');
      setLisOptions(ex.promptData?.options || [{ id: 'opt_1', text: '' }, { id: 'opt_2', text: '' }]);
      setLisCorrectId(ex.gradingData?.correctOptionId || 'opt_1');
      setLisTranscript(ex.gradingData?.transcript || '');
    } else if (ex.type === 'GRAMMAR') {
      setGrSource(ex.promptData?.sourceSentence || '');
      setGrTarget(ex.promptData?.targetPattern || '');
      setGrAnswers(Array.isArray(ex.gradingData?.acceptedAnswers) ? ex.gradingData.acceptedAnswers.join('\n') : '');
      setGrCaseSensitive(!!ex.gradingData?.caseSensitive);
    }

    setExerciseModalOpen(true);
  };

  const handleOpenAddAssessmentItem = () => {
    if (isPendingRef.current || !editorActuallyEditable || assessmentBlueprints.length === 0) return;
    setAssessmentSavedMessage(null);
    setAssessmentMode(true);
    setAssessmentSourceItemId(null);
    setEditingExerciseIndex(null);
    setExType('MCQ');
    setRoCorrectOrder('');
    setExPosition(1);
    setExIsCore(true);
    setExPrompt('');
    setExExplanation('');
    setMcqOptions([{ id: 'opt_1', text: '' }, { id: 'opt_2', text: '' }]);
    setMcqCorrectId('');
    setExerciseModalError(null);
    setExerciseModalOpen(true);
  };

  const handleOpenReviseAssessmentItem = (item: TeacherAssessmentItemDto) => {
    if (isPendingRef.current || !editorActuallyEditable) return;
    const promptData = item.promptData as any;
    const gradingData = item.gradingData as any;
    const feedbackData = item.feedbackData as any;
    setAssessmentSavedMessage(null);
    setAssessmentMode(true);
    setAssessmentSourceItemId(item.itemId);
    setAssessmentBlueprintId(item.blueprintId);
    setEditingExerciseIndex(null);
    setExType(item.type);
    setExPosition(1);
    setExIsCore(true);
    setExPrompt(promptData?.prompt || '');
    setExExplanation(feedbackData?.explanation || '');
    if (item.type === 'MCQ') {
      setMcqOptions(promptData?.options || [{ id: 'opt_1', text: '' }, { id: 'opt_2', text: '' }]);
      setMcqCorrectId(gradingData?.correctOptionId || 'opt_1');
    } else if (item.type === 'FILL_BLANK') {
      setFbSentence(promptData?.sentence || '');
      setFbAnswers(Array.isArray(gradingData?.acceptedAnswers) ? gradingData.acceptedAnswers.join('\n') : '');
      setFbCaseSensitive(!!gradingData?.caseSensitive);
    } else if (item.type === 'REORDER') {
      setRoTokens(promptData?.tokens || [{ id: 'tok_1', text: '' }, { id: 'tok_2', text: '' }]);
      setRoCorrectOrder((gradingData?.correctOrder || []).join('\n'));
    } else if (item.type === 'LISTENING') {
      setLisAudioUrl(promptData?.audioUrl || '');
      setLisOptions(promptData?.options || [{ id: 'opt_1', text: '' }, { id: 'opt_2', text: '' }]);
      setLisCorrectId(gradingData?.correctOptionId || 'opt_1');
      setLisTranscript(gradingData?.transcript || '');
    } else if (item.type === 'GRAMMAR') {
      setGrSource(promptData?.sourceSentence || '');
      setGrTarget(promptData?.targetPattern || '');
      setGrAnswers(Array.isArray(gradingData?.acceptedAnswers) ? gradingData.acceptedAnswers.join('\n') : '');
      setGrCaseSensitive(!!gradingData?.caseSensitive);
    }
    setExerciseModalError(null);
    setExerciseModalOpen(true);
  };

  const handleSwitchExerciseType = (newType: ExerciseType) => {
    setExType(newType);
    setRoCorrectOrder('');
    setExerciseModalError(null);
    // Reset type specific fields completely to avoid submitting stale fields
    if (newType === 'MCQ') {
      setMcqOptions([
        { id: 'opt_1', text: '' },
        { id: 'opt_2', text: '' },
      ]);
      setMcqCorrectId('');
    } else if (newType === 'FILL_BLANK') {
      setFbSentence('');
      setFbAnswers('');
      setFbCaseSensitive(false);
    } else if (newType === 'REORDER') {
      setRoTokens([
        { id: 'tok_1', text: '' },
        { id: 'tok_2', text: '' },
      ]);
    } else if (newType === 'LISTENING') {
      setLisAudioUrl('');
      setLisOptions([
        { id: 'opt_1', text: '' },
        { id: 'opt_2', text: '' },
      ]);
      setLisCorrectId('opt_1');
      setLisTranscript('');
    } else if (newType === 'GRAMMAR') {
      setGrSource('');
      setGrTarget('');
      setGrAnswers('');
      setGrCaseSensitive(false);
    }
  };

  const handleRemoveExercise = (index: number) => {
    if (isPendingRef.current || !editorActuallyEditable) return;
    setExercises((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveExerciseModal = async (e: React.FormEvent) => {
    e.preventDefault();
    setExerciseModalError(null);

    const trimmedPrompt = exPrompt.trim();
    if (!trimmedPrompt) {
      setExerciseModalError('Vui lòng nhập câu hỏi / yêu cầu bài tập.');
      return;
    }

    let promptData: any = {};
    let gradingData: any = {};

    if (exType === 'MCQ') {
      if (mcqOptions.length < 2 || mcqOptions.length > 10) {
        setExerciseModalError('Bài tập trắc nghiệm cần có từ 2 đến 10 lựa chọn.');
        return;
      }
      for (const opt of mcqOptions) {
        if (!opt.text.trim()) {
          setExerciseModalError('Tất cả các lựa chọn trắc nghiệm phải có nội dung.');
          return;
        }
      }
      if (!mcqOptions.some((o) => o.id === mcqCorrectId)) {
        setExerciseModalError('Vui lòng chọn đáp án đúng.');
        return;
      }
      promptData = {
        prompt: trimmedPrompt,
        options: mcqOptions.map((o) => ({ id: o.id, text: o.text.trim() })),
      };
      gradingData = {
        correctOptionId: mcqCorrectId,
      };
    } else if (exType === 'FILL_BLANK') {
      const sentence = fbSentence.trim();
      const occurrences = (sentence.match(/____/g) || []).length;
      if (occurrences !== 1) {
        setExerciseModalError('Câu điền chỗ trống phải chứa đúng một ký tự ____ (4 dấu gạch dưới).');
        return;
      }
      const answers = fbAnswers
        .split(/\n/)
        .map((a) => a.trim())
        .filter(Boolean);
      if (answers.length === 0) {
        setExerciseModalError('Vui lòng nhập ít nhất một đáp án được chấp nhận.');
        return;
      }
      promptData = {
        prompt: trimmedPrompt,
        sentence,
      };
      gradingData = {
        acceptedAnswers: answers,
        caseSensitive: fbCaseSensitive,
      };
    } else if (exType === 'REORDER') {
      if (roTokens.length < 2 || roTokens.length > 30) {
        setExerciseModalError('Bài tập sắp xếp cần từ 2 đến 30 từ/cụm từ.');
        return;
      }
      for (const tok of roTokens) {
        if (!tok.text.trim()) {
          setExerciseModalError('Tất cả các thành phần sắp xếp phải có nội dung.');
          return;
        }
      }
      promptData = {
        prompt: trimmedPrompt,
        tokens: roTokens.map((t) => ({ id: t.id, text: t.text.trim() })),
      };
      const order = roCorrectOrder.trim() ? roCorrectOrder.split(/\n/).map(s => s.trim()).filter(Boolean) : roTokens.map(t => t.id);
      if (order.length !== roTokens.length || new Set(order).size !== roTokens.length || !roTokens.every(t => order.includes(t.id))) {
        setExerciseModalError('Thứ tự đáp án phải chứa mỗi mã token đúng một lần.');
        return;
      }
      gradingData = { correctOrder: order };
    } else if (exType === 'LISTENING') {
      const audioUrl = lisAudioUrl.trim();
      if (!isValidAudioReferenceUrl(audioUrl)) {
        setExerciseModalError('Liên kết âm thanh phải là URL HTTPS công khai hợp lệ (không kèm cổng tùy chỉnh, tham số truy vấn hoặc IP).');
        return;
      }
      if (lisOptions.length < 2 || lisOptions.length > 10) {
        setExerciseModalError('Bài tập nghe cần có từ 2 đến 10 lựa chọn.');
        return;
      }
      for (const opt of lisOptions) {
        if (!opt.text.trim()) {
          setExerciseModalError('Tất cả các lựa chọn phải có nội dung.');
          return;
        }
      }
      if (!lisOptions.some((o) => o.id === lisCorrectId)) {
        setExerciseModalError('Vui lòng chọn đáp án đúng.');
        return;
      }
      promptData = {
        prompt: trimmedPrompt,
        audioUrl,
        options: lisOptions.map((o) => ({ id: o.id, text: o.text.trim() })),
      };
      gradingData = {
        correctOptionId: lisCorrectId,
        ...(lisTranscript.trim() ? { transcript: lisTranscript.trim() } : {}),
      };
    } else if (exType === 'GRAMMAR') {
      const sourceSentence = grSource.trim();
      const targetPattern = grTarget.trim();
      if (!sourceSentence || !targetPattern) {
        setExerciseModalError('Vui lòng nhập câu gốc và mẫu câu ngữ pháp.');
        return;
      }
      const answers = grAnswers
        .split(/\n/)
        .map((a) => a.trim())
        .filter(Boolean);
      if (answers.length === 0) {
        setExerciseModalError('Vui lòng nhập ít nhất một đáp án đúng cho bài tập ngữ pháp.');
        return;
      }
      promptData = {
        prompt: trimmedPrompt,
        sourceSentence,
        targetPattern,
      };
      gradingData = {
        acceptedAnswers: answers,
        caseSensitive: grCaseSensitive,
      };
    }

    if (assessmentMode) {
      const expectedRevisionId = lesson.highestRevision?.id;
      if (!assessmentBlueprintId || !expectedRevisionId) {
        setExerciseModalError('Chọn khung đánh giá và bảo đảm bản nháp đã có mã định danh trước khi lưu.');
        return;
      }
      if (!editorActuallyEditable) {
        setExerciseModalError('Chỉ có thể biên soạn bài tập đánh giá trong bản nháp đang mở.');
        return;
      }
      setAssessmentSavePending(true);
      try {
        const response = await fetch(`/api/teacher/lessons/${lesson.id}/assessment-items`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Origin: window.location.origin },
          body: JSON.stringify({
            blueprintId: assessmentBlueprintId,
            sourceItemId: assessmentSourceItemId,
            type: exType,
            promptData,
            gradingData,
            feedbackData: exExplanation.trim() ? { explanation: exExplanation.trim() } : null,
            expectedRevisionId,
          }),
        });
        const body = await response.json().catch(() => ({}));
        if (authFailed(response)) return;
        if (!response.ok || !body?.data) {
          setExerciseModalError(body?.error?.message || 'Không thể lưu bài tập đánh giá.');
          return;
        }
        const saved = body.data as TeacherAssessmentItemDto;
        setAssessmentItems((previous) => [...previous, saved]);
        setAssessmentLoadError(null);
        setAssessmentSavedMessage(`Đã lưu bản sửa đổi bài tập #${saved.revisionNo}.`);
        setExerciseModalOpen(false);
      } catch {
        setExerciseModalError('Lỗi kết nối khi lưu bài tập đánh giá. Hãy thử lại.');
      } finally {
        setAssessmentSavePending(false);
      }
      return;
    }

    const stagedItem: StagedExercise = {
      localId:
        editingExerciseIndex !== null
          ? exercises[editingExerciseIndex].localId
          : Math.random().toString(),
      sourceExerciseId:
        editingExerciseIndex !== null
          ? exercises[editingExerciseIndex].sourceExerciseId
          : undefined,
      position: Number(exPosition) || exercises.length + 1,
      isCore: exIsCore,
      type: exType,
      promptData,
      gradingData,
      feedbackData: exExplanation.trim() ? { explanation: exExplanation.trim() } : undefined,
    };

    if (editingExerciseIndex !== null) {
      setExercises((prev) => {
        const next = [...prev];
        next[editingExerciseIndex] = stagedItem;
        return next;
      });
    } else {
      setExercises((prev) => [...prev, stagedItem]);
    }

    setExerciseModalOpen(false);
  };

  // --- Vocabulary Handlers ---
  const handleOpenAddVocabulary = () => {
    if (isPendingRef.current || !editorActuallyEditable) return;
    vocabSearchGeneration.current++;
    setVocabTab('search');
    setVocabPosition(vocabulary.length + 1);
    setVocabIsCore(true);
    setVocabSearchQuery('');
    setVocabSearchResults([]);
    setVocabSearchedQuery(null);
    setSelectedVocabId(null);
    setSelectedVocabOption(null);
    setVocabCanonicalForm('');
    setVocabSenseKey('default');
    setVocabMeaningVi('');
    setVocabMeaningEn('');
    setVocabPhonetic('');
    setVocabReading('');
    setVocabRomanization('');
    setVocabPartOfSpeech('');
    setVocabExample('');
    setVocabModalError(null);
    setVocabDuplicateCandidates([]);
    setVocabDuplicateConfirmed(false);
    setVocabModalOpen(true);
  };

  const handleReuseDuplicateVocabulary = (opt: VocabularyOptionDto) => {
    setVocabModalError(null);
    const pos = Number(vocabPosition) || vocabulary.length + 1;
    const item: StagedVocabulary = {
      localId: Math.random().toString(),
      vocabularyId: opt.id,
      position: pos,
      isCore: vocabIsCore,
      displayInfo: {
        canonicalForm: opt.canonicalForm,
        senseKey: opt.senseKey,
        meaningVi: opt.meaningLabels?.vi,
        meaningEn: opt.meaningLabels?.en,
        phonetic: opt.phonetic || undefined,
        reading: opt.reading || undefined,
        romanization: opt.romanization || undefined,
        partOfSpeech: opt.partOfSpeech || undefined,
        example: opt.example || undefined,
      },
    };
    setVocabulary((prev) => [...prev, item]);
    setVocabModalOpen(false);
  };

  const handleSearchVocabulary = async () => {
    const q = vocabSearchQuery.trim();
    if (!q || searchingVocabRef.current) return;
    const generation = ++vocabSearchGeneration.current;
    searchingVocabRef.current = true;
    setSelectedVocabId(null); setSelectedVocabOption(null); setVocabSearchResults([]);
    setVocabSearchedQuery(null);
    setIsSearchingVocab(true);
    setVocabModalError(null);
    try {
      const res = await fetch(
        `/api/teacher/lessons/${lesson.id}/vocabulary-options?q=${encodeURIComponent(q)}`,
        { headers: { Origin: window.location.origin } }
      );
      if (authFailed(res)) return;
      if (!res.ok) {
        setVocabModalError('Không thể tìm kiếm từ vựng. Vui lòng thử lại.');
        return;
      }
      const data = await res.json();
      if (generation === vocabSearchGeneration.current) {
        setVocabSearchResults(Array.isArray(data.data) ? data.data : []);
        setVocabSearchedQuery(q);
      }
    } catch {
      setVocabModalError('Lỗi kết nối khi tìm kiếm từ vựng.');
    } finally {
      searchingVocabRef.current = false;
      setIsSearchingVocab(false);
    }
  };

  const handleRemoveVocabulary = (index: number) => {
    if (isPendingRef.current || !editorActuallyEditable) return;
    setVocabulary((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveVocabularyModal = (e: React.FormEvent) => {
    e.preventDefault();
    setVocabModalError(null);

    const pos = Number(vocabPosition) || vocabulary.length + 1;

    if (vocabTab === 'search') {
      if (!selectedVocabId || !selectedVocabOption) {
        setVocabModalError('Vui lòng tìm kiếm và chọn một từ vựng có sẵn.');
        return;
      }
      const item: StagedVocabulary = {
        localId: Math.random().toString(),
        vocabularyId: selectedVocabId,
        position: pos,
        isCore: vocabIsCore,
        displayInfo: {
          canonicalForm: selectedVocabOption.canonicalForm,
          senseKey: selectedVocabOption.senseKey,
          meaningVi: selectedVocabOption.meaningLabels?.vi,
          meaningEn: selectedVocabOption.meaningLabels?.en,
          phonetic: selectedVocabOption.phonetic || undefined,
          reading: selectedVocabOption.reading || undefined,
          romanization: selectedVocabOption.romanization || undefined,
          partOfSpeech: selectedVocabOption.partOfSpeech || undefined,
          example: selectedVocabOption.example || undefined,
        },
      };
      setVocabulary((prev) => [...prev, item]);
      setVocabModalOpen(false);
    } else {
      const canonicalForm = vocabCanonicalForm.trim();
      const senseKey = vocabSenseKey.trim() || 'default';
      const vi = vocabMeaningVi.trim();
      const en = vocabMeaningEn.trim();

      if (!canonicalForm) {
        setVocabModalError('Vui lòng nhập từ / cụm từ gốc.');
        return;
      }
      if (!vi && !en) {
        setVocabModalError('Vui lòng nhập ít nhất một nghĩa (tiếng Việt hoặc tiếng Anh).');
        return;
      }

      const trimmedReading = isJapaneseCourse ? vocabReading.trim() : '';
      const trimmedRomanization = isJapaneseCourse ? vocabRomanization.trim() : '';
      if (isJapaneseCourse && trimmedReading && !isValidJapaneseReading(trimmedReading)) {
        setVocabModalError('Cách đọc tiếng Nhật chỉ được chứa hiragana, katakana, dấu kéo dài (ー), dấu chấm giữa (・) và khoảng trắng.');
        return;
      }
      if (isJapaneseCourse && trimmedRomanization && !isValidRomanization(trimmedRomanization)) {
        setVocabModalError('Phiên âm Latin chỉ được chứa ký tự Latin, dấu nối và khoảng trắng.');
        return;
      }

      const normalizedSense = senseKey.toLowerCase();
      const matchingStaged = vocabulary.filter(
        (v) =>
          classifyVocabularyCandidateMatch(canonicalForm, v.displayInfo.canonicalForm) !== null &&
          (v.displayInfo.senseKey || 'default').trim().toLowerCase() === normalizedSense
      );
      if (matchingStaged.length > 0) {
        setVocabModalError(`Từ "${matchingStaged[0].displayInfo.canonicalForm}" với nét nghĩa "${senseKey}" đã có trong bài học hiện tại.`);
        return;
      }

      const sameSenseCatalogExact = vocabDuplicateCandidates.find(
        (c) =>
          classifyVocabularyCandidateMatch(canonicalForm, c.canonicalForm) === 'exact' &&
          (c.senseKey || 'default').trim().toLowerCase() === normalizedSense
      );
      if (sameSenseCatalogExact) {
        setVocabModalError(`Từ "${sameSenseCatalogExact.canonicalForm}" (nét nghĩa "${sameSenseCatalogExact.senseKey}") đã có trong kho từ vựng của ngôn ngữ này. Hãy bấm "Dùng từ này" để tái sử dụng hoặc đổi ô "Nét nghĩa".`);
        return;
      }

      const sameSenseCatalogVariant = vocabDuplicateCandidates.find((c) => {
        const kind = classifyVocabularyCandidateMatch(canonicalForm, c.canonicalForm);
        return (
          (kind === 'variant' || kind === 'diacritic') &&
          (c.senseKey || 'default').trim().toLowerCase() === normalizedSense
        );
      });
      if (sameSenseCatalogVariant && !vocabDuplicateConfirmed) {
        setVocabModalError(`Đã có từ gần giống "${sameSenseCatalogVariant.canonicalForm}" với cùng nét nghĩa "${sameSenseCatalogVariant.senseKey}". Hãy bấm "Dùng từ này", đổi nét nghĩa, hoặc đánh dấu xác nhận tạo mục từ riêng.`);
        return;
      }

      const item: StagedVocabulary = {
        localId: Math.random().toString(),
        create: {
          canonicalForm,
          senseKey,
          meaningLabels: {
            ...(vi ? { vi } : {}),
            ...(en ? { en } : {}),
          },
          phonetic: vocabPhonetic.trim() || undefined,
          ...(isJapaneseCourse && trimmedReading ? { reading: trimmedReading } : {}),
          ...(isJapaneseCourse && trimmedRomanization ? { romanization: trimmedRomanization } : {}),
          partOfSpeech: vocabPartOfSpeech.trim() || undefined,
          example: vocabExample.trim() || undefined,
        },
        position: pos,
        isCore: vocabIsCore,
        displayInfo: {
          canonicalForm,
          senseKey,
          meaningVi: vi || undefined,
          meaningEn: en || undefined,
          phonetic: vocabPhonetic.trim() || undefined,
          ...(isJapaneseCourse && trimmedReading ? { reading: trimmedReading } : {}),
          ...(isJapaneseCourse && trimmedRomanization ? { romanization: trimmedRomanization } : {}),
          partOfSpeech: vocabPartOfSpeech.trim() || undefined,
          example: vocabExample.trim() || undefined,
        },
      };
      setVocabulary((prev) => [...prev, item]);
      setVocabModalOpen(false);
    }
  };

  // --- Submit All Draft Content ---
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPendingRef.current || isStaleConflict || sessionLost || forbidden || !editorActuallyEditable) return;

    setGeneralError(null);
    setTitleError(null);
    setSuccessMessage(null);
    setIsStaleConflict(false);

    const trimmedVi = titleVi.trim();
    const trimmedEn = titleEn.trim();

    if (!trimmedVi && !trimmedEn) {
      setTitleError('Ít nhất một ngôn ngữ (tiếng Việt hoặc tiếng Anh) phải có tiêu đề.');
      return;
    }

    setIsPending(true);
    isPendingRef.current = true;

    try {
      const payloadTitle = { vi: trimmedVi, en: trimmedEn };

      const payload: any = {
        title: payloadTitle,
        changeSummary: changeSummary.trim() || undefined,
        expectedRowVersion: lesson.rowVersion,
        expectedRevisionId: lesson.highestRevision?.id || null,
        exercises: exercises.map((ex) => {
          const item: any = {
            position: ex.position,
            isCore: ex.isCore,
            type: ex.type,
            promptData: ex.promptData,
            gradingData: ex.gradingData,
          };
          if (ex.sourceExerciseId) {
            item.sourceExerciseId = ex.sourceExerciseId;
          }
          if (ex.feedbackData?.explanation) {
            item.feedbackData = { explanation: ex.feedbackData.explanation };
          }
          return item;
        }),
        vocabulary: vocabulary.map((v) => {
          const item: any = {
            position: v.position,
            isCore: v.isCore,
          };
          if (v.sourceLinkId) {
            item.sourceLinkId = v.sourceLinkId;
          } else if (v.vocabularyId) {
            item.vocabularyId = v.vocabularyId;
          } else if (v.create) {
            item.create = v.create;
          }
          return item;
        }),
      };

      if (useV1Studio) {
        for (const b of blocks) {
          if (b.type === 'CHARACTER') {
            const parsed = characterBlockAuthorInputContentSchema.safeParse(b.content);
            if (!parsed.success) {
              setGeneralError('Vui lòng chọn ký tự hợp lệ và kiểm tra cấu hình cho tất cả các khối ký tự trước khi lưu.');
              setIsPending(false);
              isPendingRef.current = false;
              return;
            }
          }
        }
        payload.contentSchemaVersion = 1;
        payload.blocks = blocks.map((b) => {
          if (b.type === 'CHARACTER') {
            const parsed = characterBlockAuthorInputContentSchema.parse(b.content);
            return {
              blockKey: b.blockKey,
              type: 'CHARACTER' as const,
              position: b.position,
              schemaVersion: b.schemaVersion ?? 1,
              content: {
                characterId: parsed.characterId,
                showMeaning: parsed.showMeaning,
                showReading: parsed.showReading,
                showStrokeAnimation: parsed.showStrokeAnimation,
                guidedWriting: parsed.guidedWriting,
              },
            };
          }
          return b;
        });
      } else {
        payload.contentBlocks = paragraphs.map((p) => ({
          type: 'paragraph' as const,
          text: p.text,
        }));
      }

      const res = await fetch(`/api/teacher/lessons/${lesson.id}/draft`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Origin: window.location.origin,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));

      if (authFailed(res)) { setIsPending(false); isPendingRef.current = false; return; }
      if (!res.ok) {
        setIsPending(false);
        isPendingRef.current = false;
        const errCode = data?.error?.code;
        const errMsg = data?.error?.message || 'Có lỗi xảy ra khi lưu bản nháp.';

        if (errCode === 'STALE_LESSON' || errCode === 'REVISION_CONFLICT') {
          setIsStaleConflict(true);
          setGeneralError('Dữ liệu bài học đã bị thay đổi bởi phiên làm việc khác. Vui lòng tải lại phiên bản mới nhất trước khi lưu.');
        } else if (errCode === 'UNSUPPORTED_DRAFT_CONTENT') {
          setGeneralError(errMsg);
          setLesson((previous) => ({ ...previous, isEditable: false, editabilityReason: errMsg }));
        } else if (errCode === 'DRAFT_NOT_EDITABLE') {
          setGeneralError(errMsg);
          setLesson((previous) => ({ ...previous, isEditable: false, editabilityReason: errMsg }));
        } else {
          setGeneralError(errMsg);
        }
        return;
      }

      const updated: TeacherLessonDetailDto = data.data;
      reconcile(updated);
      setIsPending(false);
      isPendingRef.current = false;

      // Clear this tab's backup on successful server save, but keep one another tab wrote since.
      clearOwnBackup();
      void fetchComments();

      const newRevNo = updated.highestRevision?.revisionNo || 1;
      setSuccessMessage(`Đã lưu bản nháp thành công (Bản sửa đổi #${newRevNo}).`);
    } catch {
      setIsPending(false);
      isPendingRef.current = false;
      setGeneralError('Lỗi kết nối máy chủ khi lưu bản nháp. Vui lòng thử lại.');
    }
  };

  if (forbidden) return <AccessDeniedView accountId={account.id} message="Tài khoản không còn quyền truy cập bài học. Vui lòng đăng xuất." />;

  return (
    <div className="page-content" style={{ maxWidth: useV1Studio ? '1200px' : '960px', margin: '0 auto', boxSizing: 'border-box' }}>
      {/* Return link */}
      <nav className="catalog-breadcrumbs" style={{ marginBottom: '16px' }}>
        <a
          href={previewOnly ? '/teacher-preview' : '/my-lessons'}
          className="breadcrumb-link"
          id="btnBackToMyLessons"
          aria-disabled={isPending || isReloading}
          onClick={(e) => {
            if (isPendingRef.current) e.preventDefault();
          }}
        >
          &larr; {previewOnly ? 'Quay lại danh sách preview' : 'Quay lại danh sách bài học'}
        </a>
      </nav>

      {/* Header & context info */}
      <div
        className="editor-header"
        style={{
          borderBottom: '1px solid #e2e8f0',
          paddingBottom: '16px',
          marginBottom: '20px',
        }}
      >
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap' }}>
          <span className="badge" style={{ background: '#e0e7ff', color: '#3730a3', fontSize: '12px', padding: '2px 8px', borderRadius: '4px' }}>
            Khóa học: {courseName}
          </span>
          <span className="badge" style={{ background: '#f1f5f9', color: '#334155', fontSize: '12px', padding: '2px 8px', borderRadius: '4px' }}>
            Đơn vị: {lesson.unitContext.code}
          </span>
          {highestRev && (
            <span className="badge" style={{ background: '#f3e8ff', color: '#6b21a8', fontSize: '12px', padding: '2px 8px', borderRadius: '4px' }} id="badgeRevisionNo">
              Bản sửa đổi: #{highestRev.revisionNo}
            </span>
          )}
          <span className="badge" style={{ background: '#e2e8f0', color: '#1e293b', fontSize: '12px', padding: '2px 8px', borderRadius: '4px' }} id="badgeRevisionStatus">
            Trạng thái: {getWorkflowStatusLabel(currentStatus)}
          </span>
        </div>

        <h1 className="page-title" id="draftEditorTitle" style={{ fontSize: '24px' }}>
          Soạn thảo nội dung — Bài học #{lesson.position}
        </h1>
        <p className="page-description" style={{ margin: 0 }} id="draftEditorContextLine">
          Chương: {unitName} · Khóa: {courseName}
        </p>
        <p className="page-description" style={{ margin: '4px 0 0' }}>
          Soạn các đoạn văn, bài tập và từ vựng, sau đó lưu bản nháp nguyên khối.
        </p>
        {previewOnly && (
          <p role="note" className="page-description" style={{ marginTop: '8px' }}>
            Chế độ xem trước local — dữ liệu minh họa, các thay đổi không được lưu.
          </p>
        )}
      </div>

      {/* Changes Requested Banner */}
      {currentStatus === 'CHANGES_REQUESTED' && (
        <div
          className="form-error-banner"
          role="alert"
          id="changeRequestFeedbackBanner"
          style={{
            background: '#fffbeb',
            border: '1px solid #f59e0b',
            color: '#b45309',
            padding: '16px',
            borderRadius: '8px',
            marginBottom: '20px',
          }}
        >
          <div style={{ fontWeight: 600, marginBottom: '4px' }}>
            Yêu cầu chỉnh sửa từ Quản trị viên
          </div>
          {lesson.latestFeedback?.comment && (
            <div id="feedbackCommentText" style={{ marginTop: '4px', fontStyle: 'italic' }}>
              Ý kiến phản hồi: {lesson.latestFeedback.comment}
            </div>
          )}
          {!isSuccessorEditing && (
            <div style={{ marginTop: '12px' }}>
              <button
                type="button"
                className="btn btn-primary"
                id="btnRequestChangesEdit"
                onClick={() => setIsSuccessorEditing(true)}
                disabled={isPending || isReloading}
              >
                Chỉnh sửa lại
              </button>
            </div>
          )}
        </div>
      )}

      {/* Published Notice Banner */}
      {currentStatus === 'PUBLISHED' && (
        <div
          role="status"
          id="publishedNoticeBanner"
          style={{
            background: '#eff6ff',
            border: '1px solid #93c5fd',
            color: '#1d4ed8',
            padding: '16px',
            borderRadius: '8px',
            marginBottom: '20px',
          }}
        >
          <div style={{ fontWeight: 600, marginBottom: '4px' }}>
            Bài học đã xuất bản
          </div>
          <div>Bản sửa đổi này đã được xuất bản và đang hoạt động.</div>
          {!isSuccessorEditing && (
            <div style={{ marginTop: '12px' }}>
              <button
                type="button"
                className="btn btn-secondary"
                id="btnCreateSuccessor"
                onClick={() => setIsSuccessorEditing(true)}
                disabled={isPending || isReloading}
              >
                Tạo bản nháp mới
              </button>
            </div>
          )}
        </div>
      )}

      {/* In Review Notice */}
      {currentStatus === 'IN_REVIEW' && (
        <div
          role="status"
          id="inReviewNotice"
          style={{
            background: '#eff6ff',
            border: '1px solid #93c5fd',
            color: '#1e40af',
            padding: '16px',
            borderRadius: '8px',
            marginBottom: '20px',
          }}
        >
          <div style={{ fontWeight: 600 }}>Bài học đang chờ duyệt</div>
          <div style={{ fontSize: '14px', marginTop: '4px' }}>
            Nội dung đã được nộp và đang chờ Quản trị viên xem xét.
          </div>
        </div>
      )}

      {/* Approved Notice */}
      {currentStatus === 'APPROVED' && (
        <div
          role="status"
          id="approvedNotice"
          style={{
            background: '#eff6ff',
            border: '1px solid #93c5fd',
            color: '#1E40AF',
            padding: '16px',
            borderRadius: '8px',
            marginBottom: '20px',
          }}
        >
          <div style={{ fontWeight: 600 }}>Bài học đã được duyệt</div>
          <div style={{ fontSize: '14px', marginTop: '4px' }}>
            Bản sửa đổi đã được duyệt và đang chờ xuất bản.
          </div>
        </div>
      )}

      {/* Read-only Alert when not editable and not handled by above banners */}
      {!previewOnly && !lesson.isEditable && !isSuccessorEditing && currentStatus !== 'CHANGES_REQUESTED' && currentStatus !== 'PUBLISHED' && currentStatus !== 'IN_REVIEW' && currentStatus !== 'APPROVED' && (
        <div
          className="form-error-banner"
          role="alert"
          id="readOnlyReasonBanner"
          style={{
            background: '#fffbeb',
            borderColor: '#f59e0b',
            color: '#b45309',
            padding: '16px',
            borderRadius: '8px',
            marginBottom: '20px',
          }}
        >
          <div style={{ fontWeight: 600, marginBottom: '4px' }}>
            Bản nháp ở chế độ chỉ đọc
          </div>
          <div>{lesson.editabilityReason || 'Bản nháp hiện tại không thể chỉnh sửa.'}</div>
        </div>
      )}

      {/* Success Banner */}
      {successMessage && (
        <div
          role="status"
          id="draftSaveSuccess"
          style={{
            background: '#eff6ff',
            border: '1px solid #93c5fd',
            color: '#1d4ed8',
            padding: '12px 16px',
            borderRadius: '8px',
            marginBottom: '20px',
            fontSize: '14px',
          }}
        >
          {successMessage}
        </div>
      )}

      {/* Error Banner with Stale Reload option */}
      {generalError && (
        <div
          className="form-error-banner"
          role="alert"
          id="draftSaveError"
          style={{
            background: '#fef2f2',
            border: '1px solid #fca5a5',
            color: '#b91c1c',
            padding: '16px',
            borderRadius: '8px',
            marginBottom: '20px',
          }}
        >
          <div style={{ marginBottom: isStaleConflict ? '12px' : 0 }}>{generalError}</div>
          {isStaleConflict && (
            <button
              type="button"
              className="btn btn-secondary"
              id="btnReloadLessonToken"
              onClick={() => handleReloadLatestToken(false)}
              disabled={isReloading || isPending}
              style={{ fontSize: '13px', padding: '6px 12px' }}
            >
              {isReloading ? 'Đang tải lại...' : 'Tải nội dung mới nhất (thay nội dung đang soạn)'}
            </button>
          )}
          {isStaleConflict && (
            <button
              type="button"
              className="btn btn-secondary"
              id="btnKeepLocalDraft"
              onClick={() => handleReloadLatestToken(true)}
              disabled={isReloading || isPending}
              style={{ fontSize: '13px', padding: '6px 12px', marginLeft: '8px' }}
            >
              Giữ nội dung đang soạn (lưu sẽ ghi đè phiên khác)
            </button>
          )}
        </div>
      )}

      {/* Local Backup Restore Banner (T11) */}
      {availableBackup && (
        <div
          role="region"
          id="backupRestoreBanner"
          style={{
            background: '#eff6ff',
            border: '1px solid #bfdbfe',
            borderRadius: '8px',
            padding: '14px 16px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div>
            <div style={{ fontWeight: 600, color: '#1e40af', fontSize: '14px' }}>
              Phát hiện bản thảo tự động lưu trên trình duyệt
            </div>
            <div style={{ color: '#3b82f6', fontSize: '13px', marginTop: '2px' }}>
              Lưu lúc: {new Date(availableBackup.timestamp).toLocaleTimeString()} ngày {new Date(availableBackup.timestamp).toLocaleDateString()}
            </div>
            {!backupMatchesCurrentRevision && (
              <div role="alert" style={{ color: '#b91c1c', fontSize: '13px', marginTop: '6px' }}>
                Bản sao lưu được soạn trên phiên bản cũ hơn bản trên máy chủ. Nếu khôi phục rồi bấm Lưu, nội dung này sẽ thay thế các thay đổi mới hơn.
              </div>
            )}
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button
              type="button"
              className="btn btn-primary"
              id="btnRestoreBackup"
              onClick={handleRestoreBackup}
              style={{ fontSize: '13px', padding: '6px 14px' }}
            >
              {backupMatchesCurrentRevision ? 'Khôi phục nội dung' : 'Vẫn khôi phục'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              id="btnDiscardBackup"
              onClick={handleDiscardBackup}
              style={{ fontSize: '13px', padding: '6px 14px' }}
            >
              Bỏ qua
            </button>
          </div>
        </div>
      )}

      {/* Editor Form */}
      <form
        onSubmit={handleSubmit}
        id="lessonDraftForm"
        data-row-version={lesson.rowVersion}
        data-revision-id={highestRev?.id || ''}
      >
        {/* Title Section */}
        <div
          className="form-section"
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            padding: '20px',
            marginBottom: '20px',
          }}
        >
          <h2 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px', color: '#0f172a' }}>
            1. Tiêu đề bài học
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label htmlFor="inputDraftTitleVi" className="form-label">
                Tiêu đề tiếng Việt
              </label>
              <input
                type="text"
                id="inputDraftTitleVi"
                className="form-input"
                value={titleVi}
                onChange={(e) => {
                  setTitleVi(e.target.value);
                  setTitleError(null);
                }}
                maxLength={300}
                placeholder="Nhập tiêu đề tiếng Việt..."
                disabled={!editorActuallyEditable}
              />
            </div>

            <div className="form-group">
              <label htmlFor="inputDraftTitleEn" className="form-label">
                Tiêu đề tiếng Anh
              </label>
              <input
                type="text"
                id="inputDraftTitleEn"
                className="form-input"
                value={titleEn}
                onChange={(e) => {
                  setTitleEn(e.target.value);
                  setTitleError(null);
                }}
                maxLength={300}
                placeholder="Nhập tiêu đề tiếng Anh..."
                disabled={!editorActuallyEditable}
              />
            </div>
          </div>

          {titleError && (
            <div
              className="field-error-message"
              role="alert"
              id="errorDraftTitle"
              style={{ marginTop: '8px' }}
            >
              {titleError}
            </div>
          )}
        </div>

        {/* Content Section (Studio V1 or Legacy V0 Paragraphs) */}
        <div
          className="form-section"
          id="lessonContentSection"
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            padding: '20px',
            marginBottom: '20px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '16px',
              flexWrap: 'wrap',
              gap: '8px',
            }}
          >
            <div>
              <h2 style={{ fontSize: '16px', fontWeight: 600, margin: 0, color: '#0f172a' }}>
                2. Nội dung bài học {useV1Studio ? '(Lesson Studio V1)' : '(Các đoạn văn)'}
              </h2>
              <span style={{ fontSize: '13px', color: '#64748b' }}>
                {useV1Studio
                  ? `Tổng số: ${blocks.length} / 50 khối nội dung`
                  : `Tổng số: ${paragraphs.length} / 50 đoạn văn`}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', minWidth: 0, maxWidth: '100%' }}>
              {!useV1Studio && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  id="btnTogglePreview"
                  onClick={() => setLegacyPreviewOpen((open) => !open)}
                  aria-expanded={legacyPreviewOpen}
                  aria-controls="legacyPreviewPanel"
                  style={{ fontSize: '13px', padding: '6px 12px' }}
                  title="Xem nội dung bản nháp hiện tại theo giao diện học viên"
                >
                  {legacyPreviewOpen ? 'Ẩn xem trước' : 'Xem trước'}
                </button>
              )}

              {!useV1Studio && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  id="btnToggleStudioMode"
                  onClick={() => {
                    const adaptedBlocks: LessonBlock[] = paragraphs.map((p, idx) => {
                      const existingBlock = blocks[idx];
                      const key = existingBlock?.blockKey || generateBlockKey('TEXT');
                      return {
                        blockKey: key,
                        type: 'TEXT' as const,
                        position: idx + 1,
                        schemaVersion: 1,
                        content: {
                          nodes: [
                            {
                              type: 'paragraph' as const,
                              runs: [{ text: p.text }],
                            },
                          ],
                        },
                      };
                    });
                    setBlocks(adaptedBlocks);
                    setUseV1Studio(true);
                  }}
                  style={{ fontSize: '12px', padding: '5px 10px' }}
                  title="Chuyển nội dung đoạn văn hiện tại sang Lesson Studio V1"
                >
                  Chuyển sang Lesson Studio (V1)
                </button>
              )}

              {!useV1Studio && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  id="btnAddParagraph"
                  onClick={handleAddParagraph}
                  disabled={!editorActuallyEditable || paragraphs.length >= 50}
                  style={{ fontSize: '13px', padding: '6px 12px' }}
                >
                  + Thêm đoạn văn
                </button>
              )}
            </div>
          </div>

          {useV1Studio ? (
            <StudioLayout
              blocks={blocks}
              onBlocksChange={setBlocks}
              lessonId={lesson.id}
              languageCode={courseLanguageCode}
              vocabulary={vocabulary}
              exercises={exercises}
              title={{ vi: titleVi, en: titleEn }}
              comments={comments}
              onResolveComment={handleResolveComment}
              onReopenComment={account.role === 'ADMIN' ? handleReopenComment : undefined}
              canResolveComments={true}
              canAddComments={account.role === 'ADMIN'}
              readOnly={!editorActuallyEditable}
              isPending={isPending}
            />
          ) : (
            <>
              {paragraphs.length === 0 ? (
                <div
                  style={{
                    textAlign: 'center',
                    padding: '24px',
                    background: '#f8fafc',
                    borderRadius: '6px',
                    color: '#64748b',
                    fontStyle: 'italic',
                    fontSize: '14px',
                  }}
                  id="emptyParagraphsNotice"
                >
                  Chưa có đoạn văn nào. Bạn có thể nhấn &quot;Thêm đoạn văn&quot; hoặc lưu bản nháp chỉ có tiêu đề.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {paragraphs.map((p, idx) => (
                    <div
                      key={idx}
                      id={`paragraphItem-${idx}`}
                      style={{
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderRadius: '6px',
                        padding: '12px 16px',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: '8px',
                        }}
                      >
                        <label
                          htmlFor={`inputParagraph-${idx}`}
                          style={{ fontSize: '13px', fontWeight: 600, color: '#475569' }}
                        >
                          Đoạn văn #{idx + 1}
                        </label>
                        <button
                          type="button"
                          className="btn-text-action btn-text-delete"
                          id={`btnRemoveParagraph-${idx}`}
                          onClick={() => handleRemoveParagraph(idx)}
                          disabled={!editorActuallyEditable}
                          style={{ fontSize: '12px' }}
                        >
                          Xóa đoạn
                        </button>
                      </div>
                      <textarea
                        id={`inputParagraph-${idx}`}
                        className="form-input"
                        rows={4}
                        value={p.text}
                        onChange={(e) => handleParagraphChange(idx, e.target.value)}
                        maxLength={20000}
                        placeholder="Nhập nội dung đoạn văn..."
                        disabled={!editorActuallyEditable}
                        style={{ resize: 'vertical' }}
                      />
                      <div style={{ textAlign: 'right', fontSize: '11px', color: '#94a3b8', marginTop: '4px' }}>
                        {p.text.length} / 20.000 ký tự
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* F5: Xem trước nội dung đang soạn (chưa lưu) bằng bộ render của học viên */}
              {legacyPreviewOpen && (
                <section
                  id="legacyPreviewPanel"
                  className="legacy-preview-panel"
                  aria-label="Xem trước nội dung học viên"
                >
                  <style dangerouslySetInnerHTML={{ __html: studioCss }} />
                  <StudioPreview
                    blocks={legacyPreviewBlocks}
                    languageCode={courseLanguageCode}
                    vocabulary={vocabulary}
                    exercises={exercises}
                    title={{ vi: titleVi, en: titleEn }}
                  />
                </section>
              )}
            </>
          )}
        </div>

        {/* 3. Bài tập (Exercises) Section */}
        <div
          className="form-section"
          id="exercisesSection"
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            padding: '20px',
            marginBottom: '20px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px', minWidth: 0 }}>
            <div style={{ minWidth: 0 }}>
              <h2 style={{ fontSize: '16px', fontWeight: 600, margin: 0, color: '#0f172a' }}>
                3. Bài tập (Exercises)
              </h2>
              <span style={{ fontSize: '13px', color: '#64748b' }}>
                Tổng số: {exercises.length} / 100 bài tập
              </span>
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              id="btnAddExercise"
              onClick={handleOpenAddExercise}
              disabled={!editorActuallyEditable || exercises.length >= 100}
              style={{ fontSize: '13px', padding: '6px 12px' }}
            >
              + Thêm bài tập
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              id="btnAddAssessmentItem"
              onClick={handleOpenAddAssessmentItem}
              disabled={!editorActuallyEditable || assessmentBlueprints.length === 0}
              style={{ fontSize: '13px', padding: '6px 12px' }}
            >
              + Bài tập đánh giá
            </button>
          </div>

          {exercises.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '24px',
                background: '#f8fafc',
                borderRadius: '6px',
                color: '#64748b',
                fontStyle: 'italic',
                fontSize: '14px',
              }}
              id="emptyExercisesNotice"
            >
              Chưa có bài tập nào được thêm vào bản nháp này.
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table" id="exercisesTable" aria-label="Danh sách bài tập trong bản nháp">
                <thead>
                  <tr>
                    <th scope="col" style={{ width: '60px' }}>Vị trí</th>
                    <th scope="col" style={{ width: '120px' }}>Loại bài tập</th>
                    <th scope="col" style={{ width: '100px' }}>Phân loại</th>
                    <th scope="col">Câu hỏi / Yêu cầu</th>
                    <th scope="col" style={{ width: '150px', textAlign: 'right' }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {exercises.map((ex, idx) => (
                    <tr key={ex.localId} id={`exerciseRow-${idx}`}>
                      <td style={{ fontWeight: 600 }} id={`exercisePos-${idx}`}>
                        #{ex.position}
                      </td>
                      <td id={`exerciseType-${idx}`}>
                        <span className="badge" style={{ background: '#e0f2fe', color: '#0369a1', fontSize: '12px' }}>
                          {exerciseTypeLabel(ex.type)} <span style={{ opacity: 0.6, fontWeight: 400 }}>({ex.type})</span>
                        </span>
                      </td>
                      <td id={`exerciseCore-${idx}`}>
                        <span
                          className="badge"
                          style={{
                            background: ex.isCore ? '#fef3c7' : '#f1f5f9',
                            color: ex.isCore ? '#92400e' : '#475569',
                            fontSize: '12px',
                          }}
                        >
                          {ex.isCore ? 'Cốt lõi' : 'Mở rộng'}
                        </span>
                      </td>
                      <td id={`exercisePrompt-${idx}`}>
                        <div style={{ fontWeight: 500 }}>{ex.promptData?.prompt || '—'}</div>
                        {ex.type === 'LISTENING' && ex.promptData?.audioUrl && (
                          <AudioPreviewPlayer
                            url={ex.promptData.audioUrl}
                            idPrefix={`exercise-audio-${idx}`}
                            showUrlSummary
                          />
                        )}
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <button
                          type="button"
                          className="btn-text-action"
                          id={`btnEditExercise-${idx}`}
                          onClick={() => handleOpenEditExercise(idx)}
                          disabled={!editorActuallyEditable}
                          style={{ marginRight: '8px' }}
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          className="btn-text-action btn-text-delete"
                          id={`btnRemoveExercise-${idx}`}
                          onClick={() => handleRemoveExercise(idx)}
                          disabled={!editorActuallyEditable}
                        >
                          Gỡ khỏi bản nháp
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="form-section" id="assessmentItemsSection" style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '20px', marginBottom: '20px' }}>
          <div style={{ marginBottom: '14px' }}>
            <h2 style={{ fontSize: '16px', fontWeight: 600, margin: 0, color: '#0f172a' }}>Bài tập đánh giá</h2>
            <span style={{ fontSize: '13px', color: '#64748b' }}>Được lưu thành bản sửa đổi riêng và chỉ đưa vào phiên bản sau khi bản bài học nguồn được nộp.</span>
          </div>
          {assessmentLoadError && <div role="alert" className="form-error-banner">{assessmentLoadError}</div>}
          {assessmentSavedMessage && <div role="status" style={{ background: '#eff6ff', border: '1px solid #93c5fd', color: '#1E40AF', padding: '10px 12px', borderRadius: '6px', marginBottom: '14px' }}>{assessmentSavedMessage}</div>}
          {assessmentBlueprints.length === 0 ? (
            <p id="assessmentBlueprintUnavailable" style={{ color: '#64748b' }}>Khóa học này chưa có khung đánh giá. Quản trị viên cần tạo Blueprint trước.</p>
          ) : assessmentItems.length === 0 ? (
            <p id="emptyAssessmentItems" style={{ color: '#64748b' }}>Chưa có bài tập đánh giá trong bản nháp hiện tại.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table" id="assessmentItemsTable" aria-label="Bài tập đánh giá trong bản nháp">
                <thead><tr><th scope="col">Kiểu</th><th scope="col">Câu hỏi</th><th scope="col">Blueprint</th><th scope="col">Trạng thái</th><th scope="col">Bản sửa đổi</th><th scope="col">Thao tác</th></tr></thead>
                <tbody>
                  {assessmentItems.map((item) => {
                    const blueprint = assessmentBlueprints.find((candidate) => candidate.id === item.blueprintId);
                    return (
                      <tr key={item.id} data-assessment-item-id={item.id}>
                        <td>{item.type}</td>
                        <td>{(item.promptData as any)?.prompt || '—'}</td>
                        <td>{blueprint?.purpose || item.blueprintId.slice(0, 8)}</td>
                        <td>{item.isStaleBlueprintGeneration ? <span role="status" style={{ color: '#b91c1c' }}>Blueprint đã đổi; cần bản sửa đổi mới</span> : item.frozenAt ? 'Đã ghim vào phiên bản' : 'Sẵn sàng nộp'}</td>
                        <td>#{item.revisionNo}</td>
                        <td><button type="button" className="btn-text-action" onClick={() => handleOpenReviseAssessmentItem(item)} disabled={!editorActuallyEditable}>Tạo bản sửa đổi</button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* 4. Từ vựng (Vocabulary) Section */}
        <div
          className="form-section"
          id="vocabularySection"
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            padding: '20px',
            marginBottom: '20px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px', minWidth: 0 }}>
            <div style={{ minWidth: 0 }}>
              <h2 style={{ fontSize: '16px', fontWeight: 600, margin: 0, color: '#0f172a' }}>
                4. Từ vựng (Vocabulary)
              </h2>
              <span style={{ fontSize: '13px', color: '#64748b' }}>
                Tổng số: {vocabulary.length} / 100 từ vựng
              </span>
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              id="btnAddVocabulary"
              onClick={handleOpenAddVocabulary}
              disabled={!editorActuallyEditable || vocabulary.length >= 100}
              style={{ fontSize: '13px', padding: '6px 12px' }}
            >
              + Thêm từ vựng
            </button>
          </div>

          {vocabulary.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '24px',
                background: '#f8fafc',
                borderRadius: '6px',
                color: '#64748b',
                fontStyle: 'italic',
                fontSize: '14px',
              }}
              id="emptyVocabularyNotice"
            >
              Chưa có từ vựng nào được liên kết vào bản nháp này.
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table" id="vocabularyTable" aria-label="Danh sách từ vựng trong bản nháp">
                <thead>
                  <tr>
                    <th scope="col" style={{ width: '60px' }}>Vị trí</th>
                    <th scope="col" style={{ width: '100px' }}>Phân loại</th>
                    <th scope="col" style={{ width: '160px' }}>Từ / Cụm từ</th>
                    <th scope="col" style={{ width: '100px' }}>Nét nghĩa</th>
                    <th scope="col">Ý nghĩa</th>
                    <th scope="col" style={{ width: '150px', textAlign: 'right' }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {vocabulary.map((v, idx) => (
                    <tr key={v.localId} id={`vocabRow-${idx}`}>
                      <td style={{ fontWeight: 600 }} id={`vocabPos-${idx}`}>
                        <input id={`inputVocabPositionRow-${idx}`} type="number" min={1} max={2147483647}
                          aria-label={`Vị trí từ vựng ${idx + 1}`} className="form-input" value={v.position} style={{width: '80px', minWidth: '80px', padding: '6px 8px'}}
                          disabled={isPending || isReloading || sessionLost || !lesson.isEditable}
                          onChange={e => { const position = Number(e.target.value); setVocabulary(prev => prev.map((item, i) => i === idx ? {...item, position} : item)); }} />
                      </td>
                      <td id={`vocabCore-${idx}`}>
                        <input id={`inputVocabCoreRow-${idx}`} type="checkbox" checked={v.isCore} aria-label={`Từ vựng cốt lõi ${idx + 1}`}
                          disabled={isPending || isReloading || sessionLost || !lesson.isEditable}
                          onChange={e => { const isCore = e.target.checked; setVocabulary(prev => prev.map((item, i) => i === idx ? {...item, isCore} : item)); }} />
                        <span
                          className="badge"
                          style={{
                            background: v.isCore ? '#fef3c7' : '#f1f5f9',
                            color: v.isCore ? '#92400e' : '#475569',
                            fontSize: '12px',
                          }}
                        >
                          {v.isCore ? 'Cốt lõi' : 'Mở rộng'}
                        </span>
                      </td>
                      <td style={{ fontWeight: 600 }} id={`vocabTerm-${idx}`}>
                        <span lang={courseLanguageCode}>{v.displayInfo.canonicalForm}</span>
                        {(() => {
                          const formatted = formatReading({
                            reading: v.displayInfo.reading,
                            romanization: v.displayInfo.romanization,
                            phonetic: v.displayInfo.phonetic,
                            languageCode: courseLanguageCode,
                          });
                          if (!formatted) return null;
                          return (
                            <span style={{ display: 'block', fontSize: '11px', color: '#64748b', fontWeight: 400 }}>
                              <span lang={formatted.source === 'reading' ? courseLanguageCode : undefined}>{formatted.primary}</span>
                              {formatted.romanization && (
                                <span style={{ fontSize: '0.9em', marginLeft: '4px', opacity: 0.85 }}>
                                  ({formatted.romanization})
                                </span>
                              )}
                            </span>
                          );
                        })()}
                      </td>
                      <td id={`vocabSense-${idx}`}>
                        <span className="badge" style={{ background: '#f1f5f9', color: '#334155', fontSize: '11px' }}>
                          {v.displayInfo.senseKey}
                        </span>
                      </td>
                      <td id={`vocabMeaning-${idx}`}>
                        {v.displayInfo.meaningVi && <div>vi: {v.displayInfo.meaningVi}</div>}
                        {v.displayInfo.meaningEn && <div style={{ color: '#475569' }}>en: {v.displayInfo.meaningEn}</div>}
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <button
                          type="button"
                          className="btn-text-action btn-text-delete"
                          id={`btnRemoveVocab-${idx}`}
                          onClick={() => handleRemoveVocabulary(idx)}
                          disabled={!editorActuallyEditable}
                        >
                          Gỡ khỏi bản nháp
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Change Summary Section */}
        <div
          className="form-section"
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            padding: '20px',
            marginBottom: '20px',
          }}
        >
          <h2 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '8px', color: '#0f172a' }}>
            5. Tóm tắt thay đổi (tùy chọn)
          </h2>
          <textarea
            id="inputDraftChangeSummary"
            className="form-input"
            rows={2}
            value={changeSummary}
            onChange={(e) => setChangeSummary(e.target.value)}
            maxLength={500}
            placeholder="Ghi chú ngắn về các thay đổi trong lần lưu này (tối đa 500 ký tự)..."
            disabled={!editorActuallyEditable}
          />
        </div>

        {/* Submit action */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', alignItems: 'center', marginBottom: '32px', flexWrap: 'wrap' }}>
          <a
            href={previewOnly ? '/teacher-preview' : '/my-lessons'}
            className="btn btn-secondary"
            id="btnCancelDraft"
            aria-disabled={isPending || isReloading}
            onClick={(e) => {
              if (isPendingRef.current) e.preventDefault();
            }}
          >
              {previewOnly ? 'Quay lại danh sách preview' : 'Hủy / Quay lại'}
          </a>

          {(lesson.isEditable || isSuccessorEditing) && (
            <button
              type="submit"
              className="btn btn-secondary"
              id="btnSaveDraft"
              disabled={previewOnly || isPending || isReloading || isStaleConflict || sessionLost}
              style={{ minWidth: '140px' }}
            >
              {isPending ? 'Đang lưu...' : 'Lưu bản nháp'}
            </button>
          )}

          {currentStatus === 'DRAFT' && !isSuccessorEditing && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
              <button
                type="button"
                className="btn btn-primary"
                id="btnSubmitForReview"
                onClick={handleRequestSubmitForReview}
                disabled={isPending || isReloading || isStaleConflict || sessionLost || !editorActuallyEditable || isDirty}
                style={{ minWidth: '160px' }}
              >
                {isPending ? 'Đang xử lý...' : 'Nộp kiểm duyệt'}
              </button>
              {isDirty && (
                <span id="dirtySubmitHint" style={{ fontSize: '12px', color: '#b45309' }}>
                  Vui lòng lưu bản nháp trước khi nộp duyệt{changeSummary.trim().length > 0 ? ' (kể cả khi bạn chỉ vừa nhập ô "Tóm tắt thay đổi")' : ''}.
                </span>
              )}
            </div>
          )}
        </div>
      </form>

      {/* Revision History Section */}
      <div
        className="revision-history-section"
        style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '8px',
          padding: '20px',
        }}
        id="revisionHistorySection"
      >
        <h2 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px', color: '#0f172a' }}>
          Lịch sử bản sửa đổi
        </h2>

        {lesson.revisions.length === 0 ? (
          <div
            style={{
              padding: '16px',
              textAlign: 'center',
              color: '#94a3b8',
              fontStyle: 'italic',
            }}
            id="emptyRevisionHistory"
          >
            Chưa có bản sửa đổi nào được lưu.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table" aria-label="Lịch sử bản sửa đổi bài học">
              <thead>
                <tr>
                  <th scope="col" style={{ width: '90px' }}>Bản số</th>
                  <th scope="col" style={{ width: '160px' }}>Tác giả</th>
                  <th scope="col" style={{ width: '180px' }}>Thời gian (UTC+7)</th>
                  <th scope="col">Tóm tắt thay đổi</th>
                  <th scope="col" style={{ width: '120px' }}>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {lesson.revisions.map((rev) => (
                  <tr key={rev.id} id={`row-revision-${rev.revisionNo}`}>
                    <td style={{ fontWeight: 600 }}>#{rev.revisionNo}</td>
                    <td>{rev.author.displayName || 'Giáo viên'}</td>
                    <td style={{ color: '#64748b', fontSize: '13px' }}>
                      {new Date(rev.createdAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}
                    </td>
                    <td>{rev.changeSummary || <span style={{ color: '#94a3b8' }}>—</span>}</td>
                    <td>
                      <span
                        className="level-badge"
                        style={{
                          background: rev.status === 'DRAFT' ? '#eff6ff' : '#f1f5f9',
                          color: rev.status === 'DRAFT' ? '#1d4ed8' : '#475569',
                        }}
                      >
                        {getWorkflowStatusLabel(rev.status)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Exercise Modal */}
      {exerciseModalOpen && (
        <div
          id="exerciseModalBackdrop"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '16px',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !isPendingRef.current && !assessmentSavePending) setExerciseModalOpen(false);
          }}
        >
          <div
            id="exerciseModal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="exerciseModalTitle"
            style={{
              background: '#ffffff',
              borderRadius: '8px',
              maxWidth: '680px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: '24px',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
            }}
          >
            <h2 id="exerciseModalTitle" style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px', color: '#0f172a' }}>
              {assessmentMode
                ? assessmentSourceItemId ? 'Tạo bản sửa đổi bài tập đánh giá' : 'Thêm bài tập đánh giá vào bản nháp'
                : editingExerciseIndex !== null ? 'Chỉnh sửa bài tập' : 'Thêm bài tập mới vào bản nháp'}
            </h2>

            {exerciseModalError && (
              <div
                className="form-error-banner"
                role="alert"
                id="errorExerciseModal"
                style={{
                  background: '#fef2f2',
                  borderColor: '#fca5a5',
                  color: '#b91c1c',
                  padding: '12px',
                  borderRadius: '6px',
                  marginBottom: '16px',
                  fontSize: '13px',
                }}
              >
                {exerciseModalError}
              </div>
            )}

            <form onSubmit={handleSaveExerciseModal} id="exerciseForm" aria-busy={assessmentSavePending}>
              <fieldset disabled={assessmentSavePending} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
              {assessmentMode && (
                <div className="form-group" style={{ marginBottom: '16px' }}>
                  <label htmlFor="selectAssessmentBlueprint" className="form-label">Khung đánh giá *</label>
                  <select
                    id="selectAssessmentBlueprint"
                    className="form-input"
                    value={assessmentBlueprintId}
                    onChange={(event) => setAssessmentBlueprintId(event.target.value)}
                    disabled={assessmentSavePending}
                    required
                  >
                    {assessmentBlueprints.map((blueprint) => (
                      <option key={blueprint.id} value={blueprint.id}>{blueprint.purpose} · {blueprint.id.slice(0, 8)} · v{blueprint.generation}</option>
                    ))}
                  </select>
                </div>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: assessmentMode ? '1fr' : '2fr 1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                <div className="form-group">
                  <label htmlFor="selectExerciseType" className="form-label">
                    Loại bài tập
                  </label>
                  <select
                    id="selectExerciseType"
                    className="form-input"
                    value={exType}
                    onChange={(e) => handleSwitchExerciseType(e.target.value as ExerciseType)}
                  >
                    <option value="MCQ">MCQ (Trắc nghiệm)</option>
                    <option value="FILL_BLANK">FILL_BLANK (Điền từ)</option>
                    <option value="REORDER">REORDER (Sắp xếp từ)</option>
                    <option value="LISTENING">LISTENING (Luyện nghe)</option>
                    <option value="GRAMMAR">GRAMMAR (Ngữ pháp)</option>
                  </select>
                </div>

                {!assessmentMode && <div className="form-group">
                  <label htmlFor="inputExercisePosition" className="form-label">
                    Vị trí
                  </label>
                  <input
                    type="number"
                    id="inputExercisePosition"
                    className="form-input"
                    value={exPosition}
                    min={1}
                    onChange={(e) => setExPosition(parseInt(e.target.value, 10) || 1)}
                  />
                </div>}

                {!assessmentMode && <div className="form-group" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <label className="form-label" style={{ marginBottom: '8px' }}>
                    Phân loại
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      id="inputExerciseIsCore"
                      checked={exIsCore}
                      onChange={(e) => setExIsCore(e.target.checked)}
                    />
                    Cốt lõi
                  </label>
                </div>}
              </div>

              <div className="form-group" style={{ marginBottom: '16px' }}>
                <label htmlFor="inputExercisePrompt" className="form-label">
                  Câu hỏi / Yêu cầu đề bài *
                </label>
                <textarea
                  id="inputExercisePrompt"
                  className="form-input"
                  rows={2}
                  value={exPrompt}
                  onChange={(e) => setExPrompt(e.target.value)}
                  maxLength={4000}
                  placeholder="Nhập yêu cầu bài tập..."
                />
              </div>

              {/* Type Specific Fields */}
              {exType === 'MCQ' && (
                <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '6px', marginBottom: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 600 }}>Các lựa chọn (chọn nút tròn để đánh dấu đáp án đúng):</span>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      id="btnAddMcqOption"
                      style={{ fontSize: '11px', padding: '4px 8px' }}
                      disabled={mcqOptions.length >= 10}
                      onClick={() => {
                        const newId = `opt_${Date.now()}`;
                        setMcqOptions((prev) => [...prev, { id: newId, text: '' }]);
                      }}
                    >
                      + Thêm lựa chọn
                    </button>
                  </div>
                  {mcqOptions.map((opt, optIdx) => (
                    <div key={opt.id} style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '8px' }}>
                      <input
                        type="radio"
                        name="mcqCorrect"
                        id={`radioMcqCorrectOption-${optIdx}`}
                        checked={mcqCorrectId === opt.id}
                        onChange={() => setMcqCorrectId(opt.id)}
                        aria-label={`Đáp án đúng ${optIdx + 1}`}
                      />
                      <input
                        type="text"
                        className="form-input"
                        id={`inputMcqOptionText-${optIdx}`}
                        value={opt.text}
                        maxLength={500}
                        placeholder={`Nội dung lựa chọn ${optIdx + 1}...`}
                        onChange={(e) => {
                          const val = e.target.value;
                          setMcqOptions((prev) => {
                            const next = [...prev];
                            next[optIdx] = { ...next[optIdx], text: val };
                            return next;
                          });
                        }}
                      />
                      {mcqOptions.length > 2 && (
                        <button
                          type="button"
                          className="btn-text-action btn-text-delete"
                          id={`btnRemoveMcqOption-${optIdx}`}
                          onClick={() => {
                            setMcqOptions((prev) => prev.filter((_, i) => i !== optIdx));
                            if (mcqCorrectId === opt.id) {
                              const remaining = mcqOptions.filter((_, i) => i !== optIdx);
                              if (remaining[0]) setMcqCorrectId(remaining[0].id);
                            }
                          }}
                        >
                          Xóa
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {exType === 'FILL_BLANK' && (
                <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '6px', marginBottom: '16px' }}>
                  <div className="form-group" style={{ marginBottom: '12px' }}>
                    <label htmlFor="inputFillBlankSentence" className="form-label">
                      Câu điền chỗ trống (phải chứa đúng 1 ký tự ____)
                    </label>
                    <input
                      type="text"
                      id="inputFillBlankSentence"
                      className="form-input"
                      value={fbSentence}
                      onChange={(e) => setFbSentence(e.target.value)}
                      placeholder="Ví dụ: She ____ to school every day."
                      maxLength={4000}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: '12px' }}>
                    <label htmlFor="inputFillBlankAnswers" className="form-label">
                      Các đáp án được chấp nhận (mỗi đáp án một dòng)
                    </label>
                    <textarea
                      rows={3}
                      id="inputFillBlankAnswers"
                      className="form-input"
                      value={fbAnswers}
                      onChange={(e) => setFbAnswers(e.target.value)}
                      placeholder="goes, walks"
                    />
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      id="checkFillBlankCaseSensitive"
                      checked={fbCaseSensitive}
                      onChange={(e) => setFbCaseSensitive(e.target.checked)}
                    />
                    Phân biệt chữ hoa / chữ thường
                  </label>
                </div>
              )}

              {exType === 'REORDER' && (
                <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '6px', marginBottom: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 600 }}>Nhập các từ/cụm từ theo ĐÚNG thứ tự đáp án (học viên sẽ thấy chúng bị xáo trộn):</span>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      id="btnAddReorderToken"
                      style={{ fontSize: '11px', padding: '4px 8px' }}
                      disabled={roTokens.length >= 30}
                      onClick={() => {
                        const newId = `tok_${Date.now()}`;
                        setRoTokens((prev) => [...prev, { id: newId, text: '' }]);
                      }}
                    >
                      + Thêm từ
                    </button>
                  </div>
                  {roTokens.map((tok, tokIdx) => (
                    <div key={tok.id} style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '8px' }}>
                      <span style={{ fontSize: '12px', width: '20px', color: '#64748b' }}>#{tokIdx + 1}</span>
                      <input
                        type="text"
                        className="form-input"
                        id={`inputReorderToken-${tokIdx}`}
                        value={tok.text}
                        maxLength={500}
                        placeholder={`Từ / cụm từ ${tokIdx + 1}...`}
                        onChange={(e) => {
                          const val = e.target.value;
                          setRoTokens((prev) => {
                            const next = [...prev];
                            next[tokIdx] = { ...next[tokIdx], text: val };
                            return next;
                          });
                        }}
                      />
                      {roTokens.length > 2 && (
                        <button
                          type="button"
                          className="btn-text-action btn-text-delete"
                          id={`btnRemoveReorderToken-${tokIdx}`}
                          onClick={() => setRoTokens((prev) => prev.filter((_, i) => i !== tokIdx))}
                        >
                          Xóa
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {exType === 'REORDER' && (
                <details className="form-group" style={{ marginBottom: '16px' }}>
                  <summary style={{ cursor: 'pointer', fontSize: '13px' }}>
                    Nâng cao: chỉ định thứ tự đáp án bằng mã (mặc định lấy đúng thứ tự bạn nhập ở trên)
                  </summary>
                  <label htmlFor="inputReorderCorrectOrder">Thứ tự đáp án (mỗi mã token một dòng; bỏ trống để dùng thứ tự nhập)</label>
                  <p>{roTokens.map(t => `${t.id}: ${t.text}`).join(' · ')}</p>
                  <textarea id="inputReorderCorrectOrder" className="form-input" rows={3} value={roCorrectOrder} onChange={e => setRoCorrectOrder(e.target.value)} />
                </details>
              )}

              {exType === 'LISTENING' && (
                <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '6px', marginBottom: '16px' }}>
                  <div className="form-group" style={{ marginBottom: '12px' }}>
                    <label htmlFor="inputListeningAudioUrl" className="form-label">
                      Liên kết âm thanh HTTPS công khai *
                    </label>
                    <input
                      type="url"
                      id="inputListeningAudioUrl"
                      className="form-input"
                      value={lisAudioUrl}
                      onChange={(e) => setLisAudioUrl(e.target.value)}
                      placeholder="https://cdn.example.com/audio/lesson-01.mp3"
                      maxLength={2048}
                    />
                    <div style={{ marginTop: '8px' }}>
                      <label htmlFor="inputListeningAudioFile" className="form-label">
                        Hoặc tải tệp âm thanh lên (MP3, WAV, OGG, tối đa 4 MB)
                      </label>
                      <input
                        type="file"
                        id="inputListeningAudioFile"
                        accept="audio/mpeg,audio/wav,audio/ogg,.mp3,.wav,.ogg"
                        disabled={lisUploading}
                        onChange={(e) => {
                          const input = e.currentTarget;
                          void uploadListeningAudio(input.files?.[0]).finally(() => { input.value = ''; });
                        }}
                      />
                      {lisUploading && (
                        <div role="status" style={{ fontSize: '12px', color: '#475569', marginTop: '4px' }}>
                          Đang tải lên...
                        </div>
                      )}
                      {lisUploadError !== '' && (
                        <div role="alert" style={{ fontSize: '12px', color: '#b91c1c', marginTop: '4px' }}>
                          {lisUploadError}
                        </div>
                      )}
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
                      Có thể dán liên kết HTTPS công khai hoặc tải tệp lên; sau khi tải, liên kết sẽ tự điền vào ô trên.
                    </div>
                    {lisAudioUrl.trim() !== '' && (
                      <AudioPreviewPlayer
                        url={lisAudioUrl}
                        label="Nghe thử âm thanh"
                        idPrefix="listening-modal-audio"
                      />
                    )}
                  </div>

                  <div className="form-group" style={{ marginBottom: '12px' }}>
                    <label htmlFor="inputListeningTranscript" className="form-label">
                      Bản ghi lời thoại (tùy chọn)
                    </label>
                    <textarea
                      id="inputListeningTranscript"
                      className="form-input"
                      rows={2}
                      value={lisTranscript}
                      onChange={(e) => setLisTranscript(e.target.value)}
                      placeholder="Lời thoại của đoạn ghi âm..."
                      maxLength={4000}
                    />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 600 }}>Các lựa chọn trả lời:</span>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      id="btnAddListeningOption"
                      style={{ fontSize: '11px', padding: '4px 8px' }}
                      disabled={lisOptions.length >= 10}
                      onClick={() => {
                        const newId = `opt_${Date.now()}`;
                        setLisOptions((prev) => [...prev, { id: newId, text: '' }]);
                      }}
                    >
                      + Thêm lựa chọn
                    </button>
                  </div>
                  {lisOptions.map((opt, optIdx) => (
                    <div key={opt.id} style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '8px' }}>
                      <input
                        type="radio"
                        name="lisCorrect"
                        id={`radioListeningCorrectOption-${optIdx}`}
                        checked={lisCorrectId === opt.id}
                        onChange={() => setLisCorrectId(opt.id)}
                        aria-label={`Đáp án đúng ${optIdx + 1}`}
                      />
                      <input
                        type="text"
                        className="form-input"
                        id={`inputListeningOptionText-${optIdx}`}
                        value={opt.text}
                        maxLength={500}
                        placeholder={`Lựa chọn ${optIdx + 1}...`}
                        onChange={(e) => {
                          const val = e.target.value;
                          setLisOptions((prev) => {
                            const next = [...prev];
                            next[optIdx] = { ...next[optIdx], text: val };
                            return next;
                          });
                        }}
                      />
                      {lisOptions.length > 2 && (
                        <button
                          type="button"
                          className="btn-text-action btn-text-delete"
                          onClick={() => {
                            setLisOptions((prev) => prev.filter((_, i) => i !== optIdx));
                            if (lisCorrectId === opt.id) {
                              const remaining = lisOptions.filter((_, i) => i !== optIdx);
                              if (remaining[0]) setLisCorrectId(remaining[0].id);
                            }
                          }}
                        >
                          Xóa
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {exType === 'GRAMMAR' && (
                <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '6px', marginBottom: '16px' }}>
                  <div className="form-group" style={{ marginBottom: '12px' }}>
                    <label htmlFor="inputGrammarSourceSentence" className="form-label">
                      Câu nguồn / Câu ban đầu *
                    </label>
                    <input
                      type="text"
                      id="inputGrammarSourceSentence"
                      className="form-input"
                      value={grSource}
                      onChange={(e) => setGrSource(e.target.value)}
                      placeholder="She has read this book."
                      maxLength={4000}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: '12px' }}>
                    <label htmlFor="inputGrammarTargetPattern" className="form-label">
                      Mẫu câu / Cấu trúc ngữ pháp đích *
                    </label>
                    <input
                      type="text"
                      id="inputGrammarTargetPattern"
                      className="form-input"
                      value={grTarget}
                      onChange={(e) => setGrTarget(e.target.value)}
                      placeholder="This book has been read by her."
                      maxLength={4000}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: '12px' }}>
                    <label htmlFor="inputGrammarAnswers" className="form-label">
                      Các đáp án được chấp nhận (mỗi đáp án một dòng)
                    </label>
                    <textarea
                      rows={3}
                      id="inputGrammarAnswers"
                      className="form-input"
                      value={grAnswers}
                      onChange={(e) => setGrAnswers(e.target.value)}
                      placeholder="This book has been read by her."
                    />
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      id="checkGrammarCaseSensitive"
                      checked={grCaseSensitive}
                      onChange={(e) => setGrCaseSensitive(e.target.checked)}
                    />
                    Phân biệt chữ hoa / chữ thường
                  </label>
                </div>
              )}

              {/* Optional explanation */}
              <div className="form-group" style={{ marginBottom: '20px' }}>
                <label htmlFor="inputExerciseExplanation" className="form-label">
                  Giải thích đáp án (tùy chọn)
                </label>
                <textarea
                  id="inputExerciseExplanation"
                  className="form-input"
                  rows={2}
                  value={exExplanation}
                  onChange={(e) => setExExplanation(e.target.value)}
                  maxLength={4000}
                  placeholder="Giải thích tại sao đáp án này đúng..."
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  id="btnCancelExerciseModal"
                  onClick={() => setExerciseModalOpen(false)}
                  disabled={assessmentSavePending}
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  id="btnSaveExerciseModal"
                  disabled={assessmentSavePending}
                >
                  {assessmentSavePending ? 'Đang lưu…' : assessmentMode ? 'Lưu bản sửa đổi' : 'Xác nhận bài tập'}
                </button>
              </div>
              </fieldset>
            </form>
          </div>
        </div>
      )}

      {/* Vocabulary Modal */}
      {vocabModalOpen && (
        <div
          id="vocabModalBackdrop"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '16px',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !isPendingRef.current) setVocabModalOpen(false);
          }}
        >
          <div
            id="vocabModal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="vocabModalTitle"
            style={{
              background: '#ffffff',
              borderRadius: '8px',
              maxWidth: '600px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: '24px',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
            }}
          >
            <h2 id="vocabModalTitle" style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px', color: '#0f172a' }}>
              Thêm từ vựng vào bản nháp
            </h2>

            {/* Mode tabs */}
            <div style={{ display: 'flex', borderBottom: '1px solid #e2e8f0', marginBottom: '16px' }}>
              <button
                type="button"
                id="tabVocabSearch"
                onClick={() => setVocabTab('search')}
                style={{
                  padding: '8px 16px',
                  fontWeight: 600,
                  fontSize: '13px',
                  borderBottom: vocabTab === 'search' ? '2px solid #2563eb' : 'none',
                  color: vocabTab === 'search' ? '#2563eb' : '#64748b',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                1. Tra cứu từ có sẵn
              </button>
              <button
                type="button"
                id="tabVocabCreate"
                onClick={() => setVocabTab('create')}
                style={{
                  padding: '8px 16px',
                  fontWeight: 600,
                  fontSize: '13px',
                  borderBottom: vocabTab === 'create' ? '2px solid #2563eb' : 'none',
                  color: vocabTab === 'create' ? '#2563eb' : '#64748b',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                2. Tạo từ vựng mới
              </button>
            </div>

            {vocabModalError && (
              <div
                className="form-error-banner"
                role="alert"
                id="errorVocabModal"
                style={{
                  background: '#fef2f2',
                  borderColor: '#fca5a5',
                  color: '#b91c1c',
                  padding: '12px',
                  borderRadius: '6px',
                  marginBottom: '16px',
                  fontSize: '13px',
                }}
              >
                {vocabModalError}
              </div>
            )}

            <form
              onSubmit={handleSaveVocabularyModal}
              id="vocabForm"
              onKeyDown={(e) => {
                if (
                  e.key === 'Enter' &&
                  (e.nativeEvent.isComposing || (e.nativeEvent as any).keyCode === 229 || vocabSearchComposingRef.current)
                ) {
                  e.preventDefault();
                }
              }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                <div className="form-group">
                  <label htmlFor="inputVocabPosition" className="form-label">
                    Vị trí trong bài học
                  </label>
                  <input
                    type="number"
                    id="inputVocabPosition"
                    className="form-input"
                    value={vocabPosition}
                    min={1}
                    onChange={(e) => setVocabPosition(parseInt(e.target.value, 10) || 1)}
                  />
                </div>
                <div className="form-group" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <label className="form-label" style={{ marginBottom: '8px' }}>
                    Phân loại
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      id="inputVocabIsCore"
                      checked={vocabIsCore}
                      onChange={(e) => setVocabIsCore(e.target.checked)}
                    />
                    Từ vựng cốt lõi
                  </label>
                </div>
              </div>

              {vocabTab === 'search' ? (
                <div style={{ marginBottom: '16px' }}>
                  <div className="form-group" style={{ marginBottom: '12px' }}>
                    <label htmlFor="inputVocabSearch" className="form-label">
                      Nhập từ cần tìm (ngôn ngữ đích của khóa học)
                    </label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        type="text"
                        id="inputVocabSearch"
                        className="form-input"
                        value={vocabSearchQuery}
                        onChange={(e) => setVocabSearchQuery(e.target.value)}
                        onCompositionStart={() => {
                          vocabSearchComposingRef.current = true;
                        }}
                        onCompositionEnd={() => {
                          vocabSearchComposingRef.current = false;
                        }}
                        placeholder="Ví dụ: hello, learn..."
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            if (
                              e.nativeEvent.isComposing ||
                              (e.nativeEvent as any).keyCode === 229 ||
                              vocabSearchComposingRef.current
                            ) {
                              return;
                            }
                            e.preventDefault();
                            handleSearchVocabulary();
                          }
                        }}
                      />
                      <button
                        type="button"
                        className="btn btn-secondary"
                        id="btnSearchVocab"
                        onClick={handleSearchVocabulary}
                        disabled={isSearchingVocab}
                        style={{ whiteSpace: 'nowrap' }}
                      >
                        {isSearchingVocab ? 'Đang tìm...' : 'Tìm kiếm'}
                      </button>
                    </div>
                  </div>

                  {vocabSearchResults.length > 0 && (
                    <div id="vocabSearchResults" style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: '6px' }}>
                      {vocabSearchResults.map((opt, idx) => (
                        <div
                          key={opt.id}
                          style={{
                            padding: '10px 12px',
                            borderBottom: '1px solid #f1f5f9',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            background: selectedVocabId === opt.id ? '#eff6ff' : 'transparent',
                          }}
                        >
                          <div>
                            <span style={{ fontWeight: 600 }} lang={courseLanguageCode}>{opt.canonicalForm}</span>
                            <span className="badge" style={{ marginLeft: '6px', fontSize: '11px', background: '#e2e8f0' }}>
                              {opt.senseKey}
                            </span>
                            {(() => {
                              const formatted = formatReading({
                                reading: opt.reading,
                                romanization: opt.romanization,
                                phonetic: opt.phonetic,
                                languageCode: courseLanguageCode,
                              });
                              if (!formatted) return null;
                              return (
                                <div style={{ fontSize: '11px', color: '#475569' }}>
                                  {formatted.text}
                                </div>
                              );
                            })()}
                            <div style={{ fontSize: '12px', color: '#64748b' }}>
                              {opt.meaningLabels?.vi && `vi: ${opt.meaningLabels.vi} `}
                              {opt.meaningLabels?.en && `en: ${opt.meaningLabels.en}`}
                            </div>
                          </div>
                          <button
                            type="button"
                            className="btn btn-secondary"
                            id={`btnSelectVocabOption-${idx}`}
                            style={{ fontSize: '12px', padding: '4px 8px' }}
                            onClick={() => {
                              setSelectedVocabId(opt.id);
                              setSelectedVocabOption(opt);
                            }}
                          >
                            {selectedVocabId === opt.id ? 'Đã chọn' : 'Chọn'}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {!isSearchingVocab && vocabSearchedQuery && vocabSearchResults.length === 0 && (
                    <div
                      id="vocabSearchEmptyState"
                      role="status"
                      style={{ marginTop: '4px', padding: '10px 12px', background: '#fffbeb', border: '1px solid #fcd34d', borderRadius: '6px', fontSize: '13px', color: '#92400e' }}
                    >
                      <div>Không tìm thấy từ &ldquo;{vocabSearchedQuery}&rdquo;.</div>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        id="btnCreateVocabFromSearch"
                        style={{ marginTop: '8px', fontSize: '12px', padding: '4px 8px' }}
                        onClick={() => {
                          setVocabCanonicalForm(vocabSearchedQuery);
                          setVocabTab('create');
                        }}
                      >
                        Tạo từ vựng mới &ldquo;{vocabSearchedQuery}&rdquo;
                      </button>
                    </div>
                  )}

                  {selectedVocabOption && (
                    <div style={{ marginTop: '12px', padding: '8px 12px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '6px', fontSize: '13px' }}>
                      Đã chọn: <strong>{selectedVocabOption.canonicalForm}</strong> ({selectedVocabOption.senseKey})
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ marginBottom: '16px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '12px', marginBottom: '12px' }}>
                    <div className="form-group">
                      <label htmlFor="inputVocabCanonical" className="form-label">
                        Từ / Cụm từ gốc *
                      </label>
                      <input
                        type="text"
                        id="inputVocabCanonical"
                        className="form-input"
                        value={vocabCanonicalForm}
                        onChange={(e) => setVocabCanonicalForm(e.target.value)}
                        placeholder="Ví dụ: resilient"
                        maxLength={300}
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="inputVocabSenseKey" className="form-label">
                        Nét nghĩa (senseKey)
                      </label>
                      <input
                        type="text"
                        id="inputVocabSenseKey"
                        className="form-input"
                        value={vocabSenseKey}
                        onChange={(e) => setVocabSenseKey(e.target.value)}
                        placeholder="default"
                        maxLength={100}
                      />
                    </div>
                  </div>

                  {(() => {
                    const q = vocabCanonicalForm.trim();
                    const normalizedSense = (vocabSenseKey.trim() || 'default').toLowerCase();
                    const stagedMatches = q
                      ? vocabulary.filter((v) => classifyVocabularyCandidateMatch(q, v.displayInfo.canonicalForm) !== null)
                      : [];
                    if (!isCheckingVocabDuplicates && vocabDuplicateCandidates.length === 0 && stagedMatches.length === 0) {
                      return null;
                    }
                    const needsVariantConfirm = vocabDuplicateCandidates.some((c) => {
                      const kind = classifyVocabularyCandidateMatch(q, c.canonicalForm);
                      return (
                        (kind === 'variant' || kind === 'diacritic') &&
                        (c.senseKey || 'default').trim().toLowerCase() === normalizedSense
                      );
                    });
                    return (
                      <div
                        id="vocabDuplicateWarning"
                        role="status"
                        style={{
                          marginBottom: '12px',
                          padding: '10px 12px',
                          background: '#fffbeb',
                          border: '1px solid #fcd34d',
                          borderRadius: '6px',
                          fontSize: '12px',
                          color: '#78350f',
                        }}
                      >
                        {isCheckingVocabDuplicates && vocabDuplicateCandidates.length === 0 && stagedMatches.length === 0 ? (
                          <div>Đang kiểm tra từ vựng tương tự cùng ngôn ngữ...</div>
                        ) : (
                          <>
                            <div style={{ fontWeight: 600, marginBottom: '6px' }}>
                              Cảnh báo có từ giống hoặc gần giống trong cùng ngôn ngữ:
                            </div>
                            {stagedMatches.map((s, idx) => (
                              <div
                                key={`staged-${s.localId}`}
                                id={`vocabStagedDuplicate-${idx}`}
                                style={{
                                  padding: '6px 8px',
                                  background: '#fef3c7',
                                  borderRadius: '4px',
                                  marginBottom: '4px',
                                }}
                              >
                                Đã có trong bài học này: <strong lang={courseLanguageCode}>{s.displayInfo.canonicalForm}</strong> ({s.displayInfo.senseKey || 'default'})
                                {s.displayInfo.meaningVi ? ` — ${s.displayInfo.meaningVi}` : ''}
                              </div>
                            ))}
                            {vocabDuplicateCandidates.map((cand, idx) => {
                              const sameSense = (cand.senseKey || 'default').trim().toLowerCase() === normalizedSense;
                              return (
                                <div
                                  key={cand.id}
                                  id={`vocabCatalogDuplicate-${idx}`}
                                  style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    gap: '8px',
                                    padding: '6px 8px',
                                    background: '#ffffff',
                                    border: '1px solid #fde68a',
                                    borderRadius: '4px',
                                    marginBottom: '4px',
                                  }}
                                >
                                  <div>
                                    <strong lang={courseLanguageCode}>{cand.canonicalForm}</strong>{' '}
                                    <span className="badge" style={{ fontSize: '11px', background: '#e2e8f0' }}>
                                      {cand.senseKey}
                                    </span>
                                    {sameSense && (
                                      <span style={{ marginLeft: '6px', color: '#b45309', fontWeight: 600 }}>
                                        (trùng nét nghĩa)
                                      </span>
                                    )}
                                    {(() => {
                                      const formatted = formatReading({
                                        reading: cand.reading,
                                        romanization: cand.romanization,
                                        phonetic: cand.phonetic,
                                        languageCode: courseLanguageCode,
                                      });
                                      if (!formatted) return null;
                                      return (
                                        <div style={{ fontSize: '11px', color: '#475569' }}>
                                          {formatted.text}
                                        </div>
                                      );
                                    })()}
                                    <div style={{ color: '#64748b' }}>
                                      {cand.meaningLabels?.vi ? `vi: ${cand.meaningLabels.vi} ` : ''}
                                      {cand.meaningLabels?.en ? `en: ${cand.meaningLabels.en}` : ''}
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    className="btn btn-secondary"
                                    id={`btnReuseDuplicateVocab-${idx}`}
                                    onClick={() => handleReuseDuplicateVocabulary(cand)}
                                    style={{ fontSize: '11px', padding: '4px 8px', whiteSpace: 'nowrap' }}
                                  >
                                    Dùng từ này
                                  </button>
                                </div>
                              );
                            })}
                            {needsVariantConfirm && (
                              <label
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  marginTop: '6px',
                                  fontWeight: 500,
                                  cursor: 'pointer',
                                }}
                              >
                                <input
                                  type="checkbox"
                                  id="checkboxConfirmDuplicateVocab"
                                  checked={vocabDuplicateConfirmed}
                                  onChange={(e) => setVocabDuplicateConfirmed(e.target.checked)}
                                />
                                Xác nhận tạo mục từ riêng dù có từ gần giống ở trên
                              </label>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })()}

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                    <div className="form-group">
                      <label htmlFor="inputVocabMeaningVi" className="form-label">
                        Ý nghĩa tiếng Việt *
                      </label>
                      <input
                        type="text"
                        id="inputVocabMeaningVi"
                        className="form-input"
                        value={vocabMeaningVi}
                        onChange={(e) => setVocabMeaningVi(e.target.value)}
                        placeholder="kiên cường, bền bỉ"
                        maxLength={2000}
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="inputVocabMeaningEn" className="form-label">
                        Ý nghĩa tiếng Anh
                      </label>
                      <input
                        type="text"
                        id="inputVocabMeaningEn"
                        className="form-input"
                        value={vocabMeaningEn}
                        onChange={(e) => setVocabMeaningEn(e.target.value)}
                        placeholder="able to withstand difficulty"
                        maxLength={2000}
                      />
                    </div>
                  </div>

                  {isJapaneseCourse && (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                      <div className="form-group">
                        <label htmlFor="inputVocabReading" className="form-label">
                          Cách đọc kana (tùy chọn)
                        </label>
                        <input
                          type="text"
                          id="inputVocabReading"
                          className="form-input"
                          lang={courseLanguageCode}
                          value={vocabReading}
                          onChange={(e) => setVocabReading(e.target.value)}
                          placeholder="Ví dụ: がくせい"
                          maxLength={300}
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor="inputVocabRomanization" className="form-label">
                          Romaji (tùy chọn)
                        </label>
                        <input
                          type="text"
                          id="inputVocabRomanization"
                          className="form-input"
                          value={vocabRomanization}
                          onChange={(e) => setVocabRomanization(e.target.value)}
                          placeholder="Ví dụ: gakusei"
                          maxLength={300}
                        />
                      </div>
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                    <div className="form-group">
                      <label htmlFor="inputVocabPhonetic" className="form-label">
                        Phiên âm (tùy chọn)
                      </label>
                      <input
                        type="text"
                        id="inputVocabPhonetic"
                        className="form-input"
                        value={vocabPhonetic}
                        onChange={(e) => setVocabPhonetic(e.target.value)}
                        placeholder="/rɪˈzɪliənt/"
                        maxLength={300}
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="inputVocabPartOfSpeech" className="form-label">
                        Từ loại (tùy chọn)
                      </label>
                      <input
                        type="text"
                        id="inputVocabPartOfSpeech"
                        className="form-input"
                        value={vocabPartOfSpeech}
                        onChange={(e) => setVocabPartOfSpeech(e.target.value)}
                        placeholder="adj"
                        maxLength={100}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="inputVocabExample" className="form-label">
                      Ví dụ minh họa (tùy chọn)
                    </label>
                    <textarea
                      id="inputVocabExample"
                      className="form-input"
                      rows={2}
                      value={vocabExample}
                      onChange={(e) => setVocabExample(e.target.value)}
                      placeholder="She is resilient in the face of adversity."
                      maxLength={4000}
                    />
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  id="btnCancelVocabModal"
                  onClick={() => setVocabModalOpen(false)}
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  id="btnSaveVocabModal"
                >
                  Thêm vào bản nháp
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Submit-for-review confirmation (H8) */}
      {submitConfirmOpen && (
        <div
          id="submitConfirmBackdrop"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1100,
            padding: '16px',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !isPendingRef.current) setSubmitConfirmOpen(false);
          }}
        >
          <div
            id="submitConfirmModal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="submitConfirmTitle"
            aria-describedby="submitConfirmBody"
            onKeyDown={(e) => {
              if (e.key === 'Escape' && !isPendingRef.current) {
                e.stopPropagation();
                setSubmitConfirmOpen(false);
              }
            }}
            style={{
              background: '#ffffff',
              borderRadius: '8px',
              maxWidth: '460px',
              width: '100%',
              padding: '24px',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
            }}
          >
            <h2 id="submitConfirmTitle" style={{ fontSize: '18px', fontWeight: 600, marginBottom: '12px', color: '#0f172a' }}>
              Nộp bài học để kiểm duyệt?
            </h2>
            <div id="submitConfirmBody" style={{ fontSize: '14px', color: '#334155', lineHeight: 1.5 }}>
              <p style={{ margin: 0 }}>
                Sau khi nộp, bản sửa đổi <strong>#{highestRev?.revisionNo}</strong> sẽ bị khóa và bạn
                không thể chỉnh sửa cho đến khi Quản trị viên phê duyệt hoặc yêu cầu chỉnh sửa.
              </p>
              <p style={{ margin: '8px 0 0' }}>
                Hãy kiểm tra lại nội dung trước khi tiếp tục.
              </p>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '20px' }}>
              <button
                type="button"
                className="btn btn-secondary"
                id="btnCancelSubmitConfirm"
                autoFocus
                onClick={() => setSubmitConfirmOpen(false)}
                disabled={isPending}
              >
                Quay lại chỉnh sửa
              </button>
              <button
                type="button"
                className="btn btn-primary"
                id="btnConfirmSubmitForReview"
                onClick={handleSubmitForReview}
                disabled={isPending}
              >
                {isPending ? 'Đang xử lý...' : 'Xác nhận nộp duyệt'}
              </button>
            </div>
          </div>
        </div>
      )}

      <SessionLostModal isOpen={sessionLost} />
    </div>
  );
}
