import 'package:deutschmate/data/seed_course.dart';
import 'package:deutschmate/screens/ai_doubt_chatbot_screen.dart';
import 'package:deutschmate/screens/friends_zone_screen.dart';
import 'package:deutschmate/screens/fun_zone_screen.dart';
import 'package:deutschmate/screens/hannah_tutor_screen.dart';
import 'package:deutschmate/screens/home_dashboard_screen.dart';
import 'package:deutschmate/screens/language_course_screen.dart';
import 'package:deutschmate/screens/pronunciation_practice_screen.dart';
import 'package:deutschmate/data/seed_exams.dart';
import 'package:deutschmate/models/course_models.dart';
import 'package:deutschmate/models/exam_models.dart';
import 'package:deutschmate/models/translation_entry.dart';
import 'package:deutschmate/models/user_profile.dart';
import 'package:deutschmate/models/vocab_word.dart';
import 'package:deutschmate/screens/alphabet_numbers_screen.dart';
import 'package:deutschmate/screens/auth_entry_screen.dart';
import 'package:deutschmate/screens/role_selection_onboarding_screen.dart';
import 'package:deutschmate/screens/student_onboarding_walkthrough_screen.dart';
import 'package:deutschmate/screens/tutor_auth_screen.dart';
import 'package:deutschmate/services/bulk_vocab_parser.dart';
import 'package:deutschmate/state/app_state.dart';
import 'package:deutschmate/widgets/goal_celebration_widgets.dart';
import 'package:deutschmate/widgets/listening_picture_hint.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:provider/provider.dart';

void main() {
  group('Course Day 1 & Sequential 24h Day Lock', () {
    test('Day 1 A1 includes both 30 German letters and Numbers 0-20', () {
      final a1Days = getCourseCurriculum(CourseLevelId.a1);
      expect(a1Days.length, 45);
      final day1 = a1Days.first;
      expect(day1.day, 1);
      expect(day1.includesAlphabetBoard, isTrue);
      expect(day1.includesNumbersBoard, isTrue);
      expect(germanAlphabet.length, 30);
      expect(germanNumbersDayOne.length, 21); // 0..20 inclusive
      expect(germanAlphabet.where((c) => c.isSpecial).length, 4); // Ä, Ö, Ü, ß
    });

    test('Sequential day lock enforces completion AND 24-hour wait with Preview bypass', () {
      final nowMs = 1700000000000;

      // Day 1 is always open
      final day1Status = getCourseDayAccessStatus(
        level: CourseLevelId.a1,
        day: 1,
        completedDayKeys: const [],
        completedDayTimestamps: const {},
        nowMs: nowMs,
      );
      expect(day1Status.unlocked, isTrue);
      expect(day1Status.reason, CourseAccessReason.day1Open);

      // Day 2 locked while Day 1 incomplete
      final day2LockedPrev = getCourseDayAccessStatus(
        level: CourseLevelId.a1,
        day: 2,
        completedDayKeys: const [],
        completedDayTimestamps: const {},
        nowMs: nowMs,
      );
      expect(day2LockedPrev.unlocked, isFalse);
      expect(day2LockedPrev.reason, CourseAccessReason.prevNotCompleted);
      expect(day2LockedPrev.requiredPrevDay, 1);

      // Day 2 locked within 24 hours of completing Day 1
      final day2Waiting = getCourseDayAccessStatus(
        level: CourseLevelId.a1,
        day: 2,
        completedDayKeys: const ['A1-D1'],
        completedDayTimestamps: {'A1-D1': nowMs - (6 * 60 * 60 * 1000)},
        nowMs: nowMs,
      );
      expect(day2Waiting.unlocked, isFalse);
      expect(day2Waiting.reason, CourseAccessReason.waitingNextDay);
      expect(day2Waiting.unlockCountdownLabel, '18h');

      // Day 2 unlocks once 24 hours pass
      final day2Open = getCourseDayAccessStatus(
        level: CourseLevelId.a1,
        day: 2,
        completedDayKeys: const ['A1-D1'],
        completedDayTimestamps: {'A1-D1': nowMs - oneDayMs - 1000},
        nowMs: nowMs,
      );
      expect(day2Open.unlocked, isTrue);
      expect(day2Open.reason, CourseAccessReason.completedPriorWaitPassed);

      // Preview Mode bypass opens future days immediately
      final day5Bypass = getCourseDayAccessStatus(
        level: CourseLevelId.a1,
        day: 5,
        completedDayKeys: const [],
        completedDayTimestamps: const {},
        previewUnlockAllDays: true,
        nowMs: nowMs,
      );
      expect(day5Bypass.unlocked, isTrue);
      expect(day5Bypass.reason, CourseAccessReason.previewBypass);
    });
  });

  group('BulkVocabParser (ChatGPT List Parsing)', () {
    test('Parses numbered/markdown lines, articles, IPA, verbs, and dedupes', () {
      const sample = '''
Here are your German vocabulary words:
1. **der Tisch** /tɪʃ/ - the table (noun)
- die Lampe – the lamp
* das Fenster = window
4. lernen — to learn (verb)
5. der Tisch - duplicate table
6. Fernweh
''';

      final drafts = BulkVocabParser.parsePastedList(sample, defaultLevel: 'A2');
      expect(drafts.length, 5);

      expect(drafts[0].german, 'der Tisch');
      expect(drafts[0].article, 'der');
      expect(drafts[0].ipa, '/tɪʃ/');
      expect(drafts[0].english, 'the table');
      expect(drafts[0].level, 'A2');

      expect(drafts[1].article, 'die');
      expect(drafts[1].english, 'the lamp');

      expect(drafts[2].article, 'das');
      expect(drafts[2].english, 'window');

      expect(drafts[3].german, 'lernen');
      expect(drafts[3].isVerb, isTrue);
      expect(drafts[3].article, 'Verb');

      expect(drafts[4].german, 'Fernweh');
      expect(drafts[4].needsLookup, isTrue);
    });
  });

  group('Firestore Security Rule Payload Parity', () {
    test('UserProfile payloads satisfy firestore.rules exact key & range rules', () {
      final profile = UserProfile.zeroGuest(
        uid: 'uid_anjana_1',
        name: 'Anjana',
        email: 'anjana@example.com',
      );
      expect(profile.name, 'Anjana');

      final createMap = profile.toFirestoreCreatePayload();
      expect(
        createMap.keys.toSet(),
        equals({
          'uid',
          'name',
          'email',
          'level',
          'targetExam',
          'nativeLanguageCode',
          'nativeLanguageName',
          'country',
          'stateRegion',
          'avatarId',
          'role',
          'streakDays',
          'bestStreakDays',
          'wordsLearned',
          'completedLessons',
          'dailyGoalMinutes',
          'currentStudyMinutes',
          'speechPlaybackRate',
          'useManglishTransliteration',
          'dailyStudyReminder',
        }),
      );

      final updateMap = profile.toFirestoreUpdatePayload();
      expect(updateMap.containsKey('uid'), isFalse);
      expect(updateMap.containsKey('email'), isFalse);
      expect(updateMap.containsKey('createdAt'), isFalse);
      expect(updateMap['role'], 'student');
      expect(updateMap.keys.length, 18);

      // Tutor B2+ eligibility & Firestore payload parity
      expect(UserProfile.validateTutorLevelEligibility(CourseLevelId.a1).eligible, isFalse);
      expect(UserProfile.validateTutorLevelEligibility(CourseLevelId.a2).eligible, isFalse);
      expect(UserProfile.validateTutorLevelEligibility(CourseLevelId.b1).eligible, isFalse);
      expect(UserProfile.validateTutorLevelEligibility(CourseLevelId.b2).eligible, isTrue);
      expect(UserProfile.validateTutorLevelEligibility(CourseLevelId.c1).eligible, isTrue);
      expect(UserProfile.validateTutorLevelEligibility(CourseLevelId.c2).eligible, isTrue);

      final tutorProfile = UserProfile.zeroGuest(
        uid: 'uid_tutor_1',
        name: 'Anjana',
        email: 'anjana.tutor@example.com',
        role: 'tutor',
        tutorCefrLevel: 'C1',
        tutorCredentialNote: 'Goethe-Zertifikat C1',
      );
      final tutorCreate = tutorProfile.toFirestoreCreatePayload();
      expect(tutorCreate['role'], 'tutor');
      expect(tutorCreate['tutorCefrLevel'], 'C1');
      expect(tutorCreate['tutorCredentialNote'], 'Goethe-Zertifikat C1');
    });

    test('VocabWord, TranslationEntry & ExamAttemptRecord match firestore.rules keys', () {
      const word = VocabWord(
        id: 'word 1!@',
        uid: 'u1',
        german: 'das Buch',
        article: 'das',
        english: 'book',
        nativeMeaning: 'book',
      );
      final createVocab = word.toFirestoreCreatePayload('u1');
      expect(createVocab['id'], 'word_1__');
      expect(createVocab['uid'], 'u1');
      expect(createVocab.containsKey('updatedAt'), isFalse);

      final statusUpdate = word.toFirestoreStatusUpdatePayload();
      expect(
        statusUpdate.keys.toSet(),
        equals({
          'isFavorite',
          'isLearned',
          'needsPractice',
          'nativeLanguageCode',
          'nativeMeaning',
          'exampleNative',
        }),
      );

      const tr = TranslationEntry(
        id: 'tr_1',
        detectedDirection: 'de-to-en',
        sourceGerman: 'Guten Morgen',
        germanTranslation: 'Guten Morgen',
        english: 'Good morning',
        nativeTranslation: 'സുപ്രഭാതം',
      );
      final trMap = tr.toFirestoreCreatePayload('u1');
      expect(
        trMap.keys.toSet(),
        equals({
          'id',
          'uid',
          'sourceGerman',
          'phonetic',
          'english',
          'englishGrammarNote',
          'nativeLanguageCode',
          'nativeLanguageName',
          'nativeTranslation',
          'nativeTransliteration',
          'nativeCulturalNote',
          'exampleGerman',
          'exampleEnglish',
          'exampleNative',
          'isFavorite',
        }),
      );

      const attempt = ExamAttemptRecord(
        id: 'ex_1',
        uid: 'u1',
        examTitle: 'Goethe A1 Hören',
        score: 99, // clamps to maxScore
        maxScore: 15,
        passed: true,
        completedAtMs: 1700000000000,
      );
      final attemptMap = attempt.toFirestoreCreatePayload('u1');
      expect(attemptMap['score'], 15);
      expect(attemptMap.keys.toSet(),
          equals({'id', 'uid', 'examTitle', 'score', 'maxScore', 'passed'}));
    });
  });

  group('Goethe / telc Exam Evaluation & Readiness Defaults', () {
    test('Initial readiness defaults strictly to 0% and Teil 1-3 grader works', () {
      const stats = ModuleReadinessStats();
      expect(stats.overallReadiness, 0);

      final pack = getExamPackForLevel('A1', 'goethe');
      expect(pack.hoeren.length, 3);
      expect(pack.lesen.length, 3);
      expect(pack.sprechen.first.includesSelfIntro, isTrue);

      final answers = <String, int>{
        pack.hoeren[0].id: pack.hoeren[0].correctOptionIndex,
        pack.hoeren[1].id: pack.hoeren[1].correctOptionIndex,
        pack.hoeren[2].id: 2, // wrong
      };
      final eval = evaluateExamSubmission(
        questions: pack.hoeren,
        selectedAnswers: answers,
        examTitle: 'Goethe A1 Hören',
        timeTakenSec: 95,
      );
      expect(eval.score, 10);
      expect(eval.maxScore, 15);
      expect(eval.passed, isTrue); // 10 >= ceil(15 * 0.6) == 9
      expect(eval.teilBreakdown.length, 3);
      expect(eval.mistakes.length, 1);
    });
  });

  group('UI Widget Smoke Tests', () {
    testWidgets('AuthEntryScreen uses Anjana example (never Maya or Anjana Patel)',
        (tester) async {
      final appState = DeutschMateAppState();
      await tester.pumpWidget(
        ChangeNotifierProvider<DeutschMateAppState>.value(
          value: appState,
          child: MaterialApp(
            theme: ThemeData.dark(useMaterial3: true),
            home: const AuthEntryScreen(),
          ),
        ),
      );

      expect(find.text('anjana@example.com'), findsOneWidget);
      expect(find.textContaining('Maya'), findsNothing);
      expect(find.textContaining('Anjana Patel'), findsNothing);
      expect(find.text('Continue Immediately as Guest Learner →'), findsOneWidget);
      expect(find.text('Switch Role'), findsOneWidget);

      // Switch to Sign In and verify Forgot Password? button appears
      await tester.tap(find.text('Sign In'));
      await tester.pumpAndSettle();
      expect(find.text('Forgot Password?'), findsOneWidget);
    });

    testWidgets(
        'RoleSelectionOnboardingScreen shows Tutor (B2+) & Student options and selects cleanly',
        (tester) async {
      final appState = DeutschMateAppState();
      await tester.pumpWidget(
        ChangeNotifierProvider<DeutschMateAppState>.value(
          value: appState,
          child: MaterialApp(
            theme: ThemeData.dark(useMaterial3: true),
            home: const RoleSelectionOnboardingScreen(),
          ),
        ),
      );

      expect(find.text('Login / Sign Up as a Student'), findsOneWidget);
      expect(find.text('Login / Sign Up as a Tutor'), findsOneWidget);

      await tester.tap(find.text('Continue as Tutor (B2+)'));
      await tester.pump();
      expect(appState.selectedOnboardingRole, UserRole.tutor);
    });

    testWidgets(
        'TutorAuthScreen enforces minimum CEFR B2 (blocks A1/A2/B1, allows B2/C1/C2)',
        (tester) async {
      final appState = DeutschMateAppState();
      appState.selectOnboardingRole(UserRole.tutor);

      await tester.pumpWidget(
        ChangeNotifierProvider<DeutschMateAppState>.value(
          value: appState,
          child: MaterialApp(
            theme: ThemeData.dark(useMaterial3: true),
            home: const TutorAuthScreen(),
          ),
        ),
      );

      expect(find.text('Tutor Registration (B2+)'), findsOneWidget);
      expect(find.text('B2 (Eligible)'), findsOneWidget);

      // Selecting B1 triggers block notice
      await tester.tap(find.text('B1'));
      await tester.pumpAndSettle();
      expect(find.textContaining('Minimum CEFR B2 pass is required'), findsOneWidget);

      // Selecting C1 restores eligible notice
      await tester.tap(find.text('C1 (Eligible)'));
      await tester.pumpAndSettle();
      expect(find.textContaining('C1 meets the minimum CEFR B2 requirement'), findsOneWidget);
    });

    testWidgets(
        'StudentOnboardingWalkthroughScreen steps through features and marks complete',
        (tester) async {
      final appState = DeutschMateAppState();
      await tester.pumpWidget(
        ChangeNotifierProvider<DeutschMateAppState>.value(
          value: appState,
          child: MaterialApp(
            theme: ThemeData.dark(useMaterial3: true),
            home: const StudentOnboardingWalkthroughScreen(),
          ),
        ),
      );

      expect(find.textContaining('Structured A1–C2 Curriculum'), findsOneWidget);
      await tester.tap(find.text('Next Feature'));
      await tester.pumpAndSettle();
      expect(find.textContaining('Klara Live AI Conversation Avatar'), findsOneWidget);

      await tester.tap(find.text('Skip Tour'));
      await tester.pump();
      expect(appState.hasCompletedStudentOnboarding, isTrue);
    });

    testWidgets('AlphabetNumbersStudio toggles between 30 Letters and Numbers 0-20',
        (tester) async {
      final appState = DeutschMateAppState();
      await tester.pumpWidget(
        ChangeNotifierProvider<DeutschMateAppState>.value(
          value: appState,
          child: MaterialApp(
            theme: ThemeData.dark(useMaterial3: true),
            home: const Scaffold(
              body: SingleChildScrollView(child: AlphabetNumbersStudio()),
            ),
          ),
        ),
      );

      expect(find.text('Play All 30 Letters'), findsOneWidget);
      expect(find.text('Ä ä'), findsOneWidget);
      expect(find.text('ß'), findsOneWidget);

      await tester.tap(find.text('Numbers (0–20 Zahlen)'));
      await tester.pumpAndSettle();

      expect(find.text('Count 0–20 Aloud'), findsOneWidget);
      expect(find.text('zwanzig'), findsOneWidget);
    });

    testWidgets('ListeningPictureHint paints all 15 PictureHintSceneId scenes',
        (tester) async {
      await tester.pumpWidget(
        MaterialApp(
          theme: ThemeData.dark(useMaterial3: true),
          home: Scaffold(
            body: SingleChildScrollView(
              child: Column(
                children: PictureHintSceneId.values
                    .map((scene) => ListeningPictureHint(sceneId: scene, height: 60))
                    .toList(),
              ),
            ),
          ),
        ),
      );

      expect(find.byType(ListeningPictureHint),
          findsNWidgets(PictureHintSceneId.values.length));
    });

    testWidgets('HomeDashboardScreen renders Interactive Studios, Daily Goal flame & Fun Zone launcher',
        (tester) async {
      final appState = DeutschMateAppState();
      await tester.pumpWidget(
        ChangeNotifierProvider<DeutschMateAppState>.value(
          value: appState,
          child: MaterialApp(
            theme: ThemeData.dark(useMaterial3: true),
            home: const Scaffold(body: HomeDashboardScreen()),
          ),
        ),
      );

      expect(find.byType(PulsingFlameBadge), findsOneWidget);
      expect(find.textContaining('Daily Study Goal: 0 / 20m'), findsOneWidget);
      expect(find.text('Fun Zone · Spiel & Spaß'), findsOneWidget);
      expect(find.text('Klara Live AI'), findsOneWidget);
      expect(find.text('Hannah Tutor'), findsOneWidget);

      // Completing daily goal via +10m twice shows Celebrate & confetti overlay
      await tester.tap(find.text('+10m'));
      await tester.pump();
      await tester.tap(find.text('+10m'));
      await tester.pump();
      expect(find.textContaining('Daily Study Goal Complete!'), findsOneWidget);
      expect(find.text('Celebrate'), findsOneWidget);

      await tester.tap(find.text('Fun Zone · Spiel & Spaß'));
      expect(appState.activeSubStudio, SubStudioRoute.funZone);
    });

    testWidgets('FunZoneScreen renders KPIs, 8 Mini Games & switches tabs',
        (tester) async {
      final appState = DeutschMateAppState();
      await tester.pumpWidget(
        ChangeNotifierProvider<DeutschMateAppState>.value(
          value: appState,
          child: MaterialApp(
            theme: ThemeData.dark(useMaterial3: true),
            home: const Scaffold(body: FunZoneScreen()),
          ),
        ),
      );

      expect(find.text('Fun Zone · Spiel & Spaß (A1–C2)'), findsOneWidget);
      expect(find.text('Word Match'), findsOneWidget);
      expect(find.text('Der / Die / Das'), findsOneWidget);

      await tester.tap(find.text('Music Zone'));
      await tester.pumpAndSettle();
      expect(find.text('Guten Morgen, Sonnenschein'), findsOneWidget);

      await tester.tap(find.text('Challenges & Rewards'));
      await tester.pumpAndSettle();
      expect(find.text('Daily Challenges'), findsOneWidget);
    });

    testWidgets('PronunciationPracticeScreen renders waveform & word alignment check',
        (tester) async {
      final appState = DeutschMateAppState();
      await tester.pumpWidget(
        ChangeNotifierProvider<DeutschMateAppState>.value(
          value: appState,
          child: MaterialApp(
            theme: ThemeData.dark(useMaterial3: true),
            home: const Scaffold(body: PronunciationPracticeScreen()),
          ),
        ),
      );

      expect(find.text('Pronunciation & Voice Studio'), findsOneWidget);
      expect(find.text('Record Pronunciation'), findsOneWidget);
      expect(find.text('Hear Model'), findsOneWidget);
    });

    testWidgets(
        'FriendsZoneScreen displays anonymous handle and hides email/phone PII',
        (tester) async {
      final appState = DeutschMateAppState();
      appState.profile = UserProfile.zeroGuest(
        uid: 'uid_private_student',
        name: 'Anjana',
        email: 'secret.anjana@example.com',
      );
      await tester.pumpWidget(
        ChangeNotifierProvider<DeutschMateAppState>.value(
          value: appState,
          child: MaterialApp(
            theme: ThemeData.dark(useMaterial3: true),
            home: const Scaffold(body: FriendsZoneScreen()),
          ),
        ),
      );
      await tester.pump();

      expect(find.textContaining('GermanLearner_'), findsWidgets);
      expect(find.textContaining('secret.anjana@example.com'), findsNothing);
      expect(find.text('All Learners'), findsOneWidget);
      expect(find.text('A1–A2 Basics'), findsOneWidget);
    });

    testWidgets(
        'AiDoubtChatbotScreen & Ask AI Doubt floating buttons navigate cleanly',
        (tester) async {
      final appState = DeutschMateAppState();
      await tester.pumpWidget(
        ChangeNotifierProvider<DeutschMateAppState>.value(
          value: appState,
          child: MaterialApp(
            theme: ThemeData.dark(useMaterial3: true),
            home: const Scaffold(body: LanguageCourseScreen()),
          ),
        ),
      );
      expect(find.text('Ask AI Doubt'), findsOneWidget);
      await tester.tap(find.text('Ask AI Doubt'));
      expect(appState.activeSubStudio, SubStudioRoute.aiAssistant);
      expect(appState.doubtChatTopicContext, isNotNull);

      await tester.pumpWidget(
        ChangeNotifierProvider<DeutschMateAppState>.value(
          value: appState,
          child: MaterialApp(
            theme: ThemeData.dark(useMaterial3: true),
            home: const Scaffold(body: HannahTutorScreen()),
          ),
        ),
      );
      expect(find.text('Ask AI Doubt'), findsOneWidget);

      await tester.pumpWidget(
        ChangeNotifierProvider<DeutschMateAppState>.value(
          value: appState,
          child: MaterialApp(
            theme: ThemeData.dark(useMaterial3: true),
            home: const Scaffold(body: AiDoubtChatbotScreen()),
          ),
        ),
      );
      expect(find.text('AI Study Assistant · Doubt Solver'), findsOneWidget);
      expect(find.text('മലയാളം'), findsOneWidget);
    });
  });
}
