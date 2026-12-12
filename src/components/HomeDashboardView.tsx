import { useEffect, useState } from 'react';
import {
  AlarmClock,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Coffee,
  Flame,
  Gamepad2,
  Globe,
  GraduationCap,
  Languages,
  Lightbulb,
  Mic,
  Plus,
  Quote,
  RefreshCw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type { DailyPracticeSchedule } from '../lib/alarmUtils';
import { playGermanSpeech, prefetchGermanSpeech } from '../lib/audioRecorder';
import { COURSE_TRACK_META, type CourseLevelId } from '../lib/courseUtils';
import type { UserProfile } from '../lib/firestoreService';
import {
  isDailyGoalComplete,
  shouldTriggerDailyGoalCelebration,
} from '../lib/goalCelebrationUtils';
import { AudioSpeedControl, SpeechStatusBanner } from './AudioSpeedControl';
import { GoalConfettiBurst } from './GoalConfettiBurst';
import { UserAvatarBadge } from './UserAvatarBadge';
import { findLanguageByCode } from '../lib/languages';
import {
  formatProverbDateKey,
  getCuratedDailyProverb,
  readCachedDailyProverb,
  writeCachedDailyProverb,
  type DailyProverb,
} from '../lib/proverbUtils';
import { getWordOfTheDayForDate } from '../lib/wordOfTheDayUtils';

export type AppSection =
  | 'home'
  | 'course'
  | 'friends'
  | 'translator'
  | 'vocabulary'
  | 'klara'
  | 'tutor'
  | 'pronunciation'
  | 'practice'
  | 'funzone'
  | 'profile';

interface HomeDashboardViewProps {
  profile: UserProfile;
  isAuthenticated: boolean;
  vocabularyCount: number;
  learnedCount: number;
  activeCourseLevel?: CourseLevelId;
  activeCourseDay?: number;
  activeCourseTotalDays?: number;
  activeCourseTitle?: string;
  courseProgressPct?: number;
  practiceSchedule?: DailyPracticeSchedule;
  onNavigate: (section: AppSection) => void;
  onOpenLanguagePicker: () => void;
  onChangeSpeechRate?: (rate: number) => void;
  onOpenAlphabetStudio?: () => void;
  onLogStudyMinutes?: (minutes: number) => void;
}

interface LocalizedHomeCard {
  nativeWordMeaning: string;
  nativeExampleMeaning: string;
  nativeTipTitle: string;
  nativeTipBody: string;
}

const CEFR_STAGES = ['A1.1 Intro', 'A1.2 Basics', 'A2 Elementary', 'B1 Independent', 'B2–C2 Mastery'];

export function HomeDashboardView({
  profile,
  isAuthenticated,
  vocabularyCount,
  learnedCount,
  activeCourseLevel = 'A1',
  activeCourseDay = 1,
  activeCourseTotalDays,
  activeCourseTitle = 'Das Alphabet (A–Z, Ä, Ö, Ü, ß) & Greetings',
  courseProgressPct = 0,
  practiceSchedule,
  onNavigate,
  onOpenLanguagePicker,
  onChangeSpeechRate,
  onOpenAlphabetStudio,
  onLogStudyMinutes,
}: HomeDashboardViewProps) {
  const courseTrack = COURSE_TRACK_META[activeCourseLevel];
  const resolvedTotalDays = activeCourseTotalDays ?? courseTrack.totalDays;
  const nativeLang = findLanguageByCode(profile.nativeLanguageCode);
  const isNonEnglish = nativeLang.code !== 'en';

  const [localized, setLocalized] = useState<LocalizedHomeCard | null>(null);
  const [locLoading, setLocLoading] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [wordRefreshOffset, setWordRefreshOffset] = useState(0);
  const [speakingWord, setSpeakingWord] = useState(false);
  const [speakingExample, setSpeakingExample] = useState(false);

  const todayKey = formatProverbDateKey();
  const wordOfDay = getWordOfTheDayForDate(todayKey, wordRefreshOffset);

  const [dailyProverb, setDailyProverb] = useState<DailyProverb>(() => {
    return readCachedDailyProverb(todayKey) ?? getCuratedDailyProverb(todayKey);
  });
  const [proverbLoading, setProverbLoading] = useState<boolean>(() => {
    return readCachedDailyProverb(todayKey)?.source !== 'gemini';
  });
  const [proverbError, setProverbError] = useState<string | null>(null);
  const [proverbReloadToken, setProverbReloadToken] = useState(0);
  const [speakingProverb, setSpeakingProverb] = useState(false);
  const [showGoalConfetti, setShowGoalConfetti] = useState(false);

  useEffect(() => {
    void prefetchGermanSpeech(
      [wordOfDay.german, wordOfDay.exampleGerman, dailyProverb.german],
      profile.speechPlaybackRate || 1.0,
    );
  }, [
    wordOfDay.german,
    wordOfDay.exampleGerman,
    dailyProverb.german,
    profile.speechPlaybackRate,
  ]);

  useEffect(() => {
    let active = true;
    const cached = readCachedDailyProverb(todayKey);
    if (cached && cached.source === 'gemini' && proverbReloadToken === 0) {
      setDailyProverb(cached);
      setProverbLoading(false);
      setProverbError(null);
      return;
    }

    setProverbLoading(true);
    setProverbError(null);

    fetch(`/api/proverb/daily?date=${encodeURIComponent(todayKey)}`)
      .then(async (resp) => {
        const data = (await resp.json()) as Partial<DailyProverb> & { error?: string };
        if (!resp.ok || !data.german || !data.english) {
          throw new Error(data.error || 'Could not fetch daily German proverb.');
        }
        const resolved: DailyProverb = {
          dateKey: data.dateKey || todayKey,
          german: data.german,
          english: data.english,
          literalEnglish: data.literalEnglish,
          meaningNote: data.meaningNote,
          source: data.source === 'gemini' ? 'gemini' : 'curated',
        };
        return resolved;
      })
      .then((proverb) => {
        if (!active) return;
        if (proverb.source === 'gemini') {
          writeCachedDailyProverb(proverb);
        }
        setDailyProverb(proverb);
        setProverbLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        const fallback = getCuratedDailyProverb(todayKey);
        setDailyProverb(fallback);
        setProverbError(err instanceof Error ? err.message : 'Unable to fetch daily proverb.');
        setProverbLoading(false);
      });

    return () => {
      active = false;
    };
  }, [todayKey, proverbReloadToken]);

  useEffect(() => {
    let active = true;
    if (!isNonEnglish) {
      setLocalized(null);
      setLocLoading(false);
      setLocError(null);
      return;
    }

    setLocLoading(true);
    setLocError(null);

    fetch('/api/localize-learning', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        germanWord: wordOfDay.german,
        englishMeaning: wordOfDay.english,
        exampleGerman: wordOfDay.exampleGerman,
        exampleEnglish: wordOfDay.exampleEnglish,
        tipTitleEnglish: wordOfDay.tipTitleEnglish,
        tipBodyEnglish: wordOfDay.tipBodyEnglish,
        targetLanguageCode: nativeLang.code,
        targetLanguageName: nativeLang.name,
      }),
    })
      .then(async (resp) => {
        const data = await resp.json();
        if (!resp.ok) {
          throw new Error(data.error || 'Could not localize dashboard card.');
        }
        return data as LocalizedHomeCard;
      })
      .then((data) => {
        if (active) {
          setLocalized(data);
          setLocLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setLocError(err instanceof Error ? err.message : 'Localization failed.');
          setLocLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [
    isNonEnglish,
    nativeLang.code,
    nativeLang.name,
    reloadToken,
    todayKey,
    wordRefreshOffset,
    wordOfDay.german,
    wordOfDay.english,
    wordOfDay.exampleGerman,
    wordOfDay.exampleEnglish,
    wordOfDay.tipTitleEnglish,
    wordOfDay.tipBodyEnglish,
  ]);

  const displayStudyMinutes = isAuthenticated
    ? profile.currentStudyMinutes
    : profile.currentStudyMinutes;
  const displayStreak = isAuthenticated ? profile.streakDays : 0;
  const displayBestStreak = isAuthenticated ? profile.bestStreakDays : 0;
  const displayCompletedLessons = isAuthenticated ? profile.completedLessons : 0;
  const displayLearnedCount = isAuthenticated ? learnedCount : 0;
  const displayCourseProgressPct = isAuthenticated ? courseProgressPct : 0;

  const dailyGoalComplete = isDailyGoalComplete(displayStudyMinutes, profile.dailyGoalMinutes);
  const goalPct =
    displayStudyMinutes > 0 || isAuthenticated
      ? Math.min(
          100,
          Math.round((displayStudyMinutes / Math.max(1, profile.dailyGoalMinutes)) * 100),
        )
      : 0;
  const remainingMins = Math.max(0, profile.dailyGoalMinutes - displayStudyMinutes);

  useEffect(() => {
    let celebratedDate: string | null = null;
    try {
      celebratedDate = localStorage.getItem('dm_goal_celebrated_date');
    } catch {
      celebratedDate = null;
    }
    if (
      shouldTriggerDailyGoalCelebration({
        isAuthenticated: isAuthenticated || displayStudyMinutes > 0,
        currentStudyMinutes: displayStudyMinutes,
        dailyGoalMinutes: profile.dailyGoalMinutes,
        dateKey: todayKey,
        celebratedDateKey: celebratedDate,
      })
    ) {
      try {
        localStorage.setItem('dm_goal_celebrated_date', todayKey);
      } catch {
        // ignore storage failure
      }
      setShowGoalConfetti(true);
    }
  }, [isAuthenticated, displayStudyMinutes, profile.dailyGoalMinutes, todayKey]);

  // SVG circular progress geometry for Daily Goal (Gemini Electric Blue -> Violet gradient)
  const ringRadius = 27;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringStrokeDashoffset = ringCircumference * (1 - goalPct / 100);

  // Path % only advances above 0% when user has completed lessons/progress
  const levelPct = !isAuthenticated || (displayCompletedLessons === 0 && displayCourseProgressPct === 0)
    ? 0
    : profile.level.includes('C2')
      ? 96
      : profile.level.includes('C1')
        ? 84
        : profile.level.includes('B2')
          ? 68
          : profile.level.includes('B1')
            ? 50
            : profile.level.includes('A2')
              ? 34
              : Math.min(20, Math.max(5, displayCourseProgressPct));

  const handlePlayWord = async () => {
    setSpeakingWord(true);
    try {
      await playGermanSpeech(wordOfDay.german, profile.speechPlaybackRate, () =>
        setSpeakingWord(false),
      );
    } catch {
      setSpeakingWord(false);
    }
  };

  const handlePlayExample = async () => {
    setSpeakingExample(true);
    try {
      await playGermanSpeech(wordOfDay.exampleGerman, profile.speechPlaybackRate, () =>
        setSpeakingExample(false),
      );
    } catch {
      setSpeakingExample(false);
    }
  };

  const handlePlayProverb = async () => {
    setSpeakingProverb(true);
    try {
      await playGermanSpeech(dailyProverb.german, profile.speechPlaybackRate, () =>
        setSpeakingProverb(false),
      );
    } catch {
      setSpeakingProverb(false);
    }
  };

  const wordBase = wordOfDay.german.replace(/^(der|die|das)\s+/i, '');
  const articleColorClass =
    wordOfDay.article === 'der'
      ? 'text-[#1A73E8] dark:text-[#93C5FD]'
      : wordOfDay.article === 'die'
        ? 'text-[#1D4ED8] dark:text-[#7DD3FC]'
        : 'text-[#1E8E3E] dark:text-[#6DD58C]';

  return (
    <div className="space-y-6">
      <GoalConfettiBurst
        active={showGoalConfetti}
        onComplete={() => setShowGoalConfetti(false)}
      />
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-3 flex-wrap">
            <UserAvatarBadge avatarId={profile.avatarId} userName={profile.name} size="md" />
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1F1F1F] dark:text-[#E3E3E3]">
              Hallo, {profile.name}!
            </h1>
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-[#2563EB]/12 dark:bg-[#2563EB]/20 text-[#1D4ED8] dark:text-[#7DD3FC] border border-[#2563EB]/25">
              {activeCourseLevel}
            </span>
          </div>
          <p className="text-sm text-[#5F6368] dark:text-[#9AA0A6]">
            Ready for today&apos;s German practice? Target: {profile.targetExam}
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap self-start lg:self-auto">
          <AudioSpeedControl
            compact
            rate={profile.speechPlaybackRate || 1.0}
            onChangeRate={(rate) => onChangeSpeechRate?.(rate)}
          />
          {practiceSchedule?.enabled && (
            <button
              type="button"
              onClick={() => onNavigate('course')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-emerald-50 dark:bg-[#6DD58C]/12 border border-emerald-200 dark:border-[#6DD58C]/30 text-xs font-semibold text-emerald-700 dark:text-[#6DD58C]"
            >
              <AlarmClock className="w-3.5 h-3.5" />
              <span>Daily {practiceSchedule.dailyMinutes}m @ {practiceSchedule.fixedTimeHHMM}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenLanguagePicker}
            className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] hover:border-[#2563EB]/60 text-sm font-medium text-[#1F1F1F] dark:text-[#E3E3E3] shadow-xs transition-colors"
          >
            <Globe className="w-4 h-4 text-[#2563EB] dark:text-[#7DD3FC]" />
            <span>Native:</span>
            <span className="font-semibold">
              {nativeLang.flag} {nativeLang.name}
            </span>
          </button>
        </div>
      </div>

      <SpeechStatusBanner />

      {/* Daily German Proverb */}
      <section
        aria-labelledby="daily-proverb-heading"
        className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-5 sm:p-6 shadow-xs space-y-3"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="w-9 h-9 rounded-full brand-gradient-soft text-[#2563EB] dark:text-[#7DD3FC] border border-[#2563EB]/25 flex items-center justify-center shrink-0">
              <Quote className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="daily-proverb-heading"
                className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-[#7DD3FC]"
              >
                Daily German Proverb · Sprichwort des Tages
              </h2>
              <div className="text-[11px] font-medium text-[#5F6368] dark:text-[#9AA0A6] tabular-nums">
                {dailyProverb.dateKey}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => void handlePlayProverb()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] hover:bg-slate-200 dark:hover:bg-[#39393A] text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3] transition-colors"
            >
              <Volume2 className={`w-3.5 h-3.5 text-[#2563EB] dark:text-[#7DD3FC] ${speakingProverb ? 'animate-pulse' : ''}`} />
              {speakingProverb ? 'Playing...' : 'Listen'}
            </button>
            <button
              type="button"
              onClick={() => setProverbReloadToken((n) => n + 1)}
              disabled={proverbLoading}
              aria-label="Refresh daily German proverb"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-slate-200 dark:border-[#39393A] hover:bg-[#F1F3F4] dark:hover:bg-[#282A2C] disabled:opacity-50 text-xs font-semibold text-[#5F6368] dark:text-[#C4C7C5] transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${proverbLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {proverbLoading ? (
          <div className="py-2 text-sm text-[#5F6368] dark:text-[#9AA0A6]">
            Fetching today&apos;s German proverb...
          </div>
        ) : (
          <div className="space-y-2">
            <blockquote className="text-lg sm:text-xl font-bold tracking-tight text-[#1F1F1F] dark:text-white">
              &bdquo;{dailyProverb.german}&ldquo;
            </blockquote>
            <p className="text-sm font-medium text-[#5F6368] dark:text-[#C4C7C5]">
              English: <span className="text-[#1F1F1F] dark:text-[#E3E3E3]">{dailyProverb.english}</span>
            </p>
            {(dailyProverb.literalEnglish || dailyProverb.meaningNote) && (
              <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] leading-relaxed">
                {dailyProverb.literalEnglish ? `Literal: "${dailyProverb.literalEnglish}"` : ''}
                {dailyProverb.literalEnglish && dailyProverb.meaningNote ? ' · ' : ''}
                {dailyProverb.meaningNote || ''}
              </p>
            )}
            {proverbError && (
              <div className="pt-1 flex flex-wrap items-center gap-2 text-[11px] text-amber-700 dark:text-amber-300">
                <span>Live fetch notice ({proverbError}) — showing curated proverb for {dailyProverb.dateKey}.</span>
                <button
                  type="button"
                  onClick={() => setProverbReloadToken((n) => n + 1)}
                  className="font-semibold text-[#1D4ED8] dark:text-[#7DD3FC] hover:underline"
                >
                  Retry
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Daily Momentum / CEFR Level Progress Roadmap */}
      <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-5 sm:p-6 shadow-xs space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[#2563EB]/12 dark:bg-[#2563EB]/20 text-[#1D4ED8] dark:text-[#7DD3FC]">
              {profile.level}
            </span>
            <span className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
              Target: {profile.targetExam}
            </span>
          </div>
          <span className="text-xs font-semibold tabular-nums text-[#1D4ED8] dark:text-[#7DD3FC]">
            {levelPct}% along A1–C2 path
          </span>
        </div>

        <div className="h-2.5 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] overflow-hidden">
          <div
            className="h-full brand-gradient rounded-full transition-all duration-300"
            style={{ width: `${levelPct}%` }}
          />
        </div>

        <div className="flex items-center justify-between gap-2 overflow-x-auto text-[11px] font-medium text-[#5F6368] dark:text-[#9AA0A6]">
          {CEFR_STAGES.map((stage, idx) => (
            <span
              key={stage}
              className={`whitespace-nowrap ${
                isAuthenticated && (idx === 0 || (idx === 1 && levelPct >= 18))
                  ? 'text-[#1F1F1F] dark:text-[#E3E3E3] font-semibold'
                  : ''
              }`}
            >
              {stage}
            </span>
          ))}
        </div>
      </div>

      {/* 4 Key Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          data-testid="daily-goal-card"
          className={`bg-white dark:bg-[#1E1F20] rounded-2xl p-4 sm:p-5 shadow-xs flex items-center justify-between gap-3 border transition-colors ${
            dailyGoalComplete
              ? 'border-amber-400/70 dark:border-amber-400/50 bg-gradient-to-br from-amber-50/60 via-white to-white dark:from-amber-500/10 dark:via-[#1E1F20] dark:to-[#1E1F20]'
              : 'border-slate-200 dark:border-[#39393A]'
          }`}
        >
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6]">
                Daily Goal
              </span>
              {dailyGoalComplete && (
                <Flame
                  data-testid="daily-goal-pulsing-flame"
                  className="w-4 h-4 text-[#F59E0B] dark:text-[#FCD34D] animate-flame-pulse"
                />
              )}
            </div>
            <div className="text-2xl font-bold tabular-nums text-[#1F1F1F] dark:text-white">
              {displayStudyMinutes}
              <span className="text-sm font-medium text-[#5F6368] dark:text-[#9AA0A6]">
                /{profile.dailyGoalMinutes}m
              </span>
            </div>
            <p
              className={`text-xs font-medium tabular-nums ${
                dailyGoalComplete
                  ? 'text-amber-700 dark:text-[#FCD34D] font-semibold'
                  : 'text-[#5F6368] dark:text-[#9AA0A6]'
              }`}
            >
              {remainingMins > 0 ? `${remainingMins}m remaining` : 'Daily goal complete!'}
            </p>
            <div className="pt-0.5 flex items-center gap-1.5 flex-wrap">
              {onLogStudyMinutes && remainingMins > 0 && (
                <button
                  type="button"
                  data-testid="log-study-10m-btn"
                  onClick={() => onLogStudyMinutes(10)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] hover:bg-slate-200 dark:hover:bg-[#39393A] text-[11px] font-semibold text-[#1D4ED8] dark:text-[#7DD3FC] transition-colors"
                >
                  <Plus className="w-3 h-3" />
                  Log 10m
                </button>
              )}
              {dailyGoalComplete && (
                <button
                  type="button"
                  data-testid="celebrate-goal-btn"
                  onClick={() => setShowGoalConfetti(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-500/20 hover:bg-amber-200 dark:hover:bg-amber-500/30 text-[11px] font-semibold text-amber-800 dark:text-[#FCD34D] transition-colors"
                >
                  <Sparkles className="w-3 h-3" />
                  Celebrate
                </button>
              )}
            </div>
          </div>

          <div
            className="relative w-16 h-16 shrink-0 flex items-center justify-center"
            role="img"
            aria-label={`Daily Goal circular progress ${goalPct}%`}
          >
            <svg viewBox="0 0 72 72" className="w-full h-full">
              <defs>
                <linearGradient id="daily-goal-gemini-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={dailyGoalComplete ? '#F59E0B' : '#4285F4'} />
                  <stop offset="100%" stopColor={dailyGoalComplete ? '#F97316' : '#9B72CB'} />
                </linearGradient>
              </defs>
              <circle
                cx="36"
                cy="36"
                r={ringRadius}
                fill="none"
                stroke="currentColor"
                strokeWidth="6"
                className="text-slate-200 dark:text-[#282A2C]"
              />
              <circle
                cx="36"
                cy="36"
                r={ringRadius}
                fill="none"
                stroke="url(#daily-goal-gemini-gradient)"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringStrokeDashoffset}
                transform="rotate(-90 36 36)"
                className="transition-all duration-500"
              />
            </svg>
            <span className="absolute text-xs font-bold tabular-nums text-[#1F1F1F] dark:text-white">
              {goalPct}%
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-2xl p-4 sm:p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6]">
              Daily Streak
            </span>
            <Flame
              data-testid="daily-streak-flame"
              className={`w-4 h-4 text-[#F59E0B] dark:text-[#FCD34D] ${
                dailyGoalComplete || displayStreak > 0 ? 'animate-flame-pulse' : ''
              }`}
            />
          </div>
          <div className="text-2xl font-bold tabular-nums text-[#1F1F1F] dark:text-white">
            {displayStreak}{' '}
            <span className="text-sm font-medium text-[#5F6368] dark:text-[#9AA0A6]">Tage</span>
          </div>
          <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] tabular-nums">
            Personal Best: {displayBestStreak} days
          </p>
        </div>

        <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-2xl p-4 sm:p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6]">
              Vocabs Deck
            </span>
            <BookOpen className="w-4 h-4 text-[#2563EB] dark:text-[#7DD3FC]" />
          </div>
          <div className="text-2xl font-bold tabular-nums text-[#1F1F1F] dark:text-white">
            {vocabularyCount}
          </div>
          <p className="text-xs font-medium text-emerald-700 dark:text-[#6DD58C] tabular-nums">
            {displayLearnedCount} mastered across A1–C2
          </p>
        </div>

        <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-2xl p-4 sm:p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6]">
              Completed
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-[#6DD58C]" />
          </div>
          <div className="text-2xl font-bold tabular-nums text-[#1F1F1F] dark:text-white">
            {displayCompletedLessons}{' '}
            <span className="text-sm font-medium text-[#5F6368] dark:text-[#9AA0A6]">Lessons</span>
          </div>
          <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
            Goethe &amp; telc track active
          </p>
        </div>
      </div>

      {/* Continue Learning + Daily Rotating Word of the Day */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-6 shadow-xs flex flex-col justify-between space-y-5">
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#5F6368] dark:text-[#9AA0A6]">
                Continue Learning
              </span>
              <button
                type="button"
                onClick={() => onNavigate('klara')}
                className="text-xs font-semibold text-[#1D4ED8] dark:text-[#7DD3FC] hover:underline"
              >
                Live Klara Avatar →
              </button>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl brand-gradient text-white flex items-center justify-center shrink-0 shadow-xs">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="text-xs font-semibold text-[#1D4ED8] dark:text-[#7DD3FC]">
                  {activeCourseLevel} Track · Day {activeCourseDay} of {resolvedTotalDays}
                </div>
                <h2 className="text-base font-bold text-[#1F1F1F] dark:text-white">
                  {activeCourseTitle}
                </h2>
                <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                  Structured daily German lessons: alphabet, cases, audio drills &amp; checkpoint quiz.
                </p>
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-[#5F6368] dark:text-[#9AA0A6]">
                  {activeCourseLevel} Course Progress
                </span>
                <span className="tabular-nums text-[#1F1F1F] dark:text-[#E3E3E3]">
                  {displayCourseProgressPct}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] overflow-hidden">
                <div
                  className="h-full brand-gradient rounded-full transition-all"
                  style={{ width: `${displayCourseProgressPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => onNavigate('course')}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full brand-gradient text-white text-sm font-semibold shadow-sm hover:opacity-95 transition-opacity"
            >
              Continue {activeCourseLevel} · Day {activeCourseDay}
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => (onOpenAlphabetStudio ? onOpenAlphabetStudio() : onNavigate('course'))}
              className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] hover:border-[#2563EB]/60 text-xs font-semibold text-[#1D4ED8] dark:text-[#7DD3FC] transition-colors"
            >
              Alphabet (30) &amp; Numbers Studio →
            </button>
          </div>
        </div>

        <div
          data-testid="word-of-the-day-card"
          className="lg:col-span-7 bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-6 shadow-xs space-y-4"
        >
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap text-xs font-semibold uppercase tracking-wider text-[#5F6368] dark:text-[#9AA0A6]">
                <span>
                  Word of the Day · {wordOfDay.genderLabel} · {wordOfDay.cefrLevel}
                </span>
                <span className="font-mono text-[11px] px-2 py-0.5 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] text-[#5F6368] dark:text-[#C4C7C5]">
                  {wordOfDay.dateKey}
                </span>
              </div>
              <div className="flex items-baseline gap-2.5 flex-wrap">
                <h2 className="text-2xl font-bold text-[#1F1F1F] dark:text-white">
                  <span className={articleColorClass}>{wordOfDay.article}</span> {wordBase}
                </h2>
                <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] text-[#5F6368] dark:text-[#9AA0A6]">
                  {wordOfDay.ipa}
                </span>
                <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] text-[#5F6368] dark:text-[#C4C7C5]">
                  Pl: {wordOfDay.plural}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handlePlayWord()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] hover:bg-slate-200 dark:hover:bg-[#39393A] text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3] transition-colors"
              >
                <Volume2 className={`w-4 h-4 text-[#2563EB] dark:text-[#7DD3FC] ${speakingWord ? 'animate-pulse' : ''}`} />
                {speakingWord ? 'Playing...' : 'Listen'}
              </button>
              <button
                type="button"
                aria-label="Refresh Word of the Day"
                onClick={() => setWordRefreshOffset((n) => n + 1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-slate-200 dark:border-[#39393A] hover:bg-[#F1F3F4] dark:hover:bg-[#282A2C] text-xs font-semibold text-[#5F6368] dark:text-[#C4C7C5] transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Refresh
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="p-3.5 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200/70 dark:border-[#39393A]">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-[#7DD3FC]">
                <span className="w-2 h-2 rounded-full bg-[#2563EB] dark:bg-[#7DD3FC]" />
                English Reference
              </div>
              <div className="text-base font-bold text-[#1F1F1F] dark:text-white mt-1">
                {wordOfDay.english}
              </div>
            </div>

            <div
              className={`p-3.5 rounded-2xl border ${
                isNonEnglish
                  ? 'bg-amber-50/70 dark:bg-[#F59E0B]/10 border-[#F59E0B]/30'
                  : 'bg-[#F1F3F4] dark:bg-[#131314] border-slate-200/70 dark:border-[#39393A]'
              }`}
            >
              <div
                className={`flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider ${
                  isNonEnglish
                    ? 'text-[#B45309] dark:text-[#FCD34D]'
                    : 'text-[#5F6368] dark:text-[#9AA0A6]'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    isNonEnglish ? 'bg-[#F59E0B]' : 'bg-[#6DD58C]'
                  }`}
                />
                {isNonEnglish
                  ? `${nativeLang.name} (${nativeLang.nativeName})`
                  : 'Article & Plural'}
              </div>
              {isNonEnglish ? (
                locLoading ? (
                  <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6] mt-1">
                    Adapting to {nativeLang.name}...
                  </div>
                ) : locError ? (
                  <button
                    type="button"
                    onClick={() => setReloadToken((n) => n + 1)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309] dark:text-[#FCD34D] mt-1 hover:underline"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Retry {nativeLang.name}
                  </button>
                ) : (
                  <div className="text-base font-bold text-[#1F1F1F] dark:text-white mt-1">
                    {localized?.nativeWordMeaning ?? wordOfDay.english}
                  </div>
                )
              ) : (
                <div className="text-base font-bold text-[#1F1F1F] dark:text-white mt-1">
                  {wordOfDay.article} ({wordOfDay.genderLabel.replace(' Noun', '')}) · {wordOfDay.plural}
                </div>
              )}
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200/70 dark:border-[#39393A] flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-bold text-[#1F1F1F] dark:text-[#E3E3E3]">
                &ldquo;{wordOfDay.exampleGerman}&rdquo;
              </div>
              <div className="text-xs text-[#5F6368] dark:text-[#C4C7C5]">
                EN: {wordOfDay.exampleEnglish}
              </div>
              {isNonEnglish && localized && !locLoading && !locError && (
                <div className="text-xs font-medium text-[#B45309] dark:text-[#FCD34D]">
                  {nativeLang.name}: {localized.nativeExampleMeaning}
                </div>
              )}
            </div>

            <button
              type="button"
              aria-label="Play Word of the Day example sentence"
              onClick={() => void handlePlayExample()}
              className="p-2 rounded-full bg-white dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-[#2563EB] dark:text-[#7DD3FC] shrink-0"
            >
              <Volume2 className={`w-4 h-4 ${speakingExample ? 'animate-pulse' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Fun Zone Spotlight Launcher */}
      <div className="brand-gradient-border rounded-3xl shadow-xs">
        <div className="bg-white dark:bg-[#1E1F20] rounded-[calc(1.5rem-1px)] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl brand-gradient text-white flex items-center justify-center shrink-0 shadow-xs">
              <Gamepad2 className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <div className="text-xs font-bold uppercase tracking-wider brand-gradient-text">
                Spiel &amp; Spaß · Fun Zone ({activeCourseLevel})
              </div>
              <h2 className="text-base sm:text-lg font-bold text-[#1F1F1F] dark:text-white">
                8 Mini Games, Music Zone, Short Videos &amp; Daily Challenges
              </h2>
              <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] leading-relaxed">
                Word Match, Scramble, Der/Die/Das, Sentence Builder, Listening, Speed Blitz, Memory Cards, rhythmic German songs, and earned XP badges.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('funzone')}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full brand-gradient text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 shadow-sm hover:opacity-95 transition-opacity"
          >
            Open Fun Zone
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Explore Practice Tools */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#1F1F1F] dark:text-white">
            Quick Access Studios
          </h2>
          <span className="text-xs font-medium text-[#5F6368] dark:text-[#9AA0A6]">
            6 Core Learning Studios
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              id: 'klara' as const,
              title: 'Klara Live AI Avatar',
              desc: 'Animated German AI conversation partner with spoken voice replies & live English/German chat.',
              icon: Coffee,
              accent: 'text-[#D97706] dark:text-[#FCD34D] bg-[#F59E0B]/15',
            },
            {
              id: 'tutor' as const,
              title: 'Hannah 4-Case Grammar Tutor',
              desc: isNonEnglish
                ? `Nominativ, Akkusativ, Dativ & Genitiv matrix, drills & explanations in English + ${nativeLang.name}.`
                : 'Nominativ, Akkusativ, Dativ & Genitiv matrix, drills & explanations in English & German.',
              icon: GraduationCap,
              accent: 'text-[#2563EB] dark:text-[#7DD3FC] bg-[#2563EB]/15',
            },
            {
              id: 'course' as const,
              title: 'A1 (45d) & A2 (55d) Course',
              desc: 'Day-by-day German curriculum starting from Alphabet (A–Z, Ä, Ö, Ü, ß) through C2.',
              icon: Languages,
              accent: 'text-[#2563EB] dark:text-[#7DD3FC] bg-[#2563EB]/15',
            },
            {
              id: 'vocabulary' as const,
              title: 'Vocabs · Wortschatz (A1–C2)',
              desc: 'EN ↔ DE lookup, der/die/das nouns, family, weather & food cards with native meanings.',
              icon: BookOpen,
              accent: 'text-[#1E8E3E] dark:text-[#6DD58C] bg-[#6DD58C]/15',
            },
            {
              id: 'pronunciation' as const,
              title: 'Pronunciation Practice',
              desc: 'Direct German voice recording, waveform feedback & real accuracy alignment.',
              icon: Mic,
              accent: 'text-[#D97706] dark:text-[#FCD34D] bg-[#F59E0B]/15',
            },
            {
              id: 'practice' as const,
              title: 'Practice Centre & Mock Exams',
              desc: 'Goethe & telc readiness tracker, 4 skill modules & timed mock exam scorecard.',
              icon: ClipboardCheck,
              accent: 'text-[#2563EB] dark:text-[#7DD3FC] bg-[#2563EB]/15',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className="text-left bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] hover:border-[#2563EB]/60 rounded-2xl p-5 shadow-xs transition-all group space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${item.accent}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#5F6368] dark:text-[#9AA0A6] group-hover:text-[#2563EB] dark:group-hover:text-[#7DD3FC] transition-colors" />
                </div>
                <div className="text-base font-bold text-[#1F1F1F] dark:text-white">
                  {item.title}
                </div>
                <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] leading-relaxed">
                  {item.desc}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tipp des Tages */}
      <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-full bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
            <Lightbulb className="w-4 h-4" />
          </div>
          <div className="space-y-1">
            <div className="text-sm font-bold text-[#1F1F1F] dark:text-white">
              Tipp des Tages:{' '}
              {isNonEnglish && localized && !locLoading
                ? localized.nativeTipTitle
                : wordOfDay.tipTitleEnglish}
            </div>
            <p className="text-xs text-[#5F6368] dark:text-[#C4C7C5] leading-relaxed">
              {isNonEnglish && localized && !locLoading
                ? localized.nativeTipBody
                : wordOfDay.tipBodyEnglish}
            </p>
            {isNonEnglish && (
              <p className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
                English Reference: {wordOfDay.tipBodyEnglish}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('translator')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] hover:bg-slate-200 dark:hover:bg-[#39393A] text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3] whitespace-nowrap shrink-0 transition-colors"
        >
          Open Translator
          <ArrowRight className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#7DD3FC]" />
        </button>
      </div>
    </div>
  );
}
