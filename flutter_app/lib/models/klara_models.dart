class KlaraSuggestedReply {
  final String german;
  final String english;

  const KlaraSuggestedReply({required this.german, required this.english});
}

class KlaraScenario {
  final String id;
  final String title;
  final String subtitle;
  final String starterGerman;
  final String starterIpa;
  final String starterEnglish;
  final List<KlaraSuggestedReply> suggestedReplies;

  const KlaraScenario({
    required this.id,
    required this.title,
    required this.subtitle,
    required this.starterGerman,
    required this.starterIpa,
    required this.starterEnglish,
    required this.suggestedReplies,
  });
}

class KlaraMessage {
  final String id;
  final String role; // 'user' | 'assistant'
  final String german;
  final String ipa;
  final String english;
  final String nativeText;
  final String coachingTitle;
  final String coachingTip;
  final String coachingNativeTip;
  final List<KlaraSuggestedReply> suggestedReplies;
  final bool isStreaming;

  const KlaraMessage({
    required this.id,
    required this.role,
    required this.german,
    this.ipa = '',
    this.english = '',
    this.nativeText = '',
    this.coachingTitle = '',
    this.coachingTip = '',
    this.coachingNativeTip = '',
    this.suggestedReplies = const [],
    this.isStreaming = false,
  });

  KlaraMessage copyWith({
    String? german,
    String? ipa,
    String? english,
    String? nativeText,
    String? coachingTitle,
    String? coachingTip,
    String? coachingNativeTip,
    List<KlaraSuggestedReply>? suggestedReplies,
    bool? isStreaming,
  }) {
    return KlaraMessage(
      id: id,
      role: role,
      german: german ?? this.german,
      ipa: ipa ?? this.ipa,
      english: english ?? this.english,
      nativeText: nativeText ?? this.nativeText,
      coachingTitle: coachingTitle ?? this.coachingTitle,
      coachingTip: coachingTip ?? this.coachingTip,
      coachingNativeTip: coachingNativeTip ?? this.coachingNativeTip,
      suggestedReplies: suggestedReplies ?? this.suggestedReplies,
      isStreaming: isStreaming ?? this.isStreaming,
    );
  }
}

class GrammarExampleItem {
  final String german;
  final String english;
  final String highlight;

  const GrammarExampleItem({
    required this.german,
    required this.english,
    required this.highlight,
  });
}

class GrammarActivityQuestion {
  final String id;
  final String sentence;
  final String english;
  final List<String> options;
  final int correctIndex;
  final String explanation;

  const GrammarActivityQuestion({
    required this.id,
    required this.sentence,
    required this.english,
    required this.options,
    required this.correctIndex,
    required this.explanation,
  });
}

class GrammarTopic {
  final String id;
  final String title;
  final String shortTitle;
  final String level;
  final String summary;
  final String rulePattern;
  final String englishInsight;
  final List<GrammarExampleItem> examples;
  final List<GrammarActivityQuestion> activities;

  const GrammarTopic({
    required this.id,
    required this.title,
    required this.shortTitle,
    required this.level,
    required this.summary,
    required this.rulePattern,
    required this.englishInsight,
    required this.examples,
    required this.activities,
  });
}

class PronunciationPromptItem {
  final String id;
  final String level;
  final String german;
  final String phonetic;
  final String english;
  final String focusTip;

  const PronunciationPromptItem({
    required this.id,
    required this.level,
    required this.german,
    required this.phonetic,
    required this.english,
    required this.focusTip,
  });
}
