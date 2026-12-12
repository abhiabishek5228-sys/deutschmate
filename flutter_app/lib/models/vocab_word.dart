class VocabWord {
  final String id;
  final String uid;
  final String german;
  final String article;
  final String plural;
  final String ipa;
  final String english;
  final String nativeLanguageCode;
  final String nativeMeaning;
  final String exampleGerman;
  final String exampleEnglish;
  final String exampleNative;
  final String category;
  final String level; // A1..C2
  final bool isVerb;
  final bool isFavorite;
  final bool isLearned;
  final bool needsPractice;
  final int updatedAtMs;

  const VocabWord({
    required this.id,
    required this.uid,
    required this.german,
    required this.article,
    this.plural = '',
    this.ipa = '',
    required this.english,
    this.nativeLanguageCode = 'en',
    required this.nativeMeaning,
    this.exampleGerman = '',
    this.exampleEnglish = '',
    this.exampleNative = '',
    this.category = 'Vocabulary',
    this.level = 'A1',
    this.isVerb = false,
    this.isFavorite = false,
    this.isLearned = false,
    this.needsPractice = false,
    this.updatedAtMs = 0,
  });

  VocabWord copyWith({
    String? id,
    String? uid,
    String? german,
    String? article,
    String? plural,
    String? ipa,
    String? english,
    String? nativeLanguageCode,
    String? nativeMeaning,
    String? exampleGerman,
    String? exampleEnglish,
    String? exampleNative,
    String? category,
    String? level,
    bool? isVerb,
    bool? isFavorite,
    bool? isLearned,
    bool? needsPractice,
    int? updatedAtMs,
  }) {
    return VocabWord(
      id: id ?? this.id,
      uid: uid ?? this.uid,
      german: german ?? this.german,
      article: article ?? this.article,
      plural: plural ?? this.plural,
      ipa: ipa ?? this.ipa,
      english: english ?? this.english,
      nativeLanguageCode: nativeLanguageCode ?? this.nativeLanguageCode,
      nativeMeaning: nativeMeaning ?? this.nativeMeaning,
      exampleGerman: exampleGerman ?? this.exampleGerman,
      exampleEnglish: exampleEnglish ?? this.exampleEnglish,
      exampleNative: exampleNative ?? this.exampleNative,
      category: category ?? this.category,
      level: level ?? this.level,
      isVerb: isVerb ?? this.isVerb,
      isFavorite: isFavorite ?? this.isFavorite,
      isLearned: isLearned ?? this.isLearned,
      needsPractice: needsPractice ?? this.needsPractice,
      updatedAtMs: updatedAtMs ?? this.updatedAtMs,
    );
  }

  static String _clamp(String s, int maxLen) {
    final t = s.trim();
    return t.length <= maxLen ? t : t.substring(0, maxLen);
  }

  static String _safeId(String raw) {
    final c = raw.replaceAll(RegExp(r'[^a-zA-Z0-9_\-]'), '_');
    return c.isEmpty ? 'vocab_item' : (c.length > 120 ? c.substring(0, 120) : c);
  }

  /// Strict payload matching `firestore.rules` `isValidVocabulary` on create
  /// (caller adds `updatedAt: FieldValue.serverTimestamp()`).
  Map<String, dynamic> toFirestoreCreatePayload(String ownerUid) {
    return {
      'id': _safeId(id),
      'uid': _clamp(ownerUid, 128),
      'german': _clamp(german.isEmpty ? '-' : german, 200),
      'article': _clamp(article, 16),
      'plural': _clamp(plural, 120),
      'ipa': _clamp(ipa, 160),
      'english': _clamp(english.isEmpty ? '-' : english, 300),
      'nativeLanguageCode':
          _clamp(nativeLanguageCode.isEmpty ? 'en' : nativeLanguageCode, 16),
      'nativeMeaning':
          _clamp(nativeMeaning.isEmpty ? english : nativeMeaning, 300),
      'exampleGerman': _clamp(exampleGerman, 400),
      'exampleEnglish': _clamp(exampleEnglish, 400),
      'exampleNative': _clamp(exampleNative, 400),
      'category': _clamp(category.isEmpty ? 'General' : category, 64),
      'level': _clamp(level.isEmpty ? 'A1' : level, 16),
      'isVerb': isVerb,
      'isFavorite': isFavorite,
      'isLearned': isLearned,
      'needsPractice': needsPractice,
    };
  }

  /// Strict mutable keys allowed by `firestore.rules` on vocabulary update
  /// (caller adds `updatedAt: FieldValue.serverTimestamp()`).
  Map<String, dynamic> toFirestoreStatusUpdatePayload() {
    return {
      'isFavorite': isFavorite,
      'isLearned': isLearned,
      'needsPractice': needsPractice,
      'nativeLanguageCode':
          _clamp(nativeLanguageCode.isEmpty ? 'en' : nativeLanguageCode, 16),
      'nativeMeaning':
          _clamp(nativeMeaning.isEmpty ? english : nativeMeaning, 300),
      'exampleNative': _clamp(exampleNative, 400),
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

  factory VocabWord.fromFirestoreMap(Map<String, dynamic> map, {String? docId}) {
    final english = (map['english'] as String?) ?? '';
    final exEn = (map['exampleEnglish'] as String?) ?? '';
    return VocabWord(
      id: docId ?? (map['id'] as String?) ?? '',
      uid: (map['uid'] as String?) ?? '',
      german: (map['german'] as String?) ?? '',
      article: (map['article'] as String?) ?? '',
      plural: (map['plural'] as String?) ?? '',
      ipa: (map['ipa'] as String?) ?? '',
      english: english,
      nativeLanguageCode: (map['nativeLanguageCode'] as String?) ?? 'en',
      nativeMeaning: (map['nativeMeaning'] as String?) ?? english,
      exampleGerman: (map['exampleGerman'] as String?) ?? '',
      exampleEnglish: exEn,
      exampleNative: (map['exampleNative'] as String?) ?? exEn,
      category: (map['category'] as String?) ?? 'Vocabulary',
      level: (map['level'] as String?) ?? 'A1',
      isVerb: (map['isVerb'] as bool?) ?? false,
      isFavorite: (map['isFavorite'] as bool?) ?? false,
      isLearned: (map['isLearned'] as bool?) ?? false,
      needsPractice: (map['needsPractice'] as bool?) ?? false,
      updatedAtMs: _parseTimeMs(map['updatedAt'] ?? map['updatedAtMs']),
    );
  }
}

class BulkVocabDraft {
  final String rawLine;
  final String german;
  final String article;
  final String english;
  final String level;
  final bool isVerb;
  final bool needsLookup;
  final String ipa;
  final String exampleGerman;
  final String exampleEnglish;
  final String nativeMeaning;
  final String exampleNative;
  final String category;

  const BulkVocabDraft({
    required this.rawLine,
    required this.german,
    required this.article,
    required this.english,
    this.level = 'A1',
    this.isVerb = false,
    this.needsLookup = false,
    this.ipa = '',
    this.exampleGerman = '',
    this.exampleEnglish = '',
    this.nativeMeaning = '',
    this.exampleNative = '',
    this.category = 'Imported',
  });

  BulkVocabDraft copyWith({
    String? german,
    String? article,
    String? english,
    String? level,
    bool? isVerb,
    bool? needsLookup,
    String? ipa,
    String? exampleGerman,
    String? exampleEnglish,
    String? nativeMeaning,
    String? exampleNative,
    String? category,
  }) {
    return BulkVocabDraft(
      rawLine: rawLine,
      german: german ?? this.german,
      article: article ?? this.article,
      english: english ?? this.english,
      level: level ?? this.level,
      isVerb: isVerb ?? this.isVerb,
      needsLookup: needsLookup ?? this.needsLookup,
      ipa: ipa ?? this.ipa,
      exampleGerman: exampleGerman ?? this.exampleGerman,
      exampleEnglish: exampleEnglish ?? this.exampleEnglish,
      nativeMeaning: nativeMeaning ?? this.nativeMeaning,
      exampleNative: exampleNative ?? this.exampleNative,
      category: category ?? this.category,
    );
  }
}
