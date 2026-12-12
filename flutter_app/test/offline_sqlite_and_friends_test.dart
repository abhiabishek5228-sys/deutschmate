import 'package:deutschmate/models/friends_zone_models.dart';
import 'package:deutschmate/models/translation_entry.dart';
import 'package:deutschmate/models/vocab_word.dart';
import 'package:deutschmate/services/local_sqlite_cache_service.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('LocalSqliteCacheService Row Mappers', () {
    test('VocabWord SQLite row serialization preserves all fields', () {
      const original = VocabWord(
        id: 'w_101',
        uid: 'uid_anjana',
        german: 'die Wohnung',
        article: 'die',
        plural: 'die Wohnungen',
        ipa: '/diː ˈvoːnʊŋ/',
        english: 'the apartment',
        nativeLanguageCode: 'ml',
        nativeMeaning: 'അപ്പാർട്ട്മെന്റ്',
        exampleGerman: 'Die Wohnung ist sehr hell.',
        exampleEnglish: 'The apartment is very bright.',
        exampleNative: 'അപ്പാർട്ട്മെന്റ് വളരെ പ്രകാശമുള്ളതാണ്.',
        category: 'Home',
        level: 'A1',
        isVerb: false,
        isFavorite: true,
        isLearned: true,
        needsPractice: false,
        updatedAtMs: 1730000000000,
      );

      final row = vocabWordToSqlRow('uid_anjana', original);
      expect(row['is_favorite'], 1);
      expect(row['is_learned'], 1);
      expect(row['needs_practice'], 0);

      final decoded = vocabWordFromSqlRow(row);
      expect(decoded.id, original.id);
      expect(decoded.uid, original.uid);
      expect(decoded.german, original.german);
      expect(decoded.article, original.article);
      expect(decoded.plural, original.plural);
      expect(decoded.nativeMeaning, original.nativeMeaning);
      expect(decoded.isFavorite, isTrue);
      expect(decoded.isLearned, isTrue);
      expect(decoded.needsPractice, isFalse);
      expect(decoded.updatedAtMs, original.updatedAtMs);
    });

    test('TranslationEntry SQLite row serialization preserves all fields', () {
      const original = TranslationEntry(
        id: 'tr_202',
        detectedDirection: 'en-to-de',
        sourceGerman: 'Good morning',
        germanTranslation: 'Guten Morgen',
        phonetic: '/ˈɡuːtn̩ ˈmɔʁɡn̩/',
        english: 'Good morning',
        englishGrammarNote: 'Noun capitalized.',
        nativeLanguageCode: 'ml',
        nativeLanguageName: 'Malayalam',
        nativeTranslation: 'സുപ്രഭാതം',
        nativeTransliteration: 'Suprabhatham',
        nativeCulturalNote: 'Friendly morning greeting',
        exampleGerman: 'Guten Morgen, wie geht es dir?',
        exampleEnglish: 'Good morning, how are you?',
        exampleNative: 'സുപ്രഭാതം, സുഖമാണോ?',
        isFavorite: true,
        createdAtMs: 1730000001234,
      );

      final row = translationToSqlRow('uid_anjana', original);
      expect(row['is_favorite'], 1);

      final decoded = translationFromSqlRow(row);
      expect(decoded.id, original.id);
      expect(decoded.detectedDirection, original.detectedDirection);
      expect(decoded.germanTranslation, original.germanTranslation);
      expect(decoded.nativeTranslation, original.nativeTranslation);
      expect(decoded.nativeTransliteration, original.nativeTransliteration);
      expect(decoded.isFavorite, isTrue);
      expect(decoded.createdAtMs, original.createdAtMs);
    });
  });

  group('Friends Zone Anonymity & Moderation', () {
    test('generateAnonymousHandle is deterministic & matches firestore.rules regex',
        () {
      final regex = RegExp(r'^GermanLearner_[0-9]{3,4}$');
      final handleA1 = generateAnonymousHandle('uid_student_alpha');
      final handleA2 = generateAnonymousHandle('uid_student_alpha');
      final handleB = generateAnonymousHandle('uid_student_beta');

      expect(regex.hasMatch(handleA1), isTrue);
      expect(regex.hasMatch(handleB), isTrue);
      expect(handleA1, equals(handleA2));
      expect(handleA1, isNot(equals(handleB)));
      expect(handleA1.contains('alpha'), isFalse);
    });

    test('moderateFriendsMessage blocks profanity & strips emails/phones', () {
      final emptyRes = moderateFriendsMessage('   ');
      expect(emptyRes.allowed, isFalse);

      final profanityRes = moderateFriendsMessage('What a bullshit rule');
      expect(profanityRes.allowed, isFalse);
      expect(profanityRes.blockedReason, isNotNull);

      final deProfanity = moderateFriendsMessage('Das ist scheiße');
      expect(deProfanity.allowed, isFalse);

      final piiRes = moderateFriendsMessage(
        'Email me at test.user@example.com or call +49 176 5551234',
      );
      expect(piiRes.allowed, isTrue);
      expect(piiRes.hadPiiRedacted, isTrue);
      expect(piiRes.sanitizedText.contains('test.user@example.com'), isFalse);
      expect(piiRes.sanitizedText.contains('5551234'), isFalse);
      expect(piiRes.sanitizedText, contains('[email hidden]'));
      expect(piiRes.sanitizedText, contains('[phone hidden]'));
    });

    test('FriendsChatMessage Firestore payload satisfies rules contract', () {
      final msg = FriendsChatMessage(
        id: 'fz msg 1!',
        authorUid: 'uid_real_student',
        anonymousHandle: 'GermanLearner_402',
        avatarId: 'owl',
        cefrLevel: 'A1',
        channelId: 'a1_a2',
        messageText: 'Wie sagt man thank you?',
      );

      final payload = msg.toFirestoreCreatePayload('uid_real_student');
      expect(
        payload.keys.toSet(),
        equals({
          'id',
          'authorUid',
          'anonymousHandle',
          'avatarId',
          'cefrLevel',
          'channelId',
          'messageText',
          'reportCount',
          'reportedByUids',
        }),
      );
      expect(payload['id'], 'fz_msg_1_');
      expect(payload['reportCount'], 0);
      expect(payload['reportedByUids'], isEmpty);
      expect(payload.containsKey('email'), isFalse);
      expect(payload.containsKey('phone'), isFalse);
    });
  });
}
