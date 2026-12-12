import 'course_models.dart';

enum UserRole { student, tutor }

extension UserRoleExt on UserRole {
  String get wireName => this == UserRole.tutor ? 'tutor' : 'student';

  static UserRole parse(String? raw) {
    return (raw ?? '').trim().toLowerCase() == 'tutor'
        ? UserRole.tutor
        : UserRole.student;
  }
}

class CuratedAvatarOption {
  final String id;
  final String label;
  final String tagline;
  final int primaryHex;
  final int secondaryHex;
  final String badgeGlyph;

  const CuratedAvatarOption({
    required this.id,
    required this.label,
    required this.tagline,
    required this.primaryHex,
    required this.secondaryHex,
    required this.badgeGlyph,
  });
}

class UserProfile {
  final String uid;
  final String name;
  final String email;
  final String level;
  final String targetExam;
  final String nativeLanguageCode;
  final String nativeLanguageName;
  final String country;
  final String stateRegion;
  final String avatarId;
  final String role; // 'student' or 'tutor'
  final String tutorCefrLevel; // '', 'B2', 'C1', 'C2'
  final String tutorCredentialNote;
  final int streakDays;
  final int bestStreakDays;
  final int wordsLearned;
  final int completedLessons;
  final int dailyGoalMinutes;
  final int currentStudyMinutes;
  final double speechPlaybackRate;
  final bool useManglishTransliteration;
  final bool dailyStudyReminder;
  final bool isGuest;
  final int createdAtMs;
  final int updatedAtMs;

  const UserProfile({
    required this.uid,
    required this.name,
    required this.email,
    required this.level,
    required this.targetExam,
    required this.nativeLanguageCode,
    required this.nativeLanguageName,
    this.country = '',
    this.stateRegion = '',
    this.avatarId = 'dm_brandenburg',
    this.role = 'student',
    this.tutorCefrLevel = '',
    this.tutorCredentialNote = '',
    this.streakDays = 0,
    this.bestStreakDays = 0,
    this.wordsLearned = 0,
    this.completedLessons = 0,
    this.dailyGoalMinutes = 20,
    this.currentStudyMinutes = 0,
    this.speechPlaybackRate = 1.0,
    this.useManglishTransliteration = false,
    this.dailyStudyReminder = true,
    this.isGuest = true,
    this.createdAtMs = 0,
    this.updatedAtMs = 0,
  });

  bool get isTutor => role == 'tutor';
  UserRole get userRole => UserRoleExt.parse(role);

  /// Enforces minimum CEFR B2 requirement for Tutor registration.
  /// Allows B2, C1, C2; blocks A1, A2, B1.
  static ({bool eligible, String message}) validateTutorLevelEligibility(
      CourseLevelId level) {
    switch (level) {
      case CourseLevelId.b2:
      case CourseLevelId.c1:
      case CourseLevelId.c2:
        return (
          eligible: true,
          message:
              '${level.code} meets the minimum CEFR B2 requirement for DeutschMate tutors.',
        );
      case CourseLevelId.a1:
      case CourseLevelId.a2:
      case CourseLevelId.b1:
        return (
          eligible: false,
          message:
              'Minimum CEFR B2 pass is required to register as a Tutor (${level.code} is not eligible yet). Please choose Student mode to continue your ${level.code}–B2 journey.',
        );
    }
  }

  factory UserProfile.zeroGuest({
    String uid = 'guest_local',
    String name = 'Anjana',
    String email = '',
    String level = 'A1.1 · Starter',
    String role = 'student',
    String tutorCefrLevel = '',
    String tutorCredentialNote = '',
  }) {
    final now = DateTime.now().millisecondsSinceEpoch;
    return UserProfile(
      uid: uid,
      name: name,
      email: email,
      level: level,
      targetExam: 'Goethe-Zertifikat A1',
      nativeLanguageCode: 'en',
      nativeLanguageName: 'English',
      avatarId: 'dm_brandenburg',
      role: role == 'tutor' ? 'tutor' : 'student',
      tutorCefrLevel: tutorCefrLevel,
      tutorCredentialNote: tutorCredentialNote,
      streakDays: 0,
      bestStreakDays: 0,
      wordsLearned: 0,
      completedLessons: 0,
      dailyGoalMinutes: 20,
      currentStudyMinutes: 0,
      speechPlaybackRate: 1.0,
      useManglishTransliteration: false,
      dailyStudyReminder: true,
      isGuest: true,
      createdAtMs: now,
      updatedAtMs: now,
    );
  }

  UserProfile copyWith({
    String? uid,
    String? name,
    String? email,
    String? level,
    String? targetExam,
    String? nativeLanguageCode,
    String? nativeLanguageName,
    String? country,
    String? stateRegion,
    String? avatarId,
    String? role,
    String? tutorCefrLevel,
    String? tutorCredentialNote,
    int? streakDays,
    int? bestStreakDays,
    int? wordsLearned,
    int? completedLessons,
    int? dailyGoalMinutes,
    int? currentStudyMinutes,
    double? speechPlaybackRate,
    bool? useManglishTransliteration,
    bool? dailyStudyReminder,
    bool? isGuest,
    int? createdAtMs,
    int? updatedAtMs,
  }) {
    return UserProfile(
      uid: uid ?? this.uid,
      name: name ?? this.name,
      email: email ?? this.email,
      level: level ?? this.level,
      targetExam: targetExam ?? this.targetExam,
      nativeLanguageCode: nativeLanguageCode ?? this.nativeLanguageCode,
      nativeLanguageName: nativeLanguageName ?? this.nativeLanguageName,
      country: country ?? this.country,
      stateRegion: stateRegion ?? this.stateRegion,
      avatarId: avatarId ?? this.avatarId,
      role: role ?? this.role,
      tutorCefrLevel: tutorCefrLevel ?? this.tutorCefrLevel,
      tutorCredentialNote: tutorCredentialNote ?? this.tutorCredentialNote,
      streakDays: streakDays ?? this.streakDays,
      bestStreakDays: bestStreakDays ?? this.bestStreakDays,
      wordsLearned: wordsLearned ?? this.wordsLearned,
      completedLessons: completedLessons ?? this.completedLessons,
      dailyGoalMinutes: dailyGoalMinutes ?? this.dailyGoalMinutes,
      currentStudyMinutes: currentStudyMinutes ?? this.currentStudyMinutes,
      speechPlaybackRate: speechPlaybackRate ?? this.speechPlaybackRate,
      useManglishTransliteration:
          useManglishTransliteration ?? this.useManglishTransliteration,
      dailyStudyReminder: dailyStudyReminder ?? this.dailyStudyReminder,
      isGuest: isGuest ?? this.isGuest,
      createdAtMs: createdAtMs ?? this.createdAtMs,
      updatedAtMs: updatedAtMs ?? this.updatedAtMs,
    );
  }

  static String _clamp(String s, int maxLen) {
    final t = s.trim();
    return t.length <= maxLen ? t : t.substring(0, maxLen);
  }

  String get _normalizedValidTutorCefr {
    final upper = tutorCefrLevel.trim().toUpperCase();
    if (upper == 'B2' || upper == 'C1' || upper == 'C2') {
      return upper;
    }
    return '';
  }

  /// Strict payload matching `firestore.rules` `isValidUserProfile` on create
  /// (caller adds `createdAt` & `updatedAt` `FieldValue.serverTimestamp()`).
  Map<String, dynamic> toFirestoreCreatePayload() {
    final safeRole = role == 'tutor' ? 'tutor' : 'student';
    final map = <String, dynamic>{
      'uid': _clamp(uid, 128),
      'name': _clamp(name.isEmpty ? 'Anjana' : name, 100),
      'email': _clamp(
          email.isEmpty ? 'learner@deutschmate.app' : email, 160),
      'level': _clamp(level.isEmpty ? 'A1.1 · Starter' : level, 40),
      'targetExam':
          _clamp(targetExam.isEmpty ? 'Goethe-Zertifikat A1' : targetExam, 80),
      'nativeLanguageCode':
          _clamp(nativeLanguageCode.isEmpty ? 'en' : nativeLanguageCode, 16),
      'nativeLanguageName': _clamp(
          nativeLanguageName.isEmpty ? 'English' : nativeLanguageName, 64),
      'country': _clamp(country, 80),
      'stateRegion': _clamp(stateRegion, 80),
      'avatarId': _clamp(avatarId.isEmpty ? 'dm_brandenburg' : avatarId, 48),
      'role': safeRole,
      'streakDays': streakDays.clamp(0, 10000),
      'bestStreakDays': bestStreakDays.clamp(0, 10000),
      'wordsLearned': wordsLearned.clamp(0, 100000),
      'completedLessons': completedLessons.clamp(0, 10000),
      'dailyGoalMinutes': dailyGoalMinutes.clamp(5, 180),
      'currentStudyMinutes': currentStudyMinutes.clamp(0, 1000),
      'speechPlaybackRate': speechPlaybackRate.clamp(0.5, 2.0),
      'useManglishTransliteration': useManglishTransliteration,
      'dailyStudyReminder': dailyStudyReminder,
    };
    if (safeRole == 'tutor') {
      final validTutorLvl = _normalizedValidTutorCefr;
      map['tutorCefrLevel'] = validTutorLvl.isEmpty ? 'B2' : validTutorLvl;
      if (tutorCredentialNote.trim().isNotEmpty) {
        map['tutorCredentialNote'] = _clamp(tutorCredentialNote, 200);
      }
    }
    return map;
  }

  /// Strict mutable keys allowed by `firestore.rules` on `users/{uid}` update
  /// (caller adds `updatedAt: FieldValue.serverTimestamp()`).
  Map<String, dynamic> toFirestoreUpdatePayload() {
    final safeRole = role == 'tutor' ? 'tutor' : 'student';
    final map = <String, dynamic>{
      'name': _clamp(name.isEmpty ? 'Anjana' : name, 100),
      'level': _clamp(level.isEmpty ? 'A1.1 · Starter' : level, 40),
      'targetExam':
          _clamp(targetExam.isEmpty ? 'Goethe-Zertifikat A1' : targetExam, 80),
      'nativeLanguageCode':
          _clamp(nativeLanguageCode.isEmpty ? 'en' : nativeLanguageCode, 16),
      'nativeLanguageName': _clamp(
          nativeLanguageName.isEmpty ? 'English' : nativeLanguageName, 64),
      'country': _clamp(country, 80),
      'stateRegion': _clamp(stateRegion, 80),
      'avatarId': _clamp(avatarId.isEmpty ? 'dm_brandenburg' : avatarId, 48),
      'role': safeRole,
      'streakDays': streakDays.clamp(0, 10000),
      'bestStreakDays': bestStreakDays.clamp(0, 10000),
      'wordsLearned': wordsLearned.clamp(0, 100000),
      'completedLessons': completedLessons.clamp(0, 10000),
      'dailyGoalMinutes': dailyGoalMinutes.clamp(5, 180),
      'currentStudyMinutes': currentStudyMinutes.clamp(0, 1000),
      'speechPlaybackRate': speechPlaybackRate.clamp(0.5, 2.0),
      'useManglishTransliteration': useManglishTransliteration,
      'dailyStudyReminder': dailyStudyReminder,
    };
    if (safeRole == 'tutor') {
      final validTutorLvl = _normalizedValidTutorCefr;
      map['tutorCefrLevel'] = validTutorLvl.isEmpty ? 'B2' : validTutorLvl;
      if (tutorCredentialNote.trim().isNotEmpty) {
        map['tutorCredentialNote'] = _clamp(tutorCredentialNote, 200);
      }
    }
    return map;
  }

  static int _parseTimeMs(dynamic val) {
    if (val is int) return val;
    if (val is num) return val.toInt();
    try {
      // Supports Firestore Timestamp `.millisecondsSinceEpoch` cleanly
      return (val as dynamic).millisecondsSinceEpoch as int;
    } catch (_) {
      return DateTime.now().millisecondsSinceEpoch;
    }
  }

  factory UserProfile.fromFirestoreMap(
    Map<String, dynamic> map, {
    required String fallbackUid,
  }) {
    final parsedRole =
        ((map['role'] as String?) ?? 'student') == 'tutor' ? 'tutor' : 'student';
    return UserProfile(
      uid: (map['uid'] as String?) ?? fallbackUid,
      name: (map['name'] as String?) ?? 'Anjana',
      email: (map['email'] as String?) ?? '',
      level: (map['level'] as String?) ?? 'A1.1 · Starter',
      targetExam: (map['targetExam'] as String?) ?? 'Goethe-Zertifikat A1',
      nativeLanguageCode: (map['nativeLanguageCode'] as String?) ?? 'en',
      nativeLanguageName: (map['nativeLanguageName'] as String?) ?? 'English',
      country: (map['country'] as String?) ?? '',
      stateRegion: (map['stateRegion'] as String?) ?? '',
      avatarId: (map['avatarId'] as String?) ?? 'dm_brandenburg',
      role: parsedRole,
      tutorCefrLevel: (map['tutorCefrLevel'] as String?) ?? '',
      tutorCredentialNote: (map['tutorCredentialNote'] as String?) ?? '',
      streakDays: (map['streakDays'] as num?)?.toInt() ?? 0,
      bestStreakDays: (map['bestStreakDays'] as num?)?.toInt() ?? 0,
      wordsLearned: (map['wordsLearned'] as num?)?.toInt() ?? 0,
      completedLessons: (map['completedLessons'] as num?)?.toInt() ?? 0,
      dailyGoalMinutes: (map['dailyGoalMinutes'] as num?)?.toInt() ?? 20,
      currentStudyMinutes: (map['currentStudyMinutes'] as num?)?.toInt() ?? 0,
      speechPlaybackRate: (map['speechPlaybackRate'] as num?)?.toDouble() ?? 1.0,
      useManglishTransliteration:
          (map['useManglishTransliteration'] as bool?) ?? false,
      dailyStudyReminder: (map['dailyStudyReminder'] as bool?) ?? true,
      isGuest: false,
      createdAtMs: _parseTimeMs(map['createdAt'] ?? map['createdAtMs']),
      updatedAtMs: _parseTimeMs(map['updatedAt'] ?? map['updatedAtMs']),
    );
  }
}
