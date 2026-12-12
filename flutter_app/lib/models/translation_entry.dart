class TranslationEntry {
  final String id;
  final String detectedDirection; // 'en-to-de' | 'de-to-en'
  final String sourceGerman;
  final String germanTranslation;
  final String phonetic;
  final String english;
  final String englishGrammarNote;
  final String nativeLanguageCode;
  final String nativeLanguageName;
  final String nativeTranslation;
  final String nativeTransliteration;
  final String nativeCulturalNote;
  final String exampleGerman;
  final String exampleEnglish;
  final String exampleNative;
  final bool isFavorite;
  final int createdAtMs;

  const TranslationEntry({
    required this.id,
    required this.detectedDirection,
    required this.sourceGerman,
    required this.germanTranslation,
    this.phonetic = '',
    required this.english,
    this.englishGrammarNote = '',
    this.nativeLanguageCode = 'en',
    this.nativeLanguageName = 'English',
    required this.nativeTranslation,
    this.nativeTransliteration = '',
    this.nativeCulturalNote = '',
    this.exampleGerman = '',
    this.exampleEnglish = '',
    this.exampleNative = '',
    this.isFavorite = false,
    this.createdAtMs = 0,
  });

  TranslationEntry copyWith({bool? isFavorite}) {
    return TranslationEntry(
      id: id,
      detectedDirection: detectedDirection,
      sourceGerman: sourceGerman,
      germanTranslation: germanTranslation,
      phonetic: phonetic,
      english: english,
      englishGrammarNote: englishGrammarNote,
      nativeLanguageCode: nativeLanguageCode,
      nativeLanguageName: nativeLanguageName,
      nativeTranslation: nativeTranslation,
      nativeTransliteration: nativeTransliteration,
      nativeCulturalNote: nativeCulturalNote,
      exampleGerman: exampleGerman,
      exampleEnglish: exampleEnglish,
      exampleNative: exampleNative,
      isFavorite: isFavorite ?? this.isFavorite,
      createdAtMs: createdAtMs,
    );
  }

  static String _clamp(String s, int maxLen) {
    final t = s.trim();
    return t.length <= maxLen ? t : t.substring(0, maxLen);
  }

  static String _safeId(String raw) {
    final c = raw.replaceAll(RegExp(r'[^a-zA-Z0-9_\-]'), '_');
    return c.isEmpty ? 'tr_item' : (c.length > 120 ? c.substring(0, 120) : c);
  }

  /// Strict payload matching `firestore.rules` `isValidTranslation`
  /// (caller adds `createdAt: FieldValue.serverTimestamp()`).
  Map<String, dynamic> toFirestoreCreatePayload(String ownerUid) {
    final canonicalGerman =
        germanTranslation.trim().isNotEmpty ? germanTranslation : sourceGerman;
    return {
      'id': _safeId(id),
      'uid': _clamp(ownerUid, 128),
      'sourceGerman': _clamp(canonicalGerman.isEmpty ? '-' : canonicalGerman, 600),
      'phonetic': _clamp(phonetic, 240),
      'english': _clamp(english.isEmpty ? '-' : english, 800),
      'englishGrammarNote': _clamp(englishGrammarNote, 800),
      'nativeLanguageCode':
          _clamp(nativeLanguageCode.isEmpty ? 'en' : nativeLanguageCode, 16),
      'nativeLanguageName': _clamp(
          nativeLanguageName.isEmpty ? 'English' : nativeLanguageName, 64),
      'nativeTranslation': _clamp(nativeTranslation, 800),
      'nativeTransliteration': _clamp(nativeTransliteration, 800),
      'nativeCulturalNote': _clamp(nativeCulturalNote, 800),
      'exampleGerman': _clamp(exampleGerman, 600),
      'exampleEnglish': _clamp(exampleEnglish, 600),
      'exampleNative': _clamp(exampleNative, 600),
      'isFavorite': isFavorite,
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

  factory TranslationEntry.fromFirestoreMap(
    Map<String, dynamic> map, {
    String? docId,
  }) {
    final german = (map['sourceGerman'] as String?) ?? '';
    return TranslationEntry(
      id: docId ?? (map['id'] as String?) ?? '',
      detectedDirection: 'de-to-en',
      sourceGerman: german,
      germanTranslation: german,
      phonetic: (map['phonetic'] as String?) ?? '',
      english: (map['english'] as String?) ?? '',
      englishGrammarNote: (map['englishGrammarNote'] as String?) ?? '',
      nativeLanguageCode: (map['nativeLanguageCode'] as String?) ?? 'en',
      nativeLanguageName: (map['nativeLanguageName'] as String?) ?? 'English',
      nativeTranslation: (map['nativeTranslation'] as String?) ?? '',
      nativeTransliteration: (map['nativeTransliteration'] as String?) ?? '',
      nativeCulturalNote: (map['nativeCulturalNote'] as String?) ?? '',
      exampleGerman: (map['exampleGerman'] as String?) ?? '',
      exampleEnglish: (map['exampleEnglish'] as String?) ?? '',
      exampleNative: (map['exampleNative'] as String?) ?? '',
      isFavorite: (map['isFavorite'] as bool?) ?? false,
      createdAtMs: _parseTimeMs(map['createdAt'] ?? map['createdAtMs']),
    );
  }
}
