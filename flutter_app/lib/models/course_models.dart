enum CourseLevelId { a1, a2, b1, b2, c1, c2 }

extension CourseLevelExt on CourseLevelId {
  String get code {
    switch (this) {
      case CourseLevelId.a1:
        return 'A1';
      case CourseLevelId.a2:
        return 'A2';
      case CourseLevelId.b1:
        return 'B1';
      case CourseLevelId.b2:
        return 'B2';
      case CourseLevelId.c1:
        return 'C1';
      case CourseLevelId.c2:
        return 'C2';
    }
  }

  bool get isB1Plus =>
      this == CourseLevelId.b1 ||
      this == CourseLevelId.b2 ||
      this == CourseLevelId.c1 ||
      this == CourseLevelId.c2;

  String get formattedProfileLevel {
    switch (this) {
      case CourseLevelId.a1:
        return 'A1.1 · Starter';
      case CourseLevelId.a2:
        return 'A2 · Elementary';
      case CourseLevelId.b1:
        return 'B1 · Intermediate';
      case CourseLevelId.b2:
        return 'B2 · Upper Intermediate';
      case CourseLevelId.c1:
        return 'C1 · Advanced';
      case CourseLevelId.c2:
        return 'C2 · Mastery';
    }
  }

  String get defaultExam {
    switch (this) {
      case CourseLevelId.a1:
        return 'Goethe-Zertifikat A1';
      case CourseLevelId.a2:
        return 'Goethe-Zertifikat A2';
      case CourseLevelId.b1:
        return 'Goethe-Zertifikat B1';
      case CourseLevelId.b2:
        return 'Goethe-Zertifikat B2';
      case CourseLevelId.c1:
        return 'TestDaF C1';
      case CourseLevelId.c2:
        return 'Goethe-Zertifikat C2';
    }
  }

  static CourseLevelId parse(String? raw) {
    final s = (raw ?? '').toUpperCase();
    if (s.contains('C2')) return CourseLevelId.c2;
    if (s.contains('C1')) return CourseLevelId.c1;
    if (s.contains('B2')) return CourseLevelId.b2;
    if (s.contains('B1')) return CourseLevelId.b1;
    if (s.contains('A2')) return CourseLevelId.a2;
    return CourseLevelId.a1;
  }
}

class CourseVocabPreview {
  final String german;
  final String ipa;
  final String english;
  final String sentenceGerman;
  final String sentenceEnglish;

  const CourseVocabPreview({
    required this.german,
    required this.ipa,
    required this.english,
    required this.sentenceGerman,
    required this.sentenceEnglish,
  });
}

class CourseQuizItem {
  final String question;
  final List<String> options;
  final int correctIndex;
  final String explanation;

  const CourseQuizItem({
    required this.question,
    required this.options,
    required this.correctIndex,
    required this.explanation,
  });
}

class CourseDayLesson {
  final int day;
  final CourseLevelId level;
  final int week;
  final String title;
  final String moduleTag;
  final int estimatedMinutes;
  final String goalEnglish;
  final String grammarTitle;
  final String grammarRule;
  final String grammarExampleGerman;
  final String grammarExampleEnglish;
  final List<CourseVocabPreview> vocabulary;
  final bool includesAlphabetBoard;
  final bool includesNumbersBoard;
  final String klaraPromptGerman;
  final CourseQuizItem quiz;

  const CourseDayLesson({
    required this.day,
    required this.level,
    required this.week,
    required this.title,
    required this.moduleTag,
    required this.estimatedMinutes,
    required this.goalEnglish,
    required this.grammarTitle,
    required this.grammarRule,
    required this.grammarExampleGerman,
    required this.grammarExampleEnglish,
    required this.vocabulary,
    this.includesAlphabetBoard = false,
    this.includesNumbersBoard = false,
    required this.klaraPromptGerman,
    required this.quiz,
  });
}

class CourseTrackMeta {
  final CourseLevelId level;
  final String label;
  final String subtitle;
  final int totalDays;
  final String examAlignment;

  const CourseTrackMeta({
    required this.level,
    required this.label,
    required this.subtitle,
    required this.totalDays,
    required this.examAlignment,
  });
}

class GermanLetterCard {
  final String letter;
  final String namePronunciation;
  final String ipa;
  final String sampleWord;
  final String sampleEnglish;
  final String sampleAudioText;
  final bool isSpecial;

  const GermanLetterCard({
    required this.letter,
    required this.namePronunciation,
    required this.ipa,
    required this.sampleWord,
    required this.sampleEnglish,
    required this.sampleAudioText,
    this.isSpecial = false,
  });
}

class GermanNumberCard {
  final String numberLabel;
  final String german;
  final String ipa;
  final String englishNote;
  final String audioText;
  final bool highlight;

  const GermanNumberCard({
    required this.numberLabel,
    required this.german,
    required this.ipa,
    required this.englishNote,
    required this.audioText,
    this.highlight = false,
  });
}

class GermanSoundCluster {
  final String cluster;
  final String soundTip;
  final String example;
  final String audio;

  const GermanSoundCluster({
    required this.cluster,
    required this.soundTip,
    required this.example,
    required this.audio,
  });
}

enum CourseAccessReason {
  day1Open,
  previewBypass,
  alreadyCompleted,
  completedPriorWaitPassed,
  prevNotCompleted,
  waitingNextDay,
}

class CourseDayAccessStatus {
  final bool unlocked;
  final CourseAccessReason reason;
  final int? requiredPrevDay;
  final int? unlockAtMs;
  final int? remainingMs;
  final String? unlockCountdownLabel;

  const CourseDayAccessStatus({
    required this.unlocked,
    required this.reason,
    this.requiredPrevDay,
    this.unlockAtMs,
    this.remainingMs,
    this.unlockCountdownLabel,
  });
}
