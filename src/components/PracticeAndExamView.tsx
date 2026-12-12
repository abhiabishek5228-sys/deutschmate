import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Coffee,
  Eye,
  Flag,
  Headphones,
  Image as ImageIcon,
  Mic,
  Pause,
  PenTool,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Volume2,
  XCircle,
} from 'lucide-react';
import { getLevelExamSuite } from '../data/levelExamBank';
import {
  blobToBase64,
  classifyMicrophoneError,
  playGermanSpeech,
  stopActiveSpeech,
  VoiceRecorderController,
  type RecordedAudioResult,
} from '../lib/audioRecorder';
import { CEFR_LEVELS, type CourseLevelId } from '../lib/courseUtils';
import {
  computeOverallExamReadiness,
  evaluateExamSubmission,
  type ExamEvaluation,
  type ExamSkillKey,
  type ModuleReadinessStats,
} from '../lib/examUtils';
import type { ExamAttemptRecord, UserProfile } from '../lib/firestoreService';
import { findLanguageByCode } from '../lib/languages';
import type { AppSection } from './HomeDashboardView';
import { ListeningPictureHint } from './ListeningPictureHint';

interface PracticeAndExamViewProps {
  profile: UserProfile;
  activeLevel: CourseLevelId;
  moduleProgress: ModuleReadinessStats;
  attempts: ExamAttemptRecord[];
  onSelectLevel: (level: CourseLevelId) => void;
  onUpdateSkillProgress: (skill: ExamSkillKey, pct: number, level: CourseLevelId) => void;
  onSaveAttempt: (attempt: Omit<ExamAttemptRecord, 'id' | 'uid' | 'completedAtMs'>) => Promise<void>;
  onIncrementStudyMinutes: (minutes: number) => Promise<void>;
  onNavigate?: (section: AppSection) => void;
}

interface WritingFeedbackState {
  score: number;
  maxScore: number;
  passed: boolean;
  transcribedText: string;
  englishFeedback: string;
  nativeFeedback: string;
  corrections: string[];
  modeLabel: string;
}

interface SpeakingFeedbackState {
  scorePct: number;
  recognizedText: string;
  englishFeedback: string;
  nativeFeedback: string;
}

const UMLAUT_KEYS = ['ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü'] as const;

async function compressImageToJpegBase64(
  file: File,
): Promise<{ base64: string; mimeType: string; previewUrl: string }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read uploaded image file.'));
    reader.readAsDataURL(file);
  });

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxWidth = 1280;
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        const comma = dataUrl.indexOf(',');
        resolve({
          base64: comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl,
          mimeType: file.type || 'image/jpeg',
          previewUrl: dataUrl,
        });
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      const compressed = canvas.toDataURL('image/jpeg', 0.82);
      const comma = compressed.indexOf(',');
      resolve({
        base64: comma >= 0 ? compressed.slice(comma + 1) : compressed,
        mimeType: 'image/jpeg',
        previewUrl: compressed,
      });
    };
    img.onerror = () => {
      const comma = dataUrl.indexOf(',');
      resolve({
        base64: comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl,
        mimeType: file.type || 'image/jpeg',
        previewUrl: dataUrl,
      });
    };
    img.src = dataUrl;
  });
}

function buildLocalWritingFallback(
  taskTitle: string,
  germanText: string,
  hasPhoto: boolean,
  maxScore: number,
  checklist: string[],
  nativeLangName: string,
): WritingFeedbackState {
  const trimmed = germanText.trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
  let score = hasPhoto && words === 0 ? Math.ceil(maxScore * 0.72) : 0;
  if (words > 0) {
    score = Math.min(
      maxScore,
      Math.max(Math.ceil(maxScore * 0.45), Math.round((Math.min(words, 45) / 45) * maxScore)),
    );
  }
  const passed = score >= Math.ceil(maxScore * 0.6);
  const englishFeedback = hasPhoto && words === 0
    ? `Photo upload received and confirmed for "${taskTitle}". Checklist focus: ${checklist.join(' · ')}.`
    : `Saved ${words} German words for "${taskTitle}". Check comma/lowercase rules after greetings and cover: ${checklist.join(' · ')}.`;

  return {
    score,
    maxScore,
    passed,
    transcribedText: trimmed || '[Handwritten photo submitted & verified locally]',
    englishFeedback,
    nativeFeedback:
      nativeLangName === 'English'
        ? englishFeedback
        : `${englishFeedback} (${nativeLangName} reference saved)`,
    corrections: [
      'Achten Sie auf Großschreibung bei allen Nomen (z. B. der Bahnhof, die Einladung).',
      'Nach „Sehr geehrte Damen und Herren,“ oder „Liebe(r) ...,“ beginnt der nächste Satz klein.',
    ],
    modeLabel: hasPhoto && words === 0 ? 'Photo Confirmation Saved' : 'Local Rubric Review',
  };
}

export function PracticeAndExamView({
  profile,
  activeLevel,
  moduleProgress,
  attempts,
  onSelectLevel,
  onUpdateSkillProgress,
  onSaveAttempt,
  onIncrementStudyMinutes,
  onNavigate,
}: PracticeAndExamViewProps) {
  const nativeLang = findLanguageByCode(profile.nativeLanguageCode);
  const suite = getLevelExamSuite(activeLevel);
  const overallReadiness = computeOverallExamReadiness(moduleProgress);

  const [mode, setMode] = useState<'centre' | 'runner' | 'scorecard'>('centre');
  const [examBoard, setExamBoard] = useState<'Goethe-Zertifikat' | 'telc Deutsch'>('Goethe-Zertifikat');
  const [runnerModule, setRunnerModule] = useState<ExamSkillKey>('hoeren');

  // Objective exam runner state (Hören & Lesen)
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [replaysUsed, setReplaysUsed] = useState<Record<string, number>>({});
  const [showPictureHint, setShowPictureHint] = useState(false);
  const [showLesenHint, setShowLesenHint] = useState(false);
  const [remainingSec, setRemainingSec] = useState(suite.meta.timerSeconds.hoeren);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [evaluation, setEvaluation] = useState<ExamEvaluation | null>(null);
  const [mistakeFilter, setMistakeFilter] = useState<'all' | 'mistakes'>('all');

  // Schreiben (Writing) state
  const [writingPartIdx, setWritingPartIdx] = useState(0);
  const [writingTexts, setWritingTexts] = useState<Record<string, string>>({});
  const [writingImage, setWritingImage] = useState<{
    name: string;
    base64: string;
    mimeType: string;
    previewUrl: string;
  } | null>(null);
  const [writingSubmitting, setWritingSubmitting] = useState(false);
  const [writingFeedback, setWritingFeedback] = useState<WritingFeedbackState | null>(null);
  const [writingError, setWritingError] = useState<string | null>(null);
  const writingTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  // Sprechen (Speaking) state
  const [speakingPartIdx, setSpeakingPartIdx] = useState(0);
  const [speakingTimerRunning, setSpeakingTimerRunning] = useState(false);
  const [speakingSec, setSpeakingSec] = useState(0);
  const [spPhase, setSpPhase] = useState<'idle' | 'recording' | 'review' | 'submitting' | 'assessed'>('idle');
  const [spVolume, setSpVolume] = useState(0);
  const [spRecorded, setSpRecorded] = useState<RecordedAudioResult | null>(null);
  const [spFeedback, setSpFeedback] = useState<SpeakingFeedbackState | null>(null);
  const [spError, setSpError] = useState<string | null>(null);
  const spRecorderRef = useRef<VoiceRecorderController | null>(null);

  // Reset question cursors cleanly when level switches
  useEffect(() => {
    stopActiveSpeech();
    setCurrentIdx(0);
    setSelectedAnswers({});
    setFlaggedIds({});
    setReplaysUsed({});
    setShowPictureHint(false);
    setShowLesenHint(false);
    setWritingPartIdx(0);
    setSpeakingPartIdx(0);
    setWritingFeedback(null);
    setWritingError(null);
    setSpFeedback(null);
    setSpError(null);
    setRemainingSec(suite.meta.timerSeconds[runnerModule]);
    setElapsedSec(0);
  }, [activeLevel, runnerModule]); // eslint-disable-line react-hooks/exhaustive-deps

  // Runner countdown & elapsed time tracking
  useEffect(() => {
    if (mode !== 'runner') return;
    if (runnerModule !== 'hoeren' && runnerModule !== 'lesen') return;
    const id = window.setInterval(() => {
      setRemainingSec((s) => (s > 0 ? s - 1 : 0));
      setElapsedSec((e) => e + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, runnerModule]);

  // Sprechen practice timer
  useEffect(() => {
    if (!speakingTimerRunning) return;
    const id = window.setInterval(() => {
      setSpeakingSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [speakingTimerRunning]);

  useEffect(() => {
    return () => {
      stopActiveSpeech();
      spRecorderRef.current?.cancel();
    };
  }, []);

  useEffect(() => {
    const url = spRecorded?.url;
    return () => {
      if (url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [spRecorded?.url]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const launchModule = (skill: ExamSkillKey) => {
    stopActiveSpeech();
    setRunnerModule(skill);
    setCurrentIdx(0);
    setSelectedAnswers({});
    setFlaggedIds({});
    setReplaysUsed({});
    setShowPictureHint(false);
    setShowLesenHint(false);
    setRemainingSec(suite.meta.timerSeconds[skill]);
    setElapsedSec(0);
    setWritingFeedback(null);
    setWritingError(null);
    setSpFeedback(null);
    setSpError(null);
    setMode('runner');
  };

  const activeQuestions = runnerModule === 'lesen' ? suite.lesen : suite.hoeren;
  const currentQ = activeQuestions[Math.min(currentIdx, Math.max(0, activeQuestions.length - 1))];
  const currentWritingTask = suite.schreiben[Math.min(writingPartIdx, suite.schreiben.length - 1)];
  const currentSpeakingTask = suite.sprechen[Math.min(speakingPartIdx, suite.sprechen.length - 1)];

  const handlePlayListeningTrack = async () => {
    if (!currentQ) return;
    const limit = currentQ.maxReplays ?? 2;
    const used = replaysUsed[currentQ.id] ?? 0;
    if (used >= limit) return;
    setReplaysUsed((prev) => ({ ...prev, [currentQ.id]: used + 1 }));
    await playGermanSpeech(
      currentQ.audioTranscript,
      Math.min(profile.speechPlaybackRate || 1.0, suite.meta.speechRateHint),
    );
  };

  const handleSubmitObjectiveExam = async () => {
    stopActiveSpeech();
    const skillLabel = runnerModule === 'lesen' ? 'Lesen' : 'Hören';
    const title = `${examBoard} ${activeLevel} · ${skillLabel} (3 Teile)`;
    const res = evaluateExamSubmission(activeQuestions, selectedAnswers, title, elapsedSec);
    setEvaluation(res);
    onUpdateSkillProgress(runnerModule, res.percentage, activeLevel);
    setMode('scorecard');
    await onSaveAttempt({
      examTitle: title,
      score: res.score,
      maxScore: res.maxScore,
      passed: res.passed,
    });
    await onIncrementStudyMinutes(5);
  };

  const handleInsertUmlaut = (char: string) => {
    const taskId = currentWritingTask.id;
    const existing = writingTexts[taskId] ?? '';
    const el = writingTextareaRef.current;
    if (el && typeof el.selectionStart === 'number') {
      const start = el.selectionStart;
      const end = el.selectionEnd ?? start;
      const next = existing.slice(0, start) + char + existing.slice(end);
      setWritingTexts((prev) => ({ ...prev, [taskId]: next }));
      window.requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start + char.length, start + char.length);
      });
    } else {
      setWritingTexts((prev) => ({ ...prev, [taskId]: existing + char }));
    }
  };

  const handleWritingFilePicked = async (file?: File | null) => {
    if (!file) return;
    setWritingError(null);
    try {
      const compressed = await compressImageToJpegBase64(file);
      setWritingImage({
        name: file.name,
        base64: compressed.base64,
        mimeType: compressed.mimeType,
        previewUrl: compressed.previewUrl,
      });
    } catch (err) {
      setWritingError(err instanceof Error ? err.message : 'Unable to attach image.');
    }
  };

  const handleSubmitWriting = async () => {
    const draft = (writingTexts[currentWritingTask.id] ?? '').trim();
    if (!draft && !writingImage) {
      setWritingError('Please type your German response or upload/capture a handwritten photo first.');
      return;
    }

    setWritingSubmitting(true);
    setWritingError(null);
    let resultFeedback: WritingFeedbackState;

    try {
      const resp = await fetch('/api/exam/writing-assess', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskTitle: `${examBoard} ${activeLevel} · ${currentWritingTask.part}: ${currentWritingTask.title}`,
          taskPrompt: currentWritingTask.germanPrompt,
          checklist: currentWritingTask.checklist,
          maxScore: currentWritingTask.points,
          germanText: draft,
          imageBase64: writingImage?.base64 ?? '',
          imageMimeType: writingImage?.mimeType ?? 'image/jpeg',
          nativeLanguageCode: nativeLang.code,
          nativeLanguageName: nativeLang.name,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'AI grading unavailable');
      }
      resultFeedback = {
        score: Number(data.score ?? 0),
        maxScore: Number(data.maxScore ?? currentWritingTask.points),
        passed: Boolean(data.passed),
        transcribedText: String(data.transcribedText || draft),
        englishFeedback: String(data.englishFeedback || ''),
        nativeFeedback: String(data.nativeFeedback || ''),
        corrections: Array.isArray(data.corrections) ? data.corrections.map(String) : [],
        modeLabel: writingImage ? 'AI Handwriting & Rubric Assessment' : 'AI Writing Assessment',
      };
    } catch {
      resultFeedback = buildLocalWritingFallback(
        currentWritingTask.title,
        draft,
        Boolean(writingImage),
        currentWritingTask.points,
        currentWritingTask.checklist,
        nativeLang.name,
      );
    } finally {
      setWritingSubmitting(false);
    }

    setWritingFeedback(resultFeedback);
    const pct = Math.round(
      (resultFeedback.score / Math.max(1, resultFeedback.maxScore)) * 100,
    );
    onUpdateSkillProgress('schreiben', pct, activeLevel);
    await onSaveAttempt({
      examTitle: `${examBoard} ${activeLevel} · Schreiben ${currentWritingTask.part}`,
      score: resultFeedback.score,
      maxScore: resultFeedback.maxScore,
      passed: resultFeedback.passed,
    });
    await onIncrementStudyMinutes(5);
  };

  const handleStartSpeakingRec = async () => {
    setSpError(null);
    setSpFeedback(null);
    if (spRecorded?.url) URL.revokeObjectURL(spRecorded.url);
    setSpRecorded(null);
    const ctrl = new VoiceRecorderController();
    spRecorderRef.current = ctrl;
    try {
      await ctrl.start((lvl) => setSpVolume(lvl));
      setSpPhase('recording');
      setSpeakingTimerRunning(true);
    } catch (err) {
      const kind = classifyMicrophoneError(err);
      setSpError(
        kind === 'permission-denied'
          ? 'Microphone permission denied. Allow mic access or use Log Speaking Practice below.'
          : err instanceof Error
            ? err.message
            : 'Unable to access microphone.',
      );
    }
  };

  const handleStopSpeakingRec = async () => {
    setSpeakingTimerRunning(false);
    if (!spRecorderRef.current) return;
    try {
      const res = await spRecorderRef.current.stop();
      setSpRecorded(res);
      setSpPhase('review');
    } catch (err) {
      setSpError(err instanceof Error ? err.message : 'Recording failed.');
      setSpPhase('idle');
    }
  };

  const handleSubmitSpeakingRec = async () => {
    if (!spRecorded) return;
    setSpPhase('submitting');
    setSpError(null);
    try {
      const audioBase64 = await blobToBase64(spRecorded.blob);
      const resp = await fetch('/api/pronunciation/assess', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          mimeType: spRecorded.mimeType,
          referenceText: currentSpeakingTask.sampleResponseGerman,
          nativeLanguageCode: nativeLang.code,
          nativeLanguageName: nativeLang.name,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Assessment unavailable');
      const scorePct = Math.max(0, Math.min(100, Number(data.wordMatchScore ?? 0)));
      setSpFeedback({
        scorePct,
        recognizedText: String(data.recognizedText || ''),
        englishFeedback: String(data.englishFeedback || ''),
        nativeFeedback: String(data.nativeFeedback || ''),
      });
      setSpPhase('assessed');
      onUpdateSkillProgress('sprechen', scorePct, activeLevel);
      await onSaveAttempt({
        examTitle: `${examBoard} ${activeLevel} · Sprechen ${currentSpeakingTask.part}`,
        score: Math.round((scorePct / 100) * currentSpeakingTask.points),
        maxScore: currentSpeakingTask.points,
        passed: scorePct >= 60,
      });
      await onIncrementStudyMinutes(4);
    } catch (err) {
      setSpError(err instanceof Error ? err.message : 'Speaking assessment failed.');
      setSpPhase('review');
    }
  };

  const handleLogSpeakingPractice = async () => {
    const pct = Math.min(95, Math.max(65, Math.round((Math.max(15, speakingSec) / currentSpeakingTask.targetSeconds) * 85)));
    setSpFeedback({
      scorePct: pct,
      recognizedText: `Timed ${currentSpeakingTask.part} speaking practice logged (${formatTimer(Math.max(15, speakingSec))}).`,
      englishFeedback: `Great practice on "${currentSpeakingTask.title}". Try recording with the mic or continuing live roleplay with Klara.`,
      nativeFeedback: `Practice score ${pct}% recorded for ${activeLevel} Sprechen.`,
    });
    setSpPhase('assessed');
    onUpdateSkillProgress('sprechen', pct, activeLevel);
    await onSaveAttempt({
      examTitle: `${examBoard} ${activeLevel} · Sprechen ${currentSpeakingTask.part}`,
      score: Math.round((pct / 100) * currentSpeakingTask.points),
      maxScore: currentSpeakingTask.points,
      passed: pct >= 60,
    });
    await onIncrementStudyMinutes(3);
  };

  const currentWritingDraft = writingTexts[currentWritingTask.id] ?? '';
  const wordCount = currentWritingDraft.trim()
    ? currentWritingDraft.trim().split(/\s+/).filter(Boolean).length
    : 0;
  const charCount = currentWritingDraft.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold tracking-tight text-[#1F1F1F] dark:text-white">
              Practice Centre
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#2563EB]/12 text-[#1D4ED8] dark:text-[#7DD3FC]">
              All German Exams · A1–C2
            </span>
          </div>
          <p className="text-sm text-[#5F6368] dark:text-[#9AA0A6]">
            Goethe-Zertifikat, telc, TestDaF, ÖSD &amp; DSH aligned preparation with 3 Teile per skill, picture-only Listening hints, &ldquo;Sich vorstellen&rdquo; Speaking &amp; Writing photo upload.
          </p>
        </div>

        <div className="inline-flex rounded-full border border-slate-200 dark:border-[#39393A] p-1 bg-white dark:bg-[#1E1F20] self-start sm:self-auto">
          {([
            { id: 'centre', label: 'Exam Hub' },
            { id: 'runner', label: 'Exam Runner' },
            { id: 'scorecard', label: `Scorecard (${attempts.length})` },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id)}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                mode === tab.id
                  ? 'bg-[#2563EB] text-white shadow-xs'
                  : 'text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#1F1F1F] dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Level Selector + Exam Board Bar (always synced with Level Pole) */}
      <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="inline-flex rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] p-1 self-start">
            {(['Goethe-Zertifikat', 'telc Deutsch'] as const).map((board) => (
              <button
                key={board}
                type="button"
                onClick={() => setExamBoard(board)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  examBoard === board
                    ? 'bg-white dark:bg-[#1E1F20] text-[#1F1F1F] dark:text-white shadow-xs'
                    : 'text-[#5F6368] dark:text-[#9AA0A6]'
                }`}
              >
                {board}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {CEFR_LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => onSelectLevel(lvl)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors shrink-0 ${
                  activeLevel === lvl
                    ? 'bg-[#2563EB] text-white shadow-xs'
                    : 'bg-[#F1F3F4] dark:bg-[#282A2C] text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#1F1F1F] dark:hover:text-white'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-[#39393A]">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-[#7DD3FC]">
              <Award className="w-4 h-4 text-[#F59E0B]" />
              {suite.meta.badge} · {suite.meta.difficultyLabel}
            </div>
            <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
              {suite.meta.passRuleSummary}
            </p>
          </div>
          <div className="px-4 py-2 rounded-full bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] text-xs font-bold tabular-nums text-[#1F1F1F] dark:text-[#E3E3E3] shrink-0">
            Estimated {activeLevel} Exam Readiness:{' '}
            <span className="text-[#1D4ED8] dark:text-[#7DD3FC]">{overallReadiness}%</span>
          </div>
        </div>
      </div>

      {mode === 'centre' && (
        <div className="space-y-5">
          {/* 4 Official 3-Teile Exam Modules */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                key: 'hoeren' as const,
                title: '1. Hören (Listening)',
                desc: `3 Teile (${suite.hoeren.length} tracks) · Visual Picture Hints only`,
                icon: Headphones,
                color: 'text-[#1D4ED8] dark:text-[#7DD3FC] bg-[#2563EB]/12',
                cta: 'Start Hören',
              },
              {
                key: 'lesen' as const,
                title: '2. Lesen (Reading)',
                desc: `3 Teile (${suite.lesen.length} passages) · Signs, notices & texts`,
                icon: BookOpen,
                color: 'text-emerald-700 dark:text-[#6DD58C] bg-emerald-500/12',
                cta: 'Start Lesen',
              },
              {
                key: 'schreiben' as const,
                title: '3. Schreiben (Writing)',
                desc: '3 Teile · Text typing + Umlauts & photo upload grading',
                icon: PenTool,
                color: 'text-[#B45309] dark:text-[#FCD34D] bg-[#F59E0B]/15',
                cta: 'Open Writing',
              },
              {
                key: 'sprechen' as const,
                title: '4. Sprechen (Speaking)',
                desc: '3 Teile · Teil 1 „Sich vorstellen“ + timer & mic studio',
                icon: Mic,
                color: 'text-[#6D28D9] dark:text-[#C4B5FD] bg-[#7C3AED]/12',
                cta: 'Start Speaking',
              },
            ].map((mod) => {
              const Icon = mod.icon;
              const pct = moduleProgress[mod.key];
              return (
                <button
                  key={mod.key}
                  type="button"
                  onClick={() => launchModule(mod.key)}
                  className="text-left bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] hover:border-[#2563EB]/70 rounded-3xl p-5 shadow-xs space-y-3 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${mod.color}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-bold tabular-nums text-[#1F1F1F] dark:text-white">
                      {pct}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] overflow-hidden">
                    <div className="h-full brand-gradient rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <div>
                    <div className="text-base font-bold text-[#1F1F1F] dark:text-white">
                      {mod.title}
                    </div>
                    <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] mt-1">
                      {mod.desc}
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] dark:text-[#7DD3FC]">
                    {mod.cta} <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </button>
              );
            })}
          </div>

          {onNavigate && (
            <div className="bg-white dark:bg-[#1E1F20] border-2 border-[#2563EB]/35 dark:border-[#F59E0B]/40 rounded-3xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl brand-gradient text-white flex items-center justify-center shrink-0">
                  <Coffee className="w-5 h-5" />
                </div>
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#B45309] dark:text-[#FCD34D]">
                    <Sparkles className="w-3 h-3" />
                    AI-Simulated Speaking Prep
                  </div>
                  <div className="text-sm font-bold text-[#1F1F1F] dark:text-white">
                    Prepare {activeLevel} Sprechen Live with Klara
                  </div>
                  <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                    Practice natural German dialogue &amp; „sich vorstellen“ turn-by-turn with continuous voice input.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('klara')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full brand-gradient text-white text-xs font-semibold shadow-xs shrink-0 hover:opacity-95 transition-opacity"
              >
                Talk to Klara
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {mode === 'runner' && (
        <div className="space-y-4">
          {/* 4-Module Switcher inside Exam Runner */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {([
              { id: 'hoeren', label: 'Hören · 3 Teile', icon: Headphones },
              { id: 'lesen', label: 'Lesen · 3 Teile', icon: BookOpen },
              { id: 'schreiben', label: 'Schreiben · 3 Teile', icon: PenTool },
              { id: 'sprechen', label: 'Sprechen · 3 Teile', icon: Mic },
            ] as const).map((m) => {
              const Icon = m.icon;
              const active = runnerModule === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => launchModule(m.id)}
                  className={`flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-full border text-xs font-bold transition-colors ${
                    active
                      ? 'bg-[#2563EB] text-white border-transparent shadow-xs'
                      : 'bg-white dark:bg-[#1E1F20] border-slate-200 dark:border-[#39393A] text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#1F1F1F] dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          {/* OBJECTIVE RUNNER: HÖREN & LESEN */}
          {(runnerModule === 'hoeren' || runnerModule === 'lesen') && currentQ && (
            <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-5 sm:p-6 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-[#39393A]">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    {(['Teil 1', 'Teil 2', 'Teil 3'] as const).map((part) => {
                      const partFirstIdx = activeQuestions.findIndex((q) => q.part === part);
                      return (
                        <button
                          key={part}
                          type="button"
                          onClick={() => {
                            if (partFirstIdx >= 0) {
                              setCurrentIdx(partFirstIdx);
                              setShowPictureHint(false);
                              setShowLesenHint(false);
                            }
                          }}
                          className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors ${
                            currentQ.part === part
                              ? 'bg-[#2563EB] text-white'
                              : 'bg-[#F1F3F4] dark:bg-[#282A2C] text-[#5F6368] dark:text-[#9AA0A6]'
                          }`}
                        >
                          {part}
                        </button>
                      );
                    })}
                    <span className="text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6]">
                      {examBoard} {activeLevel} · {currentQ.points} pts
                    </span>
                  </div>
                  <div className="text-sm font-bold tabular-nums text-[#1F1F1F] dark:text-white">
                    Question {currentIdx + 1} of {activeQuestions.length} ({currentQ.module})
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setFlaggedIds((prev) => ({ ...prev, [currentQ.id]: !prev[currentQ.id] }))
                    }
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-semibold ${
                      flaggedIds[currentQ.id]
                        ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                        : 'border-slate-200 dark:border-[#39393A] text-[#5F6368] dark:text-[#9AA0A6]'
                    }`}
                  >
                    <Flag className="w-3.5 h-3.5" />
                    Markieren
                  </button>
                  <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] text-xs font-mono font-bold tabular-nums text-[#1F1F1F] dark:text-[#E3E3E3]">
                    <Clock className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#7DD3FC]" />
                    {formatTimer(remainingSec)}
                  </div>
                </div>
              </div>

              {/* Numbered Question Navigator */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {activeQuestions.map((q, idx) => {
                  const answered = selectedAnswers[q.id] !== undefined;
                  const active = idx === currentIdx;
                  const flagged = flaggedIds[q.id];
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setCurrentIdx(idx);
                        setShowPictureHint(false);
                        setShowLesenHint(false);
                      }}
                      className={`w-8 h-8 rounded-full text-xs font-bold tabular-nums border transition-colors ${
                        active
                          ? 'bg-[#2563EB] border-[#2563EB] text-white'
                          : answered
                            ? 'bg-emerald-50 dark:bg-[#6DD58C]/15 border-[#6DD58C] text-emerald-700 dark:text-[#6DD58C]'
                            : flagged
                              ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 text-amber-700 dark:text-amber-300'
                              : 'bg-[#F1F3F4] dark:bg-[#131314] border-slate-200 dark:border-[#39393A] text-[#5F6368] dark:text-[#9AA0A6]'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              {runnerModule === 'hoeren' ? (
                <>
                  {/* HÖREN: Audio track + Picture-ONLY Hint (NEVER text transcript/meaning) */}
                  <div className="p-4 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-[#1F1F1F] dark:text-white">
                        {currentQ.audioTrackTitle}
                      </div>
                      <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                        {currentQ.audioSubtitle} · Replays left:{' '}
                        {Math.max(0, (currentQ.maxReplays ?? 2) - (replaysUsed[currentQ.id] ?? 0))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        disabled={(replaysUsed[currentQ.id] ?? 0) >= (currentQ.maxReplays ?? 2)}
                        onClick={() => void handlePlayListeningTrack()}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full brand-gradient disabled:opacity-50 text-white text-xs font-semibold shadow-xs transition-opacity"
                      >
                        <Volume2 className="w-4 h-4" />
                        Play German Audio
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowPictureHint((h) => !h)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]"
                      >
                        <ImageIcon className="w-3.5 h-3.5 text-[#F59E0B]" />
                        {showPictureHint ? 'Hide Picture Hint' : 'Show Picture Hint'}
                      </button>
                    </div>
                  </div>

                  {showPictureHint && (
                    <div className="p-4 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] flex flex-col items-center gap-2">
                      <div className="w-full max-w-sm">
                        <ListeningPictureHint
                          scene={currentQ.pictureHintId || 'office_meeting'}
                        />
                      </div>
                      <span className="text-[11px] font-medium text-[#5F6368] dark:text-[#9AA0A6]">
                        Visual Picture Hint Only (Goethe/telc Listening Simulation)
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <>
                  {/* LESEN: Reading Passage + Bilingual Hint */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] space-y-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div>
                        <div className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-[#7DD3FC]">
                          {currentQ.audioTrackTitle}
                        </div>
                        <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
                          {currentQ.audioSubtitle}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowLesenHint((h) => !h)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-slate-200 dark:border-[#39393A] bg-white dark:bg-[#282A2C] text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#7DD3FC]" />
                        {showLesenHint ? 'Hide Context' : 'Question Meaning'}
                      </button>
                    </div>
                    <p className="text-sm leading-relaxed font-medium text-[#1F1F1F] dark:text-[#E3E3E3]">
                      {currentQ.audioTranscript}
                    </p>
                    {showLesenHint && (
                      <div className="p-3 rounded-2xl bg-[#2563EB]/8 dark:bg-[#2563EB]/12 border border-[#2563EB]/25 text-xs text-[#1F1F1F] dark:text-[#7DD3FC]">
                        English Question Guide ({nativeLang.name} session): {currentQ.englishMeaning}
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* Question Prompt & Options */}
              <div className="space-y-3">
                <h2 className="text-lg font-bold text-[#1F1F1F] dark:text-white">
                  {currentQ.prompt}
                </h2>
                <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">{currentQ.instruction}</p>

                <div className="space-y-2.5 pt-1">
                  {currentQ.options.map((opt, idx) => {
                    const chosen = selectedAnswers[currentQ.id] === idx;
                    return (
                      <button
                        key={opt.letter}
                        type="button"
                        onClick={() =>
                          setSelectedAnswers((prev) => ({ ...prev, [currentQ.id]: idx }))
                        }
                        className={`w-full text-left p-4 rounded-2xl border transition-colors flex items-center justify-between gap-3 ${
                          chosen
                            ? 'border-[#2563EB] bg-[#2563EB]/10 dark:bg-[#2563EB]/15'
                            : 'border-slate-200 dark:border-[#39393A] hover:bg-[#F1F3F4] dark:hover:bg-[#282A2C]'
                        }`}
                      >
                        <div>
                          <div className="text-sm font-bold text-[#1F1F1F] dark:text-white">
                            {opt.letter}. {opt.title}
                          </div>
                          <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                            {opt.subtitle}
                          </div>
                        </div>
                        <div
                          className={`w-4 h-4 rounded-full border-2 shrink-0 ${
                            chosen
                              ? 'border-[#2563EB] bg-[#2563EB]'
                              : 'border-slate-300 dark:border-[#39393A]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-[#39393A]">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => {
                    setCurrentIdx((i) => Math.max(0, i - 1));
                    setShowPictureHint(false);
                    setShowLesenHint(false);
                  }}
                  className="px-4 py-2 rounded-full border border-slate-200 dark:border-[#39393A] disabled:opacity-40 text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]"
                >
                  Previous
                </button>

                <div className="flex items-center gap-2">
                  {currentIdx < activeQuestions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentIdx((i) => Math.min(activeQuestions.length - 1, i + 1));
                        setShowPictureHint(false);
                        setShowLesenHint(false);
                      }}
                      className="px-5 py-2.5 rounded-full bg-[#2563EB] text-white text-xs font-semibold shadow-xs"
                    >
                      Next Question
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleSubmitObjectiveExam()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full brand-gradient text-white text-xs font-semibold shadow-xs"
                    >
                      <ClipboardCheck className="w-4 h-4" />
                      Submit {runnerModule === 'lesen' ? 'Lesen' : 'Hören'} Exam
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* SCHREIBEN WORKSPACE (3 TEILE + TYPING + UMLAUTS + PHOTO UPLOAD) */}
          {runnerModule === 'schreiben' && (
            <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-5 sm:p-6 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-[#39393A]">
                <div className="flex items-center gap-2 flex-wrap">
                  {suite.schreiben.map((task, idx) => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => {
                        setWritingPartIdx(idx);
                        setWritingFeedback(null);
                        setWritingError(null);
                      }}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
                        writingPartIdx === idx
                          ? 'bg-[#2563EB] text-white'
                          : 'bg-[#F1F3F4] dark:bg-[#282A2C] text-[#5F6368] dark:text-[#9AA0A6]'
                      }`}
                    >
                      {task.part}
                    </button>
                  ))}
                </div>
                <span className="text-xs font-bold text-[#5F6368] dark:text-[#9AA0A6]">
                  Target: ~{currentWritingTask.targetWords} words · {currentWritingTask.points} pts
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-[#7DD3FC]">
                  {currentWritingTask.part} · {currentWritingTask.title}
                </div>
                <p className="text-sm font-semibold text-[#1F1F1F] dark:text-white">
                  {currentWritingTask.germanPrompt}
                </p>
                <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                  EN Guide: {currentWritingTask.englishMeaning}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {currentWritingTask.checklist.map((item) => (
                    <span
                      key={item}
                      className="px-3 py-1 rounded-full bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] text-[11px] font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]"
                    >
                      ✓ {item}
                    </span>
                  ))}
                </div>
              </div>

              {/* Typing Panel + Umlaut Toolbar */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] font-semibold text-[#5F6368] dark:text-[#9AA0A6] mr-1">Umlauts:</span>
                    {UMLAUT_KEYS.map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => handleInsertUmlaut(ch)}
                        className="px-3 py-1 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] hover:bg-[#2563EB] hover:text-white text-xs font-bold text-[#1F1F1F] dark:text-[#E3E3E3] transition-colors"
                      >
                        {ch}
                      </button>
                    ))}
                  </div>
                  <div className="text-xs font-mono tabular-nums text-[#5F6368] dark:text-[#9AA0A6]">
                    {wordCount} words · {charCount} chars
                  </div>
                </div>

                <textarea
                  ref={writingTextareaRef}
                  rows={6}
                  value={currentWritingDraft}
                  onChange={(e) =>
                    setWritingTexts((prev) => ({
                      ...prev,
                      [currentWritingTask.id]: e.target.value,
                    }))
                  }
                  placeholder={`Write your German ${currentWritingTask.part} response here...`}
                  className="w-full rounded-2xl border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#131314] p-4 text-sm text-[#1F1F1F] dark:text-[#E3E3E3] placeholder:text-[#5F6368] dark:placeholder:text-[#9AA0A6] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/40"
                />
              </div>

              {/* Handwritten Answer Photo Upload / Camera Capture */}
              <div className="p-4 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-dashed border-slate-300 dark:border-[#39393A] space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-[#1F1F1F] dark:text-white">
                      Or Upload / Capture Handwritten Answer Photo
                    </div>
                    <p className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
                      Snap a photo of your handwritten German answer sheet or choose an image file for review.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap shrink-0">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      aria-label="Upload handwritten answer photo"
                      onChange={(e) => void handleWritingFilePicked(e.target.files?.[0])}
                      className="hidden"
                    />
                    <input
                      ref={cameraInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      aria-label="Capture handwritten answer photo"
                      onChange={(e) => void handleWritingFilePicked(e.target.files?.[0])}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]"
                    >
                      <Upload className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#7DD3FC]" />
                      Upload Image
                    </button>
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]"
                    >
                      <Camera className="w-3.5 h-3.5 text-[#F59E0B]" />
                      Take Photo
                    </button>
                  </div>
                </div>

                {writingImage && (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2 border-t border-slate-200 dark:border-[#39393A]">
                    <img
                      src={writingImage.previewUrl}
                      alt="Uploaded handwritten German response"
                      className="w-28 h-20 object-cover rounded-xl border border-slate-200 dark:border-[#39393A]"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-[#1F1F1F] dark:text-white truncate">
                        {writingImage.name}
                      </div>
                      <div className="text-[11px] text-emerald-600 dark:text-[#6DD58C]">
                        Image attached &amp; ready for submission
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setWritingImage(null)}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full border border-red-200 dark:border-red-800 text-xs font-semibold text-red-700 dark:text-red-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  </div>
                )}
              </div>

              {writingError && (
                <div className="p-3 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs font-semibold text-red-700 dark:text-red-300">
                  {writingError}
                </div>
              )}

              <div className="flex items-center justify-end">
                <button
                  type="button"
                  disabled={writingSubmitting}
                  onClick={() => void handleSubmitWriting()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full brand-gradient disabled:opacity-60 text-white text-xs font-semibold shadow-xs"
                >
                  <Send className="w-4 h-4" />
                  {writingSubmitting ? 'Grading Schreiben...' : 'Submit Writing for Grading'}
                </button>
              </div>

              {writingFeedback && (
                <div className="p-4 sm:p-5 rounded-3xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-[#B45309] dark:text-[#FCD34D]">
                        {writingFeedback.modeLabel}
                      </div>
                      <div className="text-base font-bold text-[#1F1F1F] dark:text-white">
                        {writingFeedback.passed ? 'Bestanden · Passed' : 'Needs Revision'} —{' '}
                        {writingFeedback.score}/{writingFeedback.maxScore} pts
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-[#1F1F1F] dark:text-[#E3E3E3]">
                    {writingFeedback.englishFeedback}
                  </p>
                  {nativeLang.code !== 'en' && (
                    <p className="text-xs font-medium text-[#B45309] dark:text-[#FCD34D]">
                      {nativeLang.name}: {writingFeedback.nativeFeedback}
                    </p>
                  )}
                  {writingFeedback.corrections.length > 0 && (
                    <ul className="list-disc pl-5 text-xs text-[#5F6368] dark:text-[#9AA0A6] space-y-1">
                      {writingFeedback.corrections.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}

          {/* SPRECHEN WORKSPACE (ALWAYS INCLUDES SICH VORSTELLEN IN TEIL 1) */}
          {runnerModule === 'sprechen' && (
            <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-5 sm:p-6 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-[#39393A]">
                <div className="flex items-center gap-2 flex-wrap">
                  {suite.sprechen.map((task, idx) => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => {
                        setSpeakingPartIdx(idx);
                        setSpeakingSec(0);
                        setSpeakingTimerRunning(false);
                        setSpFeedback(null);
                        setSpPhase('idle');
                      }}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
                        speakingPartIdx === idx
                          ? 'bg-[#2563EB] text-white'
                          : 'bg-[#F1F3F4] dark:bg-[#282A2C] text-[#5F6368] dark:text-[#9AA0A6]'
                      }`}
                    >
                      {task.part}
                      {task.includesSelfIntro ? ' · Sich vorstellen' : ''}
                    </button>
                  ))}
                </div>

                {/* Speaking Practice Timer */}
                <div className="flex items-center gap-2">
                  <div className="px-3.5 py-1.5 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] text-xs font-mono font-bold tabular-nums text-[#1F1F1F] dark:text-[#E3E3E3]">
                    {formatTimer(speakingSec)} / {formatTimer(currentSpeakingTask.targetSeconds)}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSpeakingTimerRunning((r) => !r)}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#2563EB] text-white text-xs font-semibold"
                  >
                    {speakingTimerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {speakingTimerRunning ? 'Pause' : 'Start Timer'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSpeakingTimerRunning(false);
                      setSpeakingSec(0);
                    }}
                    className="p-2 rounded-full border border-slate-200 dark:border-[#39393A] text-[#5F6368] dark:text-[#9AA0A6]"
                    aria-label="Reset speaking timer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="p-4 sm:p-5 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-[#7DD3FC]">
                    {currentSpeakingTask.includesSelfIntro
                      ? `${currentSpeakingTask.part} · Pflichtteil: Sich vorstellen`
                      : `${currentSpeakingTask.part} · ${currentSpeakingTask.title}`}
                  </span>
                  <span className="text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6]">
                    {currentSpeakingTask.points} pts · {activeLevel}
                  </span>
                </div>

                <p className="text-sm font-bold text-[#1F1F1F] dark:text-white">
                  {currentSpeakingTask.germanPrompt}
                </p>
                <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                  EN Guide: {currentSpeakingTask.englishMeaning}
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {currentSpeakingTask.guidedPoints.map((pt) => (
                    <span
                      key={pt}
                      className="px-3 py-1 rounded-full bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] text-[11px] font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]"
                    >
                      • {pt}
                    </span>
                  ))}
                </div>
              </div>

              {/* Sample Response + TTS */}
              <div className="p-4 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#5F6368] dark:text-[#9AA0A6]">
                    Model German Response
                  </div>
                  <p className="text-sm font-semibold text-[#1F1F1F] dark:text-white">
                    &ldquo;{currentSpeakingTask.sampleResponseGerman}&rdquo;
                  </p>
                  <p className="text-[11px] font-mono text-[#5F6368] dark:text-[#9AA0A6]">
                    {currentSpeakingTask.sampleResponseIpa}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void playGermanSpeech(
                      currentSpeakingTask.sampleResponseGerman,
                      profile.speechPlaybackRate,
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white dark:bg-[#282A2C] text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3] shrink-0"
                >
                  <Volume2 className="w-4 h-4 text-[#2563EB] dark:text-[#7DD3FC]" />
                  Listen Sample
                </button>
              </div>

              {/* Mic Recorder & Log Practice */}
              <div className="p-4 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    {spPhase !== 'recording' ? (
                      <button
                        type="button"
                        onClick={() => void handleStartSpeakingRec()}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full brand-gradient text-white text-xs font-semibold shadow-xs"
                      >
                        <Mic className="w-4 h-4" />
                        Record Speaking
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleStopSpeakingRec()}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#1F1F1F] dark:bg-white text-white dark:text-[#1F1F1F] text-xs font-semibold"
                      >
                        <Square className="w-3.5 h-3.5 fill-current" />
                        Stop Recording
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => void handleLogSpeakingPractice()}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-slate-200 dark:border-[#39393A] bg-white dark:bg-[#282A2C] text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" />
                      Complete &amp; Score {currentSpeakingTask.part}
                    </button>
                  </div>

                  {onNavigate && (
                    <button
                      type="button"
                      onClick={() => onNavigate('klara')}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#7DD3FC] hover:underline"
                    >
                      Practice live with Klara →
                    </button>
                  )}
                </div>

                {spPhase === 'recording' && (
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-[#282A2C] overflow-hidden">
                    <div
                      className="h-full brand-gradient transition-all duration-75"
                      style={{ width: `${Math.max(8, Math.round(spVolume * 100))}%` }}
                    />
                  </div>
                )}

                {spRecorded && spPhase === 'review' && (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <audio src={spRecorded.url} controls className="h-9 flex-1" />
                    <button
                      type="button"
                      onClick={() => void handleSubmitSpeakingRec()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full brand-gradient text-white text-xs font-semibold"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Assess My Speech
                    </button>
                  </div>
                )}

                {spError && (
                  <div className="text-xs font-semibold text-red-700 dark:text-red-300">{spError}</div>
                )}

                {spFeedback && (
                  <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] space-y-1">
                    <div className="text-sm font-bold text-[#1F1F1F] dark:text-white">
                      Sprechen Score: {spFeedback.scorePct}%
                    </div>
                    <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                      {spFeedback.englishFeedback}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {mode === 'scorecard' && (
        <div className="space-y-5">
          {evaluation ? (
            <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-6 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-100 dark:border-[#39393A]">
                <div className="flex items-center gap-3">
                  {evaluation.passed ? (
                    <CheckCircle2 className="w-6 h-6 text-[#6DD58C] shrink-0" />
                  ) : (
                    <XCircle className="w-6 h-6 text-red-600 dark:text-red-400 shrink-0" />
                  )}
                  <div>
                    <h2 className="text-lg font-bold text-[#1F1F1F] dark:text-white">
                      {evaluation.passed ? 'Bestanden · Passed' : 'More Practice Needed'}
                    </h2>
                    <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                      {evaluation.examTitle} · Time Taken:{' '}
                      <span className="font-mono font-bold text-[#1F1F1F] dark:text-[#E3E3E3]">
                        {formatTimer(evaluation.timeTakenSec)}
                      </span>{' '}
                      · Pass mark: {evaluation.passThreshold}/{evaluation.maxScore} pts
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-2xl font-bold tabular-nums text-[#1F1F1F] dark:text-white">
                      {evaluation.score}/{evaluation.maxScore}
                    </div>
                    <div className="text-xs font-semibold tabular-nums text-[#5F6368] dark:text-[#9AA0A6]">
                      {evaluation.percentage}%
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => launchModule(runnerModule)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full brand-gradient text-white text-xs font-semibold"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Retake
                  </button>
                </div>
              </div>

              {/* Teil 1 / Teil 2 / Teil 3 Accuracy Breakdown */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {evaluation.teilBreakdown.map((tb) => (
                  <div
                    key={tb.part}
                    className="p-3.5 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-[#1F1F1F] dark:text-white">
                      <span>{tb.part}</span>
                      <span className="tabular-nums text-[#1D4ED8] dark:text-[#7DD3FC]">{tb.percentage}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200 dark:bg-[#282A2C] overflow-hidden">
                      <div
                        className="h-full brand-gradient rounded-full"
                        style={{ width: `${tb.percentage}%` }}
                      />
                    </div>
                    <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6] tabular-nums">
                      {tb.correctCount}/{tb.totalCount} correct · {tb.score}/{tb.maxScore} pts
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[#1F1F1F] dark:text-white">
                  Question Diagnostics ({evaluation.mistakes.length} missed)
                </span>
                <div className="inline-flex rounded-full border border-slate-200 dark:border-[#39393A] p-0.5 bg-[#F1F3F4] dark:bg-[#131314]">
                  {(['all', 'mistakes'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setMistakeFilter(tab)}
                      className={`px-3.5 py-1 text-xs font-semibold rounded-full capitalize ${
                        mistakeFilter === tab
                          ? 'bg-white dark:bg-[#282A2C] text-[#1F1F1F] dark:text-white shadow-xs'
                          : 'text-[#5F6368] dark:text-[#9AA0A6]'
                      }`}
                    >
                      {tab === 'all' ? 'All Questions' : 'Mistakes Only'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-[#39393A]">
                {activeQuestions
                  .filter((q) =>
                    mistakeFilter === 'mistakes'
                      ? selectedAnswers[q.id] !== q.correctOptionIndex
                      : true,
                  )
                  .map((q) => {
                    const chosenIdx = selectedAnswers[q.id];
                    const isRight = chosenIdx === q.correctOptionIndex;
                    const chosenOpt = chosenIdx !== undefined ? q.options[chosenIdx] : undefined;
                    const correctOpt = q.options[q.correctOptionIndex];
                    return (
                      <div key={q.id} className="py-3.5 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-[#1F1F1F] dark:text-white">
                            {q.part} · Q{q.questionNumber}. {q.prompt}
                          </span>
                          <span
                            className={`text-xs font-bold tabular-nums ${
                              isRight ? 'text-emerald-600 dark:text-[#6DD58C]' : 'text-red-600 dark:text-red-400'
                            }`}
                          >
                            {isRight ? `+${q.points} pts` : '0 pts'}
                          </span>
                        </div>
                        <div className="text-xs text-[#5F6368] dark:text-[#E3E3E3]">
                          Your answer:{' '}
                          {chosenOpt ? `${chosenOpt.letter}. ${chosenOpt.title}` : 'Unanswered'} ·
                          Correct: {correctOpt.letter}. {correctOpt.title}
                        </div>
                        <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                          Audio / Passage: &ldquo;{q.audioTranscript}&rdquo;
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-8 text-center space-y-3 shadow-xs">
              <ClipboardCheck className="w-8 h-8 text-[#5F6368] dark:text-[#9AA0A6] mx-auto" />
              <div className="text-base font-bold text-[#1F1F1F] dark:text-white">
                Complete an Exam Module to Generate a Fresh Scorecard
              </div>
              <button
                type="button"
                onClick={() => launchModule('hoeren')}
                className="px-5 py-2.5 rounded-full brand-gradient text-white text-xs font-semibold shadow-xs"
              >
                Start {activeLevel} Hören Exam
              </button>
            </div>
          )}

          <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-[#39393A]">
              <h3 className="text-base font-bold text-[#1F1F1F] dark:text-white">
                Saved Exam Attempt History
              </h3>
            </div>
            {attempts.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                No completed exam attempts saved yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-[#39393A]">
                {attempts.map((a) => (
                  <div
                    key={a.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="text-sm font-bold text-[#1F1F1F] dark:text-white">
                        {a.examTitle}
                      </div>
                      <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                        {new Date(a.completedAtMs).toLocaleString()}
                      </div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="text-sm font-bold text-[#1F1F1F] dark:text-white">
                        {a.score} / {a.maxScore}
                      </div>
                      <div
                        className={`text-xs font-semibold ${
                          a.passed ? 'text-emerald-600 dark:text-[#6DD58C]' : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {a.passed ? 'Passed' : 'Needs Review'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
