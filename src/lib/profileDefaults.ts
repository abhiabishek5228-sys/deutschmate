import { DEFAULT_AVATAR_ID } from './avatars';
import { DEFAULT_LANGUAGE } from './languages';
import { BLUEPRINT_LIMITS, clampStr } from './validation';

export interface ZeroProfileDefaults {
  uid: string;
  name: string;
  email: string;
  level: string;
  targetExam: string;
  nativeLanguageCode: string;
  nativeLanguageName: string;
  country?: string;
  stateRegion?: string;
  avatarId?: string;
  streakDays: number;
  bestStreakDays: number;
  wordsLearned: number;
  completedLessons: number;
  dailyGoalMinutes: number;
  currentStudyMinutes: number;
  speechPlaybackRate: number;
  useManglishTransliteration: boolean;
  dailyStudyReminder: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export function buildZeroDefaultProfile(
  uid: string,
  name: string,
  email: string,
): ZeroProfileDefaults {
  const now = Date.now();
  return {
    uid,
    name: clampStr(name || 'Learner', BLUEPRINT_LIMITS.maxNameLen) || 'Learner',
    email: clampStr(email || 'learner@deutschmate.local', BLUEPRINT_LIMITS.maxEmailLen),
    level: 'A1.1 · Beginner',
    targetExam: 'Goethe-Zertifikat A1',
    nativeLanguageCode: DEFAULT_LANGUAGE.code,
    nativeLanguageName: DEFAULT_LANGUAGE.name,
    country: '',
    stateRegion: '',
    avatarId: DEFAULT_AVATAR_ID,
    streakDays: 0,
    bestStreakDays: 0,
    wordsLearned: 0,
    completedLessons: 0,
    dailyGoalMinutes: 20,
    currentStudyMinutes: 0,
    speechPlaybackRate: 1.0,
    useManglishTransliteration: false,
    dailyStudyReminder: true,
    createdAtMs: now,
    updatedAtMs: now,
  };
}
