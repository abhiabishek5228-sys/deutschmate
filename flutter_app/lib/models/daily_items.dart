class DailyProverb {
  final String dateKey;
  final String german;
  final String english;
  final String literalEnglish;
  final String meaningNote;
  final String source; // 'gemini' | 'curated'

  const DailyProverb({
    required this.dateKey,
    required this.german,
    required this.english,
    this.literalEnglish = '',
    this.meaningNote = '',
    this.source = 'curated',
  });
}

class DailyWordItem {
  final String id;
  final String german;
  final String article;
  final String genderLabel;
  final String plural;
  final String ipa;
  final String english;
  final String cefrLevel;
  final String exampleGerman;
  final String exampleEnglish;
  final String tipTitleEnglish;
  final String tipBodyEnglish;

  const DailyWordItem({
    required this.id,
    required this.german,
    required this.article,
    required this.genderLabel,
    required this.plural,
    required this.ipa,
    required this.english,
    required this.cefrLevel,
    required this.exampleGerman,
    required this.exampleEnglish,
    required this.tipTitleEnglish,
    required this.tipBodyEnglish,
  });
}

class NotificationItem {
  final String id;
  final String category; // 'Study' | 'Exam' | 'System'
  final String title;
  final String message;
  final String timeLabel;
  final bool unread;

  const NotificationItem({
    required this.id,
    required this.category,
    required this.title,
    required this.message,
    required this.timeLabel,
    this.unread = false,
  });

  NotificationItem copyWith({bool? unread}) {
    return NotificationItem(
      id: id,
      category: category,
      title: title,
      message: message,
      timeLabel: timeLabel,
      unread: unread ?? this.unread,
    );
  }
}
