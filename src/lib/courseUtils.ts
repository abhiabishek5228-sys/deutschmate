export type CourseLevelId = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export interface CourseVocabPreview {
  german: string;
  ipa: string;
  english: string;
  sentenceGerman: string;
  sentenceEnglish: string;
}

export interface CourseQuizItem {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface CourseDayLesson {
  day: number;
  level: CourseLevelId;
  week: number;
  title: string;
  moduleTag: string;
  estimatedMinutes: number;
  goalEnglish: string;
  grammarTitle: string;
  grammarRule: string;
  grammarExampleGerman: string;
  grammarExampleEnglish: string;
  vocabulary: CourseVocabPreview[];
  includesAlphabetBoard?: boolean;
  includesNumbersBoard?: boolean;
  klaraPromptGerman: string;
  quiz: CourseQuizItem;
}

export interface CourseTrackMeta {
  level: CourseLevelId;
  label: string;
  subtitle: string;
  totalDays: number;
  examAlignment: string;
}

export interface GermanLetterCard {
  letter: string;
  namePronunciation: string;
  ipa: string;
  sampleWord: string;
  sampleEnglish: string;
  sampleAudioText: string;
  isSpecial?: boolean;
}

export interface GermanNumberCard {
  numberLabel: string;
  german: string;
  ipa: string;
  englishNote: string;
  audioText: string;
  highlight?: boolean;
}

export const COURSE_TRACK_META: Record<CourseLevelId, CourseTrackMeta> = {
  A1: {
    level: 'A1',
    label: 'A1 Beginner · 45 Days',
    subtitle: 'Alphabet (A–Z, Ä, Ö, Ü, ß), numbers (0–20), articles, 4 cases & everyday survival.',
    totalDays: 45,
    examAlignment: 'Goethe-Zertifikat A1 · Start Deutsch 1',
  },
  A2: {
    level: 'A2',
    label: 'A2 Elementary · 55 Days',
    subtitle: 'Perfekt past tense, subordinate clauses (weil/dass), comparatives, travel, housing & workplace fluency.',
    totalDays: 55,
    examAlignment: 'Goethe-Zertifikat A2 · telc Deutsch A2',
  },
  B1: {
    level: 'B1',
    label: 'B1 Intermediate · 45 Days',
    subtitle: 'Independent expression, Konjunktiv II polite requests, Passiv, relative clauses & opinion essays.',
    totalDays: 45,
    examAlignment: 'Goethe-Zertifikat B1 · telc Deutsch B1',
  },
  B2: {
    level: 'B2',
    label: 'B2 Upper Intermediate · 45 Days',
    subtitle: 'Academic argumentation, double connectors, nominal style & confident workplace communication.',
    totalDays: 45,
    examAlignment: 'Goethe-Zertifikat B2 · telc Beruf B2',
  },
  C1: {
    level: 'C1',
    label: 'C1 Advanced · 30 Days',
    subtitle: 'University-ready German, nuanced modal particles, advanced passive & scientific discourse.',
    totalDays: 30,
    examAlignment: 'TestDaF · Goethe-Zertifikat C1',
  },
  C2: {
    level: 'C2',
    label: 'C2 Mastery · 30 Days',
    subtitle: 'Near-native precision, literary register, rhetorical idioms & executive negotiation.',
    totalDays: 30,
    examAlignment: 'Großes Deutsches Sprachdiplom (C2)',
  },
};

export type CourseTimelineMonths = 2 | 3 | 4;

export const B1_PLUS_TIMELINE_OPTIONS: Array<{
  months: CourseTimelineMonths;
  days: number;
  label: string;
}> = [
  { months: 2, days: 60, label: '2 Months · 60 Days' },
  { months: 3, days: 90, label: '3 Months · 90 Days' },
  { months: 4, days: 120, label: '4 Months · 120 Days' },
];

export const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export interface CourseDayAccessStatus {
  unlocked: boolean;
  reason:
    | 'day_1_open'
    | 'preview_bypass'
    | 'already_completed'
    | 'completed_prior_wait_passed'
    | 'prev_not_completed'
    | 'waiting_next_day';
  requiredPrevDay?: number;
  unlockAtMs?: number;
  remainingMs?: number;
  unlockCountdownLabel?: string;
}

export function formatUnlockCountdown(remainingMs: number): string {
  if (remainingMs <= 0) return 'Unlocked now';
  const totalMinutes = Math.max(1, Math.ceil(remainingMs / 60_000));
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours > 0) {
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  }
  return `${mins}m`;
}

export function completeCourseDayWithTimestamp(
  completedKeys: string[],
  completedTimestamps: Record<string, number>,
  level: CourseLevelId,
  day: number,
  completedAtMs = Date.now(),
): {
  completedDayKeys: string[];
  completedDayTimestamps: Record<string, number>;
} {
  const key = makeCourseDayKey(level, day);
  const nextKeys = toggleCompletedCourseDay(completedKeys, level, day);
  const nextTimestamps =
    typeof completedTimestamps[key] === 'number'
      ? completedTimestamps
      : { ...completedTimestamps, [key]: completedAtMs };
  return {
    completedDayKeys: nextKeys,
    completedDayTimestamps: nextTimestamps,
  };
}

export function getCourseDayAccessStatus(params: {
  level: CourseLevelId;
  day: number;
  completedDayKeys: string[];
  completedDayTimestamps?: Record<string, number>;
  previewUnlockAllDays?: boolean;
  nowMs?: number;
}): CourseDayAccessStatus {
  const {
    level,
    day,
    completedDayKeys,
    completedDayTimestamps = {},
    previewUnlockAllDays = false,
    nowMs = Date.now(),
  } = params;

  if (day <= 1) {
    return { unlocked: true, reason: 'day_1_open' };
  }

  if (previewUnlockAllDays) {
    return { unlocked: true, reason: 'preview_bypass' };
  }

  const currentKey = makeCourseDayKey(level, day);
  if (completedDayKeys.includes(currentKey)) {
    return { unlocked: true, reason: 'already_completed' };
  }

  // Enforce strictly sequential progression across prior days 1..(day - 1)
  for (let d = 1; d < day; d += 1) {
    const k = makeCourseDayKey(level, d);
    if (!completedDayKeys.includes(k)) {
      return {
        unlocked: false,
        reason: 'prev_not_completed',
        requiredPrevDay: d,
      };
    }
  }

  const prevDay = day - 1;
  const prevKey = makeCourseDayKey(level, prevDay);
  const prevCompletedAtMs = completedDayTimestamps[prevKey];
  if (typeof prevCompletedAtMs !== 'number') {
    return { unlocked: true, reason: 'completed_prior_wait_passed' };
  }

  const unlockAtMs = prevCompletedAtMs + ONE_DAY_MS;
  if (nowMs >= unlockAtMs) {
    return { unlocked: true, reason: 'completed_prior_wait_passed' };
  }

  const remainingMs = Math.max(0, unlockAtMs - nowMs);
  return {
    unlocked: false,
    reason: 'waiting_next_day',
    requiredPrevDay: prevDay,
    unlockAtMs,
    remainingMs,
    unlockCountdownLabel: formatUnlockCountdown(remainingMs),
  };
}

export function getHighestUnlockedCourseDay(params: {
  level: CourseLevelId;
  totalDays: number;
  completedDayKeys: string[];
  completedDayTimestamps?: Record<string, number>;
  previewUnlockAllDays?: boolean;
  nowMs?: number;
}): number {
  let highest = 1;
  for (let d = 1; d <= params.totalDays; d += 1) {
    const status = getCourseDayAccessStatus({ ...params, day: d });
    if (status.unlocked) {
      highest = d;
    } else {
      break;
    }
  }
  return highest;
}

export function isB1PlusLevel(level: CourseLevelId): boolean {
  return level === 'B1' || level === 'B2' || level === 'C1' || level === 'C2';
}

export function getEffectiveCourseDays(
  level: CourseLevelId,
  timelineMonths: CourseTimelineMonths = 2,
): number {
  if (!isB1PlusLevel(level)) {
    return COURSE_TRACK_META[level].totalDays;
  }
  return timelineMonths * 30;
}

export function makeCourseDayKey(level: CourseLevelId, day: number): string {
  return `${level}-D${day}`;
}

export function toggleCompletedCourseDay(
  completedKeys: string[],
  level: CourseLevelId,
  day: number,
): string[] {
  const key = makeCourseDayKey(level, day);
  if (completedKeys.includes(key)) {
    return completedKeys;
  }
  return [...completedKeys, key];
}

export function countCompletedDaysForLevel(
  completedKeys: string[],
  level: CourseLevelId,
): number {
  const prefix = `${level}-D`;
  return completedKeys.filter((k) => k.startsWith(prefix)).length;
}

export function computeCourseProgressPct(
  completedKeys: string[],
  level: CourseLevelId,
  timelineMonths: CourseTimelineMonths = 2,
): number {
  const total = getEffectiveCourseDays(level, timelineMonths);
  const done = countCompletedDaysForLevel(completedKeys, level);
  return Math.min(100, Math.round((done / Math.max(1, total)) * 100));
}

export const CEFR_LEVELS: CourseLevelId[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export function parseCefrLevel(levelText?: string): CourseLevelId {
  if (!levelText) return 'A1';
  if (levelText.includes('C2')) return 'C2';
  if (levelText.includes('C1')) return 'C1';
  if (levelText.includes('B2')) return 'B2';
  if (levelText.includes('B1')) return 'B1';
  if (levelText.includes('A2')) return 'A2';
  return 'A1';
}

export function formatProfileLevel(level: CourseLevelId): string {
  switch (level) {
    case 'A1':
      return 'A1.1 · Starter';
    case 'A2':
      return 'A2 · Elementary';
    case 'B1':
      return 'B1 · Intermediate';
    case 'B2':
      return 'B2 · Upper Intermediate';
    case 'C1':
      return 'C1 · Advanced';
    case 'C2':
      return 'C2 · Mastery';
  }
}

export function defaultExamForLevel(level: CourseLevelId): string {
  switch (level) {
    case 'A1':
      return 'Goethe-Zertifikat A1';
    case 'A2':
      return 'Goethe-Zertifikat A2';
    case 'B1':
      return 'Goethe-Zertifikat B1';
    case 'B2':
      return 'Goethe-Zertifikat B2';
    case 'C1':
      return 'TestDaF C1';
    case 'C2':
      return 'Goethe-Zertifikat C2';
  }
}
