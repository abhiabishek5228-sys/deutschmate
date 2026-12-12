import 'dart:convert';
import 'package:deutschmate/services/gemini_api_service.dart';
import 'package:deutschmate/services/openai_tutor_service.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

void main() {
  group('OpenAiTutorService', () {
    test('Calls ChatGPT gpt-4o-mini endpoint with language instructions and parses JSON',
        () async {
      late Map<String, dynamic> capturedBody;
      late String capturedAuth;

      final mockHttp = MockClient((req) async {
        capturedAuth = req.headers['Authorization'] ?? '';
        capturedBody = jsonDecode(req.body) as Map<String, dynamic>;
        return http.Response(
          jsonEncode({
            'choices': [
              {
                'message': {
                  'content': jsonEncode({
                    'explanation': 'Dativ marks the receiver using dem/der.',
                    'germanExample': 'Ich helfe dem Freund.',
                    'quickTip': 'Remember mit + Dativ!',
                  }),
                },
              },
            ],
          }),
          200,
        );
      });

      final service = OpenAiTutorService(
        apiKey: 'sk-test-1234',
        client: mockHttp,
        geminiFallback: GeminiApiService(apiKey: '', client: mockHttp),
      );

      final reply = await service.askDoubt(
        question: 'Why does mit take Dativ?',
        cefrLevel: 'A2',
        languageMode: TutorLanguageMode.malayalam,
        profileNativeLanguageCode: 'ml',
        profileNativeLanguageName: 'Malayalam',
        model: OpenAiModelChoice.gpt4oMini,
        topicContext: 'Dativ Case',
      );

      expect(capturedAuth, 'Bearer sk-test-1234');
      expect(capturedBody['model'], 'gpt-4o-mini');
      final sysPrompt =
          ((capturedBody['messages'] as List).first as Map)['content'] as String;
      expect(sysPrompt, contains('Malayalam'));
      expect(sysPrompt, contains('Dativ Case'));
      expect(reply.explanation, contains('Dativ marks the receiver'));
      expect(reply.germanExample, 'Ich helfe dem Freund.');
      expect(reply.engineLabel, contains('ChatGPT'));
    });

    test('Falls back to Gemini when OpenAI returns HTTP error', () async {
      final mockHttp = MockClient((req) async {
        if (req.url.host.contains('openai.com')) {
          return http.Response('{"error": "rate_limit"}', 429);
        }
        return http.Response(
          jsonEncode({
            'candidates': [
              {
                'content': {
                  'parts': [
                    {
                      'text': jsonEncode({
                        'explanation': 'Gemini explanation for Dativ.',
                        'germanExample': 'Mit dem Bus fahre ich zur Schule.',
                        'quickTip': 'mit always triggers Dativ.',
                      }),
                    },
                  ],
                },
              },
            ],
          }),
          200,
        );
      });

      final service = OpenAiTutorService(
        apiKey: 'sk-test-fail',
        client: mockHttp,
        geminiFallback: GeminiApiService(apiKey: 'AIza-test', client: mockHttp),
      );

      final reply = await service.askDoubt(
        question: 'Explain Dativ',
        cefrLevel: 'A1',
        languageMode: TutorLanguageMode.english,
        profileNativeLanguageCode: 'en',
        profileNativeLanguageName: 'English',
      );

      expect(reply.explanation, 'Gemini explanation for Dativ.');
      expect(reply.engineLabel, 'Gemini Tutor (Fallback)');
    });

    test('Falls back cleanly to offline multilingual tutor when no keys exist',
        () async {
      final mockHttp = MockClient((_) async => http.Response('unused', 500));
      final service = OpenAiTutorService(
        apiKey: '',
        client: mockHttp,
        geminiFallback: GeminiApiService(apiKey: '', client: mockHttp),
      );

      final mlReply = await service.askDoubt(
        question: 'Explain der die das gender',
        cefrLevel: 'A1',
        languageMode: TutorLanguageMode.malayalam,
        profileNativeLanguageCode: 'ml',
        profileNativeLanguageName: 'Malayalam',
      );
      expect(mlReply.engineLabel, 'Offline German Tutor');
      expect(mlReply.explanation, contains('der'));

      final deReply = await service.askDoubt(
        question: 'Dativ vs Akkusativ?',
        cefrLevel: 'A2',
        languageMode: TutorLanguageMode.german,
        profileNativeLanguageCode: 'en',
        profileNativeLanguageName: 'English',
      );
      expect(deReply.engineLabel, 'Offline German Tutor');
      expect(deReply.germanExample, isNotEmpty);
    });
  });
}
