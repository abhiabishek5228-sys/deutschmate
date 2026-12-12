import 'package:deutschmate/utils/pronunciation_utils.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('German Pronunciation Alignment & Waveform Utilities', () {
    test('Tokenizes German text stripping punctuation and preserving umlauts',
        () {
      final tokens = tokenizeGermanWords(
        'Guten Morgen! Ich hätte gern einen Kaffee mit Milch, bitte.',
      );
      expect(
        tokens,
        equals([
          'guten',
          'morgen',
          'ich',
          'hätte',
          'gern',
          'einen',
          'kaffee',
          'mit',
          'milch',
          'bitte',
        ]),
      );
    });

    test('Computes Levenshtein distance accurately', () {
      expect(levenshteinDistance('straße', 'straße'), 0);
      expect(levenshteinDistance('hätte', 'hatte'), 1);
      expect(levenshteinDistance('', 'abc'), 3);
    });

    test('compareGermanPronunciation detects matched, close, missing & extra words',
        () {
      final res = compareGermanPronunciation(
        'Guten Morgen! Ich hätte gern Kaffee.',
        'Guten Morgen ich hatte einen Kaffe bitte',
      );

      expect(res.hasSpeech, isTrue);
      expect(res.words.any((w) => w.word == 'guten' && w.status == WordMatchStatus.matched), isTrue);
      expect(res.words.any((w) => w.word == 'hätte' && w.status == WordMatchStatus.close), isTrue);
      expect(res.words.any((w) => w.word == 'gern' && w.status == WordMatchStatus.missing), isTrue);
      expect(res.words.any((w) => w.word == 'bitte' && w.status == WordMatchStatus.extra), isTrue);
      expect(res.wordMatchScore, inInclusiveRange(50, 90));
    });

    test('compareGermanPronunciation returns 0% NoSpeech when transcript empty',
        () {
      final res = compareGermanPronunciation('Guten Morgen', '   ');
      expect(res.hasSpeech, isFalse);
      expect(res.wordMatchScore, 0);
      expect(res.completenessScore, 0);
      expect(res.words.length, 2);
      expect(res.words.every((w) => w.status == WordMatchStatus.missing), isTrue);
    });

    test('Waveform normalization & rolling buffer maintain fixed bar count', () {
      final idle = createIdleWaveform();
      expect(idle.length, waveBarCount);
      expect(idle.every((v) => v == 0.12), isTrue);

      final loud = normalizeAmplitudeDbTo01(-4.0);
      final quiet = normalizeAmplitudeDbTo01(-52.0);
      expect(loud, greaterThan(0.9));
      expect(quiet, lessThanOrEqualTo(0.2));

      final next = pushRollingWaveformSample(idle, loud);
      expect(next.length, waveBarCount);
      expect(next.last, equals(loud));
    });
  });
}
