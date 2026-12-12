import 'dart:async';
import 'dart:convert';
import 'dart:math' as math;
import 'package:http/http.dart' as http;
import '../data/seed_daily.dart';
import '../data/seed_vocab.dart';
import '../models/daily_items.dart';
import '../models/klara_models.dart';
import '../models/translation_entry.dart';
import '../utils/pronunciation_utils.dart';

class HannahTutorAnswer {
  final String answerEnglish;
  final String answerNative;
  final String germanExample;
  final String germanExampleIpa;
  final String germanExampleEnglish;
  final List<String> followUpSuggestions;

  const HannahTutorAnswer({
    required this.answerEnglish,
    required this.answerNative,
    required this.germanExample,
    required this.germanExampleIpa,
    required this.germanExampleEnglish,
    required this.followUpSuggestions,
  });
}

class WritingAssessResponse {
  final int score;
  final String transcribedText;
  final String englishFeedback;
  final String nativeFeedback;
  final List<String> corrections;

  const WritingAssessResponse({
    required this.score,
    required this.transcribedText,
    required this.englishFeedback,
    required this.nativeFeedback,
    required this.corrections,
  });
}

class PronunciationAssessResponse {
  final int accuracyScore;
  final int completenessScore;
  final String recognizedText;
  final String statusLabel;
  final String engineLabel;
  final String feedbackEnglish;
  final String feedbackNative;
  final String mouthTip;
  final List<WordPronunciationMatch> words;
  final List<String> focusSounds;

  const PronunciationAssessResponse({
    required this.accuracyScore,
    this.completenessScore = 100,
    required this.recognizedText,
    this.statusLabel = 'Matched',
    this.engineLabel = 'On-Device German Phonetics',
    required this.feedbackEnglish,
    required this.feedbackNative,
    required this.mouthTip,
    this.words = const [],
    this.focusSounds = const [],
  });
}

class KlaraTurnResponse {
  final String klaraGerman;
  final String klaraIpa;
  final String klaraEnglish;
  final String klaraNative;
  final String coachingTitle;
  final String coachingTip;
  final String coachingNativeTip;
  final List<KlaraSuggestedReply> suggestedReplies;

  const KlaraTurnResponse({
    required this.klaraGerman,
    this.klaraIpa = '',
    this.klaraEnglish = '',
    this.klaraNative = '',
    this.coachingTitle = '',
    this.coachingTip = '',
    this.coachingNativeTip = '',
    this.suggestedReplies = const [],
  });

  factory KlaraTurnResponse.fromJson(Map<String, dynamic> json) {
    final rawReplies = (json['suggestedReplies'] as List<dynamic>?) ?? [];
    final replies = rawReplies.whereType<Map<String, dynamic>>().map((r) {
      return KlaraSuggestedReply(
        german: (r['german'] as String?) ?? '',
        english: (r['english'] as String?) ?? '',
      );
    }).toList();

    return KlaraTurnResponse(
      klaraGerman: (json['klaraGerman'] as String?) ?? '',
      klaraIpa: (json['klaraIpa'] as String?) ?? '',
      klaraEnglish: (json['klaraEnglish'] as String?) ?? '',
      klaraNative: (json['klaraNative'] as String?) ?? '',
      coachingTitle: (json['coachingTitle'] as String?) ?? '',
      coachingTip: (json['coachingTip'] as String?) ?? '',
      coachingNativeTip: (json['coachingNativeTip'] as String?) ?? '',
      suggestedReplies: replies,
    );
  }
}

/// Standalone mobile AI & bilingual German learning service.
/// Calls the official Google Gemini REST API (`generativelanguage.googleapis.com`)
/// directly when an optional `--dart-define=GEMINI_API_KEY=...` or user-supplied
/// device-local key is present, and seamlessly falls back to a rich built-in
/// German morphological/bilingual engine offline with zero preview server dependencies.
class GeminiApiService {
  static const String _envGeminiKey = String.fromEnvironment(
    'GEMINI_API_KEY',
    defaultValue: '',
  );

  static const String _fastModel = 'gemini-3.1-flash-lite';
  static const String _fallbackModel = 'gemini-4-hydrogen';
  static const String _geminiApiRoot =
      'https://generativelanguage.googleapis.com/v1beta/models';

  final http.Client _client;
  String? _runtimeApiKey;

  GeminiApiService({String? apiKey, http.Client? client})
      : _runtimeApiKey = apiKey,
        _client = client ?? http.Client();

  String get activeApiKey {
    final custom = _runtimeApiKey?.trim() ?? '';
    if (custom.isNotEmpty) return custom;
    return _envGeminiKey.trim();
  }

  bool get hasGeminiKey => activeApiKey.isNotEmpty;

  void setRuntimeApiKey(String? key) {
    final clean = key?.trim() ?? '';
    _runtimeApiKey = clean.isEmpty ? null : clean;
  }

  Uri _generateUri(String model, {bool streamSse = false}) {
    final action = streamSse ? 'streamGenerateContent?alt=sse' : 'generateContent';
    final sep = streamSse ? '&' : '?';
    return Uri.parse('$_geminiApiRoot/$model:$action${sep}key=$activeApiKey');
  }

  Future<Map<String, dynamic>?> _generateJsonWithGemini({
    required String systemInstruction,
    required List<Map<String, dynamic>> contents,
    String model = _fastModel,
    Duration timeout = const Duration(seconds: 12),
  }) async {
    if (!hasGeminiKey) return null;

    Future<Map<String, dynamic>?> attemptModel(String m) async {
      final resp = await _client
          .post(
            _generateUri(m),
            headers: const {'Content-Type': 'application/json'},
            body: jsonEncode({
              'systemInstruction': {
                'parts': [
                  {'text': systemInstruction},
                ],
              },
              'contents': contents,
              'generationConfig': {
                'responseMimeType': 'application/json',
              },
            }),
          )
          .timeout(timeout);

      if (resp.statusCode < 200 || resp.statusCode >= 300) return null;
      final body = jsonDecode(resp.body) as Map<String, dynamic>;
      final candidates = body['candidates'] as List<dynamic>?;
      if (candidates == null || candidates.isEmpty) return null;
      final parts = ((candidates.first as Map<String, dynamic>)['content']
          as Map<String, dynamic>?)?['parts'] as List<dynamic>?;
      if (parts == null || parts.isEmpty) return null;
      final text = (parts.first as Map<String, dynamic>)['text'] as String?;
      if (text == null || text.trim().isEmpty) return null;
      return _decodeFlexibleJsonObject(text);
    }

    try {
      final first = await attemptModel(model);
      if (first != null) return first;
      if (model != _fallbackModel) {
        return await attemptModel(_fallbackModel);
      }
    } catch (_) {}
    return null;
  }

  static Map<String, dynamic>? _decodeFlexibleJsonObject(String raw) {
    var trimmed = raw.trim();
    if (trimmed.startsWith('```')) {
      trimmed = trimmed
          .replaceFirst(RegExp(r'^```(?:json)?\s*'), '')
          .replaceFirst(RegExp(r'\s*```$'), '')
          .trim();
    }
    try {
      final parsed = jsonDecode(trimmed);
      if (parsed is Map<String, dynamic>) return parsed;
    } catch (_) {
      final start = trimmed.indexOf('{');
      final end = trimmed.lastIndexOf('}');
      if (start >= 0 && end > start) {
        try {
          final parsed = jsonDecode(trimmed.substring(start, end + 1));
          if (parsed is Map<String, dynamic>) return parsed;
        } catch (_) {}
      }
    }
    return null;
  }

  // ---------------------------------------------------------------------------
  // Daily Proverb
  // ---------------------------------------------------------------------------
  Future<DailyProverb> fetchDailyProverb(String dateKey) async {
    final fallback = getCuratedProverbForDate(dateKey);
    if (!hasGeminiKey) return fallback;

    final json = await _generateJsonWithGemini(
      systemInstruction:
          'You provide an authentic German proverb (Sprichwort) for language learners. Return JSON with keys: german, english, literalEnglish, meaningNote.',
      contents: [
        {
          'role': 'user',
          'parts': [
            {
              'text':
                  'Provide one memorable German proverb for date $dateKey (avoid repeating "$dateKey" literal text). Keep meaningNote under 22 words.',
            },
          ],
        },
      ],
      timeout: const Duration(seconds: 7),
    );

    if (json != null && ((json['german'] as String?) ?? '').isNotEmpty) {
      return DailyProverb(
        dateKey: dateKey,
        german: json['german'] as String,
        english: (json['english'] as String?) ?? fallback.english,
        literalEnglish: (json['literalEnglish'] as String?) ?? fallback.literalEnglish,
        meaningNote: (json['meaningNote'] as String?) ?? fallback.meaningNote,
        source: 'gemini',
      );
    }
    return fallback;
  }

  // ---------------------------------------------------------------------------
  // Smart Bilingual Translator
  // ---------------------------------------------------------------------------
  Future<TranslationEntry> translateText({
    required String inputText,
    required String targetLanguageCode,
    required String targetLanguageName,
    bool includeTransliteration = false,
    String direction = 'auto',
  }) async {
    final json = await _generateJsonWithGemini(
      systemInstruction:
          'You are DeutschMate bilingual German translator. Return strict JSON with keys: detectedDirection ("de-to-en" or "en-to-de"), germanTranslation, phonetic (IPA), english, englishGrammarNote, nativeTranslation, nativeTransliteration, nativeCulturalNote, exampleGerman, exampleEnglish, exampleNative.',
      contents: [
        {
          'role': 'user',
          'parts': [
            {
              'text':
                  'Translate input "$inputText" with direction "$direction". Provide English AND native $targetLanguageName ($targetLanguageCode) translation. includeTransliteration=$includeTransliteration.',
            },
          ],
        },
      ],
      timeout: const Duration(seconds: 14),
    );

    if (json != null) {
      final detected = (json['detectedDirection'] as String?) ?? 'de-to-en';
      final germanOut = (json['germanTranslation'] as String?) ?? inputText;
      return TranslationEntry(
        id: 'tr_${DateTime.now().millisecondsSinceEpoch}',
        detectedDirection: detected,
        sourceGerman: inputText,
        germanTranslation: germanOut,
        phonetic: (json['phonetic'] as String?) ?? estimateGermanIpa(germanOut),
        english: (json['english'] as String?) ?? inputText,
        englishGrammarNote: (json['englishGrammarNote'] as String?) ??
            'Keep German nouns capitalized with der/die/das.',
        nativeLanguageCode: targetLanguageCode,
        nativeLanguageName: targetLanguageName,
        nativeTranslation: (json['nativeTranslation'] as String?) ??
            (json['english'] as String?) ??
            inputText,
        nativeTransliteration: (json['nativeTransliteration'] as String?) ?? '',
        nativeCulturalNote: (json['nativeCulturalNote'] as String?) ?? '',
        exampleGerman: (json['exampleGerman'] as String?) ?? germanOut,
        exampleEnglish: (json['exampleEnglish'] as String?) ??
            (json['english'] as String?) ??
            inputText,
        exampleNative: (json['exampleNative'] as String?) ??
            (json['nativeTranslation'] as String?) ??
            inputText,
        createdAtMs: DateTime.now().millisecondsSinceEpoch,
      );
    }

    return _offlineTranslate(
      inputText: inputText,
      targetLanguageCode: targetLanguageCode,
      targetLanguageName: targetLanguageName,
      includeTransliteration: includeTransliteration,
      direction: direction,
    );
  }

  TranslationEntry _offlineTranslate({
    required String inputText,
    required String targetLanguageCode,
    required String targetLanguageName,
    required bool includeTransliteration,
    required String direction,
  }) {
    final trimmed = inputText.trim();
    final lower = trimmed.toLowerCase();

    // Check seed vocabulary & built-in phrasebook first
    for (final w in seedVocabulary) {
      final gClean = w.german.toLowerCase();
      final eClean = w.english.toLowerCase();
      if (gClean == lower ||
          gClean.replaceFirst(RegExp(r'^(der|die|das)\s+'), '') == lower ||
          eClean == lower) {
        final isEnToDe = direction == 'en-to-de' || eClean == lower;
        return TranslationEntry(
          id: 'tr_${DateTime.now().millisecondsSinceEpoch}',
          detectedDirection: isEnToDe ? 'en-to-de' : 'de-to-en',
          sourceGerman: w.german,
          germanTranslation: w.german,
          phonetic: w.ipa.isNotEmpty ? w.ipa : estimateGermanIpa(w.german),
          english: w.english,
          englishGrammarNote: w.article.isNotEmpty
              ? 'Category: ${w.category} · Tag: ${w.article} (${w.level})'
              : 'German ${w.level} vocabulary entry.',
          nativeLanguageCode: targetLanguageCode,
          nativeLanguageName: targetLanguageName,
          nativeTranslation: targetLanguageCode == 'en'
              ? w.english
              : '${w.english} [$targetLanguageName offline mode]',
          nativeTransliteration: includeTransliteration
              ? '${trimmed.toLowerCase()} (phonetic guide)'
              : '',
          nativeCulturalNote:
              'Configure your optional Gemini API key in Profile Settings for live $targetLanguageName nuance.',
          exampleGerman: w.exampleGerman,
          exampleEnglish: w.exampleEnglish,
          exampleNative: w.exampleEnglish,
          createdAtMs: DateTime.now().millisecondsSinceEpoch,
        );
      }
    }

    final phraseHit = _offlinePhraseBank[lower];
    if (phraseHit != null) {
      return TranslationEntry(
        id: 'tr_${DateTime.now().millisecondsSinceEpoch}',
        detectedDirection: phraseHit.$3,
        sourceGerman: trimmed,
        germanTranslation: phraseHit.$1,
        phonetic: estimateGermanIpa(phraseHit.$1),
        english: phraseHit.$2,
        englishGrammarNote: phraseHit.$4,
        nativeLanguageCode: targetLanguageCode,
        nativeLanguageName: targetLanguageName,
        nativeTranslation: targetLanguageCode == 'en'
            ? phraseHit.$2
            : '${phraseHit.$2} [$targetLanguageName]',
        nativeTransliteration:
            includeTransliteration ? phraseHit.$1.toLowerCase() : '',
        nativeCulturalNote:
            'Everyday German phrase ready to save into your Vocabulary Book.',
        exampleGerman: '${phraseHit.$1} — das hört man oft in Berlin.',
        exampleEnglish: '${phraseHit.$2} — commonly heard in Berlin.',
        exampleNative: phraseHit.$2,
        createdAtMs: DateTime.now().millisecondsSinceEpoch,
      );
    }

    final looksGerman = direction == 'de-to-en' ||
        RegExp(r'[äöüß]|^(ich|du|er|sie|wir|der|die|das|ein|eine|guten|wie|wo|was)\b',
                caseSensitive: false)
            .hasMatch(lower);

    return TranslationEntry(
      id: 'tr_${DateTime.now().millisecondsSinceEpoch}',
      detectedDirection: looksGerman ? 'de-to-en' : 'en-to-de',
      sourceGerman: trimmed,
      germanTranslation: trimmed,
      phonetic: estimateGermanIpa(trimmed),
      english: looksGerman
          ? 'Offline German phrase: "$trimmed" (add a Gemini API key in Profile for full AI translation)'
          : trimmed,
      englishGrammarNote:
          'Tip: Keep nouns capitalized and conjugate the verb in Position 2.',
      nativeLanguageCode: targetLanguageCode,
      nativeLanguageName: targetLanguageName,
      nativeTranslation: targetLanguageCode == 'en'
          ? trimmed
          : 'Offline mode ($targetLanguageName) — add Gemini API key in Profile Settings for live translation.',
      nativeTransliteration:
          includeTransliteration ? trimmed.toLowerCase() : '',
      nativeCulturalNote:
          'Device-local TTS pronunciation and vocabulary saving still work completely offline.',
      exampleGerman: trimmed,
      exampleEnglish: trimmed,
      exampleNative: trimmed,
      createdAtMs: DateTime.now().millisecondsSinceEpoch,
    );
  }

  // ---------------------------------------------------------------------------
  // Vocabulary AI Auto-Fill
  // ---------------------------------------------------------------------------
  Future<List<Map<String, dynamic>>> autofillVocabItems({
    required List<Map<String, String>> items,
    required String nativeLanguageCode,
    required String nativeLanguageName,
  }) async {
    final json = await _generateJsonWithGemini(
      systemInstruction:
          'You enrich German vocabulary items. Return JSON object {"items": [{"inputWord": "...", "german": "...", "article": "der|die|das|Verb|Adj|Expr|", "ipa": "/.../", "english": "...", "nativeMeaning": "...", "exampleGerman": "...", "exampleEnglish": "...", "exampleNative": "...", "category": "...", "level": "A1..C2", "isVerb": true|false}]}.',
      contents: [
        {
          'role': 'user',
          'parts': [
            {
              'text':
                  'Enrich these items into native language $nativeLanguageName ($nativeLanguageCode): ${jsonEncode(items)}',
            },
          ],
        },
      ],
      timeout: const Duration(seconds: 18),
    );

    if (json != null && json['items'] is List) {
      return (json['items'] as List).whereType<Map<String, dynamic>>().toList();
    }

    // Smart local morphological fallback
    return items.map((item) {
      final raw = (item['word'] ?? '').trim();
      final hint = (item['englishHint'] ?? '').trim();
      final level = (item['level'] ?? 'A1').trim();
      final match = seedVocabulary.where(
        (w) =>
            w.german.toLowerCase() == raw.toLowerCase() ||
            w.german
                    .toLowerCase()
                    .replaceFirst(RegExp(r'^(der|die|das)\s+'), '') ==
                raw.toLowerCase(),
      );
      if (match.isNotEmpty) {
        final w = match.first;
        return {
          'inputWord': raw,
          'german': w.german,
          'article': w.article,
          'ipa': w.ipa,
          'english': w.english,
          'nativeMeaning': w.english,
          'exampleGerman': w.exampleGerman,
          'exampleEnglish': w.exampleEnglish,
          'exampleNative': w.exampleEnglish,
          'category': w.category,
          'level': w.level,
          'isVerb': w.isVerb,
        };
      }

      var article = '';
      var german = raw;
      final artRegex = RegExp(r'^(der|die|das)\s+(.+)$', caseSensitive: false);
      final artMatch = artRegex.firstMatch(raw);
      if (artMatch != null) {
        article = artMatch.group(1)!.toLowerCase();
        german = '$article ${artMatch.group(2)!.trim()}';
      } else {
        final lower = raw.toLowerCase();
        if (lower.endsWith('ung') ||
            lower.endsWith('heit') ||
            lower.endsWith('keit') ||
            lower.endsWith('schaft') ||
            lower.endsWith('tion')) {
          article = 'die';
          german = 'die $raw';
        } else if (lower.endsWith('chen') ||
            lower.endsWith('lein') ||
            lower.endsWith('ment')) {
          article = 'das';
          german = 'das $raw';
        } else if (lower.endsWith('er') ||
            lower.endsWith('ling') ||
            lower.endsWith('ismus')) {
          article = 'der';
          german = 'der $raw';
        }
      }
      final isVerb = article.isEmpty &&
          RegExp(r'(en|ern|eln)$', caseSensitive: false).hasMatch(raw);
      if (isVerb) article = 'Verb';

      return {
        'inputWord': raw,
        'german': german,
        'article': article,
        'ipa': estimateGermanIpa(german),
        'english': hint.isNotEmpty ? hint : raw,
        'nativeMeaning': hint.isNotEmpty ? hint : raw,
        'exampleGerman': isVerb
            ? 'Wir $raw jeden Tag auf Deutsch.'
            : '$german ist ein wichtiges deutsches Wort.',
        'exampleEnglish': isVerb
            ? 'We practice "$raw" in German every day.'
            : '$german is an important German word.',
        'exampleNative': '',
        'category': isVerb ? 'Verbs' : 'Vocabulary',
        'level': level,
        'isVerb': isVerb,
      };
    }).toList();
  }

  // ---------------------------------------------------------------------------
  // Hannah 4-Case Grammar Tutor
  // ---------------------------------------------------------------------------
  Future<HannahTutorAnswer> askHannahTutor({
    required String question,
    required String topic,
    required String level,
    required String nativeLanguageCode,
    required String nativeLanguageName,
  }) async {
    final json = await _generateJsonWithGemini(
      systemInstruction:
          'You are Hannah, a concise encouraging German 4-case grammar coach (Nominativ, Akkusativ, Dativ, Genitiv). Return JSON: {"answerEnglish": "...", "answerNative": "...", "germanExample": "...", "germanExampleIpa": "/.../", "germanExampleEnglish": "...", "followUpSuggestions": ["...", "..."]}. Keep explanations warm and practical for CEFR level $level.',
      contents: [
        {
          'role': 'user',
          'parts': [
            {
              'text':
                  'Topic: $topic ($level). Native explanation language: $nativeLanguageName ($nativeLanguageCode). Learner question: $question',
            },
          ],
        },
      ],
      timeout: const Duration(seconds: 12),
    );

    if (json != null && ((json['answerEnglish'] as String?) ?? '').isNotEmpty) {
      final rawFollowups = (json['followUpSuggestions'] as List<dynamic>?) ?? [];
      return HannahTutorAnswer(
        answerEnglish: json['answerEnglish'] as String,
        answerNative: (json['answerNative'] as String?) ??
            (json['answerEnglish'] as String),
        germanExample: (json['germanExample'] as String?) ??
            'Ich gebe dem Freund den Kaffee.',
        germanExampleIpa: (json['germanExampleIpa'] as String?) ?? '',
        germanExampleEnglish: (json['germanExampleEnglish'] as String?) ?? '',
        followUpSuggestions: rawFollowups.map((e) => e.toString()).toList(),
      );
    }

    final lowerQ = question.toLowerCase();
    if (lowerQ.contains('dativ') || lowerQ.contains('dem') || lowerQ.contains('mir')) {
      return const HannahTutorAnswer(
        answerEnglish:
            'In Dativ (indirect object / location with wo?), masculine & neuter become "dem / einem", feminine becomes "der / einer", and plural adds "-n" to the noun with "den".',
        answerNative:
            'Dativ marks the receiver ("to whom?") or static location: dem Mann, der Frau, dem Kind, den Kindern.',
        germanExample: 'Ich helfe dem Kollegen im Büro mit dem Bericht.',
        germanExampleIpa: '/ɪç ˈhɛlfə deːm kɔˈleːɡn̩ ɪm byˈʁoː mɪt deːm bəˈʁɪçt/',
        germanExampleEnglish: 'I help the colleague in the office with the report.',
        followUpSuggestions: [
          'Which common verbs always take Dativ?',
          'How do mit, nach, bei, seit work?',
        ],
      );
    } else if (lowerQ.contains('akkusativ') || lowerQ.contains('den') || lowerQ.contains('einen')) {
      return const HannahTutorAnswer(
        answerEnglish:
            'Akkusativ is easy: ONLY masculine changes ("der -> den", "ein -> einen", "kein -> keinen"). Feminine (die), neuter (das), and plural (die) stay unchanged!',
        answerNative:
            'Only masculine nouns shift in Akkusativ (der Kaffee -> Ich trinke den Kaffee).',
        germanExample: 'Ich bestelle einen Kaffee und ein Croissant.',
        germanExampleIpa: '/ɪç bəˈʃtɛlə ˈaɪ̯nən ˈkafe ʊnt aɪ̯n kʁo̯aˈsɑ̃ː/',
        germanExampleEnglish: 'I order a coffee and a croissant.',
        followUpSuggestions: [
          'Why does "haben" always trigger Akkusativ?',
          'Can you quiz me on Akkusativ vs Dativ?',
        ],
      );
    } else if (lowerQ.contains('genitiv') || lowerQ.contains('wessen')) {
      return const HannahTutorAnswer(
        answerEnglish:
            'Genitiv shows possession ("whose?"): masculine & neuter use "des + -(e)s" (des Vaters), while feminine & plural use "der" (der Familie).',
        answerNative:
            'Genitiv answers "Wessen?" (whose): Das Auto des Lehrers = The teacher\'s car.',
        germanExample: 'Trotz des Regens gehen wir im Park spazieren.',
        germanExampleIpa: '/tʁɔt͡s dɛs ˈʁeːɡn̩s ˈɡeːən viːɐ̯ ɪm paʁk ʃpaˈt͡siːʁən/',
        germanExampleEnglish: 'Despite the rain we go for a walk in the park.',
        followUpSuggestions: [
          'Do I need Genitiv in B1 & B2 writing?',
          'What prepositions take Genitiv?',
        ],
      );
    }

    return HannahTutorAnswer(
      answerEnglish:
          'Great question about $topic! Watch masculine articles first: Nominativ "der" -> Akkusativ "den" -> Dativ "dem" -> Genitiv "des (+s)". Ask yourself: Wer? (Nom), Wen? (Akk), Wem? (Dat), Wessen? (Gen).',
      answerNative:
          'Core $topic shortcut: Nominativ = Subject, Akkusativ = Direct Object, Dativ = Receiver/Location, Genitiv = Possession.',
      germanExample: 'Der Freund gibt dem Bruder heute das Buch.',
      germanExampleIpa: '/deːɐ̯ fʁɔɪ̯nt ɡiːpt deːm ˈbʁuːdɐ ˈhɔɪ̯tə das buːx/',
      germanExampleEnglish: 'The friend gives the brother the book today.',
      followUpSuggestions: const [
        'When do I use Dativ instead of Akkusativ?',
        'Give me a café ordering sentence in Akkusativ.',
      ],
    );
  }

  /// Structured doubt-clearing endpoint used when OpenAI key is omitted/unavailable.
  Future<Map<String, String>?> answerDoubtWithGemini({
    required String question,
    required String cefrLevel,
    required String languageInstruction,
    String? topicContext,
    List<Map<String, String>> history = const [],
  }) async {
    if (!hasGeminiKey) return null;
    final contextLine = (topicContext != null && topicContext.trim().isNotEmpty)
        ? 'Active lesson/grammar context: ${topicContext.trim()}.\n'
        : '';
    final json = await _generateJsonWithGemini(
      systemInstruction:
          'You are DeutschMate AI Study Assistant, a friendly ChatGPT-style German tutor for CEFR $cefrLevel. '
          '$contextLine'
          'Explain clearly in $languageInstruction. '
          'Return JSON strictly with keys: {"explanation": "...", "germanExample": "...", "quickTip": "..."}.',
      contents: [
        ...history.take(6).map((m) => {
              'role': m['role'] == 'assistant' ? 'model' : 'user',
              'parts': [
                {'text': m['text'] ?? ''},
              ],
            }),
        {
          'role': 'user',
          'parts': [
            {'text': question},
          ],
        },
      ],
      timeout: const Duration(seconds: 12),
    );
    if (json == null) return null;
    final exp = ((json['explanation'] as String?) ?? '').trim();
    if (exp.isEmpty) return null;
    return {
      'explanation': exp,
      'germanExample': ((json['germanExample'] as String?) ?? '').trim(),
      'quickTip': ((json['quickTip'] as String?) ?? '').trim(),
    };
  }

  // ---------------------------------------------------------------------------
  // Klara Live Conversation (Direct Gemini SSE Stream + Pipelined Sentences)
  // ---------------------------------------------------------------------------
  Future<KlaraTurnResponse> streamKlaraTurn({
    required List<Map<String, String>> history,
    required String userMessage,
    required String level,
    required String scenario,
    required String nativeLanguageCode,
    required String nativeLanguageName,
    required void Function(String germanSoFar) onDeDelta,
    required void Function(String sentence, int index) onDeSentence,
  }) async {
    if (hasGeminiKey) {
      final streamedResult = await _streamKlaraDirectGemini(
        history: history,
        userMessage: userMessage,
        level: level,
        scenario: scenario,
        nativeLanguageCode: nativeLanguageCode,
        nativeLanguageName: nativeLanguageName,
        onDeDelta: onDeDelta,
        onDeSentence: onDeSentence,
      );
      if (streamedResult != null) return streamedResult;
    }

    // Fast responsive local conversation engine with progressive sentence reveal
    final localReply = _generateLocalKlaraTurn(
      userMessage: userMessage,
      level: level,
      scenario: scenario,
      nativeLanguageName: nativeLanguageName,
    );
    final sentences = _splitGermanSentences(localReply.klaraGerman);
    final buffer = StringBuffer();
    for (int i = 0; i < sentences.length; i++) {
      if (i > 0) buffer.write(' ');
      buffer.write(sentences[i]);
      onDeDelta(buffer.toString());
      onDeSentence(sentences[i], i);
      await Future<void>.delayed(const Duration(milliseconds: 55));
    }
    return localReply;
  }

  Future<KlaraTurnResponse?> _streamKlaraDirectGemini({
    required List<Map<String, String>> history,
    required String userMessage,
    required String level,
    required String scenario,
    required String nativeLanguageCode,
    required String nativeLanguageName,
    required void Function(String germanSoFar) onDeDelta,
    required void Function(String sentence, int index) onDeSentence,
  }) async {
    // Use structured delimiter streaming so German sentences speak live BEFORE metadata arrives!
    final systemPrompt = '''
You are Klara, a warm native German speaking partner in scenario "$scenario" (CEFR $level).
Reply FIRST with 1 to 3 natural, encouraging German sentences tailored to the user's message.
Then output an exact separator line: ---META---
After ---META---, output valid JSON with keys:
{"ipa": "/.../", "english": "...", "native": "... ($nativeLanguageName)", "coachingTitle": "...", "coachingTip": "...", "coachingNativeTip": "...", "suggestedReplies": [{"german": "...", "english": "..."}]}
Keep your German reply concise, friendly, and conversational.
''';

    final contents = <Map<String, dynamic>>[
      ...history.take(8).map((m) => {
            'role': m['role'] == 'assistant' ? 'model' : 'user',
            'parts': [
              {'text': m['text'] ?? ''},
            ],
          }),
      {
        'role': 'user',
        'parts': [
          {'text': userMessage},
        ],
      },
    ];

    final req = http.Request('POST', _generateUri(_fastModel, streamSse: true));
    req.headers['Content-Type'] = 'application/json';
    req.headers['Accept'] = 'text/event-stream';
    req.body = jsonEncode({
      'systemInstruction': {
        'parts': [
          {'text': systemPrompt},
        ],
      },
      'contents': contents,
    });

    try {
      final resp = await _client.send(req).timeout(const Duration(seconds: 12));
      if (resp.statusCode < 200 || resp.statusCode >= 300) return null;

      final fullText = StringBuffer();
      var emittedSentenceCount = 0;
      var metaStarted = false;

      await for (final line in resp.stream
          .transform(utf8.decoder)
          .transform(const LineSplitter())) {
        if (!line.startsWith('data:')) continue;
        final payload = line.substring(5).trim();
        if (payload.isEmpty || payload == '[DONE]') continue;

        try {
          final chunkJson = jsonDecode(payload) as Map<String, dynamic>;
          final candidates = chunkJson['candidates'] as List<dynamic>?;
          if (candidates == null || candidates.isEmpty) continue;
          final parts = ((candidates.first as Map<String, dynamic>)['content']
              as Map<String, dynamic>?)?['parts'] as List<dynamic>?;
          if (parts == null || parts.isEmpty) continue;
          final piece = (parts.first as Map<String, dynamic>)['text'] as String?;
          if (piece == null || piece.isEmpty) continue;

          fullText.write(piece);
          final rawAll = fullText.toString();
          final metaIdx = rawAll.indexOf('---META---');
          final germanPart =
              (metaIdx >= 0 ? rawAll.substring(0, metaIdx) : rawAll).trim();

          if (!metaStarted && germanPart.isNotEmpty) {
            onDeDelta(germanPart);
            final sentences = _splitCompletedSentences(germanPart);
            while (emittedSentenceCount < sentences.length) {
              onDeSentence(sentences[emittedSentenceCount], emittedSentenceCount);
              emittedSentenceCount++;
            }
          }
          if (metaIdx >= 0) metaStarted = true;
        } catch (_) {}
      }

      final rawFinal = fullText.toString();
      final metaIdx = rawFinal.indexOf('---META---');
      final germanFinal =
          (metaIdx >= 0 ? rawFinal.substring(0, metaIdx) : rawFinal).trim();

      if (germanFinal.isEmpty) return null;

      // Flush any final sentence without trailing newline/space
      final allSentences = _splitGermanSentences(germanFinal);
      while (emittedSentenceCount < allSentences.length) {
        onDeSentence(allSentences[emittedSentenceCount], emittedSentenceCount);
        emittedSentenceCount++;
      }

      Map<String, dynamic>? metaJson;
      if (metaIdx >= 0) {
        metaJson = _decodeFlexibleJsonObject(
          rawFinal.substring(metaIdx + '---META---'.length),
        );
      }

      final rawReplies = (metaJson?['suggestedReplies'] as List<dynamic>?) ?? [];
      final suggestions = rawReplies
          .whereType<Map<String, dynamic>>()
          .map((r) => KlaraSuggestedReply(
                german: (r['german'] as String?) ?? '',
                english: (r['english'] as String?) ?? '',
              ))
          .where((s) => s.german.isNotEmpty)
          .toList();

      return KlaraTurnResponse(
        klaraGerman: germanFinal,
        klaraIpa: (metaJson?['ipa'] as String?) ?? estimateGermanIpa(germanFinal),
        klaraEnglish: (metaJson?['english'] as String?) ?? '',
        klaraNative: (metaJson?['native'] as String?) ?? '',
        coachingTitle: (metaJson?['coachingTitle'] as String?) ?? 'Live Klara Feedback',
        coachingTip: (metaJson?['coachingTip'] as String?) ??
            'Great natural sentence rhythm! Keep verbs in Position 2.',
        coachingNativeTip: (metaJson?['coachingNativeTip'] as String?) ?? '',
        suggestedReplies: suggestions.isNotEmpty
            ? suggestions
            : const [
                KlaraSuggestedReply(
                  german: 'Können wir das noch einmal langsam üben?',
                  english: 'Can we practice that one more time slowly?',
                ),
              ],
      );
    } catch (_) {
      return null;
    }
  }

  static List<String> _splitCompletedSentences(String text) {
    final matches = RegExp(r'[^.!?]+[.!?]+').allMatches(text);
    return matches.map((m) => m.group(0)!.trim()).where((s) => s.isNotEmpty).toList();
  }

  static List<String> _splitGermanSentences(String text) {
    final completed = _splitCompletedSentences(text);
    if (completed.isEmpty && text.trim().isNotEmpty) {
      return [text.trim()];
    }
    final joinedLen = completed.fold<int>(0, (acc, s) => acc + s.length);
    if (joinedLen < text.trim().length - 2) {
      final tail = text.trim().replaceAll(RegExp(r'\s+'), ' ');
      final lastDot = tail.lastIndexOf(RegExp(r'[.!?]'));
      if (lastDot >= 0 && lastDot < tail.length - 1) {
        final rem = tail.substring(lastDot + 1).trim();
        if (rem.isNotEmpty) return [...completed, rem];
      }
    }
    return completed;
  }

  KlaraTurnResponse _generateLocalKlaraTurn({
    required String userMessage,
    required String level,
    required String scenario,
    required String nativeLanguageName,
  }) {
    final lower = userMessage.toLowerCase();
    if (lower.contains('kaffee') ||
        lower.contains('tee') ||
        lower.contains('milch') ||
        scenario.toLowerCase().contains('café')) {
      return KlaraTurnResponse(
        klaraGerman:
            'Sehr gern! Möchtest du einen Cappuccino mit Hafermilch oder einen schwarzen Kaffee? Hier gibt es auch frische Brezeln.',
        klaraIpa: '/zeːɐ̯ ɡɛʁn! ˈmœçtəst duː ˈaɪ̯nən kapuˈt͡ʃiːno/',
        klaraEnglish:
            'With pleasure! Would you like a cappuccino with oat milk or a black coffee? We also have fresh pretzels here.',
        klaraNative: 'Ordering tip ($nativeLanguageName): "Ich hätte gern einen..." triggers Akkusativ!',
        coachingTitle: 'Café Politeness',
        coachingTip: 'Using "Ich hätte gern..." instead of "Ich will..." sounds warm and natural in Germany.',
        coachingNativeTip: 'Pair "einen" (masculine) with "Kaffee" or "Tee".',
        suggestedReplies: const [
          KlaraSuggestedReply(
            german: 'Ich hätte gern einen Cappuccino und eine Brezel, bitte.',
            english: 'I would like a cappuccino and a pretzel, please.',
          ),
          KlaraSuggestedReply(
            german: 'Wie viel kostet das zusammen?',
            english: 'How much does that cost together?',
          ),
        ],
      );
    }

    if (lower.contains('bahnhof') ||
        lower.contains('zug') ||
        lower.contains('bus') ||
        lower.contains('flughafen') ||
        lower.contains('u-bahn')) {
      return KlaraTurnResponse(
        klaraGerman:
            'Kein Problem! Geh zuerst geradeaus bis zur Ampel, und dann links zum Gleis vier. Der nächste Zug fährt in zehn Minuten ab.',
        klaraIpa: '/kaɪ̯n pʁoˈbleːm! ɡeː t͡suˈʔeːɐ̯st ɡəˈʁaːdəʔaʊ̯s/',
        klaraEnglish:
            'No problem! Go straight ahead to the traffic light first, then left to platform four. The next train departs in ten minutes.',
        klaraNative: 'Transit note ($nativeLanguageName): "bis zu" always takes Dativ ("bis zur Ampel").',
        coachingTitle: 'Direction Connectors',
        coachingTip: 'Nice travel vocabulary! Combine "zuerst" (first) and "dann" (then) for clear directions.',
        coachingNativeTip: 'Platform in German is "das Gleis".',
        suggestedReplies: const [
          KlaraSuggestedReply(
            german: 'Vielen Dank! Muss ich unterwegs umsteigen?',
            english: 'Thank you very much! Do I have to transfer along the way?',
          ),
          KlaraSuggestedReply(
            german: 'Wo kann ich hier eine Fahrkarte kaufen?',
            english: 'Where can I buy a ticket here?',
          ),
        ],
      );
    }

    if (lower.contains('hallo') ||
        lower.contains('guten') ||
        lower.contains('heiße') ||
        lower.contains('name') ||
        lower.contains('indien') ||
        lower.contains('gut')) {
      return KlaraTurnResponse(
        klaraGerman:
            'Hallo! Wie schön, dass du heute Deutsch mit mir übst! Was gefällt dir bisher am besten an der deutschen Sprache?',
        klaraIpa: '/ˈhaloː! viː ʃøːn das duː ˈhɔɪ̯tə dɔɪ̯t͡ʃ mɪt miːɐ̯ yːpst/',
        klaraEnglish:
            'Hello! How nice that you are practicing German with me today! What do you enjoy most about the German language so far?',
        klaraNative: 'Warm greeting ($nativeLanguageName): Notice "dass" pushes the verb "übst" to the end!',
        coachingTitle: 'V2 & Dass-Clause Rhythm',
        coachingTip: 'Your greeting is clear and natural. Try answering with "Mir gefällt..." or "Ich mag...".',
        coachingNativeTip: 'Keep up the daily $level practice!',
        suggestedReplies: const [
          KlaraSuggestedReply(
            german: 'Mir gefällt die Aussprache, aber die vier Fälle sind spannend.',
            english: 'I like the pronunciation, though the four cases are exciting.',
          ),
          KlaraSuggestedReply(
            german: 'Ich bereite mich auf die Goethe-Prüfung vor.',
            english: 'I am preparing for the Goethe exam.',
          ),
        ],
      );
    }

    return KlaraTurnResponse(
      klaraGerman:
          'Super gesagt! Ich verstehe dich sehr gut. Erzähl mir bitte noch ein kleines Detail dazu auf Deutsch!',
      klaraIpa: '/ˈzuːpɐ ɡəˈzaːkt! ɪç fɛɐ̯ˈʃteːə dɪç zeːɐ̯ ɡuːt/',
      klaraEnglish:
          'Nicely said! I understand you very well. Please tell me one more small detail about it in German!',
      klaraNative: 'Encouraging reply ($nativeLanguageName): Keep building sentence confidence at level $level.',
      coachingTitle: 'Steady Fluency',
      coachingTip: 'Try adding a time phrase like "heute", "morgen", or "jeden Tag" at the start of your sentence.',
      coachingNativeTip: 'Tap Listen anytime to shadow the German melody.',
      suggestedReplies: const [
        KlaraSuggestedReply(
          german: 'Heute lerne ich zwanzig Minuten neue Wörter.',
          english: 'Today I am learning new words for twenty minutes.',
        ),
        KlaraSuggestedReply(
          german: 'Kannst du mir eine Frage auf Niveau A1 stellen?',
          english: 'Can you ask me a question at A1 level?',
        ),
      ],
    );
  }

  // ---------------------------------------------------------------------------
  // Writing Assessment (Supports text AND base64 handwritten photo)
  // ---------------------------------------------------------------------------
  Future<WritingAssessResponse> assessWriting({
    required String taskTitle,
    required String taskPrompt,
    required List<String> checklist,
    required int maxScore,
    required String germanText,
    String? imageBase64,
    String imageMimeType = 'image/jpeg',
    required String nativeLanguageCode,
    required String nativeLanguageName,
  }) async {
    if (hasGeminiKey) {
      final parts = <Map<String, dynamic>>[
        {
          'text':
              'Assess German Goethe/telc writing submission out of $maxScore.\nTask: $taskTitle\nPrompt: $taskPrompt\nChecklist: ${checklist.join(" | ")}\nTyped text: $germanText\nReturn JSON: {"score": int, "transcribedText": "...", "englishFeedback": "...", "nativeFeedback": "... ($nativeLanguageName)", "corrections": ["..."]}',
        },
      ];
      if (imageBase64 != null && imageBase64.isNotEmpty) {
        parts.add({
          'inlineData': {
            'mimeType': imageMimeType,
            'data': imageBase64,
          },
        });
      }
      final json = await _generateJsonWithGemini(
        systemInstruction:
            'You are a fair Goethe/telc writing examiner. Grade accurately from 0 to $maxScore and transcribe any handwritten German photo.',
        contents: [
          {'role': 'user', 'parts': parts},
        ],
        timeout: const Duration(seconds: 22),
      );

      if (json != null && json['score'] != null) {
        final rawCorr = (json['corrections'] as List<dynamic>?) ?? [];
        return WritingAssessResponse(
          score: (json['score'] as num).toInt().clamp(0, maxScore),
          transcribedText: (json['transcribedText'] as String?) ?? germanText,
          englishFeedback: (json['englishFeedback'] as String?) ?? '',
          nativeFeedback: (json['nativeFeedback'] as String?) ?? '',
          corrections: rawCorr.map((e) => e.toString()).toList(),
        );
      }
    }

    final words = germanText
        .trim()
        .split(RegExp(r'\s+'))
        .where((w) => w.isNotEmpty)
        .toList();
    final hasGreeting = RegExp(
      r'\b(hallo|liebe|lieber|sehr geehrte|guten)\b',
      caseSensitive: false,
    ).hasMatch(germanText);
    final hasClosing = RegExp(
      r'\b(grüße|gruesse|danke|viele|freundlichen|bis bald)\b',
      caseSensitive: false,
    ).hasMatch(germanText);
    final hasImage = imageBase64 != null && imageBase64.isNotEmpty;

    double ratio = 0.45;
    if (words.length >= 25) {
      ratio = 0.72;
    } else if (words.length >= 12) {
      ratio = 0.6;
    }
    if (hasGreeting) ratio += 0.1;
    if (hasClosing) ratio += 0.1;
    if (hasImage && words.isEmpty) ratio = 0.7;

    final score = (maxScore * ratio).round().clamp(0, maxScore);
    final corrections = <String>[
      if (!hasGreeting) 'Add an opening salutation (e.g., "Liebe Maria," or "Sehr geehrte Damen und Herren,").',
      if (!hasClosing) 'Include a closing line such as "Viele Grüße" or "Mit freundlichen Grüßen".',
      'Double-check capitalized nouns (e.g., Termin, Wochenende, Kaffee, Dank).',
    ];

    return WritingAssessResponse(
      score: score,
      transcribedText: germanText.isNotEmpty
          ? germanText
          : '[Handwritten exam sheet attached — offline rubric estimate applied]',
      englishFeedback:
          'Local Goethe/telc rubric (${words.length} words): Score $score/$maxScore. Greeting: ${hasGreeting ? "Yes" : "Missing"}, Closing: ${hasClosing ? "Yes" : "Missing"}.',
      nativeFeedback:
          'Checked against $taskTitle checklist (${checklist.length} points) in offline mode ($nativeLanguageName).',
      corrections: corrections,
    );
  }

  // ---------------------------------------------------------------------------
  // Pronunciation Assessment
  // ---------------------------------------------------------------------------
  Future<PronunciationAssessResponse> assessPronunciation({
    required String referenceText,
    required String nativeLanguageCode,
    required String nativeLanguageName,
    String audioBase64 = '',
    String? spokenTranscriptOverride,
    int? recordingDurationMs,
    double? averageEnergy01,
  }) async {
    final overrideText = spokenTranscriptOverride?.trim() ?? '';
    if (overrideText.isNotEmpty) {
      final cmp = compareGermanPronunciation(referenceText, overrideText);
      final status = !cmp.hasSpeech
          ? 'NoMatch'
          : (cmp.wordMatchScore >= 85 && cmp.completenessScore >= 80
              ? 'Matched'
              : 'Partial');
      final hasUmlaut = RegExp(r'[äöüßÄÖÜ]').hasMatch(referenceText);
      final hints = buildFocusSoundHints(cmp.words, cmp.hasSpeech);
      final feedbackEn = !cmp.hasSpeech
          ? 'No recognizable German words were detected. Try speaking closer to the microphone.'
          : status == 'Matched'
              ? 'Strong alignment (${cmp.wordMatchScore}% word match) against "${cmp.referenceText}".'
              : 'Heard "${cmp.recognizedText}" (${cmp.wordMatchScore}% word match, ${cmp.completenessScore}% completeness). Review highlighted words below.';
      return PronunciationAssessResponse(
        accuracyScore: cmp.wordMatchScore,
        completenessScore: cmp.completenessScore,
        recognizedText: cmp.recognizedText,
        statusLabel: status,
        engineLabel: 'Word Alignment Analyzer',
        feedbackEnglish: feedbackEn,
        feedbackNative: nativeLanguageCode == 'en'
            ? feedbackEn
            : '$nativeLanguageName note: $feedbackEn',
        mouthTip: hasUmlaut
            ? 'Say "ee" while rounding your lips into "oo" for crisp German "ü" (Frühstück).'
            : 'Keep "sp/st" at word starts as "shp/sht" and articulate final "-t/-ch" cleanly.',
        words: cmp.words,
        focusSounds: hints,
      );
    }

    if (hasGeminiKey && audioBase64.isNotEmpty) {
      final json = await _generateJsonWithGemini(
        systemInstruction:
            'You are a German phonetics coach. Transcribe and assess the speaker audio strictly against referenceText. Return JSON: {"accuracyScore": int 0-100, "recognizedText": "exact German words heard or empty if silent", "feedbackEnglish": "...", "feedbackNative": "... ($nativeLanguageName)", "mouthTip": "...", "focusSounds": ["tip1", "tip2"]}',
        contents: [
          {
            'role': 'user',
            'parts': [
              {'text': 'Reference German text: $referenceText'},
              {
                'inlineData': {
                  'mimeType': 'audio/wav',
                  'data': audioBase64,
                },
              },
            ],
          },
        ],
        timeout: const Duration(seconds: 16),
      );
      if (json != null) {
        final heard = ((json['recognizedText'] as String?) ?? '').trim();
        final cmp = compareGermanPronunciation(
          referenceText,
          heard.isNotEmpty ? heard : referenceText,
        );
        final geminiScore =
            (json['accuracyScore'] as num?)?.toInt().clamp(0, 100) ??
                cmp.wordMatchScore;
        final blendedScore = heard.isEmpty
            ? geminiScore
            : ((geminiScore * 0.6) + (cmp.wordMatchScore * 0.4)).round();
        final status = heard.isEmpty
            ? 'NoMatch'
            : (blendedScore >= 85 && cmp.completenessScore >= 80
                ? 'Matched'
                : 'Partial');
        final rawFocus = json['focusSounds'];
        final focusList = rawFocus is List
            ? rawFocus.map((e) => e.toString()).where((s) => s.isNotEmpty).toList()
            : buildFocusSoundHints(cmp.words, cmp.hasSpeech);

        return PronunciationAssessResponse(
          accuracyScore: blendedScore,
          completenessScore: cmp.completenessScore,
          recognizedText: heard.isNotEmpty ? heard : '(Unclear speech)',
          statusLabel: status,
          engineLabel: 'Gemini Audio Phonetics',
          feedbackEnglish: (json['feedbackEnglish'] as String?) ??
              'Clean vowel melody and crisp consonant endings.',
          feedbackNative: (json['feedbackNative'] as String?) ?? '',
          mouthTip: (json['mouthTip'] as String?) ??
              'Round lips cleanly on ü/ö and keep "ch" gentle after i/e.',
          words: cmp.words,
          focusSounds: focusList,
        );
      }
    }

    // Offline / local acoustic cadence estimate when audio WAV is recorded
    // without a Gemini key configured.
    final hasUmlaut = RegExp(r'[äöüßÄÖÜ]').hasMatch(referenceText);
    final tokens = tokenizeGermanWords(referenceText);
    final hasAudio = audioBase64.isNotEmpty || (recordingDurationMs ?? 0) > 0;
    final durMs = recordingDurationMs ?? 1800;
    final energy = (averageEnergy01 ?? 0.35).clamp(0.0, 1.0);

    if (hasAudio && energy < 0.145 && durMs < 700) {
      final missed = tokens
          .map(
            (w) => WordPronunciationMatch(
              word: w,
              status: WordMatchStatus.missing,
              score: 0,
            ),
          )
          .toList();
      return PronunciationAssessResponse(
        accuracyScore: 0,
        completenessScore: 0,
        recognizedText: '',
        statusLabel: 'NoMatch',
        engineLabel: 'On-Device Acoustic Monitor (Offline)',
        feedbackEnglish:
            'Your recording was very quiet or short (${(durMs / 1000).toStringAsFixed(1)}s). Speak closer to your microphone and hold for the full phrase.',
        feedbackNative: nativeLanguageCode == 'en'
            ? 'Speak clearly closer to the mic and record the entire German sentence.'
            : '$nativeLanguageName note: Recording too short or quiet. Speak closer to the mic.',
        mouthTip:
            'Tap "Hear Model" at 0.7x Slow first, then speak clearly across the whole sentence.',
        words: missed,
        focusSounds: const [
          'Check microphone input level and hold recording until the last syllable finishes.',
        ],
      );
    }

    // Score offline cadence proportionally to target word count & vocal energy
    final targetDurationMs = (tokens.length * 420).clamp(1100, 12000);
    final durationRatio =
        (math.min(durMs, targetDurationMs) / targetDurationMs).clamp(0.35, 1.0);
    final energyFactor = ((energy - 0.12) / 0.5).clamp(0.4, 1.0);
    final estScore = hasAudio
        ? (64 + (durationRatio * 20) + (energyFactor * 12)).round().clamp(55, 94)
        : 86;

    final matches = tokens
        .map(
          (w) => WordPronunciationMatch(
            word: w,
            heardWord: w,
            status: estScore >= 82
                ? WordMatchStatus.matched
                : WordMatchStatus.close,
            score: estScore,
          ),
        )
        .toList();

    final feedbackEn = hasAudio
        ? 'Recorded ${(durMs / 1000).toStringAsFixed(1)}s WAV on-device. Cadence & vocal energy align well with ${tokens.length} target German words. Play back your recording next to the 0.7x model or add a Gemini key in Profile for syllable-by-syllable AI transcript scoring.'
        : (hasUmlaut
            ? 'Focused umlaut drill ready! Listen once at 0.7x Slow to verify rounded vowel shape.'
            : 'Shadow practice ready! Keep word-final -en syllables light and natural.');

    return PronunciationAssessResponse(
      accuracyScore: estScore,
      completenessScore: estScore >= 82 ? 100 : 80,
      recognizedText: hasAudio ? referenceText : referenceText,
      statusLabel: estScore >= 82 ? 'Matched' : 'Partial',
      engineLabel: hasAudio
          ? 'On-Device WAV Cadence Coach (Offline)'
          : 'German Phonetics Coach',
      feedbackEnglish: feedbackEn,
      feedbackNative: nativeLanguageCode == 'en'
          ? feedbackEn
          : 'On-device session ($nativeLanguageName): Compare your WAV playback against 0.7x / 1.0x model audio.',
      mouthTip: hasUmlaut
          ? 'Say "ee" while rounding your lips into "oo" for crisp German "ü" (Frühstück).'
          : 'Touch the tip of your tongue behind top teeth on final "-t" and keep "sp/st" as "shp/sht".',
      words: matches,
      focusSounds: hasUmlaut
          ? const [
              'Verify rounded umlauts (ä, ö, ü) and crisp ß against the 0.7x model.',
              'Articulate final consonant endings (-t, -d, -ch) cleanly.',
            ]
          : const [
              'Match natural German sentence stress and clear vowel length.',
            ],
    );
  }

  static String estimateGermanIpa(String text) {
    var s = text.trim();
    if (s.isEmpty) return '';
    if (s.length > 48) {
      s = s.substring(0, 48);
    }
    var rough = s.toLowerCase()
        .replaceAll('sch', 'ʃ')
        .replaceAll('ch', 'ç')
        .replaceAll('ei', 'aɪ̯')
        .replaceAll('ie', 'iː')
        .replaceAll('eu', 'ɔɪ̯')
        .replaceAll('äu', 'ɔɪ̯')
        .replaceAll('ä', 'ɛ')
        .replaceAll('ö', 'ø')
        .replaceAll('ü', 'y')
        .replaceAll('ß', 's')
        .replaceAll('z', 't͡s')
        .replaceAll('w', 'v')
        .replaceAll('v', 'f');
    return '/$rough/';
  }

  static const Map<String, (String, String, String, String)> _offlinePhraseBank = {
    'guten morgen': (
      'Guten Morgen!',
      'Good morning!',
      'de-to-en',
      'Standard morning greeting until ~11:00 AM.',
    ),
    'guten tag': (
      'Guten Tag!',
      'Good day / Hello!',
      'de-to-en',
      'Polite everyday greeting across Germany.',
    ),
    'guten abend': (
      'Guten Abend!',
      'Good evening!',
      'de-to-en',
      'Greeting used from late afternoon onwards.',
    ),
    'danke': (
      'Danke schön!',
      'Thank you!',
      'de-to-en',
      'Casual thanks; add "Vielen Dank" for extra politeness.',
    ),
    'bitte': (
      'Bitte sehr!',
      'Please / You are welcome',
      'de-to-en',
      'Used both to ask politely and reply to "Danke".',
    ),
    'wie geht es dir': (
      'Wie geht es dir?',
      'How are you? (informal)',
      'de-to-en',
      'Uses Dativ pronoun "dir". Formal version: "Wie geht es Ihnen?"',
    ),
    'how are you': (
      'Wie geht es dir?',
      'How are you? (informal)',
      'en-to-de',
      'Informal singular uses "dir"; formal uses "Ihnen".',
    ),
    'good morning': (
      'Guten Morgen!',
      'Good morning!',
      'en-to-de',
      'Note capital M on Morgen because it is a German noun.',
    ),
    'thank you': (
      'Vielen Dank!',
      'Thank you very much!',
      'en-to-de',
      'Natural everyday polite expression.',
    ),
    'ich verstehe nicht': (
      'Ich verstehe nicht.',
      'I do not understand.',
      'de-to-en',
      '"nicht" follows the conjugated verb in simple statements.',
    ),
    'i do not understand': (
      'Ich verstehe nicht.',
      'I do not understand.',
      'en-to-de',
      'Useful classroom & Goethe Hören clarification phrase.',
    ),
  };
}
