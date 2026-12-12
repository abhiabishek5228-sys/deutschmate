import { useEffect, useMemo, useState } from 'react';
import {
  AlarmClock,
  ArrowRight,
  Award,
  BellRing,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Eye,
  GraduationCap,
  Lock,
  Sparkles,
  Unlock,
  Volume2,
} from 'lucide-react';
import {
  GERMAN_ALPHABET,
  GERMAN_NUMBERS_DAY_ONE,
  GERMAN_SOUND_CLUSTERS,
  getCourseCurriculum,
} from '../data/courseCurriculum';
import {
  DEFAULT_PRACTICE_SCHEDULE,
  MIN_DAILY_PRACTICE_MINUTES,
  normalizePracticeMinutes,
  type DailyPracticeSchedule,
} from '../lib/alarmUtils';
import {
  playGermanSpeech,
  prefetchGermanSpeech,
  stopActiveSpeech,
} from '../lib/audioRecorder';
import {
  B1_PLUS_TIMELINE_OPTIONS,
  COURSE_TRACK_META,
  computeCourseProgressPct,
  countCompletedDaysForLevel,
  getCourseDayAccessStatus,
  getEffectiveCourseDays,
  getHighestUnlockedCourseDay,
  isB1PlusLevel,
  makeCourseDayKey,
  type CourseDayAccessStatus,
  type CourseLevelId,
  type CourseTimelineMonths,
} from '../lib/courseUtils';
import type { UserProfile } from '../lib/firestoreService';
import { AlphabetNumbersView } from './AlphabetNumbersView';
import { AudioSpeedControl, SpeechStatusBanner } from './AudioSpeedControl';
import type { AppSection } from './HomeDashboardView';

interface LanguageCourseViewProps {
  profile: UserProfile;
  activeLevel: CourseLevelId;
  activeDay: number;
  completedDayKeys: string[];
  completedDayTimestamps?: Record<string, number>;
  previewUnlockAllDays?: boolean;
  timelineMonths?: CourseTimelineMonths;
  practiceSchedule?: DailyPracticeSchedule;
  initialMode?: 'track' | 'alphabet';
  onSelectLevel: (level: CourseLevelId) => void;
  onSelectDay: (day: number) => void;
  onTogglePreviewUnlockAllDays?: () => void;
  onSelectTimelineMonths?: (level: CourseLevelId, months: CourseTimelineMonths) => void;
  onUpdatePracticeSchedule?: (schedule: DailyPracticeSchedule) => void;
  onChangeSpeechRate?: (rate: number) => void;
  onTestAlarm?: () => void;
  onCompleteDay: (level: CourseLevelId, day: number) => Promise<void>;
  onNavigate: (section: AppSection) => void;
}

const LEVELS: CourseLevelId[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export function LanguageCourseView({
  profile,
  activeLevel,
  activeDay,
  completedDayKeys,
  completedDayTimestamps = {},
  previewUnlockAllDays = false,
  timelineMonths = 2,
  practiceSchedule = DEFAULT_PRACTICE_SCHEDULE,
  initialMode = 'track',
  onSelectLevel,
  onSelectDay,
  onTogglePreviewUnlockAllDays,
  onSelectTimelineMonths,
  onUpdatePracticeSchedule,
  onChangeSpeechRate,
  onTestAlarm,
  onCompleteDay,
  onNavigate,
}: LanguageCourseViewProps) {
  const trackMeta = COURSE_TRACK_META[activeLevel];
  const isB1Plus = isB1PlusLevel(activeLevel);
  const totalDaysForTrack = getEffectiveCourseDays(activeLevel, timelineMonths);
  const days = useMemo(
    () => getCourseCurriculum(activeLevel, timelineMonths),
    [activeLevel, timelineMonths],
  );
  const safeDayIdx = Math.min(Math.max(1, activeDay), days.length) - 1;
  const lesson = days[safeDayIdx];

  const [workspaceMode, setWorkspaceMode] = useState<'track' | 'alphabet'>(initialMode);
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const [selectedQuizIdx, setSelectedQuizIdx] = useState<number | null>(null);
  const [completing, setCompleting] = useState(false);
  const [completionNotice, setCompletionNotice] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [notifPermission, setNotifPermission] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported',
  );

  useEffect(() => {
    setWorkspaceMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => {
      window.clearInterval(id);
      stopActiveSpeech();
    };
  }, []);

  useEffect(() => {
    stopActiveSpeech();
    setSpeakingKey(null);
    setCompletionNotice(null);
    const clipPool = [
      lesson.grammarExampleGerman,
      ...lesson.vocabulary.map((v) => `${v.german}. ${v.sentenceGerman}`),
    ];
    void prefetchGermanSpeech(clipPool, profile.speechPlaybackRate || 1.0);
  }, [activeLevel, lesson.day, lesson.grammarExampleGerman, lesson.vocabulary, profile.speechPlaybackRate]);

  const dayAccessByDay = useMemo(() => {
    const map = new Map<number, CourseDayAccessStatus>();
    for (const d of days) {
      map.set(
        d.day,
        getCourseDayAccessStatus({
          level: activeLevel,
          day: d.day,
          completedDayKeys,
          completedDayTimestamps,
          previewUnlockAllDays,
          nowMs,
        }),
      );
    }
    return map;
  }, [days, activeLevel, completedDayKeys, completedDayTimestamps, previewUnlockAllDays, nowMs]);

  const activeDayAccess: CourseDayAccessStatus = dayAccessByDay.get(lesson.day) ?? {
    unlocked: true,
    reason: 'day_1_open',
  };
  const nextDayAccess = lesson.day < days.length ? dayAccessByDay.get(lesson.day + 1) : undefined;
  const highestUnlockedDay = useMemo(
    () =>
      getHighestUnlockedCourseDay({
        level: activeLevel,
        totalDays: days.length,
        completedDayKeys,
        completedDayTimestamps,
        previewUnlockAllDays,
        nowMs,
      }),
    [activeLevel, days.length, completedDayKeys, completedDayTimestamps, previewUnlockAllDays, nowMs],
  );

  const completedCount = countCompletedDaysForLevel(completedDayKeys, activeLevel);
  const progressPct = computeCourseProgressPct(completedDayKeys, activeLevel, timelineMonths);
  const isCurrentDayDone = completedDayKeys.includes(makeCourseDayKey(activeLevel, lesson.day));

  const weeksCount = Math.ceil(days.length / 7);
  const activeWeek = lesson.week;

  const speak = async (key: string, text: string) => {
    setSpeakingKey(key);
    try {
      await playGermanSpeech(text, profile.speechPlaybackRate, () =>
        setSpeakingKey((curr) => (curr === key ? null : curr)),
      );
    } catch {
      setSpeakingKey((curr) => (curr === key ? null : curr));
    }
  };

  const handleSelectLessonDay = (dayNum: number) => {
    const access = dayAccessByDay.get(dayNum);
    if (access && !access.unlocked) {
      return;
    }
    stopActiveSpeech();
    setSpeakingKey(null);
    setSelectedQuizIdx(null);
    setCompletionNotice(null);
    onSelectDay(dayNum);
  };

  const handleMarkCompleteAndNext = async () => {
    if (!activeDayAccess.unlocked) return;
    setCompleting(true);
    try {
      const clickNowMs = Date.now();
      setNowMs(clickNowMs);
      await onCompleteDay(activeLevel, lesson.day);

      if (lesson.day < days.length) {
        const nextDayNum = lesson.day + 1;
        const canEnterNextNow =
          previewUnlockAllDays ||
          Boolean(dayAccessByDay.get(nextDayNum)?.unlocked);

        if (canEnterNextNow) {
          setSelectedQuizIdx(null);
          setCompletionNotice(null);
          onSelectDay(nextDayNum);
        } else {
          setCompletionNotice(
            `Day ${lesson.day} completed! Day ${nextDayNum} unlocks tomorrow (after 24 hours). You can enable Preview Mode above if you want to test Day ${nextDayNum} immediately.`,
          );
        }
      } else {
        setCompletionNotice(`Congratulations! You completed all ${days.length} days of ${activeLevel}.`);
      }
    } finally {
      setCompleting(false);
    }
  };

  const handleRequestBrowserNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
  };

  return (
    <div className="space-y-6">
      {/* Course Header & Track Switcher */}
      <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-[#7DD3FC]">
              <Award className="w-4 h-4" />
              Structured German Roadmap · {trackMeta.examAlignment}
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#1F1F1F] dark:text-white">
              {trackMeta.label}
            </h1>
            <p className="text-xs sm:text-sm text-[#5F6368] dark:text-[#9AA0A6]">
              {trackMeta.subtitle}
            </p>
          </div>

          <div className="min-w-52 bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] rounded-2xl p-3.5 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-[#5F6368] dark:text-[#9AA0A6]">
                {activeLevel} Course Progress
              </span>
              <span className="tabular-nums font-bold text-[#1D4ED8] dark:text-[#7DD3FC]">
                {progressPct}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-[#282A2C] overflow-hidden">
              <div
                className="h-full brand-gradient rounded-full transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="text-[11px] font-medium text-[#5F6368] dark:text-[#9AA0A6] tabular-nums">
              {completedCount} of {totalDaysForTrack} days completed
            </div>
          </div>
        </div>

        {/* Workspace Mode Tabs + Voice Playback Speed */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="inline-flex items-center gap-1.5 bg-[#F1F3F4] dark:bg-[#131314] p-1 rounded-full border border-slate-200 dark:border-[#39393A]">
            <button
              type="button"
              onClick={() => {
                stopActiveSpeech();
                setWorkspaceMode('track');
              }}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                workspaceMode === 'track'
                  ? 'brand-gradient text-white shadow-xs'
                  : 'text-[#5F6368] dark:text-[#C4C7C5] hover:text-[#1F1F1F] dark:hover:text-white'
              }`}
            >
              Daily {activeLevel} Course Track
            </button>
            <button
              type="button"
              onClick={() => {
                stopActiveSpeech();
                setWorkspaceMode('alphabet');
              }}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                workspaceMode === 'alphabet'
                  ? 'brand-gradient text-white shadow-xs'
                  : 'text-[#5F6368] dark:text-[#C4C7C5] hover:text-[#1F1F1F] dark:hover:text-white'
              }`}
            >
              Alphabet (30) &amp; Numbers Studio
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <AudioSpeedControl
              compact
              rate={profile.speechPlaybackRate || 1.0}
              onChangeRate={(rate) => onChangeSpeechRate?.(rate)}
            />
          </div>
        </div>
        <SpeechStatusBanner />

        {workspaceMode === 'track' && (
          <>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {LEVELS.map((lvl) => {
            const lvlDays =
              lvl === activeLevel ? totalDaysForTrack : getEffectiveCourseDays(lvl, timelineMonths);
            const active = lvl === activeLevel;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => {
                  setSelectedQuizIdx(null);
                  onSelectLevel(lvl);
                }}
                className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors tabular-nums ${
                  active
                    ? 'bg-[#2563EB] text-white shadow-xs'
                    : 'bg-[#F1F3F4] dark:bg-[#282A2C] text-[#5F6368] dark:text-[#C4C7C5] hover:text-[#1F1F1F] dark:hover:text-white'
                }`}
              >
                {lvl} · {lvlDays} Days
              </button>
            );
          })}
        </div>

        {/* B1+ 2/3/4 Month Timeline Selector */}
        {isB1Plus && (
          <div className="pt-3 border-t border-slate-100 dark:border-[#39393A] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs font-semibold text-[#5F6368] dark:text-[#C4C7C5]">
              {activeLevel} Study Timeline Pace (select 2, 3, or 4 months):
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {B1_PLUS_TIMELINE_OPTIONS.map((opt) => (
                <button
                  key={opt.months}
                  type="button"
                  onClick={() => onSelectTimelineMonths?.(activeLevel, opt.months)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
                    timelineMonths === opt.months
                      ? 'bg-[#F59E0B] text-[#131314]'
                      : 'bg-[#F1F3F4] dark:bg-[#282A2C] text-[#5F6368] dark:text-[#C4C7C5] hover:bg-slate-200 dark:hover:bg-[#39393A]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Daily 2-Hour Fixed-Time Practice Schedule & Alarm */}
        <div className="p-4 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlarmClock className="w-5 h-5 text-[#2563EB] dark:text-[#7DD3FC] shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-[#1F1F1F] dark:text-white">
                Daily Practice Alarm · Minimum 2 Hours / Day ({practiceSchedule.dailyMinutes} mins)
              </div>
              <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
                Alarm triggers daily at {practiceSchedule.fixedTimeHHMM} with audio chime &amp; browser/in-app alert.
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5F6368] dark:text-[#C4C7C5]">
              <span>Mins/day (min 120):</span>
              <input
                type="number"
                min={MIN_DAILY_PRACTICE_MINUTES}
                max={480}
                value={practiceSchedule.dailyMinutes}
                onChange={(e) =>
                  onUpdatePracticeSchedule?.({
                    ...practiceSchedule,
                    dailyMinutes: normalizePracticeMinutes(Number(e.target.value)),
                  })
                }
                className="w-20 px-2.5 py-1.5 rounded-full border border-slate-200 dark:border-[#39393A] bg-white dark:bg-[#282A2C] text-xs font-mono tabular-nums text-[#1F1F1F] dark:text-white"
              />
            </label>

            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5F6368] dark:text-[#C4C7C5]">
              <span>Time:</span>
              <input
                type="time"
                aria-label="Daily practice alarm time"
                value={practiceSchedule.fixedTimeHHMM}
                onChange={(e) =>
                  onUpdatePracticeSchedule?.({
                    ...practiceSchedule,
                    fixedTimeHHMM: e.target.value || '19:00',
                    lastTriggeredDate: '',
                  })
                }
                className="px-2.5 py-1.5 rounded-full border border-slate-200 dark:border-[#39393A] bg-white dark:bg-[#282A2C] text-xs font-mono text-[#1F1F1F] dark:text-white"
              />
            </label>

            <button
              type="button"
              onClick={() =>
                onUpdatePracticeSchedule?.({
                  ...practiceSchedule,
                  enabled: !practiceSchedule.enabled,
                })
              }
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
                practiceSchedule.enabled
                  ? 'bg-[#1E8E3E] dark:bg-[#6DD58C] text-white dark:text-[#131314]'
                  : 'bg-slate-200 dark:bg-[#282A2C] text-[#5F6368] dark:text-[#E3E3E3]'
              }`}
            >
              {practiceSchedule.enabled ? 'Alarm Active' : 'Enable Alarm'}
            </button>

            {notifPermission === 'default' && (
              <button
                type="button"
                onClick={() => void handleRequestBrowserNotifications()}
                className="px-3.5 py-1.5 rounded-full border border-slate-200 dark:border-[#39393A] text-xs font-semibold text-[#5F6368] dark:text-[#E3E3E3]"
              >
                Allow Alerts
              </button>
            )}

            <button
              type="button"
              onClick={() => onTestAlarm?.()}
              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold"
            >
              <BellRing className="w-3.5 h-3.5" />
              Test Alarm Now
            </button>
          </div>
        </div>
          </>
        )}
      </div>

      {workspaceMode === 'alphabet' ? (
        <AlphabetNumbersView
          speechRate={profile.speechPlaybackRate || 1.0}
          onChangeSpeechRate={(rate) => onChangeSpeechRate?.(rate)}
          defaultSubTab="alphabet"
          onStartDayOne={() => {
            setWorkspaceMode('track');
            onSelectLevel('A1');
            onSelectDay(1);
          }}
        />
      ) : (
      <>
      {/* Day Stepper & Week Browser */}
      <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <div className="text-xs font-bold text-[#1F1F1F] dark:text-white">
              Week {activeWeek} of {weeksCount} · Sequential Daily Progression (1–{days.length})
            </div>
            <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6] flex items-center gap-1.5">
              {previewUnlockAllDays ? (
                <>
                  <Unlock className="w-3 h-3 text-amber-500 shrink-0" />
                  <span>
                    Preview Mode ON (Testing): all days unlocked without waiting 24h. Turn off for standard daily lock.
                  </span>
                </>
              ) : (
                <>
                  <Lock className="w-3 h-3 text-[#2563EB] dark:text-[#7DD3FC] shrink-0" />
                  <span>
                    Next-Day Lock active: Day N+1 unlocks after completing Day N + 24 hours.
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onTogglePreviewUnlockAllDays && (
              <button
                type="button"
                role="switch"
                aria-checked={previewUnlockAllDays}
                onClick={() => {
                  setNowMs(Date.now());
                  onTogglePreviewUnlockAllDays();
                }}
                title="Testing / Preview option: temporarily bypass the 24-hour sequential day lock"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold border transition-colors ${
                  previewUnlockAllDays
                    ? 'bg-amber-500/15 border-amber-500/60 text-amber-700 dark:text-[#FCD34D]'
                    : 'bg-[#F1F3F4] dark:bg-[#282A2C] border-slate-200 dark:border-[#39393A] text-[#5F6368] dark:text-[#C4C7C5] hover:border-[#2563EB]/60'
                }`}
              >
                <Eye className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Preview Mode: {previewUnlockAllDays ? 'All Days Unlocked' : 'Unlock All Days'}
                </span>
              </button>
            )}

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={lesson.day <= 1}
                onClick={() => handleSelectLessonDay(lesson.day - 1)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-slate-200 dark:border-[#39393A] disabled:opacity-40 text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Prev
              </button>
              <button
                type="button"
                disabled={lesson.day >= days.length || (nextDayAccess ? !nextDayAccess.unlocked : false)}
                onClick={() => handleSelectLessonDay(lesson.day + 1)}
                title={
                  nextDayAccess && !nextDayAccess.unlocked
                    ? nextDayAccess.reason === 'waiting_next_day'
                      ? `Day ${lesson.day + 1} unlocks in ${nextDayAccess.unlockCountdownLabel}`
                      : `Complete Day ${nextDayAccess.requiredPrevDay ?? lesson.day} first`
                    : `Go to Day ${lesson.day + 1}`
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-slate-200 dark:border-[#39393A] disabled:opacity-40 text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]"
              >
                {nextDayAccess && !nextDayAccess.unlocked && (
                  <Lock className="w-3 h-3 shrink-0" />
                )}
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5">
          {days.map((d) => {
            const done = completedDayKeys.includes(makeCourseDayKey(activeLevel, d.day));
            const current = d.day === lesson.day;
            const access = dayAccessByDay.get(d.day) ?? { unlocked: true, reason: 'day_1_open' as const };
            const locked = !access.unlocked;
            const lockHint = locked
              ? access.reason === 'waiting_next_day'
                ? `Locked · Unlocks in ${access.unlockCountdownLabel}`
                : `Locked · Complete Day ${access.requiredPrevDay ?? d.day - 1} first`
              : `Day ${d.day}: ${d.title}`;

            return (
              <button
                key={d.day}
                type="button"
                disabled={locked}
                title={lockHint}
                onClick={() => handleSelectLessonDay(d.day)}
                aria-label={lockHint}
                className={`min-w-11 h-9 px-3 rounded-full text-xs font-bold tabular-nums shrink-0 flex items-center justify-center gap-1 border transition-colors ${
                  current
                    ? 'brand-gradient border-transparent text-white shadow-xs'
                    : locked
                      ? 'bg-slate-100/80 dark:bg-[#18191A] border-slate-200/80 dark:border-[#2E2F31] text-slate-400 dark:text-[#6E7276] cursor-not-allowed'
                      : done
                        ? 'bg-emerald-50 dark:bg-[#6DD58C]/15 border-emerald-300 dark:border-[#6DD58C]/40 text-emerald-700 dark:text-[#6DD58C]'
                        : 'bg-[#F1F3F4] dark:bg-[#282A2C] border-slate-200 dark:border-[#39393A] text-[#5F6368] dark:text-[#C4C7C5] hover:border-[#2563EB]/60'
                }`}
              >
                {locked ? (
                  <Lock className="w-3 h-3 shrink-0" />
                ) : (
                  done && !current && <CheckCircle2 className="w-3 h-3 shrink-0" />
                )}
                <span>D{d.day}</span>
                {locked && access.reason === 'waiting_next_day' && access.unlockCountdownLabel && (
                  <span className="text-[10px] font-medium opacity-85">
                    · {access.unlockCountdownLabel}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Day Lesson Detail (or Locked Guard) */}
      {!activeDayAccess.unlocked ? (
        <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-6 sm:p-8 shadow-xs text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#2563EB]/12 dark:bg-[#2563EB]/20 text-[#1D4ED8] dark:text-[#7DD3FC] flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-1 max-w-lg mx-auto">
            <h2 className="text-xl font-bold text-[#1F1F1F] dark:text-white">
              {activeLevel} Day {lesson.day} is Locked
            </h2>
            <p className="text-sm text-[#5F6368] dark:text-[#C4C7C5]">
              {activeDayAccess.reason === 'waiting_next_day'
                ? `You finished Day ${activeDayAccess.requiredPrevDay ?? lesson.day - 1}. Day ${lesson.day} unlocks in ${activeDayAccess.unlockCountdownLabel} (1 calendar day / 24 hours after completing Day ${activeDayAccess.requiredPrevDay ?? lesson.day - 1}).`
                : `Complete Day ${activeDayAccess.requiredPrevDay ?? lesson.day - 1} first and wait 1 day (24 hours) before entering Day ${lesson.day}.`}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => handleSelectLessonDay(highestUnlockedDay)}
              className="px-5 py-2.5 rounded-full brand-gradient text-white text-xs font-semibold"
            >
              Return to Unlocked Day {highestUnlockedDay}
            </button>
            {onTogglePreviewUnlockAllDays && (
              <button
                type="button"
                onClick={onTogglePreviewUnlockAllDays}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-[#FCD34D] text-xs font-semibold"
              >
                <Eye className="w-3.5 h-3.5" />
                Enable Preview Mode (Testing)
              </button>
            )}
          </div>
        </div>
      ) : (
      <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4 border-b border-slate-100 dark:border-[#39393A]">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap text-xs font-semibold">
              <span className="px-3 py-0.5 rounded-full bg-[#2563EB]/12 dark:bg-[#2563EB]/20 text-[#1D4ED8] dark:text-[#7DD3FC]">
                {activeLevel} · Day {lesson.day} of {days.length}
              </span>
              <span className="text-[#5F6368] dark:text-[#9AA0A6]">
                {lesson.moduleTag} · ~{lesson.estimatedMinutes} min
              </span>
              {isCurrentDayDone && (
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-[#6DD58C]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Completed
                </span>
              )}
              {nextDayAccess && !nextDayAccess.unlocked && isCurrentDayDone && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/12 text-amber-700 dark:text-[#FCD34D]">
                  <Clock className="w-3 h-3" />
                  Day {lesson.day + 1} unlocks in {nextDayAccess.unlockCountdownLabel ?? '24h'}
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold text-[#1F1F1F] dark:text-white">
              {lesson.title}
            </h2>
            <p className="text-sm text-[#5F6368] dark:text-[#C4C7C5]">{lesson.goalEnglish}</p>
          </div>

          <button
            type="button"
            disabled={completing}
            onClick={() => void handleMarkCompleteAndNext()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#1E8E3E] dark:bg-[#6DD58C] text-white dark:text-[#131314] hover:opacity-95 disabled:opacity-60 text-xs font-semibold shrink-0"
          >
            <CheckCircle2 className="w-4 h-4" />
            {isCurrentDayDone
              ? lesson.day < days.length
                ? nextDayAccess?.unlocked
                  ? `Completed · Go to Day ${lesson.day + 1}`
                  : `Completed · Day ${lesson.day + 1} Unlocks in ${nextDayAccess?.unlockCountdownLabel ?? '24h'}`
                : 'Course Completed'
              : lesson.day < days.length
                ? previewUnlockAllDays
                  ? `Complete Day ${lesson.day} & Next`
                  : `Complete Day ${lesson.day}`
                : `Finish ${activeLevel} Course`}
          </button>
        </div>

        {completionNotice && (
          <div className="px-4 py-3 rounded-2xl bg-emerald-50 dark:bg-[#6DD58C]/12 border border-emerald-200 dark:border-[#6DD58C]/35 text-xs font-medium text-emerald-800 dark:text-[#6DD58C] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{completionNotice}</span>
          </div>
        )}

        {/* Day 1 Interactive German Alphabet & Umlauts Board */}
        {lesson.includesAlphabetBoard && (
          <div className="space-y-4 p-4 sm:p-5 rounded-3xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[#1F1F1F] dark:text-white">
                  Interactive German Alphabet (Das Alphabet: A–Z + Ä, Ö, Ü, ß)
                </h3>
                <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                  Tap any letter or Umlaut card below to hear authentic German pronunciation and a sample word.
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => {
                    stopActiveSpeech();
                    setWorkspaceMode('alphabet');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] hover:border-[#2563EB] text-xs font-semibold text-[#1D4ED8] dark:text-[#7DD3FC]"
                >
                  Open Full 30-Letter &amp; Numbers Studio →
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void speak(
                      'alphabet-umlauts',
                      'A, B, C, D, E, F, G. Und die Umlaute: Ä, Ö, Ü, und Eszett ß.',
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full brand-gradient text-white text-xs font-semibold shrink-0"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Hear Special Sounds (Ä Ö Ü ß)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2.5">
              {GERMAN_ALPHABET.map((card) => {
                const isActiveSound = speakingKey === `alpha-${card.letter}`;
                return (
                  <button
                    key={card.letter}
                    type="button"
                    onClick={() => void speak(`alpha-${card.letter}`, card.sampleAudioText)}
                    className={`p-2.5 rounded-2xl border text-left transition-all ${
                      isActiveSound
                        ? 'border-[#2563EB] bg-[#2563EB]/15 scale-[1.02]'
                        : card.isSpecial
                          ? 'bg-amber-50/70 dark:bg-[#F59E0B]/15 border-[#F59E0B]/40 hover:border-[#F59E0B]'
                          : 'bg-white dark:bg-[#282A2C] border-slate-200 dark:border-[#39393A] hover:border-[#2563EB]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`text-base font-bold ${
                          card.isSpecial
                            ? 'text-[#B45309] dark:text-[#FCD34D]'
                            : 'text-[#1F1F1F] dark:text-white'
                        }`}
                      >
                        {card.letter}
                      </span>
                      <Volume2 className="w-3 h-3 text-[#2563EB] dark:text-[#7DD3FC] shrink-0" />
                    </div>
                    <div className="text-[11px] font-mono text-[#5F6368] dark:text-[#9AA0A6]">
                      &ldquo;{card.namePronunciation}&rdquo; {card.ipa}
                    </div>
                    <div className="text-[11px] font-semibold text-[#1F1F1F] dark:text-[#E3E3E3] truncate mt-0.5">
                      {card.sampleWord}
                    </div>
                    <div className="text-[10px] text-[#5F6368] dark:text-[#9AA0A6] truncate">
                      {card.sampleEnglish}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-[#39393A]">
              <div className="text-xs font-bold uppercase tracking-wider text-[#5F6368] dark:text-[#9AA0A6]">
                Essential German Sound Combinations (Diphthongs &amp; Consonants)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {GERMAN_SOUND_CLUSTERS.map((c) => (
                  <button
                    key={c.cluster}
                    type="button"
                    onClick={() => void speak(`cluster-${c.cluster}`, c.audio)}
                    className="p-3 rounded-2xl bg-white dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] hover:border-[#2563EB] text-left flex items-start justify-between gap-2"
                  >
                    <div>
                      <div className="text-sm font-bold text-[#1D4ED8] dark:text-[#7DD3FC]">{c.cluster}</div>
                      <div className="text-xs text-[#5F6368] dark:text-[#C4C7C5]">{c.soundTip}</div>
                      <div className="text-[11px] font-semibold text-[#1F1F1F] dark:text-[#E3E3E3] mt-1">
                        {c.example}
                      </div>
                    </div>
                    <Volume2 className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#7DD3FC] shrink-0 mt-1" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Day 1 Interactive German Numbers 0–20 Board */}
        {lesson.includesNumbersBoard && (
          <div className="space-y-4 p-4 sm:p-5 rounded-3xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[#1F1F1F] dark:text-white">
                  Interactive German Numbers (Die Zahlen: 0–20)
                </h3>
                <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                  Day 1 covers both German letters and numbers 0–20. Tap any number tile to hear German pronunciation.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() =>
                    void speak(
                      'numbers-0-10',
                      'Null, eins, zwei, drei, vier, fünf, sechs, sieben, acht, neun, zehn.',
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full brand-gradient text-white text-xs font-semibold shrink-0"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Hear 0–10
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void speak(
                      'numbers-11-20',
                      'Elf, zwölf, dreizehn, vierzehn, fünfzehn, sechzehn, siebzehn, achtzehn, neunzehn, zwanzig.',
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] hover:border-[#2563EB] text-[#1F1F1F] dark:text-white text-xs font-semibold shrink-0"
                >
                  <Volume2 className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#7DD3FC]" />
                  Hear 11–20
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
              {GERMAN_NUMBERS_DAY_ONE.map((num) => {
                const isActiveSound = speakingKey === `num-${num.numberLabel}`;
                return (
                  <button
                    key={num.numberLabel}
                    type="button"
                    onClick={() => void speak(`num-${num.numberLabel}`, num.audioText)}
                    className={`p-2.5 rounded-2xl border text-left transition-all ${
                      isActiveSound
                        ? 'border-[#2563EB] bg-[#2563EB]/15 scale-[1.02]'
                        : num.highlight
                          ? 'bg-amber-50/70 dark:bg-[#F59E0B]/15 border-[#F59E0B]/40 hover:border-[#F59E0B]'
                          : 'bg-white dark:bg-[#282A2C] border-slate-200 dark:border-[#39393A] hover:border-[#2563EB]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`text-base font-bold tabular-nums ${
                          num.highlight
                            ? 'text-[#B45309] dark:text-[#FCD34D]'
                            : 'text-[#1F1F1F] dark:text-white'
                        }`}
                      >
                        {num.numberLabel}
                      </span>
                      <Volume2 className="w-3 h-3 text-[#2563EB] dark:text-[#7DD3FC] shrink-0" />
                    </div>
                    <div className="text-xs font-bold text-[#1D4ED8] dark:text-[#7DD3FC] truncate mt-0.5">
                      {num.german}
                    </div>
                    <div className="text-[10px] font-mono text-[#5F6368] dark:text-[#9AA0A6] truncate">
                      {num.ipa}
                    </div>
                    <div className="text-[10px] text-[#5F6368] dark:text-[#9AA0A6] truncate">
                      {num.englishNote}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Grammar & Pattern Focus */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 p-4 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-[#7DD3FC]">
              <GraduationCap className="w-4 h-4" />
              Grammar Focus · {lesson.grammarTitle}
            </div>
            <p className="text-xs sm:text-sm text-[#1F1F1F] dark:text-[#E3E3E3] leading-relaxed">
              {lesson.grammarRule}
            </p>
            <div className="p-3 rounded-2xl bg-white dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-bold text-[#1F1F1F] dark:text-white">
                  &ldquo;{lesson.grammarExampleGerman}&rdquo;
                </div>
                <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                  {lesson.grammarExampleEnglish}
                </div>
              </div>
              <button
                type="button"
                aria-label="Play day grammar example"
                onClick={() => void speak('day-grammar-ex', lesson.grammarExampleGerman)}
                className="p-2 rounded-full bg-[#F1F3F4] dark:bg-[#1E1F20] text-[#2563EB] dark:text-[#7DD3FC] shrink-0"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Key Daily Words */}
          <div className="lg:col-span-6 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#5F6368] dark:text-[#9AA0A6]">
                <BookOpen className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#7DD3FC]" />
                Day {lesson.day} Key Words &amp; Sentences
              </span>
              <button
                type="button"
                onClick={() => onNavigate('vocabulary')}
                className="text-xs font-semibold text-[#1D4ED8] dark:text-[#7DD3FC] hover:underline"
              >
                Open Full Vocabulary →
              </button>
            </div>

            <div className="space-y-2">
              {lesson.vocabulary.map((item) => (
                <div
                  key={item.german}
                  className="p-3 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] flex items-start justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-sm font-bold text-[#1F1F1F] dark:text-white">
                        {item.german}
                      </span>
                      <span className="text-[11px] font-mono text-[#5F6368] dark:text-[#9AA0A6]">
                        {item.ipa}
                      </span>
                      <span className="text-xs font-semibold text-[#B45309] dark:text-[#FCD34D]">
                        — {item.english}
                      </span>
                    </div>
                    <div className="text-xs text-[#5F6368] dark:text-[#C4C7C5]">
                      &ldquo;{item.sentenceGerman}&rdquo; ({item.sentenceEnglish})
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Listen to ${item.german}`}
                    onClick={() => void speak(`v-${item.german}`, `${item.german}. ${item.sentenceGerman}`)}
                    className="p-2 rounded-full bg-white dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-[#2563EB] dark:text-[#7DD3FC] shrink-0"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Daily Checkpoint Quiz */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#B45309] dark:text-[#FCD34D]">
            <Sparkles className="w-3.5 h-3.5" />
            Day {lesson.day} Quick Check-in
          </div>
          <div className="text-sm font-bold text-[#1F1F1F] dark:text-white">
            {lesson.quiz.question}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {lesson.quiz.options.map((opt, idx) => {
              const answered = selectedQuizIdx !== null;
              const isCorrect = idx === lesson.quiz.correctIndex;
              const isChosen = selectedQuizIdx === idx;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setSelectedQuizIdx(idx)}
                  className={`p-3 rounded-2xl border text-left text-xs font-semibold transition-colors ${
                    !answered
                      ? 'bg-white dark:bg-[#282A2C] border-slate-200 dark:border-[#39393A] hover:border-[#2563EB]'
                      : isCorrect
                        ? 'bg-emerald-50 dark:bg-[#6DD58C]/15 border-emerald-500 dark:border-[#6DD58C] text-emerald-700 dark:text-[#6DD58C]'
                        : isChosen
                          ? 'bg-red-50 dark:bg-red-950/50 border-red-500 text-red-700 dark:text-red-300'
                          : 'bg-white dark:bg-[#282A2C] border-slate-200 dark:border-[#39393A] opacity-60'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          {selectedQuizIdx !== null && (
            <div className="text-xs text-[#5F6368] dark:text-[#C4C7C5] pt-1">
              <span className="font-bold text-emerald-600 dark:text-[#6DD58C] mr-1.5">
                {selectedQuizIdx === lesson.quiz.correctIndex ? 'Richtig!' : 'Tipp:'}
              </span>
              {lesson.quiz.explanation}
            </div>
          )}
        </div>

        {/* Connect to Klara Live & Hannah Grammar Tutor */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={() => onNavigate('klara')}
            className="p-4 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] hover:border-[#F59E0B] flex items-center justify-between gap-3 text-left transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#F59E0B]/15 text-[#B45309] dark:text-[#FCD34D] flex items-center justify-center shrink-0">
                <Coffee className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-[#1F1F1F] dark:text-white">
                  Practice with Klara Live AI
                </div>
                <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6] truncate max-w-60">
                  Try saying: &ldquo;{lesson.klaraPromptGerman}&rdquo;
                </div>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#B45309] dark:text-[#FCD34D] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('tutor')}
            className="p-4 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] hover:border-[#2563EB] flex items-center justify-between gap-3 text-left transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#2563EB]/15 text-[#1D4ED8] dark:text-[#7DD3FC] flex items-center justify-center shrink-0">
                <GraduationCap className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-[#1F1F1F] dark:text-white">
                  Ask Hannah Grammar Tutor
                </div>
                <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                  Explore 4 Cases, Family, Weather &amp; Sentence Patterns
                </div>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#1D4ED8] dark:text-[#7DD3FC] shrink-0" />
          </button>
        </div>
      </div>
      )}
      </>
      )}
    </div>
  );
}
