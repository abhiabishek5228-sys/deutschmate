class ExamOption {
  final String letter;
  final String title;
  final String subtitle;

  const ExamOption({
    required this.letter,
    required this.title,
    required this.subtitle,
  });
}

enum PictureHintSceneId {
  supermarketPrices,
  cafeOrder,
  familyLivingRoom,
  trainPlatform,
  storeClosing,
  airportGate,
  clinicCalendar,
  restaurantWater,
  classroomFloor,
  officeMeeting,
  weatherForecast,
  pharmacyMedicine,
  universityLecture,
  cityCycling,
  conferenceStage,
}

class ExamQuestion {
  final String id;
  final String module;
  final String part; // 'Teil 1' | 'Teil 2' | 'Teil 3'
  final String sectionType; // 'hoeren' | 'lesen'
  final int questionNumber;
  final int points;
  final String audioTrackTitle;
  final String audioSubtitle;
  final String audioTranscript;
  final String prompt;
  final String instruction;
  final String englishMeaning;
  final List<ExamOption> options;
  final int correctOptionIndex;
  final int maxReplays;
  final PictureHintSceneId? pictureHintId;

  const ExamQuestion({
    required this.id,
    required this.module,
    required this.part,
    required this.sectionType,
    required this.questionNumber,
    required this.points,
    required this.audioTrackTitle,
    required this.audioSubtitle,
    required this.audioTranscript,
    required this.prompt,
    required this.instruction,
    required this.englishMeaning,
    required this.options,
    required this.correctOptionIndex,
    this.maxReplays = 2,
    this.pictureHintId,
  });
}

class WritingExamTask {
  final String id;
  final String part;
  final String title;
  final String germanPrompt;
  final String englishMeaning;
  final List<String> checklist;
  final int targetWords;
  final int points;

  const WritingExamTask({
    required this.id,
    required this.part,
    required this.title,
    required this.germanPrompt,
    required this.englishMeaning,
    required this.checklist,
    required this.targetWords,
    required this.points,
  });
}

class SpeakingExamTask {
  final String id;
  final String part;
  final String title;
  final bool includesSelfIntro;
  final String germanPrompt;
  final String englishMeaning;
  final List<String> guidedPoints;
  final String sampleResponseGerman;
  final String sampleResponseIpa;
  final int targetSeconds;
  final int points;

  const SpeakingExamTask({
    required this.id,
    required this.part,
    required this.title,
    this.includesSelfIntro = false,
    required this.germanPrompt,
    required this.englishMeaning,
    required this.guidedPoints,
    required this.sampleResponseGerman,
    required this.sampleResponseIpa,
    required this.targetSeconds,
    required this.points,
  });
}

class LevelExamPack {
  final String level;
  final String boardSubtitle;
  final String difficultySummary;
  final String passRuleSummary;
  final List<ExamQuestion> hoeren;
  final List<ExamQuestion> lesen;
  final List<WritingExamTask> schreiben;
  final List<SpeakingExamTask> sprechen;

  const LevelExamPack({
    required this.level,
    required this.boardSubtitle,
    required this.difficultySummary,
    required this.passRuleSummary,
    required this.hoeren,
    required this.lesen,
    required this.schreiben,
    required this.sprechen,
  });
}

class TeilAccuracyBreakdown {
  final String part;
  final int score;
  final int maxScore;
  final int percentage;
  final int correctCount;
  final int totalCount;

  const TeilAccuracyBreakdown({
    required this.part,
    required this.score,
    required this.maxScore,
    required this.percentage,
    required this.correctCount,
    required this.totalCount,
  });
}

class ExamMistake {
  final String questionId;
  final int questionNumber;
  final String module;
  final String prompt;
  final String englishMeaning;
  final String userAnswer;
  final String correctAnswer;
  final String transcript;
  final int pointsDeducted;

  const ExamMistake({
    required this.questionId,
    required this.questionNumber,
    required this.module,
    required this.prompt,
    required this.englishMeaning,
    required this.userAnswer,
    required this.correctAnswer,
    required this.transcript,
    required this.pointsDeducted,
  });
}

class ExamEvaluation {
  final String examTitle;
  final int score;
  final int maxScore;
  final int passThreshold;
  final bool passed;
  final int percentage;
  final int answeredCount;
  final int timeTakenSec;
  final List<TeilAccuracyBreakdown> teilBreakdown;
  final List<ExamMistake> mistakes;

  const ExamEvaluation({
    required this.examTitle,
    required this.score,
    required this.maxScore,
    required this.passThreshold,
    required this.passed,
    required this.percentage,
    required this.answeredCount,
    required this.timeTakenSec,
    required this.teilBreakdown,
    required this.mistakes,
  });
}

class ModuleReadinessStats {
  final int hoeren;
  final int lesen;
  final int schreiben;
  final int sprechen;

  const ModuleReadinessStats({
    this.hoeren = 0,
    this.lesen = 0,
    this.schreiben = 0,
    this.sprechen = 0,
  });

  int get overallReadiness {
    final values = [hoeren, lesen, schreiben, sprechen];
    if (values.every((v) => v == 0)) return 0;
    return (values.reduce((a, b) => a + b) / 4).round();
  }

  ModuleReadinessStats copyWith({
    int? hoeren,
    int? lesen,
    int? schreiben,
    int? sprechen,
  }) {
    return ModuleReadinessStats(
      hoeren: hoeren ?? this.hoeren,
      lesen: lesen ?? this.lesen,
      schreiben: schreiben ?? this.schreiben,
      sprechen: sprechen ?? this.sprechen,
    );
  }
}

class ExamAttemptRecord {
  final String id;
  final String uid;
  final String examTitle;
  final int score;
  final int maxScore;
  final bool passed;
  final int completedAtMs;

  const ExamAttemptRecord({
    required this.id,
    required this.uid,
    required this.examTitle,
    required this.score,
    required this.maxScore,
    required this.passed,
    required this.completedAtMs,
  });

  int get percentage => maxScore > 0 ? ((score / maxScore) * 100).round() : 0;

  Map<String, dynamic> toFirestoreCreatePayload(String ownerUid) {
    final safeId = id.replaceAll(RegExp(r'[^a-zA-Z0-9_\-]'), '_');
    final safeMax = maxScore < 1 ? 1 : maxScore;
    final safeScore = score.clamp(0, safeMax);
    final safeTitle = examTitle.trim().isEmpty
        ? 'Goethe Practice Exam'
        : (examTitle.trim().length > 120
            ? examTitle.trim().substring(0, 120)
            : examTitle.trim());
    return {
      'id': safeId,
      'uid': ownerUid.length > 128 ? ownerUid.substring(0, 128) : ownerUid,
      'examTitle': safeTitle,
      'score': safeScore,
      'maxScore': safeMax,
      'passed': passed,
    };
  }

  static int _parseTimeMs(dynamic val) {
    if (val is int) return val;
    if (val is num) return val.toInt();
    try {
      return (val as dynamic).millisecondsSinceEpoch as int;
    } catch (_) {
      return DateTime.now().millisecondsSinceEpoch;
    }
  }

  factory ExamAttemptRecord.fromFirestoreMap(
    Map<String, dynamic> map, {
    String? docId,
  }) {
    return ExamAttemptRecord(
      id: docId ?? (map['id'] as String?) ?? '',
      uid: (map['uid'] as String?) ?? '',
      examTitle: (map['examTitle'] as String?) ?? 'Goethe Practice Exam',
      score: (map['score'] as num?)?.toInt() ?? 0,
      maxScore: (map['maxScore'] as num?)?.toInt() ?? 25,
      passed: (map['passed'] as bool?) ?? false,
      completedAtMs: _parseTimeMs(map['completedAt'] ?? map['completedAtMs']),
    );
  }
}

