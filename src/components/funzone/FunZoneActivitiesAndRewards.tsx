import { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Flame,
  Gift,
  Lock,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { DAILY_ACTIVITIES_LIST, selectForLevel } from '../../data/funZoneData';
import { playGermanSpeech } from '../../lib/audioRecorder';
import type { CourseLevelId } from '../../lib/courseUtils';
import {
  DAILY_CHALLENGES,
  FUN_ZONE_BADGES,
  formatMmSs,
  getChallengeProgressValue,
  type FunZoneProgressState,
} from '../../lib/funZoneUtils';

interface FunZoneActivitiesAndRewardsProps {
  mode: 'activities' | 'rewards';
  activeLevel: CourseLevelId;
  speechRate: number;
  progress: FunZoneProgressState;
  onCompleteActivity: (activityId: string, elapsedSeconds: number) => { xpEarned: number };
  onClaimChallenge: (challengeId: string) => { xpEarned: number; claimed: boolean };
}

export function FunZoneActivitiesAndRewards({
  mode,
  activeLevel,
  speechRate,
  progress,
  onCompleteActivity,
  onClaimChallenge,
}: FunZoneActivitiesAndRewardsProps) {
  const orderedActivities = useMemo(
    () => selectForLevel(DAILY_ACTIVITIES_LIST, activeLevel, DAILY_ACTIVITIES_LIST.length),
    [activeLevel],
  );

  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [recentNotice, setRecentNotice] = useState<string | null>(null);

  if (mode === 'activities') {
    const doneTodayCount = progress.completedDailyActivityIds.length;
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#1F1F1F] dark:text-white">
              Daily Activities · Tägliche Übungen ({activeLevel})
            </h2>
            <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
              Complete quick 1–2 minute daily German tasks to earn XP and unlock your Daily Habits challenge.
            </p>
          </div>
          <span className="px-3.5 py-1.5 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] text-xs font-bold text-[#1F1F1F] dark:text-white tabular-nums">
            Completed Today: {doneTodayCount}/{DAILY_ACTIVITIES_LIST.length}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {orderedActivities.map((act) => {
            const isCompleted = progress.completedDailyActivityIds.includes(act.id);
            const chosenIdx = selectedAnswers[act.id];
            const answered = chosenIdx !== undefined;
            const isCorrect = answered && chosenIdx === act.correctIndex;

            return (
              <div
                key={act.id}
                className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-5 shadow-xs flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-[#7DD3FC]">
                      {act.level} · {act.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5F6368] dark:text-[#9AA0A6]">
                      {isCompleted ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-[#6DD58C] font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Done (+25 XP)
                        </span>
                      ) : (
                        <>
                          <Clock className="w-3.5 h-3.5" /> ~{act.estimatedMinutes} min
                        </>
                      )}
                    </span>
                  </div>

                  <div className="text-base font-bold text-[#1F1F1F] dark:text-white">
                    {act.title}
                  </div>
                  <div className="text-sm font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]">
                    {act.promptGerman}
                  </div>
                  <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                    {act.promptEnglish}
                  </p>
                </div>

                <div className="space-y-2">
                  {act.options.map((opt, idx) => {
                    const isOptCorrect = idx === act.correctIndex;
                    const isChosen = chosenIdx === idx;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={answered || isCompleted}
                        onClick={() => {
                          setSelectedAnswers((prev) => ({ ...prev, [act.id]: idx }));
                          onCompleteActivity(act.id, act.estimatedMinutes * 30);
                        }}
                        className={`w-full text-left px-3.5 py-2.5 rounded-2xl border text-xs sm:text-sm font-semibold transition-colors ${
                          !answered && !isCompleted
                            ? 'bg-[#F1F3F4] dark:bg-[#131314] border-slate-200 dark:border-[#39393A] text-[#1F1F1F] dark:text-white hover:border-[#2563EB]'
                            : isOptCorrect
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-700 dark:text-[#6DD58C]'
                              : isChosen
                                ? 'bg-red-50 dark:bg-red-950/40 border-red-500 text-red-700 dark:text-red-300'
                                : 'bg-[#F1F3F4] dark:bg-[#131314] border-slate-200 dark:border-[#39393A] opacity-60'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {(answered || isCompleted) && (
                  <div className="p-3 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] flex items-start justify-between gap-2 text-xs">
                    <div className="flex items-start gap-2">
                      {isCompleted && !answered ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-[#6DD58C] shrink-0 mt-0.5" />
                      ) : isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-[#6DD58C] shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                      )}
                      <div className="text-[#5F6368] dark:text-[#E3E3E3]">
                        <span className="font-bold text-[#1F1F1F] dark:text-white">
                          Answer: {act.options[act.correctIndex]} —{' '}
                        </span>
                        {act.explanation}
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={`Hear ${act.options[act.correctIndex]}`}
                      onClick={() => void playGermanSpeech(act.options[act.correctIndex], speechRate)}
                      className="p-2 rounded-full bg-white dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-[#1D4ED8] dark:text-[#7DD3FC] shrink-0"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // mode === 'rewards'
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-[#1F1F1F] dark:text-white">
          Daily Challenges & Rewards System
        </h2>
        <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
          Honest progress tracking: XP, challenge claims, and badges unlock strictly from completed Mini Games, Music Zone tracks, Short Videos, and Daily Activities.
        </p>
      </div>

      {recentNotice && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-[#6DD58C] flex items-center gap-2">
          <Sparkles className="w-4 h-4 shrink-0" />
          {recentNotice}
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-4 space-y-1">
          <div className="text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6]">Total Earned XP</div>
          <div className="text-2xl font-bold brand-gradient-text tabular-nums">{progress.totalXp} XP</div>
        </div>
        <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-4 space-y-1">
          <div className="text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6]">Games Finished Today</div>
          <div className="text-2xl font-bold text-[#1F1F1F] dark:text-white tabular-nums">
            {progress.dailyGamesCompletedToday}
          </div>
        </div>
        <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-4 space-y-1">
          <div className="text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6]">Today&apos;s Play Time</div>
          <div className="text-2xl font-bold text-[#1F1F1F] dark:text-white tabular-nums">
            {formatMmSs(progress.dailySecondsToday)}
          </div>
        </div>
        <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-4 space-y-1">
          <div className="text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6]">Badges Unlocked</div>
          <div className="text-2xl font-bold text-[#B45309] dark:text-[#FCD34D] tabular-nums">
            {progress.unlockedBadgeIds.length}/{FUN_ZONE_BADGES.length}
          </div>
        </div>
      </div>

      {/* Daily Challenges */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[#1F1F1F] dark:text-white">
          <Flame className="w-4 h-4 text-[#2563EB]" />
          Today&apos;s Challenges ({progress.dailyDateKey})
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {DAILY_CHALLENGES.map((ch) => {
            const currentVal = getChallengeProgressValue(progress, ch.id);
            const pct = Math.min(100, Math.round((currentVal / ch.target) * 100));
            const alreadyClaimed = progress.claimedChallengeIds.includes(ch.id);
            const readyToClaim = currentVal >= ch.target && !alreadyClaimed;

            return (
              <div
                key={ch.id}
                className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-5 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-[#1F1F1F] dark:text-white">
                      {ch.title}
                    </div>
                    <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] mt-0.5">
                      {ch.description}
                    </p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#2563EB]/10 text-xs font-bold text-[#1D4ED8] dark:text-[#7DD3FC] whitespace-nowrap">
                    +{ch.xpReward} XP
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
                    <span className="text-[#5F6368] dark:text-[#9AA0A6]">
                      Progress: {Math.min(currentVal, ch.target)}/{ch.target} {ch.unit}
                    </span>
                    <span className="text-[#1F1F1F] dark:text-white">{pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] overflow-hidden">
                    <div
                      className="h-full brand-gradient rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="pt-1 flex justify-end">
                  {alreadyClaimed ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-[#6DD58C]">
                      <CheckCircle2 className="w-4 h-4" />
                      Claimed Today
                    </span>
                  ) : readyToClaim ? (
                    <button
                      type="button"
                      onClick={() => {
                        const res = onClaimChallenge(ch.id);
                        if (res.claimed) {
                          setRecentNotice(
                            `Challenge "${ch.title}" claimed! +${res.xpEarned} XP added.`,
                          );
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full brand-gradient text-white text-xs font-semibold shadow-xs hover:opacity-95"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      Claim +{ch.xpReward} XP
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6]">
                      <Lock className="w-3.5 h-3.5" />
                      Complete goal to unlock
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Badges Grid */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[#1F1F1F] dark:text-white">
          <Trophy className="w-4 h-4 text-amber-500" />
          Milestone Badges
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FUN_ZONE_BADGES.map((badge) => {
            const unlocked = progress.unlockedBadgeIds.includes(badge.id);
            return (
              <div
                key={badge.id}
                className={`rounded-3xl border p-4 space-y-2 transition-colors ${
                  unlocked
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-400'
                    : 'bg-white dark:bg-[#1E1F20] border-slate-200 dark:border-[#39393A] opacity-85'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`w-9 h-9 rounded-2xl flex items-center justify-center ${
                      unlocked
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#F1F3F4] dark:bg-[#282A2C] text-[#5F6368] dark:text-[#9AA0A6]'
                    }`}
                  >
                    {unlocked ? <Award className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                  </div>
                  <span className="text-[11px] font-bold text-[#5F6368] dark:text-[#9AA0A6]">
                    +{badge.xpBonus} XP Bonus
                  </span>
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-[#7DD3FC]">
                    {badge.germanTitle}
                  </div>
                  <div className="text-sm font-bold text-[#1F1F1F] dark:text-white">
                    {badge.title}
                  </div>
                  <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] mt-0.5">
                    {badge.description}
                  </p>
                </div>
                <div className="text-[11px] font-semibold">
                  {unlocked ? (
                    <span className="text-emerald-600 dark:text-[#6DD58C]">✓ Unlocked</span>
                  ) : (
                    <span className="text-[#5F6368] dark:text-[#9AA0A6]">Locked · 0% claimed</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
