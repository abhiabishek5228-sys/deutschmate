import 'dart:async';
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import '../data/languages_data.dart';
import '../data/seed_course.dart';
import '../data/seed_daily.dart';
import '../data/seed_tutors.dart';
import '../data/seed_vocab.dart';
import '../models/course_models.dart';
import '../models/daily_items.dart';
import '../models/exam_models.dart';
import '../models/friends_zone_models.dart';
import '../models/fun_zone_models.dart';
import '../models/klara_models.dart';
import '../models/language_option.dart';
import '../models/translation_entry.dart';
import '../models/user_profile.dart';
import '../models/vocab_word.dart';
import '../services/bulk_vocab_parser.dart';
import '../services/firebase_service.dart';
import '../services/gemini_api_service.dart';
import '../services/local_sqlite_cache_service.dart';
import '../services/openai_tutor_service.dart';
import '../services/tts_audio_service.dart';

enum AppSectionTab {
  home,
  course,
  friendsZone,
  translate,
  vocabs,
  practice,
  profile,
}

enum SubStudioRoute {
  none,
  klara,
  hannah,
  pronunciation,
  funZone,
  friendsZone,
  aiAssistant,
}

class DeutschMateAppState extends ChangeNotifier {
  static const String _backendBaseUrl = String.fromEnvironment(
    'DEUTSCHMATE_API_BASE',
    defaultValue: '',
  );

  final FirebaseService firebaseService;
  final GeminiApiService apiService;
  final TtsAudioService audioService;
  final LocalSqliteCacheService sqliteCacheService;
  final OpenAiTutorService openAiTutorService;

  bool isInitialized = false;
  bool isAuthenticated = false;
  bool isAuthLoading = false;
  String? authErrorMessage;
  String? phoneVerificationId;
  bool isCloudConnected = false;

  UserRole? selectedOnboardingRole;
  bool hasCompletedStudentOnboarding = false;

  bool isDarkMode = true;
  AppSectionTab activeTab = AppSectionTab.home;
  SubStudioRoute activeSubStudio = SubStudioRoute.none;

  UserProfile profile = UserProfile.zeroGuest();
  CourseLevelId activeLevel = CourseLevelId.a1;
  int timelineMonths = 2; // 2 or 3 for B1–C2

  // Course progression & sequential 24h day lock
  List<String> completedDayKeys = [];
  Map<String, int> completedDayTimestamps = {};
  bool previewUnlockAllDays = false;
  bool alarmEnabled = false;
  int alarmHour = 20;
  int alarmMinute = 0;
  int selectedCourseDay = 1;

  // Home daily cards
  int wordOffset = 0;
  int proverbOffset = 0;
  DailyProverb dailyProverb = getCuratedProverbForDate(formatDateKey(DateTime.now()));
  List<NotificationItem> notifications = List<NotificationItem>.from(initialNotifications);

  // Vocabulary
  List<VocabWord> vocabWords = List<VocabWord>.from(seedVocabulary);
  bool vocabLoadedFromCloud = false;

  // Translator
  List<TranslationEntry> translationHistory = [];
  TranslationEntry? activeTranslation;
  bool isTranslating = false;

  // Klara streaming chat
  String activeKlaraScenarioId = klaraScenarios.first.id;
  List<KlaraMessage> klaraMessages = [];
  bool isKlaraStreaming = false;

  // Hannah 4-Case Grammar Tutor
  Set<String> unlockedGrammarTopicIds = {'nominativ'};
  String activeGrammarTopicId = 'nominativ';
  List<Map<String, String>> hannahMessages = [];
  bool isHannahLoading = false;

  // Exam & Readiness (Strict 0% initial readiness!)
  String selectedExamBoard = 'goethe';
  ModuleReadinessStats moduleReadiness = const ModuleReadinessStats();
  List<ExamEvaluation> pastEvaluations = [];
  List<ExamAttemptRecord> examAttempts = [];

  // Fun Zone progress (XP, mini-games, music, short videos, challenges & badges)
  FunZoneProgressState funZoneProgress = FunZoneProgressState.zero();

  // Friends Zone (Anonymous Study Group Chat)
  FriendsChannelId activeFriendsChannel = FriendsChannelId.all;
  final List<FriendsChatMessage> _localFriendsMessages = [];
  final Set<String> _hiddenReportedMessageIds = {};
  bool isAfrinTyping = false;

  // AI Study Assistant Doubt-Clearing Chatbot
  TutorLanguageMode doubtLanguageMode = TutorLanguageMode.english;
  OpenAiModelChoice openAiModel = OpenAiModelChoice.gpt4oMini;
  String? doubtChatTopicContext;
  List<DoubtChatMessage> doubtChatMessages = [];
  bool isDoubtChatLoading = false;

  DeutschMateAppState({
    FirebaseService? firebaseService,
    GeminiApiService? apiService,
    TtsAudioService? audioService,
    LocalSqliteCacheService? sqliteCacheService,
    OpenAiTutorService? openAiTutorService,
  })  : firebaseService = firebaseService ?? FirebaseService(),
        apiService = apiService ?? GeminiApiService(),
        audioService = audioService ?? TtsAudioService(),
        sqliteCacheService = sqliteCacheService ?? LocalSqliteCacheService(),
        openAiTutorService = openAiTutorService ??
            OpenAiTutorService(geminiFallback: apiService) {
    _resetKlaraConversation(klaraScenarios.first);
  }

  LanguageOption get nativeLanguage => findLanguageByCode(profile.nativeLanguageCode);

  bool get needsEmailVerification =>
      isAuthenticated &&
      !profile.isGuest &&
      firebaseService.currentUser != null &&
      !firebaseService.isCurrentUserVerifiedForFirestore;

  bool get shouldShowStudentOnboarding =>
      isAuthenticated && !profile.isTutor && !hasCompletedStudentOnboarding;

  bool get hasGeminiApiKey => apiService.hasGeminiKey;
  String get customGeminiApiKey => apiService.activeApiKey;
  bool get hasOpenAiApiKey => openAiTutorService.hasOpenAiKey;
  String get customOpenAiApiKey => openAiTutorService.activeApiKey;

  String get friendsAnonymousHandle => generateAnonymousHandle(profile.uid);
  String get friendsAnonymousAvatar => pickAnonymousAvatar(profile.uid);

  Future<void> initialize() async {
    if (isInitialized) return;
    await _loadLocalPrefs();
    await _hydrateOfflineSqliteCache(profile.uid);
    await audioService.prewarm();
    await firebaseService.initialize();

    final currentUser = firebaseService.auth?.currentUser;
    if (currentUser != null) {
      await _hydrateAuthenticatedUser(
        uid: currentUser.uid,
        name: currentUser.displayName ?? 'Anjana',
        email: currentUser.email ?? currentUser.phoneNumber ?? '',
      );
    // Reset/ignore saved auth state on initial preview load so the welcome screen is visible immediately
    isAuthenticated = false;
    selectedOnboardingRole = null;
    hasCompletedStudentOnboarding = false;

    unawaited(_refreshDailyProverb());
    isInitialized = true;
    notifyListeners();
  }

  Future<void> _hydrateOfflineSqliteCache(String uid) async {
    final cachedVocab = await sqliteCacheService.loadVocabulary(uid);
    if (cachedVocab.isNotEmpty) {
      vocabWords = cachedVocab;
    }
    final cachedTr = await sqliteCacheService.loadTranslations(uid);
    if (cachedTr.isNotEmpty) {
      translationHistory = cachedTr;
      activeTranslation ??= cachedTr.first;
    }
  }

  Future<void> _refreshDailyProverb() async {
    final today = formatDateKey(DateTime.now());
    dailyProverb = await apiService.fetchDailyProverb(today);
    notifyListeners();
  }

  Future<void> _loadLocalPrefs() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      isDarkMode = prefs.getBool('dm_dark_mode') ?? true;
      previewUnlockAllDays = prefs.getBool('dm_preview_unlock_all') ?? false;
      alarmEnabled = prefs.getBool('dm_alarm_enabled') ?? false;
      alarmHour = prefs.getInt('dm_alarm_hour') ?? 20;
      alarmMinute = prefs.getInt('dm_alarm_minute') ?? 0;

      openAiModel = OpenAiModelChoice.fromWire(prefs.getString('dm_openai_model'));
      doubtLanguageMode =
          TutorLanguageMode.fromWire(prefs.getString('dm_doubt_lang_mode'));

      final savedLevel = prefs.getString('dm_active_level');
      if (savedLevel != null) {
        activeLevel = CourseLevelExt.parse(savedLevel);
      }
      final savedRate = prefs.getDouble('dm_speech_rate') ?? 1.0;
      profile = profile.copyWith(speechPlaybackRate: savedRate);
      await audioService.setSpeechRate(savedRate);

      completedDayKeys = prefs.getStringList('dm_completed_days') ?? [];
      final tsJson = prefs.getString('dm_completed_day_ts');
      if (tsJson != null && tsJson.isNotEmpty) {
        final decoded = jsonDecode(tsJson) as Map<String, dynamic>;
        completedDayTimestamps = decoded.map(
          (k, v) => MapEntry(k, (v as num).toInt()),
        );
      }

      final fzJson = prefs.getString('dm_funzone_progress');
      if (fzJson != null && fzJson.isNotEmpty) {
        final decoded = jsonDecode(fzJson) as Map<String, dynamic>;
        funZoneProgress = FunZoneProgressState.fromJson(decoded);
      } else {
        funZoneProgress = FunZoneProgressState.zero();
      }

      hasCompletedStudentOnboarding =
          prefs.getBool('dm_student_onboarding_seen') ?? false;
      final savedOnboardingRole = prefs.getString('dm_onboarding_role');
      if (savedOnboardingRole == 'tutor') {
        selectedOnboardingRole = UserRole.tutor;
      } else if (savedOnboardingRole == 'student') {
        selectedOnboardingRole = UserRole.student;
      }

      final savedUserRole = prefs.getString('dm_user_role') ?? 'student';
      final savedTutorCefr = prefs.getString('dm_tutor_cefr_level') ?? '';
      final savedTutorNote = prefs.getString('dm_tutor_credential_note') ?? '';
      final savedStudyMins = prefs.getInt('dm_study_minutes') ?? 0;

      final guestActive = prefs.getBool('dm_guest_active') ?? false;
      if (guestActive) {
        isAuthenticated = true;
        final savedName = prefs.getString('dm_guest_name') ?? 'Anjana';
        final savedLang = prefs.getString('dm_native_lang') ?? 'en';
        final langOpt = findLanguageByCode(savedLang);
        profile = profile.copyWith(
          name: savedName,
          nativeLanguageCode: langOpt.code,
          nativeLanguageName: langOpt.name,
          level: activeLevel.formattedProfileLevel,
          targetExam: activeLevel.defaultExam,
          role: savedUserRole,
          tutorCefrLevel: savedTutorCefr,
          tutorCredentialNote: savedTutorNote,
          currentStudyMinutes: savedStudyMins,
          isGuest: true,
        );
      } else {
        profile = profile.copyWith(
          role: savedUserRole,
          tutorCefrLevel: savedTutorCefr,
          tutorCredentialNote: savedTutorNote,
          currentStudyMinutes: savedStudyMins,
        );
      }
    } catch (_) {}
  }

  Future<void> _saveLocalPrefs() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setBool('dm_dark_mode', isDarkMode);
      await prefs.setBool('dm_preview_unlock_all', previewUnlockAllDays);
      await prefs.setBool('dm_alarm_enabled', alarmEnabled);
      await prefs.setInt('dm_alarm_hour', alarmHour);
      await prefs.setInt('dm_alarm_minute', alarmMinute);
      await prefs.setString('dm_active_level', activeLevel.code);
      await prefs.setDouble('dm_speech_rate', profile.speechPlaybackRate);
      await prefs.setStringList('dm_completed_days', completedDayKeys);
      await prefs.setString('dm_completed_day_ts', jsonEncode(completedDayTimestamps));
      await prefs.setBool('dm_guest_active', isAuthenticated && profile.isGuest);
      await prefs.setString('dm_guest_name', profile.name);
      await prefs.setString('dm_native_lang', profile.nativeLanguageCode);
      await prefs.setString('dm_funzone_progress', jsonEncode(funZoneProgress.toJson()));
      await prefs.setString('dm_openai_model', openAiModel.apiName);
      await prefs.setString('dm_doubt_lang_mode', doubtLanguageMode.wireId);
      await prefs.setBool('dm_student_onboarding_seen', hasCompletedStudentOnboarding);
      if (selectedOnboardingRole != null) {
        await prefs.setString('dm_onboarding_role', selectedOnboardingRole!.wireName);
      } else {
        await prefs.remove('dm_onboarding_role');
      }
      await prefs.setString('dm_user_role', profile.role);
      await prefs.setString('dm_tutor_cefr_level', profile.tutorCefrLevel);
      await prefs.setString('dm_tutor_credential_note', profile.tutorCredentialNote);
      await prefs.setInt('dm_study_minutes', profile.currentStudyMinutes);
    } catch (_) {}
  }

  void setOpenAiModel(OpenAiModelChoice model) {
    openAiModel = model;
    unawaited(_saveLocalPrefs());
    notifyListeners();
  }

  Future<void> clearAllLocalData() async {
    await sqliteCacheService.clearUserCache(profile.uid);
    completedDayKeys = [];
    completedDayTimestamps = {};
    translationHistory = [];
    activeTranslation = null;
    examAttempts = [];
    pastEvaluations = [];
    moduleReadiness = const ModuleReadinessStats();
    funZoneProgress = FunZoneProgressState.zero();
    vocabWords = List<VocabWord>.from(seedVocabulary);
    previewUnlockAllDays = false;
    profile = profile.copyWith(
      streakDays: 0,
      bestStreakDays: 0,
      wordsLearned: 0,
      completedLessons: 0,
      currentStudyMinutes: 0,
    );
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove('dm_completed_days');
      await prefs.remove('dm_completed_day_ts');
      await prefs.remove('dm_preview_unlock_all');
      await prefs.remove('dm_funzone_progress');
    } catch (_) {}
    await _saveLocalPrefs();
    notifyListeners();
  }

  Future<void> _hydrateAuthenticatedUser({
    required String uid,
    required String name,
    required String email,
    String? overrideRole,
    String? overrideTutorCefr,
    String? overrideCredentialNote,
  }) async {
    final safeName = name.trim().isNotEmpty ? name.trim() : 'Anjana';
    final safeEmail = email.trim().isNotEmpty
        ? email.trim()
        : 'learner@deutschmate.app';

    final existing = await firebaseService.loadUserProfile(uid);
    if (existing != null) {
      profile = existing;
      if (overrideRole == 'tutor' && overrideTutorCefr != null && overrideTutorCefr.isNotEmpty) {
        final tutorLvl = CourseLevelExt.parse(overrideTutorCefr);
        profile = profile.copyWith(
          role: 'tutor',
          tutorCefrLevel: overrideTutorCefr,
          tutorCredentialNote: overrideCredentialNote?.isNotEmpty == true
              ? overrideCredentialNote
              : existing.tutorCredentialNote,
          level: tutorLvl.formattedProfileLevel,
          targetExam: tutorLvl.defaultExam,
        );
        unawaited(firebaseService.saveUserProfile(profile));
      }
      activeLevel = CourseLevelExt.parse(profile.level);
      await audioService.setSpeechRate(profile.speechPlaybackRate);
    } else {
      final resolvedRole = overrideRole ??
          (selectedOnboardingRole == UserRole.tutor ? 'tutor' : profile.role);
      final resolvedTutorCefr = resolvedRole == 'tutor'
          ? (overrideTutorCefr?.isNotEmpty == true
              ? overrideTutorCefr!
              : (profile.tutorCefrLevel.isNotEmpty ? profile.tutorCefrLevel : 'B2'))
          : '';
      final resolvedCredential = resolvedRole == 'tutor'
          ? (overrideCredentialNote ?? profile.tutorCredentialNote)
          : '';
      if (resolvedRole == 'tutor') {
        activeLevel = CourseLevelExt.parse(resolvedTutorCefr);
      }
      profile = UserProfile.zeroGuest(
        uid: uid,
        name: safeName,
        email: safeEmail,
        level: activeLevel.formattedProfileLevel,
        role: resolvedRole,
        tutorCefrLevel: resolvedTutorCefr,
        tutorCredentialNote: resolvedCredential,
      ).copyWith(
        isGuest: false,
        targetExam: activeLevel.defaultExam,
      );
      await firebaseService.ensureUserProfileOnCloud(profile);
    }
    unawaited(_saveLocalPrefs());

    // Hydrate offline SQLite first so vocabulary & translations appear instantly offline
    await _hydrateOfflineSqliteCache(uid);

    if (firebaseService.isCurrentUserVerifiedForFirestore) {
      isCloudConnected = await firebaseService.testConnection(uid);

      final cloudVocab = await firebaseService.loadUserVocabulary(uid);
      if (cloudVocab.isNotEmpty) {
        vocabWords = cloudVocab;
        vocabLoadedFromCloud = true;
        unawaited(sqliteCacheService.saveVocabularyList(uid, cloudVocab));
      } else if (vocabWords.isEmpty) {
        vocabWords = seedVocabulary.map((w) => w.copyWith(uid: uid)).toList();
      }

      final cloudTranslations = await firebaseService.loadUserTranslations(uid);
      if (cloudTranslations.isNotEmpty) {
        translationHistory = cloudTranslations;
        activeTranslation ??= cloudTranslations.first;
        unawaited(
          sqliteCacheService.saveTranslationsList(uid, cloudTranslations),
        );
      }

      final cloudAttempts = await firebaseService.loadExamAttempts(uid);
      if (cloudAttempts.isNotEmpty) {
        examAttempts = cloudAttempts;
        _recomputeReadinessFromAttempts(cloudAttempts);
      }

      final cloudFunZone = await firebaseService.loadFunZoneProgress(uid);
      if (cloudFunZone != null) {
        funZoneProgress = cloudFunZone;
        unawaited(_saveLocalPrefs());
      }
    } else {
      isCloudConnected = false;
      if (vocabWords.isEmpty) {
        vocabWords = seedVocabulary.map((w) => w.copyWith(uid: uid)).toList();
      }
    }

    isAuthenticated = true;
    notifyListeners();
  }

  void _recomputeReadinessFromAttempts(List<ExamAttemptRecord> records) {
    int? h;
    int? l;
    int? s;
    int? sp;
    for (final r in records) {
      final lower = r.examTitle.toLowerCase();
      final pct = r.percentage;
      if (lower.contains('hören') || lower.contains('hoeren') || lower.contains('listening')) {
        h ??= pct;
      } else if (lower.contains('lesen') || lower.contains('reading')) {
        l ??= pct;
      } else if (lower.contains('schreiben') || lower.contains('writing')) {
        s ??= pct;
      } else if (lower.contains('sprechen') || lower.contains('speaking')) {
        sp ??= pct;
      }
    }
    moduleReadiness = moduleReadiness.copyWith(
      hoeren: h ?? moduleReadiness.hoeren,
      lesen: l ?? moduleReadiness.lesen,
      schreiben: s ?? moduleReadiness.schreiben,
      sprechen: sp ?? moduleReadiness.sprechen,
    );
  }

  Future<bool> refreshEmailVerificationStatus() async {
    final verified = await firebaseService.reloadAndCheckEmailVerified();
    final user = firebaseService.currentUser;
    if (verified && user != null) {
      await firebaseService.ensureUserProfileOnCloud(profile);
      await _hydrateAuthenticatedUser(
        uid: user.uid,
        name: user.displayName ?? profile.name,
        email: user.email ?? profile.email,
      );
      return true;
    }
    notifyListeners();
    return verified;
  }

  Future<String?> resendVerificationEmail() async {
    try {
      await firebaseService.sendEmailVerification();
      return null;
    } catch (e) {
      return e.toString().replaceFirst('Exception: ', '');
    }
  }

  Future<String?> sendPasswordResetEmail(String email) async {
    if (email.trim().isEmpty) {
      return 'Please enter your email address first.';
    }
    try {
      await firebaseService.sendPasswordReset(email.trim());
      return null;
    } catch (e) {
      return e.toString().replaceFirst('Exception: ', '');
    }
  }

  void selectOnboardingRole(UserRole? role) {
    selectedOnboardingRole = role;
    authErrorMessage = null;
    phoneVerificationId = null;
    unawaited(_saveLocalPrefs());
    notifyListeners();
  }

  void completeStudentOnboarding() {
    hasCompletedStudentOnboarding = true;
    unawaited(_saveLocalPrefs());
    notifyListeners();
  }

  void replayStudentOnboarding() {
    if (profile.isTutor) return;
    hasCompletedStudentOnboarding = false;
    activeSubStudio = SubStudioRoute.none;
    unawaited(_saveLocalPrefs());
    notifyListeners();
  }

  Future<void> continueAsGuest({String name = 'Anjana'}) async {
    authErrorMessage = null;
    isCloudConnected = false;
    selectedOnboardingRole = UserRole.student;
    profile = UserProfile.zeroGuest(
      name: name.trim().isEmpty ? 'Anjana' : name.trim(),
      level: activeLevel.formattedProfileLevel,
      role: 'student',
    );
    await _hydrateOfflineSqliteCache(profile.uid);
    isAuthenticated = true;
    await _saveLocalPrefs();
    notifyListeners();
  }

  Future<bool> signUpEmail({
    required String name,
    required String email,
    required String password,
  }) async {
    isAuthLoading = true;
    authErrorMessage = null;
    notifyListeners();
    try {
      final cred = await firebaseService.signUpWithEmail(
        email: email,
        password: password,
        displayName: name,
      );
      await _hydrateAuthenticatedUser(
        uid: cred.user!.uid,
        name: name.trim().isEmpty ? 'Anjana' : name.trim(),
        email: email.trim(),
      );
      return true;
    } catch (e) {
      authErrorMessage = e.toString().replaceFirst('Exception: ', '');
      return false;
    } finally {
      isAuthLoading = false;
      notifyListeners();
    }
  }

  Future<bool> signInEmail({
    required String email,
    required String password,
  }) async {
    isAuthLoading = true;
    authErrorMessage = null;
    notifyListeners();
    try {
      final cred = await firebaseService.signInWithEmail(
        email: email,
        password: password,
      );
      await _hydrateAuthenticatedUser(
        uid: cred.user!.uid,
        name: cred.user?.displayName ?? 'Anjana',
        email: cred.user?.email ?? email.trim(),
      );
      return true;
    } catch (e) {
      authErrorMessage = e.toString().replaceFirst('Exception: ', '');
      return false;
    } finally {
      isAuthLoading = false;
      notifyListeners();
    }
  }

  Future<bool> signInGoogle() async {
    isAuthLoading = true;
    authErrorMessage = null;
    notifyListeners();
    try {
      final cred = await firebaseService.signInWithGoogle();
      await _hydrateAuthenticatedUser(
        uid: cred.user!.uid,
        name: cred.user?.displayName ?? 'Anjana',
        email: cred.user?.email ?? '',
      );
      return true;
    } catch (e) {
      authErrorMessage = e.toString().replaceFirst('Exception: ', '');
      return false;
    } finally {
      isAuthLoading = false;
      notifyListeners();
    }
  }

  Future<bool> signInApple() async {
    isAuthLoading = true;
    authErrorMessage = null;
    notifyListeners();
    try {
      final cred = await firebaseService.signInWithApple();
      await _hydrateAuthenticatedUser(
        uid: cred.user!.uid,
        name: cred.user?.displayName ?? 'Anjana',
        email: cred.user?.email ?? '',
      );
      return true;
    } catch (e) {
      authErrorMessage = e.toString().replaceFirst('Exception: ', '');
      return false;
    } finally {
      isAuthLoading = false;
      notifyListeners();
    }
  }

  Future<bool> startPhoneOtp(String phoneNumber) async {
    isAuthLoading = true;
    authErrorMessage = null;
    notifyListeners();
    try {
      final res = await firebaseService.startPhoneSignIn(phoneNumber);
      if (res.instantCredential != null) {
        final u = res.instantCredential!.user!;
        await _hydrateAuthenticatedUser(
          uid: u.uid,
          name: u.displayName ?? 'Anjana',
          email: u.phoneNumber ?? '',
        );
        return true;
      }
      phoneVerificationId = res.verificationId;
      return true;
    } catch (e) {
      authErrorMessage = e.toString().replaceFirst('Exception: ', '');
      return false;
    } finally {
      isAuthLoading = false;
      notifyListeners();
    }
  }

  Future<bool> confirmPhoneOtp(String code) async {
    final verId = phoneVerificationId;
    if (verId == null || verId.isEmpty) {
      authErrorMessage = 'Request an SMS code first.';
      notifyListeners();
      return false;
    }
    isAuthLoading = true;
    authErrorMessage = null;
    notifyListeners();
    try {
      final cred = await firebaseService.verifyPhoneOtp(
        verificationId: verId,
        smsCode: code,
      );
      await _hydrateAuthenticatedUser(
        uid: cred.user!.uid,
        name: cred.user?.displayName ?? 'Anjana',
        email: cred.user?.phoneNumber ?? '',
      );
      phoneVerificationId = null;
      return true;
    } catch (e) {
      authErrorMessage = e.toString().replaceFirst('Exception: ', '');
      return false;
    } finally {
      isAuthLoading = false;
      notifyListeners();
    }
  }

  Future<bool> signUpTutorEmail({
    required String name,
    required String email,
    required String password,
    required CourseLevelId passedLevel,
    String credentialNote = '',
  }) async {
    final eligibility = UserProfile.validateTutorLevelEligibility(passedLevel);
    if (!eligibility.eligible) {
      authErrorMessage = eligibility.message;
      notifyListeners();
      return false;
    }

    isAuthLoading = true;
    authErrorMessage = null;
    selectedOnboardingRole = UserRole.tutor;
    notifyListeners();
    try {
      final cred = await firebaseService.signUpWithEmail(
        email: email,
        password: password,
        displayName: name,
      );
      await _hydrateAuthenticatedUser(
        uid: cred.user!.uid,
        name: name.trim().isEmpty ? 'Anjana' : name.trim(),
        email: email.trim(),
        overrideRole: 'tutor',
        overrideTutorCefr: passedLevel.code,
        overrideCredentialNote: credentialNote.trim(),
      );
      return true;
    } catch (e) {
      authErrorMessage = e.toString().replaceFirst('Exception: ', '');
      return false;
    } finally {
      isAuthLoading = false;
      notifyListeners();
    }
  }

  Future<bool> signInTutorEmail({
    required String email,
    required String password,
  }) async {
    selectedOnboardingRole = UserRole.tutor;
    return signInEmail(email: email, password: password);
  }

  Future<bool> signInTutorGoogle({
    required bool isSignUp,
    required CourseLevelId passedLevel,
    String credentialNote = '',
  }) async {
    if (isSignUp) {
      final eligibility = UserProfile.validateTutorLevelEligibility(passedLevel);
      if (!eligibility.eligible) {
        authErrorMessage = eligibility.message;
        notifyListeners();
        return false;
      }
    }
    isAuthLoading = true;
    authErrorMessage = null;
    selectedOnboardingRole = UserRole.tutor;
    notifyListeners();
    try {
      final cred = await firebaseService.signInWithGoogle();
      await _hydrateAuthenticatedUser(
        uid: cred.user!.uid,
        name: cred.user?.displayName ?? 'Anjana',
        email: cred.user?.email ?? '',
        overrideRole: isSignUp ? 'tutor' : null,
        overrideTutorCefr: isSignUp ? passedLevel.code : null,
        overrideCredentialNote: isSignUp ? credentialNote.trim() : null,
      );
      return true;
    } catch (e) {
      authErrorMessage = e.toString().replaceFirst('Exception: ', '');
      return false;
    } finally {
      isAuthLoading = false;
      notifyListeners();
    }
  }

  Future<bool> signInTutorApple({
    required bool isSignUp,
    required CourseLevelId passedLevel,
    String credentialNote = '',
  }) async {
    if (isSignUp) {
      final eligibility = UserProfile.validateTutorLevelEligibility(passedLevel);
      if (!eligibility.eligible) {
        authErrorMessage = eligibility.message;
        notifyListeners();
        return false;
      }
    }
    isAuthLoading = true;
    authErrorMessage = null;
    selectedOnboardingRole = UserRole.tutor;
    notifyListeners();
    try {
      final cred = await firebaseService.signInWithApple();
      await _hydrateAuthenticatedUser(
        uid: cred.user!.uid,
        name: cred.user?.displayName ?? 'Anjana',
        email: cred.user?.email ?? '',
        overrideRole: isSignUp ? 'tutor' : null,
        overrideTutorCefr: isSignUp ? passedLevel.code : null,
        overrideCredentialNote: isSignUp ? credentialNote.trim() : null,
      );
      return true;
    } catch (e) {
      authErrorMessage = e.toString().replaceFirst('Exception: ', '');
      return false;
    } finally {
      isAuthLoading = false;
      notifyListeners();
    }
  }

  Future<bool> confirmTutorPhoneOtp({
    required String code,
    required String name,
    required CourseLevelId passedLevel,
    String credentialNote = '',
  }) async {
    final eligibility = UserProfile.validateTutorLevelEligibility(passedLevel);
    if (!eligibility.eligible) {
      authErrorMessage = eligibility.message;
      notifyListeners();
      return false;
    }
    final verId = phoneVerificationId;
    if (verId == null || verId.isEmpty) {
      authErrorMessage = 'Request an SMS code first.';
      notifyListeners();
      return false;
    }
    isAuthLoading = true;
    authErrorMessage = null;
    selectedOnboardingRole = UserRole.tutor;
    notifyListeners();
    try {
      final cred = await firebaseService.verifyPhoneOtp(
        verificationId: verId,
        smsCode: code,
      );
      await _hydrateAuthenticatedUser(
        uid: cred.user!.uid,
        name: name.trim().isNotEmpty
            ? name.trim()
            : (cred.user?.displayName ?? 'Anjana'),
        email: cred.user?.phoneNumber ?? '',
        overrideRole: 'tutor',
        overrideTutorCefr: passedLevel.code,
        overrideCredentialNote: credentialNote.trim(),
      );
      phoneVerificationId = null;
      return true;
    } catch (e) {
      authErrorMessage = e.toString().replaceFirst('Exception: ', '');
      return false;
    } finally {
      isAuthLoading = false;
      notifyListeners();
    }
  }

  Future<void> signOut() async {
    await audioService.stopAll();
    await firebaseService.signOut();
    isAuthenticated = false;
    isCloudConnected = false;
    selectedOnboardingRole = null;
    profile = UserProfile.zeroGuest();
    activeSubStudio = SubStudioRoute.none;
    activeTab = AppSectionTab.home;
    translationHistory = [];
    examAttempts = [];
    pastEvaluations = [];
    moduleReadiness = const ModuleReadinessStats();
    funZoneProgress = FunZoneProgressState.zero();
    await _saveLocalPrefs();
    notifyListeners();
  }

  void logDailyStudyMinutes(int minutes) {
    final safeAdd = minutes.clamp(1, 180);
    final goalMins = profile.dailyGoalMinutes.clamp(5, 180);
    final wasComplete = profile.currentStudyMinutes >= goalMins;
    final nextMinutes = (profile.currentStudyMinutes + safeAdd).clamp(0, 1000);
    final nowComplete = nextMinutes >= goalMins;
    var nextStreak = profile.streakDays;
    var nextBest = profile.bestStreakDays;
    if (!wasComplete && nowComplete) {
      nextStreak = (profile.streakDays == 0 ? 1 : profile.streakDays + 1);
      if (nextStreak > nextBest) nextBest = nextStreak;
    }
    profile = profile.copyWith(
      currentStudyMinutes: nextMinutes,
      streakDays: nextStreak,
      bestStreakDays: nextBest,
      updatedAtMs: DateTime.now().millisecondsSinceEpoch,
    );
    unawaited(_saveLocalPrefs());
    unawaited(firebaseService.saveUserProfile(profile));
    notifyListeners();
  }

  void toggleTheme() {
    isDarkMode = !isDarkMode;
    unawaited(_saveLocalPrefs());
    notifyListeners();
  }

  void setTab(AppSectionTab tab) {
    activeTab = tab;
    activeSubStudio = SubStudioRoute.none;
    notifyListeners();
  }

  void openSubStudio(SubStudioRoute studio) {
    activeSubStudio = studio;
    notifyListeners();
  }

  void closeSubStudio() {
    activeSubStudio = SubStudioRoute.none;
    notifyListeners();
  }

  void openAiDoubtChat({String? topicContext}) {
    if (topicContext != null && topicContext.trim().isNotEmpty) {
      doubtChatTopicContext = topicContext.trim();
    }
    activeSubStudio = SubStudioRoute.aiAssistant;
    notifyListeners();
  }

  void setDoubtChatTopicContext(String? topicContext) {
    doubtChatTopicContext = topicContext?.trim().isEmpty == true
        ? null
        : topicContext?.trim();
    notifyListeners();
  }

  void setDoubtLanguageMode(TutorLanguageMode mode) {
    doubtLanguageMode = mode;
    unawaited(_saveLocalPrefs());
    notifyListeners();
  }

  void clearDoubtChat() {
    doubtChatMessages = [];
    notifyListeners();
  }

  Future<void> askDoubtChatbot(String question) async {
    final clean = question.trim();
    if (clean.isEmpty || isDoubtChatLoading) return;
    final now = DateTime.now().millisecondsSinceEpoch;
    final langLabel = doubtLanguageMode == TutorLanguageMode.native
        ? nativeLanguage.name
        : doubtLanguageMode.label;

    final userMsg = DoubtChatMessage(
      id: 'du_$now',
      role: 'user',
      text: clean,
      languageLabel: langLabel,
      timestampMs: now,
    );
    final historySnapshot = List<DoubtChatMessage>.from(doubtChatMessages);
    doubtChatMessages = [...doubtChatMessages, userMsg];
    isDoubtChatLoading = true;
    notifyListeners();

    try {
      final reply = await openAiTutorService.askDoubt(
        question: clean,
        cefrLevel: activeLevel.code,
        languageMode: doubtLanguageMode,
        profileNativeLanguageCode: profile.nativeLanguageCode,
        profileNativeLanguageName: profile.nativeLanguageName,
        model: openAiModel,
        topicContext: doubtChatTopicContext,
        history: historySnapshot,
      );
      doubtChatMessages = [
        ...doubtChatMessages,
        DoubtChatMessage(
          id: 'da_${DateTime.now().millisecondsSinceEpoch}',
          role: 'assistant',
          text: reply.explanation,
          germanExample: reply.germanExample,
          quickTip: reply.quickTip,
          engineLabel: reply.engineLabel,
          languageLabel: langLabel,
          timestampMs: DateTime.now().millisecondsSinceEpoch,
        ),
      ];
    } finally {
      isDoubtChatLoading = false;
      notifyListeners();
    }
  }

  void setActiveLevel(CourseLevelId level) {
    activeLevel = level;
    selectedCourseDay = 1;
    profile = profile.copyWith(
      level: level.formattedProfileLevel,
      targetExam: level.defaultExam,
      updatedAtMs: DateTime.now().millisecondsSinceEpoch,
    );
    unawaited(_saveLocalPrefs());
    unawaited(firebaseService.saveUserProfile(profile));
    notifyListeners();
  }

  void setTimelineMonths(int months) {
    timelineMonths = months == 3 ? 3 : 2;
    notifyListeners();
  }

  void setNativeLanguage(LanguageOption option) {
    profile = profile.copyWith(
      nativeLanguageCode: option.code,
      nativeLanguageName: option.name,
      useManglishTransliteration: option.code == 'ml',
      updatedAtMs: DateTime.now().millisecondsSinceEpoch,
    );
    unawaited(_saveLocalPrefs());
    unawaited(firebaseService.saveUserProfile(profile));
    notifyListeners();
  }

  Future<void> setSpeechRate(double rate) async {
    profile = profile.copyWith(
      speechPlaybackRate: rate,
      updatedAtMs: DateTime.now().millisecondsSinceEpoch,
    );
    await audioService.setSpeechRate(rate);
    await _saveLocalPrefs();
    await firebaseService.saveUserProfile(profile);
    notifyListeners();
  }

  void updateProfileDetails({
    String? name,
    String? avatarId,
    String? country,
    String? stateRegion,
    int? dailyGoalMinutes,
    bool? useManglishTransliteration,
  }) {
    profile = profile.copyWith(
      name: name ?? profile.name,
      avatarId: avatarId ?? profile.avatarId,
      country: country ?? profile.country,
      stateRegion: stateRegion ?? profile.stateRegion,
      dailyGoalMinutes: dailyGoalMinutes ?? profile.dailyGoalMinutes,
      useManglishTransliteration:
          useManglishTransliteration ?? profile.useManglishTransliteration,
      updatedAtMs: DateTime.now().millisecondsSinceEpoch,
    );
    unawaited(_saveLocalPrefs());
    unawaited(firebaseService.saveUserProfile(profile));
    notifyListeners();
  }

  void togglePreviewUnlockAllDays(bool enabled) {
    previewUnlockAllDays = enabled;
    unawaited(_saveLocalPrefs());
    notifyListeners();
  }

  void setCourseAlarm({bool? enabled, int? hour, int? minute}) {
    alarmEnabled = enabled ?? alarmEnabled;
    alarmHour = hour ?? alarmHour;
    alarmMinute = minute ?? alarmMinute;
    profile = profile.copyWith(
      dailyStudyReminder: alarmEnabled,
      updatedAtMs: DateTime.now().millisecondsSinceEpoch,
    );
    unawaited(_saveLocalPrefs());
    unawaited(firebaseService.saveUserProfile(profile));
    notifyListeners();
  }

  void selectCourseDay(int day) {
    selectedCourseDay = day;
    notifyListeners();
  }

  void completeCourseDay(CourseLevelId level, int day) {
    final key = makeCourseDayKey(level, day);
    final nowMs = DateTime.now().millisecondsSinceEpoch;
    if (!completedDayKeys.contains(key)) {
      completedDayKeys = [...completedDayKeys, key];
    }
    completedDayTimestamps = {
      ...completedDayTimestamps,
      key: nowMs,
    };
    profile = profile.copyWith(
      completedLessons: completedDayKeys.length,
      streakDays: profile.streakDays == 0 ? 1 : profile.streakDays,
      bestStreakDays:
          (profile.streakDays == 0 ? 1 : profile.streakDays) > profile.bestStreakDays
              ? (profile.streakDays == 0 ? 1 : profile.streakDays)
              : profile.bestStreakDays,
      currentStudyMinutes: profile.currentStudyMinutes + 25,
      updatedAtMs: nowMs,
    );
    unawaited(_saveLocalPrefs());
    unawaited(firebaseService.saveUserProfile(profile));
    notifyListeners();
  }

  void nextWordOfTheDay() {
    wordOffset++;
    notifyListeners();
  }

  void nextProverbOfTheDay() {
    proverbOffset++;
    dailyProverb = getCuratedProverbForDate(
      formatDateKey(DateTime.now()),
      offset: proverbOffset,
    );
    notifyListeners();
  }

  void markAllNotificationsRead() {
    notifications = notifications.map((n) => n.copyWith(unread: false)).toList();
    notifyListeners();
  }

  int get unreadNotificationCount => notifications.where((n) => n.unread).length;

  // --- Vocabulary Operations ---
  void addOrUpdateVocabWord(VocabWord word, {bool isCoreEdit = false}) {
    final idx = vocabWords.indexWhere((w) => w.id == word.id);
    final updated = word.copyWith(
      uid: profile.uid,
      updatedAtMs: DateTime.now().millisecondsSinceEpoch,
    );
    if (idx >= 0) {
      vocabWords[idx] = updated;
    } else {
      vocabWords = [updated, ...vocabWords];
    }
    unawaited(sqliteCacheService.upsertVocabWord(profile.uid, updated));
    unawaited(
      firebaseService.upsertVocabWord(
        profile.uid,
        updated,
        isCoreEdit: isCoreEdit || idx >= 0,
      ),
    );
    notifyListeners();
  }

  void savePhraseToVocab({
    required String german,
    required String english,
    String ipa = '',
    String category = 'Klara Studio',
  }) {
    final clean = german.trim();
    if (clean.isEmpty) return;
    final lower = clean.toLowerCase();
    var article = 'Phrase';
    if (lower.startsWith('der ')) article = 'der';
    if (lower.startsWith('die ')) article = 'die';
    if (lower.startsWith('das ')) article = 'das';

    addOrUpdateVocabWord(
      VocabWord(
        id: 'phrase_${DateTime.now().millisecondsSinceEpoch}',
        uid: profile.uid,
        german: clean,
        article: article,
        ipa: ipa.isNotEmpty ? ipa : GeminiApiService.estimateGermanIpa(clean),
        english: english.trim().isEmpty ? 'Saved German phrase' : english.trim(),
        nativeLanguageCode: profile.nativeLanguageCode,
        nativeMeaning:
            english.trim().isEmpty ? 'Saved German phrase' : english.trim(),
        category: category,
        level: activeLevel.code,
        needsPractice: true,
      ),
    );
  }

  void toggleVocabFavorite(String id) {
    final idx = vocabWords.indexWhere((w) => w.id == id);
    if (idx < 0) return;
    final next = vocabWords[idx].copyWith(
      isFavorite: !vocabWords[idx].isFavorite,
      updatedAtMs: DateTime.now().millisecondsSinceEpoch,
    );
    vocabWords[idx] = next;
    unawaited(sqliteCacheService.upsertVocabWord(profile.uid, next));
    unawaited(firebaseService.upsertVocabWord(profile.uid, next));
    notifyListeners();
  }

  void toggleVocabNeedsPractice(String id) {
    final idx = vocabWords.indexWhere((w) => w.id == id);
    if (idx < 0) return;
    final next = vocabWords[idx].copyWith(
      needsPractice: !vocabWords[idx].needsPractice,
      updatedAtMs: DateTime.now().millisecondsSinceEpoch,
    );
    vocabWords[idx] = next;
    unawaited(sqliteCacheService.upsertVocabWord(profile.uid, next));
    unawaited(firebaseService.upsertVocabWord(profile.uid, next));
    notifyListeners();
  }

  void markVocabLearned(String id, bool learned) {
    final idx = vocabWords.indexWhere((w) => w.id == id);
    if (idx < 0) return;
    final next = vocabWords[idx].copyWith(
      isLearned: learned,
      needsPractice: learned ? false : vocabWords[idx].needsPractice,
      updatedAtMs: DateTime.now().millisecondsSinceEpoch,
    );
    vocabWords[idx] = next;
    profile = profile.copyWith(
      wordsLearned: vocabWords.where((w) => w.isLearned).length,
    );
    unawaited(sqliteCacheService.upsertVocabWord(profile.uid, next));
    unawaited(firebaseService.upsertVocabWord(profile.uid, next));
    unawaited(firebaseService.saveUserProfile(profile));
    notifyListeners();
  }

  void deleteVocabWord(String id) {
    vocabWords = vocabWords.where((w) => w.id != id).toList();
    unawaited(sqliteCacheService.deleteVocabWord(profile.uid, id));
    unawaited(firebaseService.deleteVocabWord(profile.uid, id));
    notifyListeners();
  }

  Future<Map<String, dynamic>?> autofillSingleVocab(
    String rawWord,
    String level,
  ) async {
    final list = await apiService.autofillVocabItems(
      items: [
        {'word': rawWord, 'level': level},
      ],
      nativeLanguageCode: profile.nativeLanguageCode,
      nativeLanguageName: profile.nativeLanguageName,
    );
    return list.isEmpty ? null : list.first;
  }

  List<BulkVocabDraft> parseBulkVocab(String raw) {
    return BulkVocabParser.parsePastedList(
      raw,
      defaultLevel: activeLevel.code,
    );
  }

  Future<List<BulkVocabDraft>> enrichBulkDraftsWithAi(
    List<BulkVocabDraft> drafts,
  ) async {
    final toEnrich = drafts.take(12).toList();
    if (toEnrich.isEmpty) return drafts;
    final items = toEnrich
        .map((d) => {
              'word': d.german,
              'englishHint': d.english,
              'level': d.level,
            })
        .toList();
    final enriched = await apiService.autofillVocabItems(
      items: items,
      nativeLanguageCode: profile.nativeLanguageCode,
      nativeLanguageName: profile.nativeLanguageName,
    );
    final byInput = <String, Map<String, dynamic>>{};
    for (final row in enriched) {
      final key = (row['inputWord'] as String? ?? '').toLowerCase().trim();
      if (key.isNotEmpty) byInput[key] = row;
    }

    return drafts.map((d) {
      final row = byInput[d.german.toLowerCase().trim()];
      if (row == null) return d;
      return d.copyWith(
        german: (row['german'] as String?)?.isNotEmpty == true
            ? row['german'] as String
            : d.german,
        article: (row['article'] as String?) ?? d.article,
        ipa: (row['ipa'] as String?) ?? d.ipa,
        english: (row['english'] as String?)?.isNotEmpty == true
            ? row['english'] as String
            : d.english,
        nativeMeaning: (row['nativeMeaning'] as String?) ?? d.nativeMeaning,
        exampleGerman: (row['exampleGerman'] as String?) ?? d.exampleGerman,
        exampleEnglish: (row['exampleEnglish'] as String?) ?? d.exampleEnglish,
        exampleNative: (row['exampleNative'] as String?) ?? d.exampleNative,
        category: (row['category'] as String?) ?? d.category,
        level: (row['level'] as String?) ?? d.level,
        isVerb: (row['isVerb'] as bool?) ?? d.isVerb,
        needsLookup: false,
      );
    }).toList();
  }

  void importBulkDrafts(List<BulkVocabDraft> drafts) {
    final now = DateTime.now().millisecondsSinceEpoch;
    final added = <VocabWord>[];
    for (int i = 0; i < drafts.length; i++) {
      final d = drafts[i];
      if (d.german.trim().isEmpty) continue;
      final word = VocabWord(
        id: 'import_${now}_$i',
        uid: profile.uid,
        german: d.german.trim(),
        article: d.article.trim(),
        ipa: d.ipa.trim(),
        english: d.english.trim().isEmpty ? 'Imported word' : d.english.trim(),
        nativeLanguageCode: profile.nativeLanguageCode,
        nativeMeaning: d.nativeMeaning.trim().isEmpty
            ? d.english.trim()
            : d.nativeMeaning.trim(),
        exampleGerman: d.exampleGerman.trim(),
        exampleEnglish: d.exampleEnglish.trim(),
        exampleNative: d.exampleNative.trim(),
        category: d.category.trim().isEmpty ? 'Imported' : d.category.trim(),
        level: d.level,
        isVerb: d.isVerb || d.article == 'Verb',
        needsPractice: true,
        updatedAtMs: now,
      );
      added.add(word);
      unawaited(sqliteCacheService.upsertVocabWord(profile.uid, word));
      unawaited(firebaseService.upsertVocabWord(profile.uid, word));
    }
    vocabWords = [...added, ...vocabWords];
    notifyListeners();
  }

  // --- Translator Operations ---
  Future<void> runTranslation(
    String text, {
    String direction = 'auto',
  }) async {
    final trimmed = text.trim();
    if (trimmed.isEmpty) return;
    isTranslating = true;
    notifyListeners();
    try {
      final entry = await apiService.translateText(
        inputText: trimmed,
        targetLanguageCode: profile.nativeLanguageCode,
        targetLanguageName: profile.nativeLanguageName,
        includeTransliteration: profile.useManglishTransliteration ||
            profile.nativeLanguageCode == 'ml',
        direction: direction,
      );
      activeTranslation = entry;
      translationHistory = [entry, ...translationHistory.take(19)];
      unawaited(sqliteCacheService.upsertTranslation(profile.uid, entry));
      unawaited(firebaseService.saveTranslationEntry(profile.uid, entry));
    } finally {
      isTranslating = false;
      notifyListeners();
    }
  }

  void selectHistoryTranslation(TranslationEntry entry) {
    activeTranslation = entry;
    notifyListeners();
  }

  void toggleTranslationFavorite(String translationId) {
    final idx = translationHistory.indexWhere((t) => t.id == translationId);
    if (idx < 0) return;
    final nextFav = !translationHistory[idx].isFavorite;
    final updated = translationHistory[idx].copyWith(isFavorite: nextFav);
    translationHistory[idx] = updated;
    if (activeTranslation?.id == translationId) {
      activeTranslation = updated;
    }
    unawaited(
      sqliteCacheService.updateTranslationFavorite(
        profile.uid,
        translationId,
        nextFav,
      ),
    );
    unawaited(
      firebaseService.toggleTranslationFavorite(profile.uid, translationId, nextFav),
    );
    notifyListeners();
  }

  void deleteTranslationFromHistory(String translationId) {
    translationHistory =
        translationHistory.where((t) => t.id != translationId).toList();
    if (activeTranslation?.id == translationId) {
      activeTranslation =
          translationHistory.isNotEmpty ? translationHistory.first : null;
    }
    unawaited(sqliteCacheService.deleteTranslation(profile.uid, translationId));
    unawaited(firebaseService.deleteTranslationEntry(profile.uid, translationId));
    notifyListeners();
  }

  void saveTranslationToVocab(TranslationEntry entry) {
    final germanText = entry.germanTranslation.trim();
    final lower = germanText.toLowerCase();
    var article = 'Phrase';
    if (lower.startsWith('der ')) article = 'der';
    if (lower.startsWith('die ')) article = 'die';
    if (lower.startsWith('das ')) article = 'das';

    addOrUpdateVocabWord(
      VocabWord(
        id: 'trv_${DateTime.now().millisecondsSinceEpoch}',
        uid: profile.uid,
        german: germanText,
        article: article,
        ipa: entry.phonetic,
        english: entry.english,
        nativeLanguageCode: entry.nativeLanguageCode,
        nativeMeaning: entry.nativeTranslation,
        exampleGerman: entry.exampleGerman,
        exampleEnglish: entry.exampleEnglish,
        exampleNative: entry.exampleNative,
        category: 'Translator',
        level: activeLevel.code,
        needsPractice: true,
      ),
    );
  }

  // --- Klara Streaming Conversation ---
  void selectKlaraScenario(String scenarioId) {
    final scenario = klaraScenarios.firstWhere(
      (s) => s.id == scenarioId,
      orElse: () => klaraScenarios.first,
    );
    activeKlaraScenarioId = scenario.id;
    _resetKlaraConversation(scenario);
    notifyListeners();
  }

  void clearKlaraConversation() {
    unawaited(audioService.stopAll());
    final scenario = klaraScenarios.firstWhere(
      (s) => s.id == activeKlaraScenarioId,
      orElse: () => klaraScenarios.first,
    );
    _resetKlaraConversation(scenario);
    notifyListeners();
  }

  void _resetKlaraConversation(KlaraScenario scenario) {
    klaraMessages = [
      KlaraMessage(
        id: 'klara_init_${scenario.id}',
        role: 'assistant',
        german: scenario.starterGerman,
        ipa: scenario.starterIpa,
        english: scenario.starterEnglish,
        suggestedReplies: scenario.suggestedReplies,
      ),
    ];
  }

  Future<void> sendKlaraTurn(
    String userText, {
    bool autoSpeak = true,
  }) async {
    final clean = userText.trim();
    if (clean.isEmpty || isKlaraStreaming) return;

    final userMsg = KlaraMessage(
      id: 'u_${DateTime.now().millisecondsSinceEpoch}',
      role: 'user',
      german: clean,
    );
    final assistantId = 'k_${DateTime.now().millisecondsSinceEpoch}';
    final placeholder = KlaraMessage(
      id: assistantId,
      role: 'assistant',
      german: '',
      isStreaming: true,
    );

    final historyPayload = klaraMessages
        .map((m) => {'role': m.role, 'text': m.german})
        .toList();

    klaraMessages = [...klaraMessages, userMsg, placeholder];
    isKlaraStreaming = true;
    notifyListeners();

    final int? pipelineId = autoSpeak
        ? audioService.startSentencePipeline(utteranceId: assistantId)
        : null;

    final scenario = klaraScenarios.firstWhere(
      (s) => s.id == activeKlaraScenarioId,
      orElse: () => klaraScenarios.first,
    );

    try {
      final result = await apiService.streamKlaraTurn(
        history: historyPayload,
        userMessage: clean,
        level: activeLevel.code,
        scenario: scenario.title,
        nativeLanguageCode: profile.nativeLanguageCode,
        nativeLanguageName: profile.nativeLanguageName,
        onDeDelta: (partialDe) {
          _updateKlaraMessage(
            assistantId,
            (m) => m.copyWith(german: partialDe, isStreaming: true),
          );
        },
        onDeSentence: (sentence, _) {
          if (pipelineId != null) {
            audioService.enqueuePipelineSentence(
              pipelineId,
              sentence,
              utteranceId: assistantId,
            );
          }
        },
      );

      _updateKlaraMessage(
        assistantId,
        (m) => m.copyWith(
          german: result.klaraGerman.isNotEmpty ? result.klaraGerman : m.german,
          ipa: result.klaraIpa,
          english: result.klaraEnglish,
          nativeText: result.klaraNative,
          coachingTitle: result.coachingTitle,
          coachingTip: result.coachingTip,
          coachingNativeTip: result.coachingNativeTip,
          suggestedReplies: result.suggestedReplies,
          isStreaming: false,
        ),
      );
    } finally {
      isKlaraStreaming = false;
      notifyListeners();
    }
  }

  void _updateKlaraMessage(
    String id,
    KlaraMessage Function(KlaraMessage) transform,
  ) {
    final idx = klaraMessages.indexWhere((m) => m.id == id);
    if (idx < 0) return;
    klaraMessages[idx] = transform(klaraMessages[idx]);
    notifyListeners();
  }

  // --- Hannah Grammar Tutor ---
  void selectGrammarTopic(String topicId) {
    if (!unlockedGrammarTopicIds.contains(topicId) && !previewUnlockAllDays) {
      return;
    }
    activeGrammarTopicId = topicId;
    notifyListeners();
  }

  void unlockNextGrammarTopic(String currentTopicId) {
    final idx = hannahGrammarTopics.indexWhere((t) => t.id == currentTopicId);
    if (idx >= 0 && idx + 1 < hannahGrammarTopics.length) {
      unlockedGrammarTopicIds = {
        ...unlockedGrammarTopicIds,
        hannahGrammarTopics[idx + 1].id,
      };
    }
    notifyListeners();
  }

  Future<void> askHannah(String question) async {
    final clean = question.trim();
    if (clean.isEmpty || isHannahLoading) return;
    final topic = hannahGrammarTopics.firstWhere(
      (t) => t.id == activeGrammarTopicId,
      orElse: () => hannahGrammarTopics.first,
    );
    hannahMessages = [
      ...hannahMessages,
      {'role': 'user', 'text': clean},
    ];
    isHannahLoading = true;
    notifyListeners();

    try {
      final ans = await apiService.askHannahTutor(
        question: clean,
        topic: topic.title,
        level: activeLevel.code,
        nativeLanguageCode: profile.nativeLanguageCode,
        nativeLanguageName: profile.nativeLanguageName,
      );
      hannahMessages = [
        ...hannahMessages,
        {
          'role': 'assistant',
          'text': ans.answerEnglish,
          'native': ans.answerNative,
          'example': ans.germanExample,
          'ipa': ans.germanExampleIpa,
          'exampleEn': ans.germanExampleEnglish,
        },
      ];
    } finally {
      isHannahLoading = false;
      notifyListeners();
    }
  }

  // --- Exam & Readiness Updates ---
  void setExamBoard(String board) {
    selectedExamBoard = board == 'telc' ? 'telc' : 'goethe';
    notifyListeners();
  }

  void _recordExamAttempt({
    required String examTitle,
    required int score,
    required int maxScore,
    required bool passed,
  }) {
    final now = DateTime.now().millisecondsSinceEpoch;
    final record = ExamAttemptRecord(
      id: 'exam_$now',
      uid: profile.uid,
      examTitle: examTitle,
      score: score,
      maxScore: maxScore < 1 ? 1 : maxScore,
      passed: passed,
      completedAtMs: now,
    );
    examAttempts = [record, ...examAttempts.take(29)];
    unawaited(firebaseService.saveExamAttempt(profile.uid, record));
  }

  void recordExamEvaluation({
    required String sectionType,
    required ExamEvaluation eval,
  }) {
    pastEvaluations = [eval, ...pastEvaluations.take(15)];
    if (sectionType == 'hoeren') {
      moduleReadiness = moduleReadiness.copyWith(hoeren: eval.percentage);
    } else if (sectionType == 'lesen') {
      moduleReadiness = moduleReadiness.copyWith(lesen: eval.percentage);
    }
    _recordExamAttempt(
      examTitle: eval.examTitle,
      score: eval.score,
      maxScore: eval.maxScore,
      passed: eval.passed,
    );
    notifyListeners();
  }

  void recordWritingScore(int percentage, {String? examTitle, int? score, int? maxScore}) {
    final pct = percentage.clamp(0, 100);
    moduleReadiness = moduleReadiness.copyWith(schreiben: pct);
    _recordExamAttempt(
      examTitle: examTitle ?? '${activeLevel.code} Schreiben Practice',
      score: score ?? pct,
      maxScore: maxScore ?? 100,
      passed: pct >= 60,
    );
    notifyListeners();
  }

  void recordSpeakingScore(int percentage, {String? examTitle}) {
    final pct = percentage.clamp(0, 100);
    moduleReadiness = moduleReadiness.copyWith(sprechen: pct);
    _recordExamAttempt(
      examTitle: examTitle ?? '${activeLevel.code} Sprechen Practice',
      score: pct,
      maxScore: 100,
      passed: pct >= 60,
    );
    notifyListeners();
  }

  // --- Fun Zone Actions ---
  void _persistFunZone(FunZoneProgressState next) {
    funZoneProgress = next;
    unawaited(_saveLocalPrefs());
    unawaited(firebaseService.saveFunZoneProgress(profile.uid, next));
    notifyListeners();
  }

  FunZoneGameCompletionResult completeFunZoneGame({
    required MiniGameId gameId,
    required int correctCount,
    required int totalCount,
    required int elapsedSeconds,
  }) {
    final result = funZoneProgress.recordMiniGameCompletion(
      gameId: gameId,
      correctCount: correctCount,
      totalCount: totalCount,
      elapsedSeconds: elapsedSeconds,
    );
    _persistFunZone(result.nextState);
    return result;
  }

  FunZoneMediaRewardResult completeFunZoneMusic(
    String trackId, {
    int elapsedSeconds = 45,
  }) {
    final result = funZoneProgress.recordMusicTrackCompletion(
      trackId,
      elapsedSeconds: elapsedSeconds,
    );
    _persistFunZone(result.nextState);
    return result;
  }

  FunZoneMediaRewardResult completeFunZoneVideo(
    String videoId, {
    int elapsedSeconds = 45,
  }) {
    final result = funZoneProgress.recordShortVideoCompletion(
      videoId,
      elapsedSeconds: elapsedSeconds,
    );
    _persistFunZone(result.nextState);
    return result;
  }

  FunZoneMediaRewardResult completeFunZoneActivity(
    String activityId, {
    int elapsedSeconds = 30,
  }) {
    final result = funZoneProgress.recordDailyActivityCompletion(
      activityId,
      elapsedSeconds: elapsedSeconds,
    );
    _persistFunZone(result.nextState);
    return result;
  }

  FunZoneClaimResult claimFunZoneChallenge(String challengeId) {
    final result = funZoneProgress.claimDailyChallengeReward(challengeId);
    if (result.claimed) {
      _persistFunZone(result.nextState);
    }
    return result;
  }

  // --- Friends Zone Anonymous Group Chat ---
  void setActiveFriendsChannel(FriendsChannelId channel) {
    activeFriendsChannel = channel;
    notifyListeners();
  }

  Stream<List<FriendsChatMessage>> watchFriendsZoneStream() {
    return firebaseService.watchFriendsZoneMessages(activeFriendsChannel.wireId);
  }

  List<FriendsChatMessage> mergeFriendsZoneMessages({
    required List<FriendsChatMessage> cloudMessages,
    required FriendsChannelId channel,
  }) {
    final combined = <String, FriendsChatMessage>{};
    for (final msg in cloudMessages) {
      if (!msg.isSeedDemo && !msg.id.startsWith('seed_fz_')) {
        combined[msg.id] = msg;
      }
    }
    for (final local in _localFriendsMessages) {
      if (local.channelId == channel.wireId && !local.isSeedDemo && !local.id.startsWith('seed_fz_')) {
        combined[local.id] = local;
      }
    }

    final visible = combined.values
        .where((m) =>
            !m.isHiddenByReports &&
            !_hiddenReportedMessageIds.contains(m.id) &&
            !m.hasBeenReportedBy(profile.uid))
        .toList();
    visible.sort((a, b) => a.createdAtMs.compareTo(b.createdAtMs));
    return visible;
  }

  Future<({bool ok, String? feedback})> sendFriendsZoneMessage(
    String rawText,
  ) async {
    final moderation = moderateFriendsMessage(rawText);
    if (!moderation.allowed) {
      return (ok: false, feedback: moderation.blockedReason);
    }

    final now = DateTime.now().millisecondsSinceEpoch;
    final targetChannel = activeFriendsChannel;
    final msg = FriendsChatMessage(
      id: 'fz_${now}_${profile.uid.hashCode.abs() % 9999}',
      authorUid: profile.uid,
      anonymousHandle: friendsAnonymousHandle,
      avatarId: friendsAnonymousAvatar,
      cefrLevel: activeLevel.code,
      channelId: targetChannel.wireId,
      messageText: moderation.sanitizedText,
      createdAtMs: now,
    );

    _localFriendsMessages.add(msg);
    notifyListeners();

    if (firebaseService.isCurrentUserVerifiedForFirestore && !profile.isGuest) {
      await firebaseService.sendFriendsZoneMessage(msg);
    }

    final afrinCmd = parseAfrinCommand(moderation.sanitizedText);
    if (afrinCmd.isAfrinCommand) {
      unawaited(_postAfrinCatBotReply(
        prompt: afrinCmd.prompt,
        channel: targetChannel,
      ));
    }

    return (
      ok: true,
      feedback: moderation.hadPiiRedacted
          ? 'Personal contact details were automatically hidden for privacy.'
          : null,
    );
  }

  Future<void> _postAfrinCatBotReply({
    required String prompt,
    required FriendsChannelId channel,
  }) async {
    isAfrinTyping = true;
    notifyListeners();
    var replyText = '';

    final base = _backendBaseUrl.trim().replaceAll(RegExp(r'/$'), '');
    if (base.isNotEmpty) {
      try {
        final resp = await http
            .post(
              Uri.parse('$base/api/friends/afrin'),
              headers: const {'Content-Type': 'application/json'},
              body: jsonEncode({
                'prompt': prompt,
                'channelId': channel.wireId,
                'cefrLevel': activeLevel.code,
                'nativeLanguageCode': profile.nativeLanguageCode,
                'nativeLanguageName': profile.nativeLanguageName,
              }),
            )
            .timeout(const Duration(seconds: 15));
        if (resp.statusCode >= 200 && resp.statusCode < 300) {
          final parsed = jsonDecode(resp.body) as Map<String, dynamic>;
          replyText = (parsed['reply'] as String?)?.trim() ?? '';
        }
      } catch (_) {}
    }

    if (replyText.isEmpty && prompt.isNotEmpty && apiService.hasGeminiKey) {
      try {
        final geminiReply = await apiService.answerDoubtWithGemini(
          question: 'Reply concisely in 2 sentences as Afrin the German study cat starting with "Miau! 🐾": $prompt',
          cefrLevel: activeLevel.code,
          languageInstruction: 'friendly concise English with German example',
        );
        final exp = (geminiReply?['explanation'] ?? '').trim();
        if (exp.isNotEmpty) {
          replyText = exp.contains('Miau') ? exp : 'Miau! 🐾 $exp';
        }
      } catch (_) {}
    }

    if (replyText.isEmpty) {
      replyText = buildOfflineAfrinReply(prompt, cefrLevel: activeLevel.code);
    }

    final now = DateTime.now().millisecondsSinceEpoch;
    _localFriendsMessages.add(
      FriendsChatMessage(
        id: 'fz_afrin_$now',
        authorUid: afrinBotUid,
        anonymousHandle: afrinBotHandle,
        avatarId: afrinBotAvatar,
        cefrLevel: 'CAT BOT',
        channelId: channel.wireId,
        messageText: replyText,
        createdAtMs: now,
        isBot: true,
      ),
    );
    isAfrinTyping = false;
    notifyListeners();
  }

  Future<void> reportFriendsZoneMessage(String messageId) async {
    _hiddenReportedMessageIds.add(messageId);
    notifyListeners();
    if (firebaseService.isCurrentUserVerifiedForFirestore && !profile.isGuest) {
      await firebaseService.reportFriendsZoneMessage(messageId);
    }
  }

  Future<void> deleteFriendsZoneMessage(String messageId) async {
    _localFriendsMessages.removeWhere((m) => m.id == messageId);
    notifyListeners();
    if (firebaseService.isCurrentUserVerifiedForFirestore && !profile.isGuest) {
      await firebaseService.deleteFriendsZoneMessage(messageId);
    }
  }
}
