import { formatProverbDateKey } from './proverbUtils';

export type FunZoneTabId = 'games' | 'music' | 'videos' | 'activities' | 'rewards';

export type MiniGameId =
  | 'word_match'
  | 'word_scramble'
  | 'article_challenge'
  | 'picture_quiz'
  | 'sentence_builder'
  | 'listening_challenge'
  | 'speed_challenge'
  | 'memory_cards';

export interface FunZoneBadgeDef {
  id: string;
  title: string;
  germanTitle: string;
  description: string;
  xpBonus: number;
}

export interface DailyChallengeDef {
  id: string;
  title: string;
  description: string;
  target: number;
  xpReward: number;
  unit: string;
}

export interface FunZoneProgressState {
  totalXp: number;
  gamesCompleted: number;
  bestScorePctByGame: Partial<Record<MiniGameId, number>>;
  playedGameIds: MiniGameId[];
  totalSecondsPlayed: number;
  completedMusicIds: string[];
  completedVideoIds: string[];
  dailyDateKey: string;
  completedDailyActivityIds: string[];
  dailyGamesCompletedToday: number;
  dailyMediaCompletedToday: number;
  dailySecondsToday: number;
  claimedChallengeIds: string[];
  unlockedBadgeIds: string[];
}

export const FUN_ZONE_BADGES: FunZoneBadgeDef[] = [
  {
    id: 'badge_first_game',
    title: 'First Spark',
    germanTitle: 'Erster Funke',
    description: 'Complete your first Fun Zone mini game.',
    xpBonus: 25,
  },
  {
    id: 'badge_article_ace',
    title: 'Article Ace',
    germanTitle: 'Artikel-Profi',
    description: 'Score 80%+ in the Der / Die / Das Challenge.',
    xpBonus: 40,
  },
  {
    id: 'badge_sharp_ear',
    title: 'Sharp Ear',
    germanTitle: 'Gutes Gehör',
    description: 'Complete Listening Challenge or a Music Zone track.',
    xpBonus: 35,
  },
  {
    id: 'badge_story_watcher',
    title: 'Story Explorer',
    germanTitle: 'Geschichten-Fan',
    description: 'Finish a Short Video comprehension check.',
    xpBonus: 35,
  },
  {
    id: 'badge_daily_challenger',
    title: 'Daily Achiever',
    germanTitle: 'Tagesheld',
    description: 'Claim your first Daily Challenge reward.',
    xpBonus: 50,
  },
  {
    id: 'badge_game_collector',
    title: 'Polyglot Gamer',
    germanTitle: 'Spiele-Meister',
    description: 'Play at least 4 different mini games.',
    xpBonus: 60,
  },
];

export const DAILY_CHALLENGES: DailyChallengeDef[] = [
  {
    id: 'challenge_play_game',
    title: 'Warm-Up Round',
    description: 'Complete 1 mini game in Fun Zone today.',
    target: 1,
    xpReward: 40,
    unit: 'game',
  },
  {
    id: 'challenge_media_immersion',
    title: 'Audio & Story Immersion',
    description: 'Finish 1 Music Zone track or Short Video today.',
    target: 1,
    xpReward: 50,
    unit: 'item',
  },
  {
    id: 'challenge_daily_activities',
    title: 'Daily Habits',
    description: 'Complete 2 Daily Activities today.',
    target: 2,
    xpReward: 60,
    unit: 'activities',
  },
  {
    id: 'challenge_three_minute_sprint',
    title: 'Active Focus Sprint',
    description: 'Spend at least 3 active minutes (180s) in Fun Zone today.',
    target: 180,
    xpReward: 75,
    unit: 'sec',
  },
];

export function createZeroFunZoneProgress(
  todayKey: string = formatProverbDateKey(),
): FunZoneProgressState {
  return {
    totalXp: 0,
    gamesCompleted: 0,
    bestScorePctByGame: {},
    playedGameIds: [],
    totalSecondsPlayed: 0,
    completedMusicIds: [],
    completedVideoIds: [],
    dailyDateKey: todayKey,
    completedDailyActivityIds: [],
    dailyGamesCompletedToday: 0,
    dailyMediaCompletedToday: 0,
    dailySecondsToday: 0,
    claimedChallengeIds: [],
    unlockedBadgeIds: [],
  };
}

export function getFunZoneStorageKey(uid: string): string {
  return `deutschmate_funzone_v1_${uid}`;
}

export function normalizeFunZoneForDate(
  state: FunZoneProgressState,
  todayKey: string = formatProverbDateKey(),
): FunZoneProgressState {
  if (state.dailyDateKey === todayKey) {
    return state;
  }
  return {
    ...state,
    dailyDateKey: todayKey,
    completedDailyActivityIds: [],
    dailyGamesCompletedToday: 0,
    dailyMediaCompletedToday: 0,
    dailySecondsToday: 0,
    claimedChallengeIds: [],
  };
}

export function loadFunZoneProgress(
  uid: string,
  todayKey: string = formatProverbDateKey(),
): FunZoneProgressState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createZeroFunZoneProgress(todayKey);
    }
    const raw = window.localStorage.getItem(getFunZoneStorageKey(uid));
    if (!raw) {
      return createZeroFunZoneProgress(todayKey);
    }
    const parsed = JSON.parse(raw) as Partial<FunZoneProgressState>;
    const base: FunZoneProgressState = {
      ...createZeroFunZoneProgress(todayKey),
      ...parsed,
      bestScorePctByGame:
        parsed.bestScorePctByGame && typeof parsed.bestScorePctByGame === 'object'
          ? parsed.bestScorePctByGame
          : {},
      playedGameIds: Array.isArray(parsed.playedGameIds) ? parsed.playedGameIds : [],
      completedMusicIds: Array.isArray(parsed.completedMusicIds) ? parsed.completedMusicIds : [],
      completedVideoIds: Array.isArray(parsed.completedVideoIds) ? parsed.completedVideoIds : [],
      completedDailyActivityIds: Array.isArray(parsed.completedDailyActivityIds)
        ? parsed.completedDailyActivityIds
        : [],
      claimedChallengeIds: Array.isArray(parsed.claimedChallengeIds)
        ? parsed.claimedChallengeIds
        : [],
      unlockedBadgeIds: Array.isArray(parsed.unlockedBadgeIds) ? parsed.unlockedBadgeIds : [],
      dailyDateKey: typeof parsed.dailyDateKey === 'string' ? parsed.dailyDateKey : todayKey,
    };
    return normalizeFunZoneForDate(base, todayKey);
  } catch {
    return createZeroFunZoneProgress(todayKey);
  }
}

export function saveFunZoneProgress(uid: string, state: FunZoneProgressState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(getFunZoneStorageKey(uid), JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

function evaluateUnlockedBadges(state: FunZoneProgressState): {
  unlockedBadgeIds: string[];
  newlyUnlocked: FunZoneBadgeDef[];
  bonusXp: number;
} {
  const existing = new Set(state.unlockedBadgeIds);
  const newlyUnlocked: FunZoneBadgeDef[] = [];

  const checks: Array<{ id: string; met: boolean }> = [
    { id: 'badge_first_game', met: state.gamesCompleted >= 1 },
    { id: 'badge_article_ace', met: (state.bestScorePctByGame.article_challenge ?? 0) >= 80 },
    {
      id: 'badge_sharp_ear',
      met:
        state.playedGameIds.includes('listening_challenge') ||
        state.completedMusicIds.length >= 1,
    },
    { id: 'badge_story_watcher', met: state.completedVideoIds.length >= 1 },
    { id: 'badge_daily_challenger', met: state.claimedChallengeIds.length >= 1 },
    { id: 'badge_game_collector', met: state.playedGameIds.length >= 4 },
  ];

  let bonusXp = 0;
  for (const chk of checks) {
    if (chk.met && !existing.has(chk.id)) {
      const def = FUN_ZONE_BADGES.find((b) => b.id === chk.id);
      if (def) {
        existing.add(chk.id);
        newlyUnlocked.push(def);
        bonusXp += def.xpBonus;
      }
    }
  }

  return {
    unlockedBadgeIds: Array.from(existing),
    newlyUnlocked,
    bonusXp,
  };
}

export function recordMiniGameCompletion(
  prevState: FunZoneProgressState,
  params: {
    gameId: MiniGameId;
    correctCount: number;
    totalCount: number;
    elapsedSeconds: number;
    todayKey?: string;
  },
): {
  nextState: FunZoneProgressState;
  scorePct: number;
  xpEarned: number;
  newlyUnlockedBadges: FunZoneBadgeDef[];
} {
  const todayKey = params.todayKey ?? formatProverbDateKey();
  const base = normalizeFunZoneForDate(prevState, todayKey);
  const safeTotal = Math.max(1, params.totalCount);
  const scorePct = Math.min(100, Math.max(0, Math.round((params.correctCount / safeTotal) * 100)));
  const elapsed = Math.max(1, Math.round(params.elapsedSeconds));

  const baseXp = Math.max(5, params.correctCount * 10 + (scorePct >= 80 ? 15 : 0));
  const nextPlayedIds = base.playedGameIds.includes(params.gameId)
    ? base.playedGameIds
    : [...base.playedGameIds, params.gameId];

  const prevBest = base.bestScorePctByGame[params.gameId] ?? 0;
  const draft: FunZoneProgressState = {
    ...base,
    totalXp: base.totalXp + baseXp,
    gamesCompleted: base.gamesCompleted + 1,
    playedGameIds: nextPlayedIds,
    bestScorePctByGame: {
      ...base.bestScorePctByGame,
      [params.gameId]: Math.max(prevBest, scorePct),
    },
    totalSecondsPlayed: base.totalSecondsPlayed + elapsed,
    dailyGamesCompletedToday: base.dailyGamesCompletedToday + 1,
    dailySecondsToday: base.dailySecondsToday + elapsed,
  };

  const badgeEval = evaluateUnlockedBadges(draft);
  const nextState: FunZoneProgressState = {
    ...draft,
    totalXp: draft.totalXp + badgeEval.bonusXp,
    unlockedBadgeIds: badgeEval.unlockedBadgeIds,
  };

  return {
    nextState,
    scorePct,
    xpEarned: baseXp + badgeEval.bonusXp,
    newlyUnlockedBadges: badgeEval.newlyUnlocked,
  };
}

export function recordMusicTrackCompletion(
  prevState: FunZoneProgressState,
  trackId: string,
  elapsedSeconds: number = 45,
  todayKey: string = formatProverbDateKey(),
): { nextState: FunZoneProgressState; xpEarned: number } {
  const base = normalizeFunZoneForDate(prevState, todayKey);
  const alreadyCompleted = base.completedMusicIds.includes(trackId);
  const baseXp = alreadyCompleted ? 10 : 30;
  const elapsed = Math.max(10, Math.round(elapsedSeconds));

  const draft: FunZoneProgressState = {
    ...base,
    totalXp: base.totalXp + baseXp,
    completedMusicIds: alreadyCompleted
      ? base.completedMusicIds
      : [...base.completedMusicIds, trackId],
    totalSecondsPlayed: base.totalSecondsPlayed + elapsed,
    dailyMediaCompletedToday: base.dailyMediaCompletedToday + 1,
    dailySecondsToday: base.dailySecondsToday + elapsed,
  };

  const badgeEval = evaluateUnlockedBadges(draft);
  return {
    nextState: {
      ...draft,
      totalXp: draft.totalXp + badgeEval.bonusXp,
      unlockedBadgeIds: badgeEval.unlockedBadgeIds,
    },
    xpEarned: baseXp + badgeEval.bonusXp,
  };
}

export function recordShortVideoCompletion(
  prevState: FunZoneProgressState,
  videoId: string,
  elapsedSeconds: number = 45,
  todayKey: string = formatProverbDateKey(),
): { nextState: FunZoneProgressState; xpEarned: number } {
  const base = normalizeFunZoneForDate(prevState, todayKey);
  const alreadyCompleted = base.completedVideoIds.includes(videoId);
  const baseXp = alreadyCompleted ? 10 : 35;
  const elapsed = Math.max(10, Math.round(elapsedSeconds));

  const draft: FunZoneProgressState = {
    ...base,
    totalXp: base.totalXp + baseXp,
    completedVideoIds: alreadyCompleted
      ? base.completedVideoIds
      : [...base.completedVideoIds, videoId],
    totalSecondsPlayed: base.totalSecondsPlayed + elapsed,
    dailyMediaCompletedToday: base.dailyMediaCompletedToday + 1,
    dailySecondsToday: base.dailySecondsToday + elapsed,
  };

  const badgeEval = evaluateUnlockedBadges(draft);
  return {
    nextState: {
      ...draft,
      totalXp: draft.totalXp + badgeEval.bonusXp,
      unlockedBadgeIds: badgeEval.unlockedBadgeIds,
    },
    xpEarned: baseXp + badgeEval.bonusXp,
  };
}

export function recordDailyActivityCompletion(
  prevState: FunZoneProgressState,
  activityId: string,
  elapsedSeconds: number = 30,
  todayKey: string = formatProverbDateKey(),
): { nextState: FunZoneProgressState; xpEarned: number } {
  const base = normalizeFunZoneForDate(prevState, todayKey);
  if (base.completedDailyActivityIds.includes(activityId)) {
    return { nextState: base, xpEarned: 0 };
  }
  const baseXp = 25;
  const elapsed = Math.max(5, Math.round(elapsedSeconds));
  const draft: FunZoneProgressState = {
    ...base,
    totalXp: base.totalXp + baseXp,
    completedDailyActivityIds: [...base.completedDailyActivityIds, activityId],
    totalSecondsPlayed: base.totalSecondsPlayed + elapsed,
    dailySecondsToday: base.dailySecondsToday + elapsed,
  };
  const badgeEval = evaluateUnlockedBadges(draft);
  return {
    nextState: {
      ...draft,
      totalXp: draft.totalXp + badgeEval.bonusXp,
      unlockedBadgeIds: badgeEval.unlockedBadgeIds,
    },
    xpEarned: baseXp + badgeEval.bonusXp,
  };
}

export function getChallengeProgressValue(
  state: FunZoneProgressState,
  challengeId: string,
): number {
  switch (challengeId) {
    case 'challenge_play_game':
      return state.dailyGamesCompletedToday;
    case 'challenge_media_immersion':
      return state.dailyMediaCompletedToday;
    case 'challenge_daily_activities':
      return state.completedDailyActivityIds.length;
    case 'challenge_three_minute_sprint':
      return state.dailySecondsToday;
    default:
      return 0;
  }
}

export function claimDailyChallengeReward(
  prevState: FunZoneProgressState,
  challengeId: string,
  todayKey: string = formatProverbDateKey(),
): { nextState: FunZoneProgressState; xpEarned: number; claimed: boolean } {
  const base = normalizeFunZoneForDate(prevState, todayKey);
  if (base.claimedChallengeIds.includes(challengeId)) {
    return { nextState: base, xpEarned: 0, claimed: false };
  }
  const def = DAILY_CHALLENGES.find((c) => c.id === challengeId);
  if (!def) {
    return { nextState: base, xpEarned: 0, claimed: false };
  }
  const progress = getChallengeProgressValue(base, challengeId);
  if (progress < def.target) {
    return { nextState: base, xpEarned: 0, claimed: false };
  }

  const draft: FunZoneProgressState = {
    ...base,
    totalXp: base.totalXp + def.xpReward,
    claimedChallengeIds: [...base.claimedChallengeIds, challengeId],
  };
  const badgeEval = evaluateUnlockedBadges(draft);
  return {
    nextState: {
      ...draft,
      totalXp: draft.totalXp + badgeEval.bonusXp,
      unlockedBadgeIds: badgeEval.unlockedBadgeIds,
    },
    xpEarned: def.xpReward + badgeEval.bonusXp,
    claimed: true,
  };
}

export function formatMmSs(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
