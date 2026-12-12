import { useEffect, useRef, useState } from 'react';
import {
  RecaptchaVerifier,
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut,
  updateProfile,
  type ConfirmationResult,
  type User,
} from 'firebase/auth';
import {
  AlarmClock,
  ArrowLeft,
  Bell,
  BookOpen,
  Globe,
  GraduationCap,
  Home,
  Languages,
  MailCheck,
  Moon,
  Sparkles,
  Sun,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import { AuthEntryView } from './components/AuthEntryView';
import { MasterLanguageWelcomeView } from './components/MasterLanguageWelcomeView';
import { StudentOnboardingWalkthroughView } from './components/StudentOnboardingWalkthroughView';
import { TutorAuthView } from './components/TutorAuthView';
import { TutorDashboardView } from './components/TutorDashboardView';
import { BrandLogo } from './components/BrandLogo';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FriendsZoneView } from './components/FriendsZoneView';
import { AiStudyAssistantChatbotModal } from './components/AiStudyAssistantChatbotModal';
import { FunZoneView } from './components/FunZoneView';
import { HannahTutorView } from './components/HannahTutorView';
import { HomeDashboardView, type AppSection } from './components/HomeDashboardView';
import { KlaraConversationView } from './components/KlaraConversationView';
import { LanguageCourseView } from './components/LanguageCourseView';
import { LanguagePickerModal } from './components/LanguagePickerModal';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { PracticeAndExamView } from './components/PracticeAndExamView';
import {
  ProfileSettingsNotificationsView,
  type ThemePreference,
} from './components/ProfileSettingsNotificationsView';
import { PronunciationPracticeView } from './components/PronunciationPracticeView';
import { SmartTranslatorView } from './components/SmartTranslatorView';
import { UserAvatarBadge } from './components/UserAvatarBadge';
import { VocabularyBookView } from './components/VocabularyBookView';
import { getCourseCurriculum } from './data/courseCurriculum';
import { INITIAL_NOTIFICATIONS, SEED_VOCABULARY, type NotificationItem } from './data/seedData';
import {
  DEFAULT_PRACTICE_SCHEDULE,
  formatDateKey,
  loadPracticeSchedule,
  playPracticeAlarmChime,
  savePracticeSchedule,
  shouldTriggerPracticeAlarm,
  type DailyPracticeSchedule,
} from './lib/alarmUtils';
import { stopActiveSpeech } from './lib/audioRecorder';
import { registerPwaServiceWorker } from './lib/usePWAInstall';
import {
  CEFR_LEVELS,
  COURSE_TRACK_META,
  completeCourseDayWithTimestamp,
  computeCourseProgressPct,
  defaultExamForLevel,
  formatProfileLevel,
  getCourseDayAccessStatus,
  getEffectiveCourseDays,
  getHighestUnlockedCourseDay,
  makeCourseDayKey,
  parseCefrLevel,
  type CourseLevelId,
  type CourseTimelineMonths,
} from './lib/courseUtils';
import {
  loadModuleProgress,
  saveModuleSkillProgress,
  type ExamSkillKey,
  type ModuleReadinessStats,
} from './lib/examUtils';
import { appleProvider, auth, googleProvider, isOfflineFirestoreError } from './lib/firebase';
import {
  addVocabularyWord,
  addVocabularyWordsBatch,
  deleteTranslationEntry,
  deleteVocabularyWord,
  ensureUserProfile,
  fetchExamAttempts,
  fetchTranslations,
  fetchVocabulary,
  saveExamAttempt,
  saveTranslationEntry,
  toggleTranslationFavorite,
  updateUserProfileFields,
  updateVocabularyWordStatus,
  type ExamAttemptRecord,
  type InitialUserProfileOverrides,
  type MutableProfileUpdates,
  type TranslationRecord,
  type UserProfile,
  type VocabularyWord,
} from './lib/firestoreService';
import { findLanguageByCode, type LanguageOption } from './lib/languages';
import {
  claimDailyChallengeReward,
  loadFunZoneProgress,
  recordDailyActivityCompletion,
  recordMiniGameCompletion,
  recordMusicTrackCompletion,
  recordShortVideoCompletion,
  saveFunZoneProgress,
  type FunZoneProgressState,
  type MiniGameId,
} from './lib/funZoneUtils';
import { formatAuthError, sanitizeId } from './lib/validation';
import { mergeMissingSeedVocabulary } from './lib/vocabUtils';
import {
  loadVocabFromIndexedDb,
  saveVocabToIndexedDb,
  loadTranslationsFromIndexedDb,
  saveTranslationsToIndexedDb,
} from './lib/indexedDbVocab';

const THEME_STORAGE_KEY = 'deutschmate_theme_pref_v1';

interface LocalPersistedState {
  profile: UserProfile;
  translations: TranslationRecord[];
  vocabulary: VocabularyWord[];
  attempts: ExamAttemptRecord[];
}

function getLocalStorageKey(uid: string): string {
  return `deutschmate_user_${uid}`;
}

function loadLocalState(
  storageKey: string,
  uid: string,
  defaultName: string,
  defaultEmail: string,
): LocalPersistedState {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalPersistedState;
      if (parsed?.profile?.uid) {
        return {
          ...parsed,
          vocabulary: mergeMissingSeedVocabulary(
            parsed.vocabulary ?? [],
            SEED_VOCABULARY,
            parsed.profile.uid,
          ),
        };
      }
    }
  } catch {
    // Ignore storage parse failure
  }

  const now = Date.now();
  return {
    profile: {
      uid,
      name: defaultName || 'Learner',
      email: defaultEmail || '',
      level: 'A1.1 · Beginner',
      targetExam: 'Goethe-Zertifikat A1',
      nativeLanguageCode: 'en',
      nativeLanguageName: 'English',
      country: '',
      stateRegion: '',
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
    },
    translations: [],
    vocabulary: SEED_VOCABULARY.map((w) => ({
      ...w,
      uid,
      updatedAtMs: now,
    })),
    attempts: [],
  };
}

function saveLocalState(storageKey: string, state: LocalPersistedState): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    // Ignore quota failure
  }
}

function loadThemePreference(): ThemePreference {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
  } catch {
    // Ignore
  }
  return 'dark';
}

interface CourseProgressState {
  activeLevel: CourseLevelId;
  activeDay: number;
  completedDayKeys: string[];
  completedDayTimestamps: Record<string, number>;
  previewUnlockAllDays: boolean;
}

function getCourseStorageKey(uid: string): string {
  return `deutschmate_course_v1_${uid}`;
}

function parseInitialCourseLevel(levelText?: string): CourseLevelId {
  if (!levelText) return 'A1';
  if (levelText.includes('C2')) return 'C2';
  if (levelText.includes('C1')) return 'C1';
  if (levelText.includes('B2')) return 'B2';
  if (levelText.includes('B1')) return 'B1';
  if (levelText.includes('A2')) return 'A2';
  return 'A1';
}

function sanitizeCompletedTimestamps(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
      out[k] = v;
    }
  }
  return out;
}

function loadCourseProgress(uid: string, fallbackLevel?: string): CourseProgressState {
  try {
    const raw = localStorage.getItem(getCourseStorageKey(uid));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CourseProgressState>;
      const validLevels: CourseLevelId[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
      if (parsed.activeLevel && validLevels.includes(parsed.activeLevel)) {
        const completedDayKeys = Array.isArray(parsed.completedDayKeys)
          ? parsed.completedDayKeys
          : [];
        const completedDayTimestamps = sanitizeCompletedTimestamps(parsed.completedDayTimestamps);
        const previewUnlockAllDays = Boolean(parsed.previewUnlockAllDays);
        const requestedDay = Math.max(1, Number(parsed.activeDay) || 1);
        const access = getCourseDayAccessStatus({
          level: parsed.activeLevel,
          day: requestedDay,
          completedDayKeys,
          completedDayTimestamps,
          previewUnlockAllDays,
        });
        const safeDay = access.unlocked
          ? requestedDay
          : getHighestUnlockedCourseDay({
              level: parsed.activeLevel,
              totalDays: getEffectiveCourseDays(parsed.activeLevel, 2),
              completedDayKeys,
              completedDayTimestamps,
              previewUnlockAllDays,
            });
        return {
          activeLevel: parsed.activeLevel,
          activeDay: safeDay,
          completedDayKeys,
          completedDayTimestamps,
          previewUnlockAllDays,
        };
      }
    }
  } catch {
    // Ignore parse error
  }
  return {
    activeLevel: parseInitialCourseLevel(fallbackLevel),
    activeDay: 1,
    completedDayKeys: [],
    completedDayTimestamps: {},
    previewUnlockAllDays: false,
  };
}

function saveCourseProgress(uid: string, state: CourseProgressState): void {
  try {
    localStorage.setItem(getCourseStorageKey(uid), JSON.stringify(state));
  } catch {
    // Ignore storage quota error
  }
}

type TimelineMonthsMap = Partial<Record<CourseLevelId, CourseTimelineMonths>>;

function getTimelineStorageKey(uid: string): string {
  return `deutschmate_timeline_v1_${uid}`;
}

function loadTimelineMonthsMap(uid: string): TimelineMonthsMap {
  try {
    const raw = localStorage.getItem(getTimelineStorageKey(uid));
    if (raw) {
      const parsed = JSON.parse(raw) as TimelineMonthsMap;
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // Ignore
  }
  return { B1: 2, B2: 2, C1: 2, C2: 2 };
}

function saveTimelineMonthsMap(uid: string, map: TimelineMonthsMap): void {
  try {
    localStorage.setItem(getTimelineStorageKey(uid), JSON.stringify(map));
  } catch {
    // Ignore
  }
}

const NAV_ITEMS: Array<{
  id: AppSection;
  label: string;
  shortLabel: string;
  icon: typeof Home;
}> = [
  { id: 'home', label: 'Home', shortLabel: 'Home', icon: Home },
  { id: 'course', label: 'Course', shortLabel: 'Course', icon: GraduationCap },
  { id: 'friends', label: 'Friends Zone', shortLabel: 'Friends', icon: Users },
  { id: 'translator', label: 'Translator', shortLabel: 'Translate', icon: Languages },
  { id: 'vocabulary', label: 'Vocabs', shortLabel: 'Vocabs', icon: BookOpen },
  { id: 'profile', label: 'Profile & Settings', shortLabel: 'Profile', icon: UserCircle2 },
];

const SUB_STUDIO_TITLES: Partial<Record<AppSection, string>> = {
  friends: 'Friends Zone · Anonymous Study Group',
  klara: 'Klara Live AI Avatar',
  tutor: 'Hannah 4-Case Grammar Tutor',
  pronunciation: 'Pronunciation Practice',
  practice: 'Practice Centre & Official Exam Hub',
  funzone: 'Fun Zone · Games, Music & Challenges',
};

function getPendingProfileStorageKey(uid: string): string {
  return `deutschmate_pending_profile_v1_${uid}`;
}

function loadPendingProfileOverrides(uid: string): InitialUserProfileOverrides | undefined {
  try {
    const raw = localStorage.getItem(getPendingProfileStorageKey(uid));
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as InitialUserProfileOverrides;
    if (parsed && typeof parsed === 'object') {
      return parsed;
    }
  } catch {
    // Ignore storage read failure
  }
  return undefined;
}

function savePendingProfileOverrides(uid: string, overrides: InitialUserProfileOverrides): void {
  try {
    localStorage.setItem(getPendingProfileStorageKey(uid), JSON.stringify(overrides));
  } catch {
    // Ignore storage quota failure
  }
}

function clearPendingProfileOverrides(uid: string): void {
  try {
    localStorage.removeItem(getPendingProfileStorageKey(uid));
  } catch {
    // Ignore storage failure
  }
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authRefreshTick, setAuthRefreshTick] = useState(0);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [activeAuthAction, setActiveAuthAction] = useState<'email' | 'phone' | 'google' | 'apple' | null>(null);
  const [isRefreshingVerification, setIsRefreshingVerification] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [verificationNotice, setVerificationNotice] = useState<string | null>(null);
  const [phoneConfirmationResult, setPhoneConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [phoneOtpSentTo, setPhoneOtpSentTo] = useState<string | null>(null);
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);
  const pendingSignupMetaRef = useRef<InitialUserProfileOverrides | null>(null);
  const [unauthStep, setUnauthStep] = useState<
    'welcome' | 'student_onboarding' | 'student_auth' | 'tutor_auth'
  >('welcome');

  const [section, setSection] = useState<AppSection>('home');
  const [courseOpenMode, setCourseOpenMode] = useState<'track' | 'alphabet'>('track');
  const mainScrollRef = useRef<HTMLDivElement | null>(null);
  const [languageModalOpen, setLanguageModalOpen] = useState(false);
  const [notifPopoverOpen, setNotifPopoverOpen] = useState(false);
  const [themePreference, setThemePreference] = useState<ThemePreference>(() =>
    loadThemePreference(),
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);

  const [localState, setLocalState] = useState<LocalPersistedState>(() =>
    loadLocalState(getLocalStorageKey('unauthenticated'), 'unauthenticated', 'Learner', ''),
  );
  const [cloudProfile, setCloudProfile] = useState<UserProfile | null>(null);
  const [cloudTranslations, setCloudTranslations] = useState<TranslationRecord[]>([]);
  const [cloudVocabulary, setCloudVocabulary] = useState<VocabularyWord[]>([]);
  const [cloudAttempts, setCloudAttempts] = useState<ExamAttemptRecord[]>([]);
  const [cloudOffline, setCloudOffline] = useState(false);
  const [firestoreError, setFirestoreError] = useState<Error | null>(null);
  const [courseProgress, setCourseProgress] = useState<CourseProgressState>(() =>
    loadCourseProgress('unauthenticated'),
  );
  const [timelineMonthsByLevel, setTimelineMonthsByLevel] = useState<TimelineMonthsMap>(() =>
    loadTimelineMonthsMap('unauthenticated'),
  );
  const [practiceSchedule, setPracticeSchedule] = useState<DailyPracticeSchedule>(() =>
    loadPracticeSchedule('unauthenticated'),
  );
  const [moduleProgress, setModuleProgress] = useState<ModuleReadinessStats>(() =>
    loadModuleProgress('unauthenticated', 'A1'),
  );
  const [funZoneProgress, setFunZoneProgress] = useState<FunZoneProgressState>(() =>
    loadFunZoneProgress('unauthenticated'),
  );
  const [alarmDialogOpen, setAlarmDialogOpen] = useState(false);
  const [isAiAssistantOpen, setIsAiAssistantOpen] = useState(false);

  const courseOwnerUid = firebaseUser?.uid ?? 'unauthenticated';

  useEffect(() => {
    registerPwaServiceWorker();
  }, []);

  useEffect(() => {
    setCourseProgress(loadCourseProgress(courseOwnerUid));
    setTimelineMonthsByLevel(loadTimelineMonthsMap(courseOwnerUid));
    setPracticeSchedule(loadPracticeSchedule(courseOwnerUid));
    setFunZoneProgress(loadFunZoneProgress(courseOwnerUid));
    loadVocabFromIndexedDb(courseOwnerUid).then((cached) => {
      if (cached.length > 0) {
        setLocalState((prev) => ({
          ...prev,
          vocabulary: mergeMissingSeedVocabulary(cached, SEED_VOCABULARY, courseOwnerUid),
        }));
      }
    });
    loadTranslationsFromIndexedDb(courseOwnerUid).then((cached) => {
      if (cached.length > 0) {
        setLocalState((prev) => ({ ...prev, translations: cached }));
      }
    });
  }, [courseOwnerUid]);

  useEffect(() => {
    mainScrollRef.current?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
    stopActiveSpeech();
  }, [section]);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, themePreference);
    } catch {
      // Ignore
    }
    const applyTheme = () => {
      const prefersDark =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldDark =
        themePreference === 'dark' || (themePreference === 'system' && prefersDark);
      document.documentElement.classList.toggle('dark', shouldDark);
    };
    applyTheme();
    if (themePreference !== 'system' || typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', applyTheme);
    return () => mq.removeEventListener('change', applyTheme);
  }, [themePreference]);

  useEffect(() => {
    let mounted = true;
    // Reset/ignore saved auth state on initial preview load so welcome screen is visible immediately
    signOut(auth).catch(() => {});
    getRedirectResult(auth).catch((err) => {
      if (!mounted) return;
      setAuthError(formatAuthError(err, 'Sign-in redirect could not complete.'));
    });

    const safetyTimer = window.setTimeout(() => {
      if (mounted) setAuthReady(true);
    }, 1500);
    const unsub = onAuthStateChanged(auth, (user) => {
      window.clearTimeout(safetyTimer);
      setFirebaseUser(user);
      setAuthReady(true);
      setCloudOffline(false);
      if (user) {
        setPhoneConfirmationResult(null);
        setPhoneOtpSentTo(null);
        const pendingMeta =
          pendingSignupMetaRef.current ?? loadPendingProfileOverrides(user.uid);
        if (pendingSignupMetaRef.current) {
          savePendingProfileOverrides(user.uid, pendingSignupMetaRef.current);
        }
        const resolvedName =
          pendingMeta?.name ||
          user.displayName ||
          user.email?.split('@')[0] ||
          user.phoneNumber ||
          'Learner';
        const loaded = loadLocalState(
          getLocalStorageKey(user.uid),
          user.uid,
          resolvedName,
          user.email || '',
        );
        if (pendingMeta?.name) loaded.profile.name = pendingMeta.name;
        if (pendingMeta?.level) loaded.profile.level = pendingMeta.level;
        if (pendingMeta?.targetExam) loaded.profile.targetExam = pendingMeta.targetExam;
        if (pendingMeta) {
          saveLocalState(getLocalStorageKey(user.uid), loaded);
        }
        setLocalState(loaded);
      }
    });
    return () => {
      mounted = false;
      window.clearTimeout(safetyTimer);
      unsub();
    };
  }, []);

  const isPasswordProvider = Boolean(
    firebaseUser?.providerData.some((p) => p.providerId === 'password'),
  );
  const hasVerifiedEmail = Boolean(firebaseUser?.emailVerified);
  const hasPhoneProvider = Boolean(
    firebaseUser?.phoneNumber ||
      firebaseUser?.providerData.some((p) => p.providerId === 'phone'),
  );
  const hasAppleProvider = Boolean(
    firebaseUser?.providerData.some((p) => p.providerId === 'apple.com'),
  );
  const emailNeedsVerification = Boolean(
    firebaseUser && isPasswordProvider && !hasVerifiedEmail && !hasPhoneProvider && !hasAppleProvider,
  );
  // Matches firestore.rules isVerifiedOwner(uid) exactly
  const canUseCloudFirestore = Boolean(
    firebaseUser && (hasVerifiedEmail || hasPhoneProvider || hasAppleProvider),
  );

  useEffect(() => {
    if (!canUseCloudFirestore || !firebaseUser) {
      setCloudProfile(null);
      setCloudOffline(false);
      return;
    }

    let cancelled = false;

    const handleCloudErr = (err: unknown) => {
      if (cancelled) return;
      if (isOfflineFirestoreError(err)) {
        setCloudOffline(true);
        return;
      }
      setFirestoreError(err instanceof Error ? err : new Error(String(err)));
    };

    (async () => {
      try {
        const pendingOverrides = loadPendingProfileOverrides(firebaseUser.uid);
        const ensured = await ensureUserProfile(firebaseUser, pendingOverrides);
        if (cancelled) return;
        clearPendingProfileOverrides(firebaseUser.uid);
        setCloudProfile(ensured);

        const [translations, vocabulary, attempts] = await Promise.all([
          fetchTranslations(firebaseUser.uid),
          fetchVocabulary(firebaseUser.uid),
          fetchExamAttempts(firebaseUser.uid),
        ]);
        if (cancelled) return;
        setCloudOffline(false);
        setCloudTranslations(translations);
        setCloudVocabulary(vocabulary);
        setCloudAttempts(attempts);
      } catch (err) {
        handleCloudErr(err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [canUseCloudFirestore, firebaseUser, authRefreshTick]);

  const useCloudSync = canUseCloudFirestore && !cloudOffline;

  const activeProfile =
    useCloudSync && firebaseUser && cloudProfile
      ? cloudProfile
      : firebaseUser
        ? {
            ...localState.profile,
            uid: firebaseUser.uid,
            name: localState.profile.name || firebaseUser.displayName || 'Learner',
            email: localState.profile.email || firebaseUser.email || '',
          }
        : localState.profile;
  const activeCefrLevel = parseCefrLevel(activeProfile.level);

  useEffect(() => {
    setModuleProgress(loadModuleProgress(courseOwnerUid, activeCefrLevel));
  }, [courseOwnerUid, activeCefrLevel]);

  useEffect(() => {
    if (!practiceSchedule.enabled || !authReady || !firebaseUser) return;
    const check = () => {
      if (shouldTriggerPracticeAlarm(practiceSchedule)) {
        const today = formatDateKey();
        const updated: DailyPracticeSchedule = {
          ...practiceSchedule,
          lastTriggeredDate: today,
        };
        setPracticeSchedule(updated);
        savePracticeSchedule(courseOwnerUid, updated);
        playPracticeAlarmChime();
        setAlarmDialogOpen(true);
        if (
          typeof window !== 'undefined' &&
          'Notification' in window &&
          Notification.permission === 'granted'
        ) {
          try {
            new Notification('DeutschMate · Daily 2-Hour German Practice', {
              body: `Time for your ${practiceSchedule.dailyMinutes}-minute German session!`,
            });
          } catch {
            // Ignore notification errors in restricted contexts
          }
        }
      }
    };
    const timerId = window.setInterval(check, 10000);
    return () => window.clearInterval(timerId);
  }, [practiceSchedule, courseOwnerUid, authReady, firebaseUser]);

  if (firestoreError) {
    throw firestoreError;
  }

  const activeLocalStorageKey = getLocalStorageKey(firebaseUser?.uid ?? 'unauthenticated');

  const updateLocal = (updater: (prev: LocalPersistedState) => LocalPersistedState) => {
    setLocalState((prev) => {
      const next = updater(prev);
      saveLocalState(activeLocalStorageKey, next);
      saveVocabToIndexedDb(courseOwnerUid, next.vocabulary);
      saveTranslationsToIndexedDb(courseOwnerUid, next.translations);
      return next;
    });
  };

  const clearRecaptchaVerifier = () => {
    if (recaptchaVerifierRef.current) {
      try {
        recaptchaVerifierRef.current.clear();
      } catch {
        // Ignore cleanup failure
      }
      recaptchaVerifierRef.current = null;
    }
    const container =
      typeof document !== 'undefined'
        ? document.getElementById('deutschmate-phone-recaptcha')
        : null;
    if (container) {
      container.innerHTML = '';
    }
  };

  const handleGoogleSignIn = async () => {
    if (isSigningIn) return;
    setIsSigningIn(true);
    setActiveAuthAction('google');
    setAuthError(null);
    setAuthNotice(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        formatAuthError(err, 'Google Sign-In was cancelled or blocked.', 'Google Sign-In'),
      );
    } finally {
      setIsSigningIn(false);
      setActiveAuthAction(null);
    }
  };

  const handleAppleSignIn = async () => {
    if (isSigningIn) return;
    setIsSigningIn(true);
    setActiveAuthAction('apple');
    setAuthError(null);
    setAuthNotice(null);
    try {
      await signInWithPopup(auth, appleProvider);
    } catch (err) {
      setAuthError(
        formatAuthError(
          err,
          'Apple (iOS) Sign-In was cancelled or could not complete.',
          'Apple (iOS) Sign-In',
        ),
      );
    } finally {
      setIsSigningIn(false);
      setActiveAuthAction(null);
    }
  };

  const handleSendPhoneOtp = async (
    phoneNumber: string,
    recaptchaContainerId: string,
  ): Promise<boolean> => {
    if (isSigningIn) return false;
    setIsSigningIn(true);
    setActiveAuthAction('phone');
    setAuthError(null);
    setAuthNotice(null);
    try {
      clearRecaptchaVerifier();
      if (typeof document === 'undefined' || !document.getElementById(recaptchaContainerId)) {
        throw new Error('Verification challenge container is not ready. Please try again.');
      }
      const verifier = new RecaptchaVerifier(auth, recaptchaContainerId, {
        size: 'invisible',
      });
      recaptchaVerifierRef.current = verifier;
      const confirmation = await signInWithPhoneNumber(auth, phoneNumber, verifier);
      setPhoneConfirmationResult(confirmation);
      setPhoneOtpSentTo(phoneNumber);
      setAuthNotice(`SMS verification code sent to ${phoneNumber}.`);
      return true;
    } catch (err) {
      clearRecaptchaVerifier();
      setAuthError(
        formatAuthError(
          err,
          'Could not send SMS verification code. Check your country code and number.',
          'Mobile Number (SMS) Sign-In',
        ),
      );
      return false;
    } finally {
      setIsSigningIn(false);
      setActiveAuthAction(null);
    }
  };

  const handleVerifyPhoneOtp = async (otpCode: string, displayName?: string) => {
    if (isSigningIn) return;
    if (!phoneConfirmationResult) {
      setAuthError('Please request a verification code first.');
      return;
    }
    setIsSigningIn(true);
    setActiveAuthAction('phone');
    setAuthError(null);
    setAuthNotice(null);
    const cleanName = displayName?.trim();
    if (cleanName) {
      pendingSignupMetaRef.current = { name: cleanName };
    }
    try {
      const cred = await phoneConfirmationResult.confirm(otpCode);
      if (cleanName && !cred.user.displayName) {
        try {
          await updateProfile(cred.user, { displayName: cleanName });
        } catch {
          // Non-fatal profile name update
        }
      }
      const resolvedName = cleanName || cred.user.displayName || cred.user.phoneNumber || 'Learner';
      if (cleanName) {
        savePendingProfileOverrides(cred.user.uid, { name: cleanName });
      }
      const initialLocal = loadLocalState(
        getLocalStorageKey(cred.user.uid),
        cred.user.uid,
        resolvedName,
        cred.user.email || '',
      );
      if (cleanName) {
        initialLocal.profile.name = cleanName;
      }
      saveLocalState(getLocalStorageKey(cred.user.uid), initialLocal);
      setLocalState(initialLocal);
      clearRecaptchaVerifier();
      setPhoneConfirmationResult(null);
      setPhoneOtpSentTo(null);
    } catch (err) {
      setAuthError(
        formatAuthError(
          err,
          'Invalid verification code. Please try again.',
          'Mobile Number (SMS) Sign-In',
        ),
      );
    } finally {
      pendingSignupMetaRef.current = null;
      setIsSigningIn(false);
      setActiveAuthAction(null);
    }
  };

  const handleCancelPhoneOtp = () => {
    clearRecaptchaVerifier();
    setPhoneConfirmationResult(null);
    setPhoneOtpSentTo(null);
    setAuthError(null);
    setAuthNotice(null);
  };

  const handleEmailSignIn = async (email: string, password: string) => {
    if (isSigningIn) return;
    setIsSigningIn(true);
    setActiveAuthAction('email');
    setAuthError(null);
    setAuthNotice(null);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      setAuthError(
        formatAuthError(
          err,
          'Unable to sign in with that email and password.',
          'Email & Password Sign-In',
        ),
      );
    } finally {
      setIsSigningIn(false);
      setActiveAuthAction(null);
    }
  };

  const handleEmailSignUp = async ({
    name,
    email,
    password,
    startingLevel,
  }: {
    name: string;
    email: string;
    password: string;
    startingLevel: string;
  }) => {
    if (isSigningIn) return;
    setIsSigningIn(true);
    setActiveAuthAction('email');
    setAuthError(null);
    setAuthNotice(null);

    const parsedLevel = parseCefrLevel(startingLevel);
    const startingExam = defaultExamForLevel(parsedLevel);
    const cleanName = name.trim() || 'Learner';
    pendingSignupMetaRef.current = {
      name: cleanName,
      level: startingLevel,
      targetExam: startingExam,
    };

    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      savePendingProfileOverrides(cred.user.uid, {
        name: cleanName,
        level: startingLevel,
        targetExam: startingExam,
      });

      try {
        await updateProfile(cred.user, { displayName: cleanName });
      } catch {
        // Non-fatal; name is preserved in local & pending profile overrides
      }

      const initialLocal = loadLocalState(
        getLocalStorageKey(cred.user.uid),
        cred.user.uid,
        cleanName,
        email,
      );
      initialLocal.profile.name = cleanName;
      initialLocal.profile.level = startingLevel;
      initialLocal.profile.targetExam = startingExam;
      saveLocalState(getLocalStorageKey(cred.user.uid), initialLocal);
      setLocalState(initialLocal);

      try {
        await sendEmailVerification(cred.user);
        setVerificationNotice(
          `Verification link sent to ${email}. Confirm your email to sync across devices.`,
        );
      } catch (verifyErr) {
        setVerificationNotice(
          formatAuthError(
            verifyErr,
            'Account created! Tap Resend to dispatch your verification email.',
            'Email Verification',
          ),
        );
      }
    } catch (err) {
      setAuthError(
        formatAuthError(err, 'Could not create account.', 'Email & Password Sign-In'),
      );
    } finally {
      pendingSignupMetaRef.current = null;
      setIsSigningIn(false);
      setActiveAuthAction(null);
    }
  };

  const handleForgotPassword = async (email: string) => {
    if (isSigningIn) return;
    setIsSigningIn(true);
    setActiveAuthAction('email');
    setAuthError(null);
    setAuthNotice(null);
    try {
      await sendPasswordResetEmail(auth, email);
      setAuthNotice(`Password reset link sent to ${email}. Check your inbox.`);
    } catch (err) {
      setAuthError(
        formatAuthError(err, 'Unable to send password reset email.', 'Email & Password Sign-In'),
      );
    } finally {
      setIsSigningIn(false);
      setActiveAuthAction(null);
    }
  };

  const handleResendVerification = async () => {
    if (!firebaseUser) return;
    try {
      await sendEmailVerification(firebaseUser);
      setVerificationNotice(`Verification link re-sent to ${firebaseUser.email}.`);
    } catch (err) {
      setVerificationNotice(
        formatAuthError(
          err,
          'Please wait a moment before requesting another verification email.',
          'Email Verification',
        ),
      );
    }
  };

  const handleRefreshVerification = async () => {
    if (!firebaseUser || isRefreshingVerification) return;
    setIsRefreshingVerification(true);
    try {
      await firebaseUser.reload();
      const refreshedUser = auth.currentUser;
      if (refreshedUser?.emailVerified) {
        await refreshedUser.getIdToken(true);
        setFirebaseUser(refreshedUser);
        setAuthRefreshTick((t) => t + 1);
        setVerificationNotice(null);
      } else {
        setVerificationNotice(
          'Email is not verified yet. Open the verification link in your inbox, then tap Refresh Status.',
        );
      }
    } catch (err) {
      setVerificationNotice(
        formatAuthError(
          err,
          'Could not check verification status right now. Please try again.',
          'Email Verification',
        ),
      );
    } finally {
      setIsRefreshingVerification(false);
    }
  };

  const handleTutorSignUp = async ({
    name,
    email,
    password,
    cefrLevel,
  }: {
    name: string;
    email: string;
    password: string;
    cefrLevel: string;
    credentialNote: string;
  }) => {
    if (isSigningIn) return;
    setIsSigningIn(true);
    setActiveAuthAction('email');
    setAuthError(null);
    setAuthNotice(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      pendingSignupMetaRef.current = {
        name,
        level: `${cefrLevel} · Tutor`,
        targetExam: 'Tutor Profile',
      };
      savePendingProfileOverrides(cred.user.uid, {
        name,
        level: `${cefrLevel} · Tutor`,
        targetExam: 'Tutor Profile',
      });
      try {
        await updateProfile(cred.user, { displayName: name });
      } catch {}
      const initialLocal = loadLocalState(
        getLocalStorageKey(cred.user.uid),
        cred.user.uid,
        name,
        email,
      );
      initialLocal.profile.name = name;
      initialLocal.profile.level = `${cefrLevel} · Tutor`;
      saveLocalState(getLocalStorageKey(cred.user.uid), initialLocal);
      setLocalState(initialLocal);
    } catch (err) {
      setAuthError(formatAuthError(err, 'Could not create tutor account.'));
    } finally {
      pendingSignupMetaRef.current = null;
      setIsSigningIn(false);
      setActiveAuthAction(null);
    }
  };

  const handleSignOut = async () => {
    clearRecaptchaVerifier();
    pendingSignupMetaRef.current = null;
    setPhoneConfirmationResult(null);
    setPhoneOtpSentTo(null);
    setAuthError(null);
    setAuthNotice(null);
    setVerificationNotice(null);
    setUnauthStep('welcome');
    await signOut(auth);
    setSection('home');
  };

  const isCurrentlyDark =
    themePreference === 'dark' ||
    (themePreference === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#131314] flex items-center justify-center text-sm font-semibold text-slate-600 dark:text-[#C4C7C5]">
        Loading DeutschMate...
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <ErrorBoundary>
        {unauthStep === 'welcome' && (
          <MasterLanguageWelcomeView
            onSelectStudent={() => setUnauthStep('student_onboarding')}
            onSelectTutor={() => setUnauthStep('tutor_auth')}
            onToggleTheme={() =>
              setThemePreference(isCurrentlyDark ? 'light' : 'dark')
            }
            isDarkMode={isCurrentlyDark}
          />
        )}
        {unauthStep === 'student_onboarding' && (
          <StudentOnboardingWalkthroughView
            onComplete={() => setUnauthStep('student_auth')}
          />
        )}
        {unauthStep === 'student_auth' && (
          <AuthEntryView
            onBackToWelcome={() => setUnauthStep('welcome')}
            onGoogleSignIn={() => void handleGoogleSignIn()}
            onAppleSignIn={() => void handleAppleSignIn()}
            onEmailSignIn={handleEmailSignIn}
            onEmailSignUp={handleEmailSignUp}
            onForgotPassword={handleForgotPassword}
            onSendPhoneOtp={handleSendPhoneOtp}
            onVerifyPhoneOtp={handleVerifyPhoneOtp}
            onCancelPhoneOtp={handleCancelPhoneOtp}
            onClearAuthFeedback={() => {
              setAuthError(null);
              setAuthNotice(null);
            }}
            phoneOtpSentTo={phoneOtpSentTo}
            isSigningIn={isSigningIn}
            activeAuthAction={activeAuthAction}
            authError={authError}
            authNotice={authNotice}
          />
        )}
        {unauthStep === 'tutor_auth' && (
          <TutorAuthView
            onTutorSignIn={handleEmailSignIn}
            onTutorSignUp={handleTutorSignUp}
            onBackToWelcome={() => setUnauthStep('welcome')}
            isSigningIn={isSigningIn}
            authError={authError}
            authNotice={authNotice}
          />
        )}
        <OfflineIndicator />
      </ErrorBoundary>
    );
  }

  const activeTranslations =
    useCloudSync && cloudProfile ? cloudTranslations : localState.translations;
  const activeVocabulary =
    useCloudSync && cloudProfile
      ? mergeMissingSeedVocabulary(
          cloudVocabulary,
          SEED_VOCABULARY,
          firebaseUser?.uid || 'cloud',
        )
      : localState.vocabulary;
  const activeAttempts =
    useCloudSync && cloudProfile ? cloudAttempts : localState.attempts;
  const nativeLang = findLanguageByCode(activeProfile.nativeLanguageCode);
  const unreadNotifCount = notifications.filter((n) => n.unread).length;

  const handleUpdateProfile = async (updates: MutableProfileUpdates) => {
    const now = Date.now();
    const sanitizedUpdates: MutableProfileUpdates = { ...updates };
    if (sanitizedUpdates.name !== undefined) {
      sanitizedUpdates.name = sanitizedUpdates.name.trim().slice(0, 100) || activeProfile.name || 'Learner';
    }
    if (sanitizedUpdates.level !== undefined) {
      sanitizedUpdates.level = sanitizedUpdates.level.trim().slice(0, 40) || 'A1.1 · Beginner';
    }
    if (sanitizedUpdates.targetExam !== undefined) {
      sanitizedUpdates.targetExam = sanitizedUpdates.targetExam.trim().slice(0, 80) || 'Goethe-Zertifikat A1';
    }
    if (sanitizedUpdates.nativeLanguageName !== undefined) {
      sanitizedUpdates.nativeLanguageName = sanitizedUpdates.nativeLanguageName.trim().slice(0, 64) || 'English';
    }
    if (sanitizedUpdates.dailyGoalMinutes !== undefined) {
      sanitizedUpdates.dailyGoalMinutes = Math.min(180, Math.max(5, Math.round(sanitizedUpdates.dailyGoalMinutes)));
    }
    if (sanitizedUpdates.currentStudyMinutes !== undefined) {
      sanitizedUpdates.currentStudyMinutes = Math.min(1000, Math.max(0, Math.round(sanitizedUpdates.currentStudyMinutes)));
    }
    if (sanitizedUpdates.speechPlaybackRate !== undefined) {
      sanitizedUpdates.speechPlaybackRate = Math.min(2.0, Math.max(0.5, Number(sanitizedUpdates.speechPlaybackRate)));
    }
    if (sanitizedUpdates.streakDays !== undefined) {
      sanitizedUpdates.streakDays = Math.min(10000, Math.max(0, Math.round(sanitizedUpdates.streakDays)));
    }
    if (sanitizedUpdates.bestStreakDays !== undefined) {
      sanitizedUpdates.bestStreakDays = Math.min(10000, Math.max(0, Math.round(sanitizedUpdates.bestStreakDays)));
    }
    if (sanitizedUpdates.wordsLearned !== undefined) {
      sanitizedUpdates.wordsLearned = Math.min(100000, Math.max(0, Math.round(sanitizedUpdates.wordsLearned)));
    }
    if (sanitizedUpdates.completedLessons !== undefined) {
      sanitizedUpdates.completedLessons = Math.min(10000, Math.max(0, Math.round(sanitizedUpdates.completedLessons)));
    }

    updateLocal((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        ...sanitizedUpdates,
        updatedAtMs: now,
      },
    }));
    setCloudProfile((prev) => (prev ? { ...prev, ...sanitizedUpdates, updatedAtMs: now } : prev));
    if (useCloudSync && firebaseUser) {
      try {
        await updateUserProfileFields(firebaseUser.uid, sanitizedUpdates);
      } catch (err) {
        if (isOfflineFirestoreError(err)) {
          setCloudOffline(true);
        } else {
          setFirestoreError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    }
  };

  const handleSelectLanguage = async (lang: LanguageOption) => {
    await handleUpdateProfile({
      nativeLanguageCode: lang.code,
      nativeLanguageName: lang.name,
    });
  };

  const handleSaveTranslation = async (
    entry: Omit<TranslationRecord, 'id' | 'uid' | 'createdAtMs'>,
  ) => {
    const now = Date.now();
    const id = sanitizeId(`tr_${now}_${Math.random().toString(36).slice(2, 7)}`);
    const record: TranslationRecord = {
      ...entry,
      id,
      uid: activeProfile.uid,
      createdAtMs: now,
    };
    updateLocal((prev) => ({
      ...prev,
      translations: [record, ...prev.translations.slice(0, 39)],
    }));
    setCloudTranslations((prev) => [record, ...prev.slice(0, 49)]);
    if (useCloudSync && firebaseUser) {
      try {
        await saveTranslationEntry(firebaseUser.uid, entry, id);
      } catch (err) {
        if (isOfflineFirestoreError(err)) {
          setCloudOffline(true);
        } else {
          setFirestoreError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    }
  };

  const handleToggleTranslationFav = async (id: string, nextFav: boolean) => {
    updateLocal((prev) => ({
      ...prev,
      translations: prev.translations.map((t) =>
        t.id === id ? { ...t, isFavorite: nextFav } : t,
      ),
    }));
    setCloudTranslations((prev) =>
      prev.map((t) => (t.id === id ? { ...t, isFavorite: nextFav } : t)),
    );
    if (useCloudSync && firebaseUser) {
      try {
        await toggleTranslationFavorite(firebaseUser.uid, id, nextFav);
      } catch (err) {
        if (isOfflineFirestoreError(err)) {
          setCloudOffline(true);
        } else {
          setFirestoreError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    }
  };

  const handleDeleteTranslation = async (id: string) => {
    updateLocal((prev) => ({
      ...prev,
      translations: prev.translations.filter((t) => t.id !== id),
    }));
    setCloudTranslations((prev) => prev.filter((t) => t.id !== id));
    if (useCloudSync && firebaseUser) {
      try {
        await deleteTranslationEntry(firebaseUser.uid, id);
      } catch (err) {
        if (isOfflineFirestoreError(err)) {
          setCloudOffline(true);
        } else {
          setFirestoreError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    }
  };

  const handleAddWord = async (
    word: Omit<VocabularyWord, 'id' | 'uid' | 'updatedAtMs'>,
  ) => {
    const now = Date.now();
    const id = sanitizeId(`word_${now}_${Math.random().toString(36).slice(2, 7)}`);
    const record: VocabularyWord = {
      ...word,
      id,
      uid: activeProfile.uid,
      updatedAtMs: now,
    };
    updateLocal((prev) => ({
      ...prev,
      vocabulary: [record, ...prev.vocabulary],
      profile: {
        ...prev.profile,
        wordsLearned: prev.profile.wordsLearned + 1,
      },
    }));
    setCloudVocabulary((prev) => [record, ...prev]);
    if (useCloudSync && firebaseUser) {
      try {
        await addVocabularyWord(firebaseUser.uid, word, id);
      } catch (err) {
        if (isOfflineFirestoreError(err)) {
          setCloudOffline(true);
        } else {
          setFirestoreError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    }
  };

  const handleAddWordsBatch = async (
    words: Array<Omit<VocabularyWord, 'id' | 'uid' | 'updatedAtMs'>>,
  ) => {
    if (words.length === 0) return;
    const now = Date.now();
    const slice = words.slice(0, 40);
    const localRecords: VocabularyWord[] = slice.map((w, idx) => ({
      ...w,
      id: sanitizeId(`bulk_${now}_${idx}_${Math.random().toString(36).slice(2, 6)}`),
      uid: activeProfile.uid,
      updatedAtMs: now,
    }));
    updateLocal((prev) => ({
      ...prev,
      vocabulary: [...localRecords, ...prev.vocabulary],
      profile: {
        ...prev.profile,
        wordsLearned: prev.profile.wordsLearned + localRecords.length,
      },
    }));
    setCloudVocabulary((prev) => [...localRecords, ...prev]);
    if (useCloudSync && firebaseUser) {
      try {
        await addVocabularyWordsBatch(firebaseUser.uid, localRecords);
      } catch (err) {
        if (isOfflineFirestoreError(err)) {
          setCloudOffline(true);
        } else {
          setFirestoreError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    }
  };

  const handleUpdateWordStatus = async (
    wordId: string,
    updates: Partial<
      Pick<
        VocabularyWord,
        | 'isFavorite'
        | 'isLearned'
        | 'needsPractice'
        | 'nativeLanguageCode'
        | 'nativeMeaning'
        | 'exampleNative'
      >
    >,
  ) => {
    const existingWord = activeVocabulary.find((w) => w.id === wordId);
    const now = Date.now();
    updateLocal((prev) => ({
      ...prev,
      vocabulary: prev.vocabulary.map((w) =>
        w.id === wordId ? { ...w, ...updates, updatedAtMs: now } : w,
      ),
    }));
    setCloudVocabulary((prev) => {
      const existsInCloud = prev.some((w) => w.id === wordId);
      if (existsInCloud) {
        return prev.map((w) => (w.id === wordId ? { ...w, ...updates, updatedAtMs: now } : w));
      }
      return existingWord ? [{ ...existingWord, ...updates, updatedAtMs: now }, ...prev] : prev;
    });
    if (useCloudSync && firebaseUser) {
      try {
        await updateVocabularyWordStatus(firebaseUser.uid, wordId, updates, existingWord);
      } catch (err) {
        if (isOfflineFirestoreError(err)) {
          setCloudOffline(true);
        } else {
          setFirestoreError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    }
  };

  const handleDeleteWord = async (wordId: string) => {
    updateLocal((prev) => ({
      ...prev,
      vocabulary: prev.vocabulary.filter((w) => w.id !== wordId),
    }));
    setCloudVocabulary((prev) => prev.filter((w) => w.id !== wordId));
    if (useCloudSync && firebaseUser) {
      try {
        await deleteVocabularyWord(firebaseUser.uid, wordId);
      } catch (err) {
        if (isOfflineFirestoreError(err)) {
          setCloudOffline(true);
        } else {
          setFirestoreError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    }
  };

  const handleSaveExamAttempt = async (
    attempt: Omit<ExamAttemptRecord, 'id' | 'uid' | 'completedAtMs'>,
  ) => {
    const now = Date.now();
    const id = sanitizeId(`exam_${now}_${Math.random().toString(36).slice(2, 7)}`);
    const record: ExamAttemptRecord = {
      ...attempt,
      id,
      uid: activeProfile.uid,
      completedAtMs: now,
    };
    updateLocal((prev) => ({
      ...prev,
      attempts: [record, ...prev.attempts],
      profile: {
        ...prev.profile,
        completedLessons: prev.profile.completedLessons + 1,
      },
    }));
    setCloudAttempts((prev) => [record, ...prev]);
    if (useCloudSync && firebaseUser) {
      try {
        await saveExamAttempt(firebaseUser.uid, attempt, id);
      } catch (err) {
        if (isOfflineFirestoreError(err)) {
          setCloudOffline(true);
        } else {
          setFirestoreError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    }
  };

  const handleIncrementStudyMinutes = async (minutes: number) => {
    await handleUpdateProfile({
      currentStudyMinutes: activeProfile.currentStudyMinutes + minutes,
    });
  };

  const updateCourseProgressState = (
    updater: (prev: CourseProgressState) => CourseProgressState,
  ) => {
    setCourseProgress((prev) => {
      const next = updater(prev);
      saveCourseProgress(courseOwnerUid, next);
      return next;
    });
  };

  const handleSelectCourseLevel = (level: CourseLevelId) => {
    const timelineForLevel = timelineMonthsByLevel[level] ?? 2;
    const totalDays = getEffectiveCourseDays(level, timelineForLevel);
    updateCourseProgressState((prev) => ({
      ...prev,
      activeLevel: level,
      activeDay: getHighestUnlockedCourseDay({
        level,
        totalDays,
        completedDayKeys: prev.completedDayKeys,
        completedDayTimestamps: prev.completedDayTimestamps,
        previewUnlockAllDays: prev.previewUnlockAllDays,
      }),
    }));
    void handleUpdateProfile({
      level: formatProfileLevel(level),
      targetExam: defaultExamForLevel(level),
    });
  };

  const handleSelectTimelineMonths = (level: CourseLevelId, months: CourseTimelineMonths) => {
    setTimelineMonthsByLevel((prev) => {
      const next = { ...prev, [level]: months };
      saveTimelineMonthsMap(courseOwnerUid, next);
      return next;
    });
  };

  const handleUpdatePracticeSchedule = (next: DailyPracticeSchedule) => {
    setPracticeSchedule(next);
    savePracticeSchedule(courseOwnerUid, next);
  };

  const handleTestAlarm = () => {
    playPracticeAlarmChime();
    setAlarmDialogOpen(true);
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      try {
        new Notification('DeutschMate · Practice Alarm Test', {
          body: `Daily ${practiceSchedule.dailyMinutes}-minute German practice reminder at ${practiceSchedule.fixedTimeHHMM}.`,
        });
      } catch {
        // Ignore
      }
    }
  };

  const handleUpdateSkillProgress = (
    skill: ExamSkillKey,
    pct: number,
    level: CourseLevelId = activeCefrLevel,
  ) => {
    const next = saveModuleSkillProgress(courseOwnerUid, skill, pct, level);
    if (level === activeCefrLevel) {
      setModuleProgress(next);
    }
  };

  const handleFunZoneCompleteGame = (params: {
    gameId: MiniGameId;
    correctCount: number;
    totalCount: number;
    elapsedSeconds: number;
  }) => {
    const res = recordMiniGameCompletion(funZoneProgress, params);
    setFunZoneProgress(res.nextState);
    saveFunZoneProgress(courseOwnerUid, res.nextState);
    const mins = Math.max(1, Math.round(params.elapsedSeconds / 60));
    if (firebaseUser) {
      void handleIncrementStudyMinutes(mins);
    }
    return {
      scorePct: res.scorePct,
      xpEarned: res.xpEarned,
      newlyUnlockedBadges: res.newlyUnlockedBadges,
    };
  };

  const handleFunZoneCompleteMusic = (trackId: string, elapsedSeconds: number) => {
    const res = recordMusicTrackCompletion(funZoneProgress, trackId, elapsedSeconds);
    setFunZoneProgress(res.nextState);
    saveFunZoneProgress(courseOwnerUid, res.nextState);
    if (firebaseUser) {
      void handleIncrementStudyMinutes(Math.max(1, Math.round(elapsedSeconds / 60)));
    }
    return { xpEarned: res.xpEarned };
  };

  const handleFunZoneCompleteVideo = (videoId: string, elapsedSeconds: number) => {
    const res = recordShortVideoCompletion(funZoneProgress, videoId, elapsedSeconds);
    setFunZoneProgress(res.nextState);
    saveFunZoneProgress(courseOwnerUid, res.nextState);
    if (firebaseUser) {
      void handleIncrementStudyMinutes(Math.max(1, Math.round(elapsedSeconds / 60)));
    }
    return { xpEarned: res.xpEarned };
  };

  const handleFunZoneCompleteActivity = (activityId: string, elapsedSeconds: number) => {
    const res = recordDailyActivityCompletion(funZoneProgress, activityId, elapsedSeconds);
    setFunZoneProgress(res.nextState);
    saveFunZoneProgress(courseOwnerUid, res.nextState);
    return { xpEarned: res.xpEarned };
  };

  const handleFunZoneClaimChallenge = (challengeId: string) => {
    const res = claimDailyChallengeReward(funZoneProgress, challengeId);
    if (res.claimed) {
      setFunZoneProgress(res.nextState);
      saveFunZoneProgress(courseOwnerUid, res.nextState);
    }
    return { xpEarned: res.xpEarned, claimed: res.claimed };
  };

  const handleSelectCourseDay = (day: number) => {
    updateCourseProgressState((prev) => {
      const access = getCourseDayAccessStatus({
        level: prev.activeLevel,
        day,
        completedDayKeys: prev.completedDayKeys,
        completedDayTimestamps: prev.completedDayTimestamps,
        previewUnlockAllDays: prev.previewUnlockAllDays,
      });
      if (!access.unlocked) {
        return prev;
      }
      return {
        ...prev,
        activeDay: day,
      };
    });
  };

  const handleTogglePreviewUnlockAllDays = () => {
    updateCourseProgressState((prev) => {
      const nextPreview = !prev.previewUnlockAllDays;
      const timelineForLevel = timelineMonthsByLevel[prev.activeLevel] ?? 2;
      const totalDays = getEffectiveCourseDays(prev.activeLevel, timelineForLevel);
      const currentAccess = getCourseDayAccessStatus({
        level: prev.activeLevel,
        day: prev.activeDay,
        completedDayKeys: prev.completedDayKeys,
        completedDayTimestamps: prev.completedDayTimestamps,
        previewUnlockAllDays: nextPreview,
      });
      const safeDay = currentAccess.unlocked
        ? prev.activeDay
        : getHighestUnlockedCourseDay({
            level: prev.activeLevel,
            totalDays,
            completedDayKeys: prev.completedDayKeys,
            completedDayTimestamps: prev.completedDayTimestamps,
            previewUnlockAllDays: nextPreview,
          });
      return {
        ...prev,
        previewUnlockAllDays: nextPreview,
        activeDay: safeDay,
      };
    });
  };

  const handleCompleteCourseDay = async (level: CourseLevelId, day: number) => {
    const timelineForLevel = timelineMonthsByLevel[level] ?? 2;
    const totalDays = getEffectiveCourseDays(level, timelineForLevel);
    const currentAccess = getCourseDayAccessStatus({
      level,
      day,
      completedDayKeys: courseProgress.completedDayKeys,
      completedDayTimestamps: courseProgress.completedDayTimestamps,
      previewUnlockAllDays: courseProgress.previewUnlockAllDays,
    });
    if (!currentAccess.unlocked) {
      return;
    }

    const wasAlreadyDone = courseProgress.completedDayKeys.includes(makeCourseDayKey(level, day));
    const completedAtMs = Date.now();

    updateCourseProgressState((prev) => {
      const completed = completeCourseDayWithTimestamp(
        prev.completedDayKeys,
        prev.completedDayTimestamps,
        level,
        day,
        completedAtMs,
      );
      const nextDayCandidate = Math.min(totalDays, day + 1);
      const nextDayAccess =
        nextDayCandidate > day
          ? getCourseDayAccessStatus({
              level,
              day: nextDayCandidate,
              completedDayKeys: completed.completedDayKeys,
              completedDayTimestamps: completed.completedDayTimestamps,
              previewUnlockAllDays: prev.previewUnlockAllDays,
              nowMs: completedAtMs,
            })
          : { unlocked: false };

      return {
        ...prev,
        activeLevel: level,
        activeDay: nextDayAccess.unlocked ? nextDayCandidate : day,
        completedDayKeys: completed.completedDayKeys,
        completedDayTimestamps: completed.completedDayTimestamps,
      };
    });

    if (!wasAlreadyDone) {
      await handleUpdateProfile({
        completedLessons: activeProfile.completedLessons + 1,
        currentStudyMinutes: activeProfile.currentStudyMinutes + 10,
      });
    }
  };

  const activeTimelineMonths: CourseTimelineMonths =
    timelineMonthsByLevel[courseProgress.activeLevel] ?? 2;
  const activeCurriculum = getCourseCurriculum(courseProgress.activeLevel, activeTimelineMonths);
  const activeCourseLesson =
    activeCurriculum[Math.min(Math.max(1, courseProgress.activeDay), activeCurriculum.length) - 1];
  const courseProgressPct = computeCourseProgressPct(
    courseProgress.completedDayKeys,
    courseProgress.activeLevel,
    activeTimelineMonths,
  );
  const isSubStudio = Boolean(SUB_STUDIO_TITLES[section]);

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#131314] text-[#1F1F1F] dark:text-[#E3E3E3] flex flex-col lg:flex-row">
        <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white dark:bg-[#1C1B1C] border-r border-slate-200 dark:border-[#39393A] z-30">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-[#39393A] flex items-center gap-3">
            <BrandLogo size="sm" />
            <div>
              <div className="text-base font-bold tracking-tight text-[#1F1F1F] dark:text-white">
                DeutschMate
              </div>
              <div className="text-[11px] font-medium text-[#5F6368] dark:text-[#9AA0A6]">
                der · die · das
              </div>
            </div>
          </div>

          <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'course') setCourseOpenMode('track');
                    setSection(item.id);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-full text-sm font-semibold transition-all ${
                    active
                      ? 'bg-[#2563EB] text-white shadow-sm'
                      : 'text-[#5F6368] dark:text-[#C4C7C5] hover:bg-slate-100 dark:hover:bg-[#282A2C]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="p-4 border-t border-slate-200 dark:border-[#39393A] flex items-center gap-3">
            <UserAvatarBadge
              avatarId={activeProfile.avatarId}
              userName={activeProfile.name}
              size="sm"
            />
            <div className="min-w-0 text-xs space-y-0.5">
              <div className="font-semibold text-[#1F1F1F] dark:text-white truncate">
                {activeProfile.name}
              </div>
              <div className="text-[#5F6368] dark:text-[#9AA0A6] truncate">
                {nativeLang.flag} Native: {nativeLang.name}
              </div>
            </div>
          </div>
        </aside>

        <div className="flex-1 lg:pl-64 flex flex-col min-h-screen lg:h-screen lg:overflow-hidden pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0">
          <header className="sticky top-0 lg:static z-20 h-14 sm:h-16 shrink-0 bg-white/95 dark:bg-[#1C1B1C]/95 backdrop-blur-xs border-b border-slate-200 dark:border-[#39393A] px-3 sm:px-8 flex items-center justify-between gap-2 sm:gap-4">
            <div className="flex items-center gap-2 min-w-0">
              <div className="shrink-0">
                <BrandLogo size="sm" className="w-7 h-7" />
              </div>
              <span className="text-sm font-bold tracking-tight truncate whitespace-nowrap text-[#1F1F1F] dark:text-white">
                DeutschMate
              </span>
            </div>

            <div className="hidden xl:flex items-center gap-3 text-xs font-medium text-[#5F6368] dark:text-[#C4C7C5] whitespace-nowrap">
              <span className="tabular-nums px-3 py-1 rounded-full bg-slate-100 dark:bg-[#282A2C]">
                {activeProfile.streakDays}d streak
              </span>
              <span className="tabular-nums px-3 py-1 rounded-full bg-slate-100 dark:bg-[#282A2C]">
                {activeProfile.currentStudyMinutes}/{activeProfile.dailyGoalMinutes} min
              </span>
              <span className="px-3 py-1 rounded-full bg-[#2563EB]/10 text-[#1D4ED8] dark:bg-[#2563EB]/20 dark:text-[#7DD3FC] font-semibold">
                {activeProfile.level}
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 relative">
              <div className="hidden sm:inline-flex">
                <PWAInstallButton variant="compact" />
              </div>

              <label className="inline-flex items-center">
                <span className="sr-only">Active CEFR Level</span>
                <select
                  aria-label="Active CEFR Level"
                  value={activeCefrLevel}
                  onChange={(e) => handleSelectCourseLevel(e.target.value as CourseLevelId)}
                  className="min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-full bg-slate-100 dark:bg-[#282A2C] hover:bg-slate-200 dark:hover:bg-[#39393A] text-xs font-bold text-[#1D4ED8] dark:text-[#7DD3FC] border border-transparent dark:border-[#39393A] focus:outline-none"
                >
                  {CEFR_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl} className="bg-white dark:bg-[#1E1F20]">
                      {lvl}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                onClick={() => setLanguageModalOpen(true)}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-2.5 sm:px-3.5 py-1.5 rounded-full bg-slate-100 dark:bg-[#282A2C] hover:bg-slate-200 dark:hover:bg-[#39393A] border border-transparent dark:border-[#39393A] text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3] whitespace-nowrap transition-colors"
              >
                <Globe className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#7DD3FC]" />
                <span>
                  {nativeLang.code === 'en'
                    ? 'DE · EN'
                    : `EN · DE · ${nativeLang.code.toUpperCase()}`}
                </span>
              </button>

              <button
                type="button"
                aria-label="Toggle theme"
                onClick={() =>
                  setThemePreference(isCurrentlyDark ? 'light' : 'dark')
                }
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-slate-100 dark:bg-[#282A2C] hover:bg-slate-200 dark:hover:bg-[#39393A] border border-transparent dark:border-[#39393A] text-[#5F6368] dark:text-[#E3E3E3] transition-colors"
              >
                {isCurrentlyDark ? (
                  <Sun className="w-4 h-4 text-[#FCD34D]" />
                ) : (
                  <Moon className="w-4 h-4 text-[#2563EB]" />
                )}
              </button>

              <button
                type="button"
                aria-label="Notifications"
                onClick={() => setNotifPopoverOpen((o) => !o)}
                className="relative min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-slate-100 dark:bg-[#282A2C] hover:bg-slate-200 dark:hover:bg-[#39393A] border border-transparent dark:border-[#39393A] text-[#5F6368] dark:text-[#E3E3E3] transition-colors"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifCount > 0 && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#2563EB]" />
                )}
              </button>

              {notifPopoverOpen && (
                <div className="absolute right-0 top-12 w-[calc(100vw-2rem)] sm:w-80 bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-2xl shadow-xl overflow-hidden z-40">
                  <div className="px-4 py-3 border-b border-slate-100 dark:border-[#39393A] flex items-center justify-between">
                    <span className="text-xs font-bold text-[#1F1F1F] dark:text-white">
                      Notifications ({unreadNotifCount} unread)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
                      }
                      className="text-[11px] font-semibold text-[#1D4ED8] dark:text-[#7DD3FC] hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-[#39393A] max-h-64 overflow-y-auto">
                    {notifications.map((n) => (
                      <div key={n.id} className="px-4 py-3 space-y-0.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-[#1D4ED8] dark:text-[#7DD3FC]">
                            {n.category}{n.unread ? ' · Unread' : ''}
                          </span>
                          <span className="text-[#5F6368] dark:text-[#9AA0A6]">{n.timeLabel}</span>
                        </div>
                        <div className="text-xs font-bold text-[#1F1F1F] dark:text-white">
                          {n.title}
                        </div>
                        <p className="text-[11px] text-[#5F6368] dark:text-[#C4C7C5]">
                          {n.message}
                        </p>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifPopoverOpen(false);
                      setSection('profile');
                    }}
                    className="w-full py-2.5 text-center text-xs font-semibold text-[#1D4ED8] dark:text-[#7DD3FC] bg-slate-50 dark:bg-[#1C1B1C] hover:bg-slate-100 dark:hover:bg-[#282A2C] border-t border-slate-100 dark:border-[#39393A]"
                  >
                    Open Settings &amp; Full Notification Center
                  </button>
                </div>
              )}
            </div>
          </header>

          {emailNeedsVerification && (
            <div className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800 px-4 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
              <div className="flex items-start sm:items-center gap-2 min-w-0">
                <MailCheck className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" />
                <div className="space-y-0.5">
                  <div>
                    Verify {firebaseUser?.email} to sync your profile to cloud Firestore.
                  </div>
                  {verificationNotice && (
                    <div className="text-[11px] font-medium text-amber-800 dark:text-amber-300">
                      {verificationNotice}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleResendVerification()}
                  className="font-semibold underline"
                >
                  Resend
                </button>
                <button
                  type="button"
                  disabled={isRefreshingVerification}
                  onClick={() => void handleRefreshVerification()}
                  className="px-3 py-1 rounded-full bg-[#2563EB] disabled:opacity-60 text-white font-semibold"
                >
                  {isRefreshingVerification ? 'Checking...' : 'Refresh Status'}
                </button>
              </div>
            </div>
          )}

          <div ref={mainScrollRef} className="flex-1 lg:overflow-y-auto">
            <main className="max-w-6xl w-full mx-auto px-4 sm:px-8 pt-5 sm:pt-6 pb-[calc(6.5rem+env(safe-area-inset-bottom))] lg:pb-12">
            {isSubStudio && (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-[#39393A]">
                <button
                  type="button"
                  onClick={() => setSection('home')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] hover:border-[#2563EB] text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3] transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#7DD3FC]" />
                  Back to Home
                </button>
                <button
                  type="button"
                  onClick={() => setSection('course')}
                  className="px-4 py-2 rounded-full bg-[#2563EB]/10 dark:bg-[#2563EB]/15 text-xs font-semibold text-[#1D4ED8] dark:text-[#7DD3FC] hover:bg-[#2563EB]/20 transition-colors"
                >
                  Open {courseProgress.activeLevel} Day {courseProgress.activeDay} Course →
                </button>
              </div>
            )}

            {section === 'home' && (
              activeProfile.level.includes('Tutor') ? (
                <TutorDashboardView
                  profile={activeProfile}
                  onSignOut={() => void handleSignOut()}
                />
              ) : (
                <HomeDashboardView
                  profile={activeProfile}
                  isAuthenticated={Boolean(firebaseUser)}
                  vocabularyCount={activeVocabulary.length}
                  learnedCount={activeVocabulary.filter((w) => w.isLearned).length}
                  activeCourseLevel={courseProgress.activeLevel}
                  activeCourseDay={courseProgress.activeDay}
                  activeCourseTotalDays={getEffectiveCourseDays(
                    courseProgress.activeLevel,
                    activeTimelineMonths,
                  )}
                  activeCourseTitle={activeCourseLesson.title}
                  courseProgressPct={courseProgressPct}
                  practiceSchedule={practiceSchedule}
                  onNavigate={(nextSection) => {
                    if (nextSection === 'course') setCourseOpenMode('track');
                    setSection(nextSection);
                  }}
                  onOpenLanguagePicker={() => setLanguageModalOpen(true)}
                  onChangeSpeechRate={(rate) => void handleUpdateProfile({ speechPlaybackRate: rate })}
                  onOpenAlphabetStudio={() => {
                    setCourseOpenMode('alphabet');
                    setSection('course');
                  }}
                  onLogStudyMinutes={(mins) => void handleIncrementStudyMinutes(mins)}
                />
              )
            )}

            {section === 'course' && (
              <LanguageCourseView
                profile={activeProfile}
                activeLevel={courseProgress.activeLevel}
                activeDay={courseProgress.activeDay}
                completedDayKeys={courseProgress.completedDayKeys}
                completedDayTimestamps={courseProgress.completedDayTimestamps}
                previewUnlockAllDays={courseProgress.previewUnlockAllDays}
                timelineMonths={activeTimelineMonths}
                practiceSchedule={practiceSchedule}
                initialMode={courseOpenMode}
                onSelectLevel={handleSelectCourseLevel}
                onSelectDay={handleSelectCourseDay}
                onTogglePreviewUnlockAllDays={handleTogglePreviewUnlockAllDays}
                onSelectTimelineMonths={handleSelectTimelineMonths}
                onUpdatePracticeSchedule={handleUpdatePracticeSchedule}
                onChangeSpeechRate={(rate) => void handleUpdateProfile({ speechPlaybackRate: rate })}
                onTestAlarm={handleTestAlarm}
                onCompleteDay={handleCompleteCourseDay}
                onNavigate={setSection}
              />
            )}

            {section === 'friends' && (
              <FriendsZoneView
                profile={activeProfile}
                canUseCloudFirestore={canUseCloudFirestore}
                onOpenAiStudyAssistant={() => setIsAiAssistantOpen(true)}
              />
            )}

            {section === 'klara' && (
              <KlaraConversationView
                profile={activeProfile}
                onIncrementStudyMinutes={handleIncrementStudyMinutes}
                onChangeSpeechRate={(rate) => void handleUpdateProfile({ speechPlaybackRate: rate })}
              />
            )}

            {section === 'tutor' && (
              <HannahTutorView
                profile={activeProfile}
                onIncrementStudyMinutes={handleIncrementStudyMinutes}
                onChangeSpeechRate={(rate) => void handleUpdateProfile({ speechPlaybackRate: rate })}
              />
            )}

            {section === 'translator' && (
              <SmartTranslatorView
                profile={activeProfile}
                history={activeTranslations}
                onOpenLanguagePicker={() => setLanguageModalOpen(true)}
                onSaveTranslation={handleSaveTranslation}
                onToggleFavorite={handleToggleTranslationFav}
                onDeleteTranslation={handleDeleteTranslation}
                onSaveToVocabulary={handleAddWord}
                onIncrementStudyMinutes={handleIncrementStudyMinutes}
                onChangeSpeechRate={(rate) => void handleUpdateProfile({ speechPlaybackRate: rate })}
              />
            )}

            {section === 'pronunciation' && (
              <PronunciationPracticeView
                profile={activeProfile}
                onOpenLanguagePicker={() => setLanguageModalOpen(true)}
                onIncrementStudyMinutes={handleIncrementStudyMinutes}
                onPronunciationScored={(scorePct) =>
                  handleUpdateSkillProgress('sprechen', scorePct, activeCefrLevel)
                }
                onChangeSpeechRate={(rate) => void handleUpdateProfile({ speechPlaybackRate: rate })}
              />
            )}

            {section === 'vocabulary' && (
              <VocabularyBookView
                profile={activeProfile}
                words={activeVocabulary}
                onAddWord={handleAddWord}
                onAddWordsBatch={handleAddWordsBatch}
                onChangeSpeechRate={(rate) => void handleUpdateProfile({ speechPlaybackRate: rate })}
                onUpdateStatus={handleUpdateWordStatus}
                onDeleteWord={handleDeleteWord}
              />
            )}

            {section === 'practice' && (
              <PracticeAndExamView
                profile={activeProfile}
                activeLevel={activeCefrLevel}
                moduleProgress={moduleProgress}
                attempts={activeAttempts}
                onSelectLevel={handleSelectCourseLevel}
                onUpdateSkillProgress={handleUpdateSkillProgress}
                onSaveAttempt={handleSaveExamAttempt}
                onIncrementStudyMinutes={handleIncrementStudyMinutes}
                onNavigate={setSection}
              />
            )}

            {section === 'funzone' && (
              <FunZoneView
                profile={activeProfile}
                activeLevel={activeCefrLevel}
                progress={funZoneProgress}
                onSelectLevel={handleSelectCourseLevel}
                onCompleteGame={handleFunZoneCompleteGame}
                onCompleteMusic={handleFunZoneCompleteMusic}
                onCompleteVideo={handleFunZoneCompleteVideo}
                onCompleteActivity={handleFunZoneCompleteActivity}
                onClaimChallenge={handleFunZoneClaimChallenge}
              />
            )}

            {section === 'profile' && (
              <ProfileSettingsNotificationsView
                profile={activeProfile}
                activeCefrLevel={activeCefrLevel}
                moduleProgress={moduleProgress}
                practiceSchedule={practiceSchedule}
                themePreference={themePreference}
                notifications={notifications}
                emailNeedsVerification={emailNeedsVerification}
                verificationNotice={verificationNotice}
                onResendVerification={handleResendVerification}
                onRefreshVerification={handleRefreshVerification}
                onSetThemePreference={setThemePreference}
                onOpenLanguagePicker={() => setLanguageModalOpen(true)}
                onSelectCefrLevel={handleSelectCourseLevel}
                onUpdatePracticeSchedule={handleUpdatePracticeSchedule}
                onTestAlarm={handleTestAlarm}
                onUpdateProfile={handleUpdateProfile}
                onMarkAllNotificationsRead={() =>
                  setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
                }
                onSignOut={() => void handleSignOut()}
              />
            )}
            </main>
          </div>
        </div>

        <nav
          aria-label="Mobile navigation"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#1C1B1C]/95 backdrop-blur-md border-t border-slate-200 dark:border-[#39393A] grid grid-cols-6 pb-[env(safe-area-inset-bottom)] h-[calc(4rem+env(safe-area-inset-bottom))] px-1"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'course') setCourseOpenMode('track');
                  setSection(item.id);
                }}
                className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold"
              >
                <span
                  className={`px-2.5 py-1 rounded-full transition-colors ${
                    active
                      ? 'bg-[#2563EB] text-white shadow-sm'
                      : 'text-slate-700 dark:text-[#E3E3E3]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <span
                  className={`truncate max-w-full px-0.5 ${
                    active
                      ? 'text-[#1D4ED8] dark:text-[#7DD3FC] font-bold'
                      : 'text-[#5F6368] dark:text-[#C4C7C5]'
                  }`}
                >
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </nav>

        <OfflineIndicator />

        {/* AI Study Assistant Floating Action Button */}
        {section !== 'friends' && !isAiAssistantOpen && !activeProfile.level.includes('Tutor') && (
          <button
            type="button"
            onClick={() => setIsAiAssistantOpen(true)}
            aria-label="Open AI Study Assistant Chatbot"
            className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-4 lg:bottom-6 lg:right-6 z-40 min-h-[44px] flex items-center gap-2 px-4 py-2.5 rounded-full brand-gradient text-white font-bold text-xs sm:text-sm shadow-xl hover:opacity-95 hover:scale-105 active:scale-95 transition-all duration-200 border border-white/20 group"
          >
            <Sparkles className="w-4 h-4 text-white group-hover:rotate-12 transition-transform duration-300" />
            <span className="tracking-tight">AI Study Tutor</span>
          </button>
        )}

        {/* AI Study Assistant Chatbot Modal */}
        <AiStudyAssistantChatbotModal
          isOpen={isAiAssistantOpen}
          onClose={() => setIsAiAssistantOpen(false)}
          profile={activeProfile}
        />

        <LanguagePickerModal
          open={languageModalOpen}
          selectedCode={activeProfile.nativeLanguageCode}
          onSelect={(lang) => void handleSelectLanguage(lang)}
          onClose={() => setLanguageModalOpen(false)}
        />

        {alarmDialogOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Daily Practice Alarm"
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div className="w-full sm:max-w-md bg-white dark:bg-[#1E1F20] border border-[#2563EB]/60 rounded-t-3xl sm:rounded-3xl p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-2xl space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl brand-gradient text-white flex items-center justify-center shrink-0">
                    <AlarmClock className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-[#7DD3FC]">
                      Daily Practice Alarm · {practiceSchedule.fixedTimeHHMM}
                    </div>
                    <h3 className="text-lg font-bold text-[#1F1F1F] dark:text-white">
                      Zeit für Deutsch! ({practiceSchedule.dailyMinutes} mins)
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Dismiss alarm"
                  onClick={() => setAlarmDialogOpen(false)}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-[#5F6368] dark:text-[#9AA0A6] hover:bg-slate-100 dark:hover:bg-[#282A2C]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs sm:text-sm text-[#5F6368] dark:text-[#C4C7C5] leading-relaxed">
                Your scheduled {practiceSchedule.dailyMinutes}-minute daily German session ({activeCefrLevel} track · {COURSE_TRACK_META[activeCefrLevel].examAlignment}) is ready.
              </p>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAlarmDialogOpen(false)}
                  className="min-h-[40px] px-4 py-2 rounded-full border border-slate-200 dark:border-[#39393A] text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]"
                >
                  Dismiss
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAlarmDialogOpen(false);
                    setSection('course');
                  }}
                  className="min-h-[40px] px-5 py-2 rounded-full brand-gradient text-white text-xs font-semibold"
                >
                  Open Course
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}
