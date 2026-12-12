import { useEffect, useState } from 'react';
import {
  AlarmClock,
  Award,
  Bell,
  BellRing,
  Check,
  Flame,
  Globe,
  HeadphonesIcon,
  LogOut,
  MailCheck,
  MessageSquarePlus,
  Monitor,
  Moon,
  Send,
  Smartphone,
  Star,
  Sun,
  UserCheck,
  Volume2,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import type { NotificationItem } from '../data/seedData';
import {
  MIN_DAILY_PRACTICE_MINUTES,
  normalizePracticeMinutes,
  type DailyPracticeSchedule,
} from '../lib/alarmUtils';
import { SPEECH_SPEED_PRESETS } from '../lib/audioRecorder';
import { CURATED_AVATARS, resolveAvatarOption } from '../lib/avatars';
import { CEFR_LEVELS, type CourseLevelId } from '../lib/courseUtils';
import type { ModuleReadinessStats } from '../lib/examUtils';
import type { MutableProfileUpdates, UserProfile } from '../lib/firestoreService';
import { findLanguageByCode } from '../lib/languages';
import { UserAvatarBadge } from './UserAvatarBadge';

export type ThemePreference = 'light' | 'dark' | 'system';

interface SupportTicket {
  id: string;
  type: 'problem' | 'feedback';
  category: string;
  subject: string;
  message: string;
  rating?: number;
  createdAtMs: number;
  status: 'Submitted';
}

interface ProfileSettingsNotificationsViewProps {
  profile: UserProfile;
  activeCefrLevel: CourseLevelId;
  moduleProgress: ModuleReadinessStats;
  practiceSchedule: DailyPracticeSchedule;
  themePreference: ThemePreference;
  notifications: NotificationItem[];
  emailNeedsVerification?: boolean;
  verificationNotice?: string | null;
  onResendVerification?: () => Promise<void>;
  onRefreshVerification?: () => Promise<void>;
  onSetThemePreference: (pref: ThemePreference) => void;
  onOpenLanguagePicker: () => void;
  onSelectCefrLevel: (level: CourseLevelId) => void;
  onUpdatePracticeSchedule: (schedule: DailyPracticeSchedule) => void;
  onTestAlarm: () => void;
  onUpdateProfile: (updates: MutableProfileUpdates) => Promise<void>;
  onMarkAllNotificationsRead: () => void;
  onSignOut: () => void;
}

// Speech speed presets imported from audioRecorder.ts (Slow 0.7x, Normal 1.0x, Fast 1.15x)

function getSupportStorageKey(uid: string): string {
  return `deutschmate_support_tickets_v1_${uid}`;
}

function loadSupportTickets(uid: string): SupportTicket[] {
  try {
    const raw = localStorage.getItem(getSupportStorageKey(uid));
    if (raw) {
      const parsed = JSON.parse(raw) as SupportTicket[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore parse error
  }
  return [];
}

function saveSupportTickets(uid: string, tickets: SupportTicket[]): void {
  try {
    localStorage.setItem(getSupportStorageKey(uid), JSON.stringify(tickets.slice(0, 20)));
  } catch {
    // Ignore quota failure
  }
}

export function ProfileSettingsNotificationsView({
  profile,
  activeCefrLevel,
  moduleProgress,
  practiceSchedule,
  themePreference,
  notifications,
  emailNeedsVerification,
  verificationNotice,
  onResendVerification,
  onRefreshVerification,
  onSetThemePreference,
  onOpenLanguagePicker,
  onSelectCefrLevel,
  onUpdatePracticeSchedule,
  onTestAlarm,
  onUpdateProfile,
  onMarkAllNotificationsRead,
  onSignOut,
}: ProfileSettingsNotificationsViewProps) {
  const nativeLang = findLanguageByCode(profile.nativeLanguageCode);

  const [name, setName] = useState(profile.name);
  const [level, setLevel] = useState(profile.level);
  const [targetExam, setTargetExam] = useState(profile.targetExam);
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(profile.dailyGoalMinutes);
  const [country, setCountry] = useState(profile.country || '');
  const [stateRegion, setStateRegion] = useState(profile.stateRegion || '');
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [notifFilter, setNotifFilter] = useState<'All' | 'Unread' | 'Study' | 'Exam'>('All');

  // Customer Service state
  const [csTab, setCsTab] = useState<'problem' | 'feedback'>('problem');
  const [csCategory, setCsCategory] = useState('Audio / Microphone');
  const [csSubject, setCsSubject] = useState('');
  const [csMessage, setCsMessage] = useState('');
  const [csRating, setCsRating] = useState(5);
  const [csError, setCsError] = useState<string | null>(null);
  const [csConfirm, setCsConfirm] = useState<string | null>(null);
  const [tickets, setTickets] = useState<SupportTicket[]>(() => loadSupportTickets(profile.uid));

  useEffect(() => {
    setTickets(loadSupportTickets(profile.uid));
  }, [profile.uid]);

  useEffect(() => {
    setName(profile.name);
    setLevel(profile.level);
    setTargetExam(profile.targetExam);
    setDailyGoalMinutes(profile.dailyGoalMinutes);
    setCountry(profile.country || '');
    setStateRegion(profile.stateRegion || '');
  }, [
    profile.uid,
    profile.name,
    profile.level,
    profile.targetExam,
    profile.dailyGoalMinutes,
    profile.country,
    profile.stateRegion,
  ]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const safeDailyGoal = Math.min(180, Math.max(5, Math.round(dailyGoalMinutes || 20)));
      setDailyGoalMinutes(safeDailyGoal);
      await onUpdateProfile({
        name: name.trim() || profile.name,
        level,
        targetExam,
        dailyGoalMinutes: safeDailyGoal,
        country: country.trim(),
        stateRegion: stateRegion.trim(),
      });
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2200);
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitTicket = (e: React.FormEvent) => {
    e.preventDefault();
    setCsError(null);
    setCsConfirm(null);
    const cleanSubject = csSubject.trim();
    const cleanMsg = csMessage.trim();
    if (!cleanSubject || !cleanMsg) {
      setCsError('Please enter both a subject and details before submitting.');
      return;
    }

    const ticketId = `DM-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const newTicket: SupportTicket = {
      id: ticketId,
      type: csTab,
      category: csTab === 'problem' ? csCategory : 'App Feedback',
      subject: cleanSubject,
      message: cleanMsg,
      rating: csTab === 'feedback' ? csRating : undefined,
      createdAtMs: Date.now(),
      status: 'Submitted',
    };
    const next = [newTicket, ...tickets];
    setTickets(next);
    saveSupportTickets(profile.uid, next);
    setCsSubject('');
    setCsMessage('');
    setCsConfirm(`Ticket ${ticketId} submitted. Thank you for helping improve DeutschMate!`);
  };

  const filteredNotifs = notifications.filter((n) => {
    if (notifFilter === 'Unread') return n.unread;
    if (notifFilter === 'Study' || notifFilter === 'Exam') return n.category === notifFilter;
    return true;
  });

  const displayStreak = profile.streakDays;
  const displayBestStreak = profile.bestStreakDays;
  const displayWordsLearned = profile.wordsLearned;
  const displayCompletedLessons = profile.completedLessons;
  const activeAvatarOption = resolveAvatarOption(profile.avatarId);

  const milestones = [
    {
      title: `${displayStreak}-Day Habit`,
      desc: 'Consistent daily German sessions',
      earned: displayStreak >= 3,
      icon: Flame,
    },
    {
      title: 'A1–C2 Explorer',
      desc: 'Active bilingual vocabulary deck',
      earned: displayWordsLearned > 0,
      icon: Award,
    },
    {
      title: 'Voice Ready',
      desc: 'Microphone speaking & Klara sessions',
      earned: displayCompletedLessons >= 3,
      icon: Volume2,
    },
  ];

  const skillBars: Array<{ label: string; pct: number }> = [
    { label: '1. Hören (Listening)', pct: moduleProgress.hoeren },
    { label: '2. Lesen (Reading)', pct: moduleProgress.lesen },
    { label: '3. Schreiben (Writing)', pct: moduleProgress.schreiben },
    { label: '4. Sprechen (Speaking)', pct: moduleProgress.sprechen },
  ];

  return (
    <div className="space-y-6">
      {/* Structured Learner Profile Card */}
      <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              <UserAvatarBadge avatarId={profile.avatarId} userName={profile.name} size="lg" />
              <span className="absolute -bottom-1 -right-1 px-2 py-0.5 rounded-full bg-[#2563EB] text-white text-[10px] font-bold shadow-xs">
                {activeCefrLevel}
              </span>
            </div>
            <div className="space-y-1 min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1F1F1F] dark:text-white truncate">
                {profile.name}
              </h1>
              <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] truncate">
                {profile.email && !profile.email.endsWith('@phone.deutschmate.app')
                  ? emailNeedsVerification
                    ? `${profile.email} · Verify email`
                    : profile.email
                  : 'Mobile Account'}
              </p>
              <div className="flex items-center gap-2 flex-wrap pt-0.5">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#2563EB] text-white text-[11px] font-bold shadow-xs">
                  CEFR {activeCefrLevel}
                </span>
                <button
                  type="button"
                  onClick={onOpenLanguagePicker}
                  title="Change Native Explanation Language"
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] hover:border-[#2563EB]/60 text-[11px] font-semibold text-[#1F1F1F] dark:text-[#E3E3E3] transition-colors"
                >
                  <Globe className="w-3 h-3 text-[#2563EB] dark:text-[#7DD3FC]" />
                  <span>
                    {nativeLang.flag} Native: {nativeLang.name}
                  </span>
                </button>
                {(profile.country || profile.stateRegion) && (
                  <span className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
                    {[profile.stateRegion, profile.country].filter(Boolean).join(', ')}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] hover:border-[#2563EB]/50 text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]"
            >
              <LogOut className="w-4 h-4 text-[#2563EB] dark:text-[#7DD3FC]" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Active Level Pole Switcher + 4 Goethe Skill Progress Bars */}
        <div className="pt-4 border-t border-slate-200 dark:border-[#39393A] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#5F6368] dark:text-[#9AA0A6]">
              Active CEFR Level Pole &amp; {activeCefrLevel} Module Readiness
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {CEFR_LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => onSelectCefrLevel(lvl)}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${
                    activeCefrLevel === lvl
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-[#F1F3F4] dark:bg-[#282A2C] text-[#5F6368] dark:text-[#E3E3E3] hover:bg-slate-200 dark:hover:bg-[#39393A]'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {skillBars.map((bar) => (
              <div
                key={bar.label}
                className="p-3.5 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-[#1F1F1F] dark:text-[#E3E3E3] truncate">{bar.label}</span>
                  <span className="tabular-nums font-bold text-[#1D4ED8] dark:text-[#7DD3FC]">{bar.pct}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-200 dark:bg-[#282A2C] overflow-hidden">
                  <div
                    className="h-full brand-gradient rounded-full transition-all"
                    style={{ width: `${bar.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {emailNeedsVerification && (
        <div className="p-4 rounded-3xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-amber-900 dark:text-amber-200">
            <MailCheck className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="text-sm font-bold">Verify Email for Cloud Sync</div>
              <p className="text-xs">
                Your progress is stored safely on this device. Click the verification link sent to {profile.email}, then refresh status.
              </p>
              {verificationNotice && (
                <p className="text-xs font-semibold text-emerald-700 dark:text-[#6DD58C]">
                  {verificationNotice}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onResendVerification && (
              <button
                type="button"
                onClick={() => void onResendVerification()}
                className="px-3.5 py-2 rounded-full border border-amber-300 dark:border-amber-700 text-xs font-semibold text-amber-900 dark:text-amber-100"
              >
                Resend Link
              </button>
            )}
            {onRefreshVerification && (
              <button
                type="button"
                onClick={() => void onRefreshVerification()}
                className="px-4 py-2 rounded-full bg-[#2563EB] text-white text-xs font-semibold"
              >
                I&apos;ve Verified
              </button>
            )}
          </div>
        </div>
      )}

      {/* Metrics + Achievements */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Current Streak', value: `${displayStreak}d` },
          { label: 'Best Streak', value: `${displayBestStreak}d` },
          { label: 'Words Learned', value: String(displayWordsLearned) },
          { label: 'Completed Lessons', value: String(displayCompletedLessons) },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-4 shadow-xs"
          >
            <div className="text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6]">
              {stat.label}
            </div>
            <div className="text-2xl font-bold tabular-nums text-[#1F1F1F] dark:text-white mt-1">
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {milestones.map((m) => {
          const Icon = m.icon;
          return (
            <div
              key={m.title}
              className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-4 shadow-xs flex items-center gap-3"
            >
              <div
                className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                  m.earned
                    ? 'brand-gradient text-white shadow-xs'
                    : 'bg-[#F1F3F4] dark:bg-[#282A2C] text-[#5F6368] dark:text-[#9AA0A6]'
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-[#1F1F1F] dark:text-white">{m.title}</div>
                <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">{m.desc}</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={(e) => void handleSaveProfile(e)}
          className="lg:col-span-7 bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-6 shadow-xs space-y-5"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-[#2563EB] dark:text-[#7DD3FC]" />
              <h2 className="text-base font-bold text-[#1F1F1F] dark:text-white">
                Einstellungen · Learner Preferences
              </h2>
            </div>
            {savedToast && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-[#6DD58C]">
                <Check className="w-3.5 h-3.5" />
                Saved
              </span>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-[#5F6368] dark:text-[#9AA0A6]">
                Native Explanation Language (Default: English)
              </div>
              <div className="text-base font-bold text-[#1F1F1F] dark:text-white mt-0.5">
                {nativeLang.flag} {nativeLang.name} · {nativeLang.nativeName}
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenLanguagePicker}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold shrink-0"
            >
              <Globe className="w-3.5 h-3.5" />
              Change Language
            </button>
          </div>

          {/* Curated Profile Avatar Picker */}
          <div className="p-4 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#5F6368] dark:text-[#9AA0A6]">
                  Learner Avatar ({activeAvatarOption.label})
                </div>
                <p className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
                  Choose a badge shown across your Profile, Dashboard, and Sidebar. Saved to your account.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {CURATED_AVATARS.map((av) => {
                const selected = activeAvatarOption.id === av.id;
                return (
                  <button
                    key={av.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => void onUpdateProfile({ avatarId: av.id })}
                    className={`flex items-center gap-2 p-2 rounded-2xl border text-left transition-all ${
                      selected
                        ? 'bg-white dark:bg-[#1E1F20] border-[#2563EB] ring-2 ring-[#2563EB]/25 shadow-xs'
                        : 'bg-white/60 dark:bg-[#1E1F20]/70 border-slate-200 dark:border-[#39393A] hover:border-[#2563EB]/50'
                    }`}
                  >
                    <UserAvatarBadge avatarId={av.id} userName={profile.name} size="sm" />
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-[#1F1F1F] dark:text-white truncate">
                        {av.label}
                      </div>
                      <div className="text-[10px] text-[#5F6368] dark:text-[#9AA0A6] truncate">
                        {av.tagline}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Daily 2-Hour Practice Alarm Settings */}
          <div className="p-4 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-xs font-bold text-[#1F1F1F] dark:text-white">
                <AlarmClock className="w-4 h-4 text-[#D97706] dark:text-[#FCD34D]" />
                Daily 2-Hour Practice Alarm ({practiceSchedule.dailyMinutes} min/day)
              </div>
              <button
                type="button"
                onClick={onTestAlarm}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-[#1D4ED8] dark:text-[#7DD3FC] text-[11px] font-semibold"
              >
                <BellRing className="w-3 h-3" />
                Test Alarm
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="text-xs font-semibold text-[#5F6368] dark:text-[#E3E3E3] flex items-center gap-1.5">
                <span>Mins/day (min 120):</span>
                <input
                  type="number"
                  min={MIN_DAILY_PRACTICE_MINUTES}
                  max={480}
                  value={practiceSchedule.dailyMinutes}
                  onChange={(e) =>
                    onUpdatePracticeSchedule({
                      ...practiceSchedule,
                      dailyMinutes: normalizePracticeMinutes(Number(e.target.value)),
                    })
                  }
                  className="w-20 px-3 py-1 rounded-full border border-slate-200 dark:border-[#39393A] bg-white dark:bg-[#282A2C] text-xs font-mono text-[#1F1F1F] dark:text-white"
                />
              </label>
              <label className="text-xs font-semibold text-[#5F6368] dark:text-[#E3E3E3] flex items-center gap-1.5">
                <span>Alarm Time:</span>
                <input
                  type="time"
                  value={practiceSchedule.fixedTimeHHMM}
                  onChange={(e) =>
                    onUpdatePracticeSchedule({
                      ...practiceSchedule,
                      fixedTimeHHMM: e.target.value || '19:00',
                      lastTriggeredDate: '',
                    })
                  }
                  className="px-3 py-1 rounded-full border border-slate-200 dark:border-[#39393A] bg-white dark:bg-[#282A2C] text-xs font-mono text-[#1F1F1F] dark:text-white"
                />
              </label>
              <button
                type="button"
                onClick={() =>
                  onUpdatePracticeSchedule({
                    ...practiceSchedule,
                    enabled: !practiceSchedule.enabled,
                  })
                }
                className={`px-3.5 py-1 rounded-full text-xs font-bold ${
                  practiceSchedule.enabled
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-[#5F6368] dark:text-[#E3E3E3]'
                }`}
              >
                {practiceSchedule.enabled ? 'Alarm Enabled' : 'Enable Alarm'}
              </button>
            </div>
          </div>

          {/* Appearance Theme + Audio Rate */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[#5F6368] dark:text-[#E3E3E3]">
                App Theme
              </span>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-[#F1F3F4] dark:bg-[#131314]">
                {([
                  { id: 'light', label: 'Light', icon: Sun },
                  { id: 'dark', label: 'Dark', icon: Moon },
                  { id: 'system', label: 'System', icon: Monitor },
                ] as const).map((opt) => {
                  const Icon = opt.icon;
                  const active = themePreference === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSetThemePreference(opt.id)}
                      className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-full text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[#2563EB] text-white shadow-xs'
                          : 'text-[#5F6368] dark:text-[#9AA0A6]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[#5F6368] dark:text-[#E3E3E3]">
                German Speech Playback Rate
              </span>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-[#F1F3F4] dark:bg-[#131314]">
                {SPEECH_SPEED_PRESETS.map((preset) => {
                  const active = Math.abs((profile.speechPlaybackRate || 1.0) - preset.rate) < 0.08;
                  return (
                    <button
                      key={preset.rate}
                      type="button"
                      onClick={() => void onUpdateProfile({ speechPlaybackRate: preset.rate })}
                      className={`py-2 rounded-full text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[#2563EB] text-white shadow-xs'
                          : 'text-[#5F6368] dark:text-[#9AA0A6]'
                      }`}
                    >
                      {preset.label} ({preset.shortLabel})
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#5F6368] dark:text-[#E3E3E3] mb-1">
                Display Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-full border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#131314] px-4 py-2 text-sm text-[#1F1F1F] dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5F6368] dark:text-[#E3E3E3] mb-1">
                CEFR Level
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full rounded-full border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#131314] px-4 py-2 text-sm text-[#1F1F1F] dark:text-white"
              >
                <option value="A1.1 · Starter">A1.1 · Starter</option>
                <option value="A1.2 · Beginner">A1.2 · Beginner</option>
                <option value="A2 · Elementary">A2 · Elementary</option>
                <option value="B1 · Intermediate">B1 · Intermediate</option>
                <option value="B2 · Upper Intermediate">B2 · Upper Intermediate</option>
                <option value="C1 · Advanced">C1 · Advanced</option>
                <option value="C2 · Mastery">C2 · Mastery</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5F6368] dark:text-[#E3E3E3] mb-1">
                Target Exam
              </label>
              <select
                value={targetExam}
                onChange={(e) => setTargetExam(e.target.value)}
                className="w-full rounded-full border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#131314] px-4 py-2 text-sm text-[#1F1F1F] dark:text-white"
              >
                <option value="Goethe-Zertifikat A1">Goethe-Zertifikat A1</option>
                <option value="Goethe-Zertifikat A2">Goethe-Zertifikat A2</option>
                <option value="Goethe-Zertifikat B1">Goethe-Zertifikat B1</option>
                <option value="Goethe-Zertifikat B2">Goethe-Zertifikat B2</option>
                <option value="telc Deutsch B1">telc Deutsch B1</option>
                <option value="telc Deutsch B2">telc Deutsch B2</option>
                <option value="TestDaF C1">TestDaF C1</option>
                <option value="Goethe-Zertifikat C2">Goethe-Zertifikat C2</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5F6368] dark:text-[#E3E3E3] mb-1">
                Daily Goal (Minutes)
              </label>
              <input
                type="number"
                min={5}
                max={180}
                value={dailyGoalMinutes}
                onChange={(e) => setDailyGoalMinutes(Number(e.target.value) || 20)}
                className="w-full rounded-full border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#131314] px-4 py-2 text-sm tabular-nums text-[#1F1F1F] dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5F6368] dark:text-[#E3E3E3] mb-1">
                Country (Optional)
              </label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="e.g. India, Germany, USA"
                className="w-full rounded-full border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#131314] px-4 py-2 text-sm text-[#1F1F1F] dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5F6368] dark:text-[#E3E3E3] mb-1">
                State / Region (Optional)
              </label>
              <input
                type="text"
                value={stateRegion}
                onChange={(e) => setStateRegion(e.target.value)}
                placeholder="e.g. Kerala, Bavaria, California"
                className="w-full rounded-full border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#131314] px-4 py-2 text-sm text-[#1F1F1F] dark:text-white"
              />
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-[#39393A]">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <div className="text-sm font-semibold text-[#1F1F1F] dark:text-white">
                  Latin Pronunciation Transliteration
                  {nativeLang.code === 'ml' ? ' (Manglish Helper)' : ''}
                </div>
                <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                  Show Latin-script pronunciation alongside native scripts in Smart Translator.
                </div>
              </div>
              <input
                type="checkbox"
                checked={profile.useManglishTransliteration}
                onChange={(e) =>
                  void onUpdateProfile({ useManglishTransliteration: e.target.checked })
                }
                className="w-4 h-4 accent-[#2563EB]"
              />
            </label>

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <div className="text-sm font-semibold text-[#1F1F1F] dark:text-white">
                  Daily Study Reminder
                </div>
                <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                  Keep daily streak reminders active in your notifications panel.
                </div>
              </div>
              <input
                type="checkbox"
                checked={profile.dailyStudyReminder}
                onChange={(e) =>
                  void onUpdateProfile({ dailyStudyReminder: e.target.checked })
                }
                className="w-4 h-4 accent-[#2563EB]"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-full brand-gradient text-white text-sm font-semibold shadow-xs hover:opacity-95"
          >
            {saving ? 'Saving Preferences...' : 'Save Profile Settings'}
          </button>
        </form>

        <div className="lg:col-span-5 space-y-6">
          {/* Mobile App & Offline PWA Card */}
          <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl brand-gradient text-white flex items-center justify-center shrink-0">
                <Smartphone className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#1F1F1F] dark:text-white">
                  Install App &amp; Offline Practice
                </h2>
                <p className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
                  IndexedDB vocabulary &amp; PWA offline cache syncs seamlessly with mobile.
                </p>
              </div>
            </div>
            <PWAInstallButton variant="card" />
          </div>

          {/* Customer Service · Report a Problem & Feedback */}
          <form
            onSubmit={handleSubmitTicket}
            className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-5 shadow-xs space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HeadphonesIcon className="w-4 h-4 text-[#2563EB] dark:text-[#7DD3FC]" />
                <h2 className="text-base font-bold text-[#1F1F1F] dark:text-white">
                  Customer Service
                </h2>
              </div>
              <div className="inline-flex rounded-full bg-[#F1F3F4] dark:bg-[#131314] p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setCsTab('problem');
                    setCsError(null);
                  }}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors ${
                    csTab === 'problem'
                      ? 'bg-[#2563EB] text-white'
                      : 'text-[#5F6368] dark:text-[#9AA0A6]'
                  }`}
                >
                  Report a Problem
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCsTab('feedback');
                    setCsError(null);
                  }}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors ${
                    csTab === 'feedback'
                      ? 'bg-[#2563EB] text-white'
                      : 'text-[#5F6368] dark:text-[#9AA0A6]'
                  }`}
                >
                  Feedback
                </button>
              </div>
            </div>

            {csTab === 'problem' ? (
              <select
                value={csCategory}
                onChange={(e) => setCsCategory(e.target.value)}
                aria-label="Issue category"
                className="w-full rounded-full border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#131314] px-4 py-2 text-xs font-semibold text-[#1F1F1F] dark:text-white"
              >
                <option value="Audio / Microphone">Audio / Microphone</option>
                <option value="Translation / Language">Translation / {nativeLang.name}</option>
                <option value="Exam Center / Scoring">Exam Center / Scoring</option>
                <option value="Account / Sync">Account / Sync</option>
              </select>
            ) : (
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-[#5F6368] dark:text-[#E3E3E3] mr-1">
                  Rating:
                </span>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    aria-label={`Rate ${star} stars`}
                    onClick={() => setCsRating(star)}
                    className="p-1"
                  >
                    <Star
                      className={`w-4 h-4 ${
                        star <= csRating
                          ? 'text-amber-400 fill-amber-400'
                          : 'text-slate-300 dark:text-[#39393A]'
                      }`}
                    />
                  </button>
                ))}
              </div>
            )}

            <input
              type="text"
              value={csSubject}
              onChange={(e) => setCsSubject(e.target.value)}
              placeholder={csTab === 'problem' ? 'Short problem summary...' : 'Feedback subject...'}
              className="w-full rounded-full border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#131314] px-4 py-2 text-xs text-[#1F1F1F] dark:text-white"
            />

            <textarea
              rows={3}
              value={csMessage}
              onChange={(e) => setCsMessage(e.target.value)}
              placeholder={
                csTab === 'problem'
                  ? 'Describe what happened and which screen you were using...'
                  : 'Share suggestions for new German lessons, Vocabs, or exam drills...'
              }
              className="w-full rounded-2xl border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#131314] px-4 py-2.5 text-xs text-[#1F1F1F] dark:text-white"
            />

            {csError && <div className="text-xs font-semibold text-red-600 dark:text-red-400">{csError}</div>}
            {csConfirm && (
              <div className="p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-[#6DD58C]">
                {csConfirm}
              </div>
            )}

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold"
            >
              {csTab === 'problem' ? <Send className="w-3.5 h-3.5" /> : <MessageSquarePlus className="w-3.5 h-3.5" />}
              {csTab === 'problem' ? 'Submit Support Ticket' : 'Send Feedback'}
            </button>

            {tickets.length > 0 && (
              <div className="pt-3 border-t border-slate-200 dark:border-[#39393A] space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#5F6368] dark:text-[#9AA0A6]">
                  Recent Support Tickets ({tickets.length})
                </div>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {tickets.slice(0, 4).map((t) => (
                    <div
                      key={t.id}
                      className="p-2.5 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[#1F1F1F] dark:text-white truncate">
                          {t.id} · {t.subject}
                        </div>
                        <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6] truncate">
                          {t.category} · {new Date(t.createdAtMs).toLocaleDateString()}
                        </div>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-[#6DD58C] text-[10px] font-bold shrink-0">
                        {t.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </form>

          {/* Notifications Panel */}
          <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl shadow-xs overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-[#39393A] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#D97706] dark:text-[#FCD34D]" />
                <h2 className="text-base font-bold text-[#1F1F1F] dark:text-white">
                  Notifications
                </h2>
              </div>
              <button
                type="button"
                onClick={onMarkAllNotificationsRead}
                className="text-xs font-semibold text-[#1D4ED8] dark:text-[#7DD3FC] hover:underline"
              >
                Mark all read
              </button>
            </div>

            <div className="px-5 py-3 border-b border-slate-200 dark:border-[#39393A] flex items-center gap-1.5 flex-wrap">
              {(['All', 'Unread', 'Study', 'Exam'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setNotifFilter(tab)}
                  className={`px-3.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                    notifFilter === tab
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-[#F1F3F4] dark:bg-[#282A2C] text-[#5F6368] dark:text-[#E3E3E3]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="divide-y divide-slate-100 dark:divide-[#39393A] flex-1">
              {filteredNotifs.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                  No notifications match &ldquo;{notifFilter}&rdquo;.
                </div>
              ) : (
                filteredNotifs.map((n) => (
                  <div key={n.id} className="px-5 py-3.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#1D4ED8] dark:text-[#7DD3FC]">
                        {n.category}
                        {n.unread ? ' · Unread' : ''}
                      </span>
                      <span className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">{n.timeLabel}</span>
                    </div>
                    <div className="text-sm font-bold text-[#1F1F1F] dark:text-white">
                      {n.title}
                    </div>
                    <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">{n.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
