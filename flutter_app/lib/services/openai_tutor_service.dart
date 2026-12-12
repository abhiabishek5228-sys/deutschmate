import 'dart:async';
import 'dart:convert';
import 'package:http/http.dart' as http;
import 'gemini_api_service.dart';

enum TutorLanguageMode {
  english('english', 'English'),
  german('german', 'Deutsch'),
  malayalam('malayalam', 'മലയാളം'),
  native('native', 'Profile Native');

  final String wireId;
  final String label;

  const TutorLanguageMode(this.wireId, this.label);

  static TutorLanguageMode fromWire(String? raw) {
    switch (raw) {
      case 'german':
        return TutorLanguageMode.german;
      case 'malayalam':
        return TutorLanguageMode.malayalam;
      case 'native':
        return TutorLanguageMode.native;
      default:
        return TutorLanguageMode.english;
    }
  }
}

enum OpenAiModelChoice {
  gpt4oMini('gpt-4o-mini', 'GPT-4o mini'),
  gpt4o('gpt-4o', 'GPT-4o');

  final String apiName;
  final String label;

  const OpenAiModelChoice(this.apiName, this.label);

  static OpenAiModelChoice fromWire(String? raw) {
    return raw == 'gpt-4o' ? OpenAiModelChoice.gpt4o : OpenAiModelChoice.gpt4oMini;
  }
}

class DoubtChatMessage {
  final String id;
  final String role; // 'user' | 'assistant'
  final String text;
  final String germanExample;
  final String quickTip;
  final String engineLabel;
  final String languageLabel;
  final int timestampMs;

  const DoubtChatMessage({
    required this.id,
    required this.role,
    required this.text,
    this.germanExample = '',
    this.quickTip = '',
    this.engineLabel = '',
    this.languageLabel = 'English',
    this.timestampMs = 0,
  });
}

class DoubtTutorReply {
  final String explanation;
  final String germanExample;
  final String quickTip;
  final String engineLabel;

  const DoubtTutorReply({
    required this.explanation,
    this.germanExample = '',
    this.quickTip = '',
    required this.engineLabel,
  });
}

/// AI Doubt-Clearing Tutor powered by DeutschMate backend endpoint when configured,
/// optional build-time environment keys, and built-in multilingual offline fallback.
class OpenAiTutorService {
  static const String _backendBaseUrl = String.fromEnvironment(
    'DEUTSCHMATE_API_BASE',
    defaultValue: '',
  );
  static const String _envOpenAiKey = String.fromEnvironment(
    'OPENAI_API_KEY',
    defaultValue: '',
  );
  static const String _chatCompletionsUrl =
      'https://api.openai.com/v1/chat/completions';

  final http.Client _client;
  final GeminiApiService _geminiFallback;
  final String _injectedApiKey;

  OpenAiTutorService({
    String? apiKey,
    http.Client? client,
    GeminiApiService? geminiFallback,
  })  : _injectedApiKey = apiKey?.trim() ?? '',
        _client = client ?? http.Client(),
        _geminiFallback = geminiFallback ?? GeminiApiService();

  String get activeApiKey =>
      _injectedApiKey.isNotEmpty ? _injectedApiKey : _envOpenAiKey.trim();

  bool get hasOpenAiKey => activeApiKey.isNotEmpty;

  void setRuntimeApiKey(String? _) {}

  static String buildLanguageInstruction({
    required TutorLanguageMode mode,
    required String profileNativeLanguageName,
    required String profileNativeLanguageCode,
  }) {
    switch (mode) {
      case TutorLanguageMode.german:
        return 'simple, clear learner-friendly German (Deutsch) suited to their CEFR level';
      case TutorLanguageMode.malayalam:
        return 'simple Malayalam (മലയാളം, using Malayalam script plus helpful Manglish phonetic cues for German words)';
      case TutorLanguageMode.native:
        if (profileNativeLanguageCode == 'ml') {
          return 'simple Malayalam (മലയാളം) with helpful Manglish phonetic cues';
        }
        return 'simple, clear $profileNativeLanguageName ($profileNativeLanguageCode)';
      case TutorLanguageMode.english:
        return 'simple, clear English';
    }
  }

  Future<DoubtTutorReply> askDoubt({
    required String question,
    required String cefrLevel,
    required TutorLanguageMode languageMode,
    required String profileNativeLanguageCode,
    required String profileNativeLanguageName,
    OpenAiModelChoice model = OpenAiModelChoice.gpt4oMini,
    String? topicContext,
    List<DoubtChatMessage> history = const [],
  }) async {
    final cleanQuestion = question.trim();
    final langInstruction = buildLanguageInstruction(
      mode: languageMode,
      profileNativeLanguageName: profileNativeLanguageName,
      profileNativeLanguageCode: profileNativeLanguageCode,
    );

    // 1. Primary: DeutschMate backend AI endpoint if configured
    final base = _backendBaseUrl.trim().replaceAll(RegExp(r'/$'), '');
    if (base.isNotEmpty) {
      final backendReply = await _callBackendAssistant(
        baseUrl: base,
        question: cleanQuestion,
        cefrLevel: cefrLevel,
        languageMode: languageMode,
        profileNativeLanguageCode: profileNativeLanguageCode,
        profileNativeLanguageName: profileNativeLanguageName,
        topicContext: topicContext,
        history: history,
      );
      if (backendReply != null) return backendReply;
    }

    // 2. Optional server/build-time OpenAI key
    if (hasOpenAiKey) {
      final openAiReply = await _callOpenAi(
        question: cleanQuestion,
        cefrLevel: cefrLevel,
        languageInstruction: langInstruction,
        model: model,
        topicContext: topicContext,
        history: history,
      );
      if (openAiReply != null) return openAiReply;
    }

    // 3. Fallback: Live Gemini API (if build-time key configured)
    if (_geminiFallback.hasGeminiKey) {
      final geminiHistory = history
          .take(6)
          .map((m) => {'role': m.role, 'text': m.text})
          .toList();
      final geminiJson = await _geminiFallback.answerDoubtWithGemini(
        question: cleanQuestion,
        cefrLevel: cefrLevel,
        languageInstruction: langInstruction,
        topicContext: topicContext,
        history: geminiHistory,
      );
      if (geminiJson != null) {
        return DoubtTutorReply(
          explanation: geminiJson['explanation'] ?? '',
          germanExample: geminiJson['germanExample'] ?? '',
          quickTip: geminiJson['quickTip'] ?? '',
          engineLabel: 'DeutschMate AI (Gemini)',
        );
      }
    }

    // 4. Offline built-in German grammar & concept tutor
    return _buildOfflineTutorReply(
      question: cleanQuestion,
      cefrLevel: cefrLevel,
      languageMode: languageMode,
      profileNativeLanguageCode: profileNativeLanguageCode,
      topicContext: topicContext,
    );
  }

  Future<DoubtTutorReply?> _callBackendAssistant({
    required String baseUrl,
    required String question,
    required String cefrLevel,
    required TutorLanguageMode languageMode,
    required String profileNativeLanguageCode,
    required String profileNativeLanguageName,
    String? topicContext,
    List<DoubtChatMessage> history = const [],
  }) async {
    try {
      final resp = await _client
          .post(
            Uri.parse('$baseUrl/api/assistant/ask'),
            headers: const {'Content-Type': 'application/json'},
            body: jsonEncode({
              'question': question,
              'topic': topicContext ?? '',
              'level': cefrLevel,
              'languageMode': languageMode.wireId,
              'nativeLanguageCode': profileNativeLanguageCode,
              'nativeLanguageName': profileNativeLanguageName,
              'history': history
                  .take(6)
                  .map((m) => {'role': m.role, 'text': m.text})
                  .toList(),
            }),
          )
          .timeout(const Duration(seconds: 15));
      if (resp.statusCode < 200 || resp.statusCode >= 300) return null;
      final body = jsonDecode(resp.body) as Map<String, dynamic>;
      final explanation = (body['explanation'] as String?)?.trim() ?? '';
      if (explanation.isEmpty) return null;
      return DoubtTutorReply(
        explanation: explanation,
        germanExample: ((body['germanExample'] as String?) ?? '').trim(),
        quickTip: ((body['quickTip'] as String?) ?? '').trim(),
        engineLabel: ((body['engineLabel'] as String?) ?? 'DeutschMate AI').trim(),
      );
    } catch (_) {
      return null;
    }
  }

  Future<DoubtTutorReply?> _callOpenAi({
    required String question,
    required String cefrLevel,
    required String languageInstruction,
    required OpenAiModelChoice model,
    String? topicContext,
    List<DoubtChatMessage> history = const [],
  }) async {
    final topicLine = (topicContext != null && topicContext.trim().isNotEmpty)
        ? 'Current student study topic: ${topicContext.trim()}.\n'
        : '';

    final systemPrompt =
        'You are DeutschMate AI Study Assistant — a clear, patient ChatGPT-style German tutor for CEFR $cefrLevel students. '
        '$topicLine'
        'Answer in $languageInstruction. Break rules down step by step with zero jargon. '
        'Always respond with valid JSON matching exactly: '
        '{"explanation": "clear 2-5 sentence answer", "germanExample": "1 natural German example sentence + brief translation", "quickTip": "1 concise memory hook"}.';

    final messages = <Map<String, String>>[
      {'role': 'system', 'content': systemPrompt},
      for (final msg in history.take(6))
        {
          'role': msg.role == 'assistant' ? 'assistant' : 'user',
          'content': msg.text,
        },
      {'role': 'user', 'content': question},
    ];

    try {
      final resp = await _client
          .post(
            Uri.parse(_chatCompletionsUrl),
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer $activeApiKey',
            },
            body: jsonEncode({
              'model': model.apiName,
              'temperature': 0.35,
              'response_format': {'type': 'json_object'},
              'messages': messages,
            }),
          )
          .timeout(const Duration(seconds: 15));

      if (resp.statusCode < 200 || resp.statusCode >= 300) return null;
      final body = jsonDecode(resp.body) as Map<String, dynamic>;
      final choices = body['choices'] as List<dynamic>?;
      if (choices == null || choices.isEmpty) return null;
      final message =
          (choices.first as Map<String, dynamic>)['message'] as Map<String, dynamic>?;
      final content = (message?['content'] as String?)?.trim() ?? '';
      if (content.isEmpty) return null;

      final parsed = _decodeFlexibleJson(content);
      if (parsed != null && ((parsed['explanation'] as String?) ?? '').isNotEmpty) {
        return DoubtTutorReply(
          explanation: (parsed['explanation'] as String).trim(),
          germanExample: ((parsed['germanExample'] as String?) ?? '').trim(),
          quickTip: ((parsed['quickTip'] as String?) ?? '').trim(),
          engineLabel: 'ChatGPT (${model.label})',
        );
      }

      return DoubtTutorReply(
        explanation: content,
        engineLabel: 'ChatGPT (${model.label})',
      );
    } catch (_) {
      return null;
    }
  }

  static Map<String, dynamic>? _decodeFlexibleJson(String raw) {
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
    } catch (_) {}
    return null;
  }

  DoubtTutorReply _buildOfflineTutorReply({
    required String question,
    required String cefrLevel,
    required TutorLanguageMode languageMode,
    required String profileNativeLanguageCode,
    String? topicContext,
  }) {
    final effectiveMode = languageMode == TutorLanguageMode.native &&
            profileNativeLanguageCode == 'ml'
        ? TutorLanguageMode.malayalam
        : languageMode;
    final q = '${question.toLowerCase()} ${(topicContext ?? '').toLowerCase()}';

    if (effectiveMode == TutorLanguageMode.malayalam) {
      if (q.contains('dativ') || q.contains('akkusativ') || q.contains('case') || q.contains('fall')) {
        return const DoubtTutorReply(
          explanation:
              'ജർമ്മനിൽ Nominativ (കർത്താവ് - ആര്?), Akkusativ (നേരിട്ടുള്ള കർമ്മം - ആരെ/എന്തിനെ? ഇവിടെ "der" -> "den" ആകുന്നു), Dativ (ആർക്ക് / എവിടെ? "der/das" -> "dem", "die" -> "der", ബഹുവചനം "den + -n") എന്നിങ്ങനെയാണ് മാറ്റം വരുന്നത്. mit, nach, bei, seit എന്നീ വാക്കുകൾക്ക് ശേഷം എപ്പോഴും Dativ ഉപയോഗിക്കണം.',
          germanExample: 'Ich trinke den Kaffee mit dem Freund. (ഞാൻ സുഹൃത്തിനോടൊപ്പം കാപ്പി കുടിക്കുന്നു)',
          quickTip: 'ഓർമ്മിക്കാൻ എളുപ്പവഴി: "der" മാത്രം Akkusativ-ൽ "den" ആകും; Dativ-ൽ പുല്ലിംഗവും നപുംസകലിംഗവും "dem" ആകും!',
          engineLabel: 'Offline German Tutor',
        );
      }
      if (q.contains('der') || q.contains('die') || q.contains('das') || q.contains('article') || q.contains('gender')) {
        return const DoubtTutorReply(
          explanation:
              'ജർമ്മൻ നാമങ്ങൾക്ക് 3 ലിംഗങ്ങളുണ്ട്: der (പുല്ലിംഗം), die (സ്ത്രീലിംഗം), das (നപുംസകലിംഗം). -ung, -heit, -keit, -schaft, -tät എന്നിവയിൽ അവസാനിക്കുന്ന വാക്കുകൾ എപ്പോഴും "die" ആയിരിക്കും. -chen, -lein അവസാനിക്കുന്നവ എപ്പോഴും "das" ആണ്.',
          germanExample: 'die Wohnung (വീട്/ഫ്ലാറ്റ്), das Mädchen (പെൺകുട്ടി), der Tag (ദിവസം)',
          quickTip: 'പുതിയ വാക്ക് പഠിക്കുമ്പോൾ എപ്പോഴും article ചേർത്ത് (ഉദാ: "das Buch") പഠിക്കുക.',
          engineLabel: 'Offline German Tutor',
        );
      }
      return const DoubtTutorReply(
        explanation:
            'സാധാരണ ജർമ്മൻ വാക്യങ്ങളിൽ ക്രിയ (verb) എപ്പോഴും രണ്ടാമത്തെ സ്ഥാനത്ത് (Position 2) വരും. എന്നാൽ "weil", "dass", "obwohl" പോലുള്ള വാക്കുകൾ ഉപയോഗിക്കുമ്പോൾ ക്രിയ വാക്യത്തിന്റെ ഏറ്റവും അവസാനത്തിലേക്ക് പോകും.',
        germanExample: 'Ich lerne Deutsch, weil ich in Deutschland arbeiten möchte.',
        quickTip: 'V2 നിയമം: ആദ്യം സമയം/കർത്താവ്, രണ്ടാമത് verb, ബാക്കി പിന്നാലെ! (ഉദാ: Heute lerne ich Deutsch).',
        engineLabel: 'Offline German Tutor',
      );
    }

    if (effectiveMode == TutorLanguageMode.german) {
      if (q.contains('dativ') || q.contains('akkusativ') || q.contains('case')) {
        return const DoubtTutorReply(
          explanation:
              'Ganz einfach: Im Akkusativ ändert sich nur Maskulin (der -> den, ein -> einen). Im Dativ werden Maskulin und Neutrum zu "dem / einem", Feminin zu "der / einer" und Plural zu "den (+n)". Nach "mit, bei, nach, seit, von, zu" steht immer Dativ.',
          germanExample: 'Ich gebe dem Lehrer (Dativ) einen Brief (Akkusativ).',
          quickTip: 'Merksatz: Wen? = Akkusativ (den). Wem? = Dativ (dem).',
          engineLabel: 'Offline German Tutor',
        );
      }
      return DoubtTutorReply(
        explanation:
            'Auf Niveau $cefrLevel hilft eine klare Regel: In einem normalen Aussagesatz steht das konjugierte Verb immer auf Position 2. Nach Nebensatz-Wörtern wie "weil" oder "dass" wandert das Verb ans Satzende.',
        germanExample: 'Heute übe ich Grammatik, weil das für die Prüfung wichtig ist.',
        quickTip: 'Verb-Position zuerst prüfen: Position 2 im Hauptsatz, Ende im Nebensatz!',
        engineLabel: 'Offline German Tutor',
      );
    }

    // English explanation paths
    if (q.contains('dativ') || q.contains('akkusativ') || q.contains('genitiv') || q.contains('nominativ') || q.contains('case')) {
      return const DoubtTutorReply(
        explanation:
            'Think of the 4 cases by asking a question word:\n'
            '• Nominativ (Wer? = Subject): der / die / das — "Der Mann liest."\n'
            '• Akkusativ (Wen? = Direct Object): ONLY masculine shifts (der -> den / einen) — "Ich sehe den Mann."\n'
            '• Dativ (Wem? = Receiver / static place / after mit, nach, bei, seit, zu): der/das -> dem, die -> der, plural -> den (+n).\n'
            '• Genitiv (Wessen? = Ownership): des (+s) / der.',
        germanExample: 'Ich schreibe dem Freund (Dativ) eine Nachricht (Akkusativ). — I write a message to the friend.',
        quickTip: '80% of beginner mistakes disappear once you remember: Akkusativ only changes masculine "der" -> "den"!',
        engineLabel: 'Offline German Tutor',
      );
    }

    if (q.contains('der') || q.contains('die') || q.contains('das') || q.contains('article') || q.contains('gender')) {
      return const DoubtTutorReply(
        explanation:
            'Always learn each German noun together with its article (der, die, das), because endings give reliable shortcuts:\n'
            '• Always die (feminine): -ung, -heit, -keit, -schaft, -tion, -ik\n'
            '• Always das (neuter): -chen, -lein, -ment, -um, infinitives used as nouns (das Essen)\n'
            '• Often der (masculine): days, months, seasons, -er (jobs), -ismus.',
        germanExample: 'die Übung (the exercise), das Frühstück (the breakfast), der Lehrer (the teacher)',
        quickTip: 'Remember "-ung, -heit, -keit = always die!" — that covers thousands of everyday nouns.',
        engineLabel: 'Offline German Tutor',
      );
    }

    if (q.contains('weil') || q.contains('dass') || q.contains('word order') || q.contains('verb') || q.contains('position')) {
      return const DoubtTutorReply(
        explanation:
            'German main clauses follow strict V2 (Verb Second): the conjugated verb must stay in slot #2, even if you start with time or place ("Morgen fahre ich..."). However, subordinating conjunctions like "weil" (because), "dass" (that), "wenn", and "obwohl" kick the conjugated verb all the way to the END of that clause.',
        germanExample: 'Morgen lerne ich A2, weil ich bald nach Berlin ziehe.',
        quickTip: 'Main clause = Verb at slot 2. Sub-clause after weil/dass = Verb at the very end.',
        engineLabel: 'Offline German Tutor',
      );
    }

    if (q.contains('perfekt') || q.contains('past') || q.contains('haben') || q.contains('sein')) {
      return const DoubtTutorReply(
        explanation:
            'Spoken German uses Perfekt for the past: haben/sein (slot 2) + Partizip II (ge-... at the end). Use "sein" ONLY for movement from A to B (gehen, fahren, fliegen) or state change (aufstehen, werden, bleiben); use "haben" for almost everything else.',
        germanExample: 'Ich habe Deutsch gelernt und bin gestern nach München gefahren.',
        quickTip: 'Movement/change = bin/bist/ist + ge-...; all other actions = habe/hast/hat + ge-...!',
        engineLabel: 'Offline German Tutor',
      );
    }

    return DoubtTutorReply(
      explanation:
          'Here is a clear $cefrLevel breakdown${topicContext != null && topicContext.isNotEmpty ? ' for "$topicContext"' : ''}: '
          'German relies on two pillars—noun gender/case (der/den/dem) and verb placement (Position 2 in statements, end of clause after weil/dass). '
          'Ask me anytime about cases, der/die/das, word order, Perfekt, or exam phrases!',
      germanExample: 'Können Sie mir das bitte langsam erklären? — Could you explain that to me slowly, please?',
      quickTip: 'Tap any quick chip above or paste a German sentence you want broken down!',
      engineLabel: 'Offline German Tutor',
    );
  }
}
