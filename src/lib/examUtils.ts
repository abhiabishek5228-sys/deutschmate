export interface ExamOption {
  letter: string;
  title: string;
  subtitle: string;
}

export type PictureHintSceneId =
  | 'supermarket_prices'
  | 'cafe_order'
  | 'family_livingroom'
  | 'train_platform'
  | 'store_closing'
  | 'airport_gate'
  | 'clinic_calendar'
  | 'restaurant_water'
  | 'classroom_floor'
  | 'office_meeting'
  | 'weather_forecast'
  | 'pharmacy_medicine'
  | 'university_lecture'
  | 'city_cycling'
  | 'conference_stage';

export interface ExamQuestion {
  id: string;
  module: string;
  part: 'Teil 1' | 'Teil 2' | 'Teil 3';
  sectionType?: 'hoeren' | 'lesen';
  questionNumber: number;
  points: number;
  audioTrackTitle: string;
  audioSubtitle: string;
  audioTranscript: string;
  prompt: string;
  instruction: string;
  englishMeaning: string;
  options: ExamOption[];
  correctOptionIndex: number;
  maxReplays?: number;
  pictureHintId?: PictureHintSceneId;
}

export interface WritingExamTask {
  id: string;
  part: 'Teil 1' | 'Teil 2' | 'Teil 3';
  title: string;
  germanPrompt: string;
  englishMeaning: string;
  checklist: string[];
  targetWords: number;
  points: number;
}

export interface SpeakingExamTask {
  id: string;
  part: 'Teil 1' | 'Teil 2' | 'Teil 3';
  title: string;
  includesSelfIntro?: boolean;
  germanPrompt: string;
  englishMeaning: string;
  guidedPoints: string[];
  sampleResponseGerman: string;
  sampleResponseIpa: string;
  targetSeconds: number;
  points: number;
}

export interface ExamMistake {
  questionId: string;
  questionNumber: number;
  module: string;
  prompt: string;
  englishMeaning: string;
  userAnswer: string;
  correctAnswer: string;
  transcript: string;
  pointsDeducted: number;
}

export interface TeilAccuracyBreakdown {
  part: 'Teil 1' | 'Teil 2' | 'Teil 3';
  score: number;
  maxScore: number;
  percentage: number;
  correctCount: number;
  totalCount: number;
}

export interface ExamEvaluation {
  examTitle: string;
  score: number;
  maxScore: number;
  passThreshold: number;
  passed: boolean;
  percentage: number;
  answeredCount: number;
  timeTakenSec: number;
  teilBreakdown: TeilAccuracyBreakdown[];
  mistakes: ExamMistake[];
}

export type ExamSkillKey = 'hoeren' | 'lesen' | 'schreiben' | 'sprechen';

export type ModuleReadinessStats = Record<ExamSkillKey, number>;

export const ZERO_MODULE_PROGRESS: ModuleReadinessStats = {
  hoeren: 0,
  lesen: 0,
  schreiben: 0,
  sprechen: 0,
};

export function getModuleProgressStorageKey(uid: string, level?: string): string {
  const norm = level ? level.toUpperCase() : 'GLOBAL';
  return `deutschmate_module_progress_v2_${uid}_${norm}`;
}

export function loadModuleProgress(uid: string, level = 'A1'): ModuleReadinessStats {
  try {
    const raw = localStorage.getItem(getModuleProgressStorageKey(uid, level));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ModuleReadinessStats>;
      return {
        hoeren: Math.min(100, Math.max(0, Number(parsed.hoeren) || 0)),
        lesen: Math.min(100, Math.max(0, Number(parsed.lesen) || 0)),
        schreiben: Math.min(100, Math.max(0, Number(parsed.schreiben) || 0)),
        sprechen: Math.min(100, Math.max(0, Number(parsed.sprechen) || 0)),
      };
    }
  } catch {
    // Ignore storage error
  }
  return { ...ZERO_MODULE_PROGRESS };
}

export function saveModuleSkillProgress(
  uid: string,
  skill: ExamSkillKey,
  percentage: number,
  level = 'A1',
): ModuleReadinessStats {
  const current = loadModuleProgress(uid, level);
  const clamped = Math.min(100, Math.max(0, Math.round(percentage)));
  const next: ModuleReadinessStats = {
    ...current,
    [skill]: Math.max(current[skill], clamped),
  };
  try {
    localStorage.setItem(getModuleProgressStorageKey(uid, level), JSON.stringify(next));
  } catch {
    // Ignore quota failure
  }
  return next;
}

export function computeOverallExamReadiness(stats: ModuleReadinessStats): number {
  const values = [stats.hoeren, stats.lesen, stats.schreiben, stats.sprechen];
  const attempted = values.filter((v) => v > 0);
  if (attempted.length === 0) return 0;
  return Math.round(values.reduce((acc, v) => acc + v, 0) / 4);
}

export function evaluateExamSubmission(
  questions: ExamQuestion[],
  selectedAnswers: Record<string, number>,
  examTitle = 'Goethe-Zertifikat A1 · Hören Practice',
  timeTakenSec = 0,
): ExamEvaluation {
  let score = 0;
  let maxScore = 0;
  let answeredCount = 0;
  const mistakes: ExamMistake[] = [];

  const partBuckets: Record<
    'Teil 1' | 'Teil 2' | 'Teil 3',
    { score: number; maxScore: number; correctCount: number; totalCount: number }
  > = {
    'Teil 1': { score: 0, maxScore: 0, correctCount: 0, totalCount: 0 },
    'Teil 2': { score: 0, maxScore: 0, correctCount: 0, totalCount: 0 },
    'Teil 3': { score: 0, maxScore: 0, correctCount: 0, totalCount: 0 },
  };

  for (const q of questions) {
    maxScore += q.points;
    const bucket = partBuckets[q.part];
    bucket.maxScore += q.points;
    bucket.totalCount += 1;

    const chosenIdx = selectedAnswers[q.id];
    if (chosenIdx !== undefined) {
      answeredCount++;
    }

    if (chosenIdx === q.correctOptionIndex) {
      score += q.points;
      bucket.score += q.points;
      bucket.correctCount += 1;
    } else {
      const chosenOpt = chosenIdx !== undefined ? q.options[chosenIdx] : undefined;
      const correctOpt = q.options[q.correctOptionIndex];
      mistakes.push({
        questionId: q.id,
        questionNumber: q.questionNumber,
        module: q.module,
        prompt: q.prompt,
        englishMeaning: q.englishMeaning,
        userAnswer: chosenOpt ? `${chosenOpt.letter}. ${chosenOpt.title}` : 'No answer selected',
        correctAnswer: `${correctOpt.letter}. ${correctOpt.title}`,
        transcript: q.audioTranscript,
        pointsDeducted: q.points,
      });
    }
  }

  const teilBreakdown: TeilAccuracyBreakdown[] = (['Teil 1', 'Teil 2', 'Teil 3'] as const).map(
    (part) => {
      const b = partBuckets[part];
      return {
        part,
        score: b.score,
        maxScore: b.maxScore,
        percentage: b.maxScore > 0 ? Math.round((b.score / b.maxScore) * 100) : 0,
        correctCount: b.correctCount,
        totalCount: b.totalCount,
      };
    },
  );

  const passThreshold = Math.ceil(maxScore * 0.6);
  const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;

  return {
    examTitle,
    score,
    maxScore,
    passThreshold,
    passed: score >= passThreshold,
    percentage,
    answeredCount,
    timeTakenSec: Math.max(0, Math.round(timeTakenSec)),
    teilBreakdown,
    mistakes,
  };
}
