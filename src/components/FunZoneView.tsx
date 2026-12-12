import { useState } from 'react';
import {
  Award,
  CheckSquare,
  Clock,
  Film,
  Gamepad2,
  Music,
  Trophy,
} from 'lucide-react';
import { CEFR_LEVELS, type CourseLevelId } from '../lib/courseUtils';
import type { UserProfile } from '../lib/firestoreService';
import {
  DAILY_CHALLENGES,
  FUN_ZONE_BADGES,
  formatMmSs,
  getChallengeProgressValue,
  type FunZoneBadgeDef,
  type FunZoneProgressState,
  type FunZoneTabId,
  type MiniGameId,
} from '../lib/funZoneUtils';
import { findLanguageByCode } from '../lib/languages';
import { FunZoneActivitiesAndRewards } from './funzone/FunZoneActivitiesAndRewards';
import { FunZoneMiniGames } from './funzone/FunZoneMiniGames';
import { FunZoneMusicZone } from './funzone/FunZoneMusicZone';
import { FunZoneShortVideos } from './funzone/FunZoneShortVideos';

interface FunZoneViewProps {
  profile: UserProfile;
  activeLevel: CourseLevelId;
  progress: FunZoneProgressState;
  onSelectLevel: (level: CourseLevelId) => void;
  onCompleteGame: (params: {
    gameId: MiniGameId;
    correctCount: number;
    totalCount: number;
    elapsedSeconds: number;
  }) => {
    scorePct: number;
    xpEarned: number;
    newlyUnlockedBadges: FunZoneBadgeDef[];
  };
  onCompleteMusic: (trackId: string, elapsedSeconds: number) => { xpEarned: number };
  onCompleteVideo: (videoId: string, elapsedSeconds: number) => { xpEarned: number };
  onCompleteActivity: (activityId: string, elapsedSeconds: number) => { xpEarned: number };
  onClaimChallenge: (challengeId: string) => { xpEarned: number; claimed: boolean };
}

const FUN_ZONE_TABS: Array<{
  id: FunZoneTabId;
  label: string;
  icon: typeof Gamepad2;
}> = [
  { id: 'games', label: 'Mini Games', icon: Gamepad2 },
  { id: 'music', label: 'Music Zone', icon: Music },
  { id: 'videos', label: 'Short Videos', icon: Film },
  { id: 'activities', label: 'Daily Activities', icon: CheckSquare },
  { id: 'rewards', label: 'Challenges & Rewards', icon: Award },
];

export function FunZoneView({
  profile,
  activeLevel,
  progress,
  onSelectLevel,
  onCompleteGame,
  onCompleteMusic,
  onCompleteVideo,
  onCompleteActivity,
  onClaimChallenge,
}: FunZoneViewProps) {
  const [activeTab, setActiveTab] = useState<FunZoneTabId>('games');
  const nativeLang = findLanguageByCode(profile.nativeLanguageCode);

  const claimableCount = DAILY_CHALLENGES.filter(
    (ch) =>
      getChallengeProgressValue(progress, ch.id) >= ch.target &&
      !progress.claimedChallengeIds.includes(ch.id),
  ).length;

  return (
    <div className="space-y-6">
      {/* Fun Zone Header & Level Switcher */}
      <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#2563EB]/10 dark:bg-[#2563EB]/15 text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-[#7DD3FC]">
              Spiel & Spaß · Fun Zone (A1–C2)
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#1F1F1F] dark:text-white">
              Playful German Practice
            </h1>
            <p className="text-xs sm:text-sm text-[#5F6368] dark:text-[#9AA0A6]">
              Timed mini games, rhythmic songs, illustrated micro-stories, and honest daily rewards
              {nativeLang.code !== 'en' ? ` · ${nativeLang.flag} ${nativeLang.name} + EN support` : ''}.
            </p>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap" role="group" aria-label="Fun Zone CEFR Level">
            {CEFR_LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => onSelectLevel(lvl)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
                  activeLevel === lvl
                    ? 'bg-[#2563EB] text-white'
                    : 'bg-[#F1F3F4] dark:bg-[#282A2C] text-[#5F6368] dark:text-[#E3E3E3] hover:bg-slate-200 dark:hover:bg-[#39393A]'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        {/* Honest Zero-Default KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <div className="p-3.5 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A]">
            <div className="text-[11px] font-semibold text-[#5F6368] dark:text-[#9AA0A6]">Fun Zone XP</div>
            <div className="text-xl font-bold brand-gradient-text tabular-nums mt-0.5">
              {progress.totalXp} XP
            </div>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A]">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#5F6368] dark:text-[#9AA0A6]">
              <span>Games Completed</span>
              <Trophy className="w-3.5 h-3.5 text-amber-500" />
            </div>
            <div className="text-xl font-bold text-[#1F1F1F] dark:text-white tabular-nums mt-0.5">
              {progress.gamesCompleted}
            </div>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A]">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#5F6368] dark:text-[#9AA0A6]">
              <span>Time Played</span>
              <Clock className="w-3.5 h-3.5 text-[#1E8E3E] dark:text-[#6DD58C]" />
            </div>
            <div className="text-xl font-bold text-[#1F1F1F] dark:text-white tabular-nums mt-0.5">
              {formatMmSs(progress.totalSecondsPlayed)}
            </div>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A]">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#5F6368] dark:text-[#9AA0A6]">
              <span>Badges Unlocked</span>
              <Award className="w-3.5 h-3.5 text-[#B45309] dark:text-[#FCD34D]" />
            </div>
            <div className="text-xl font-bold text-[#B45309] dark:text-[#FCD34D] tabular-nums mt-0.5">
              {progress.unlockedBadgeIds.length}/{FUN_ZONE_BADGES.length}
            </div>
          </div>
        </div>

        {/* Sub-navigation tabs */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200 dark:border-[#39393A]">
          {FUN_ZONE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-colors ${
                  active
                    ? 'bg-[#2563EB] text-white'
                    : 'bg-[#F1F3F4] dark:bg-[#282A2C] text-[#5F6368] dark:text-[#E3E3E3] hover:bg-slate-200 dark:hover:bg-[#39393A]'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-[#2563EB] dark:text-[#7DD3FC]'}`} />
                <span>{tab.label}</span>
                {tab.id === 'rewards' && claimableCount > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-[#B45309] text-white'
                    }`}
                  >
                    {claimableCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Sub-View */}
      {activeTab === 'games' && (
        <FunZoneMiniGames
          activeLevel={activeLevel}
          nativeLang={nativeLang}
          speechRate={profile.speechPlaybackRate}
          progress={progress}
          onCompleteGame={onCompleteGame}
        />
      )}

      {activeTab === 'music' && (
        <FunZoneMusicZone
          activeLevel={activeLevel}
          nativeLang={nativeLang}
          speechRate={profile.speechPlaybackRate}
          progress={progress}
          onCompleteTrack={onCompleteMusic}
        />
      )}

      {activeTab === 'videos' && (
        <FunZoneShortVideos
          activeLevel={activeLevel}
          speechRate={profile.speechPlaybackRate}
          progress={progress}
          onCompleteVideo={onCompleteVideo}
        />
      )}

      {activeTab === 'activities' && (
        <FunZoneActivitiesAndRewards
          mode="activities"
          activeLevel={activeLevel}
          speechRate={profile.speechPlaybackRate}
          progress={progress}
          onCompleteActivity={onCompleteActivity}
          onClaimChallenge={onClaimChallenge}
        />
      )}

      {activeTab === 'rewards' && (
        <FunZoneActivitiesAndRewards
          mode="rewards"
          activeLevel={activeLevel}
          speechRate={profile.speechPlaybackRate}
          progress={progress}
          onCompleteActivity={onCompleteActivity}
          onClaimChallenge={onClaimChallenge}
        />
      )}
    </div>
  );
}
