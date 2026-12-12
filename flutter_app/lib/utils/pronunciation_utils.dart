import 'dart:math' as math;

enum WordMatchStatus { matched, close, missing, extra }

class WordPronunciationMatch {
  final String word;
  final String? heardWord;
  final WordMatchStatus status;
  final int score;

  const WordPronunciationMatch({
    required this.word,
    this.heardWord,
    required this.status,
    required this.score,
  });
}

class PronunciationComparisonSummary {
  final String recognizedText;
  final String referenceText;
  final int wordMatchScore;
  final int completenessScore;
  final List<WordPronunciationMatch> words;
  final bool hasSpeech;

  const PronunciationComparisonSummary({
    required this.recognizedText,
    required this.referenceText,
    required this.wordMatchScore,
    required this.completenessScore,
    required this.words,
    required this.hasSpeech,
  });
}

const int waveBarCount = 28;

List<String> tokenizeGermanWords(String input) {
  final cleaned = input
      .toLowerCase()
      .replaceAll(RegExp(r'[.,!?;:„“"()\[\]{}—–\-¡¿…]'), ' ')
      .trim();
  if (cleaned.isEmpty) return const [];
  return cleaned
      .split(RegExp(r'\s+'))
      .map((w) => w.trim())
      .where((w) => w.isNotEmpty)
      .toList();
}

int levenshteinDistance(String a, String b) {
  if (a == b) return 0;
  if (a.isEmpty) return b.length;
  if (b.isEmpty) return a.length;

  final prev = List<int>.generate(b.length + 1, (i) => i);
  for (int i = 1; i <= a.length; i++) {
    int diag = prev[0];
    prev[0] = i;
    for (int j = 1; j <= b.length; j++) {
      final temp = prev[j];
      if (a.codeUnitAt(i - 1) == b.codeUnitAt(j - 1)) {
        prev[j] = diag;
      } else {
        final del = prev[j] + 1;
        final ins = prev[j - 1] + 1;
        final sub = diag + 1;
        prev[j] = math.min(math.min(del, ins), sub);
      }
      diag = temp;
    }
  }
  return prev[b.length];
}

PronunciationComparisonSummary compareGermanPronunciation(
  String referenceText,
  String recognizedText,
) {
  final refTokens = tokenizeGermanWords(referenceText);
  final hypTokens = tokenizeGermanWords(recognizedText);

  if (refTokens.isEmpty || hypTokens.isEmpty) {
    return PronunciationComparisonSummary(
      recognizedText: recognizedText.trim(),
      referenceText: referenceText.trim(),
      wordMatchScore: 0,
      completenessScore: 0,
      words: refTokens
          .map(
            (w) => WordPronunciationMatch(
              word: w,
              status: WordMatchStatus.missing,
              score: 0,
            ),
          )
          .toList(),
      hasSpeech: hypTokens.isNotEmpty,
    );
  }

  final usedHyp = <int>{};
  final wordMatches = <WordPronunciationMatch>[];
  int matchedCount = 0;
  int scoreSum = 0;

  for (int i = 0; i < refTokens.length; i++) {
    final ref = refTokens[i];
    int bestIdx = -1;
    int bestScore = -1;

    for (int j = 0; j < hypTokens.length; j++) {
      if (usedHyp.contains(j)) continue;
      final hyp = hypTokens[j];
      if (ref == hyp) {
        bestIdx = j;
        bestScore = 100;
        break;
      }
      final dist = levenshteinDistance(ref, hyp);
      final maxLen = math.max(ref.length, hyp.length);
      final sim = (((maxLen - dist) / maxLen) * 100).round();
      if (sim > bestScore) {
        bestScore = sim;
        bestIdx = j;
      }
    }

    if (bestIdx != -1 && bestScore >= 60) {
      usedHyp.add(bestIdx);
      final status =
          bestScore == 100 ? WordMatchStatus.matched : WordMatchStatus.close;
      if (bestScore >= 75) matchedCount++;
      scoreSum += bestScore;
      wordMatches.add(
        WordPronunciationMatch(
          word: ref,
          heardWord: hypTokens[bestIdx],
          status: status,
          score: bestScore,
        ),
      );
    } else {
      wordMatches.add(
        WordPronunciationMatch(
          word: ref,
          status: WordMatchStatus.missing,
          score: 0,
        ),
      );
    }
  }

  for (int j = 0; j < hypTokens.length; j++) {
    if (!usedHyp.contains(j)) {
      wordMatches.add(
        WordPronunciationMatch(
          word: hypTokens[j],
          heardWord: hypTokens[j],
          status: WordMatchStatus.extra,
          score: 0,
        ),
      );
    }
  }

  final wordMatchScore = (scoreSum / refTokens.length).round();
  final completenessScore = ((matchedCount / refTokens.length) * 100).round();

  return PronunciationComparisonSummary(
    recognizedText: recognizedText.trim(),
    referenceText: referenceText.trim(),
    wordMatchScore: wordMatchScore,
    completenessScore: completenessScore,
    words: wordMatches,
    hasSpeech: true,
  );
}

List<double> createIdleWaveform({int barCount = waveBarCount}) {
  final safeCount = math.max(1, barCount);
  return List<double>.filled(safeCount, 0.12);
}

/// Normalizes a microphone decibel amplitude (typically -60..0 dBFS)
/// into a 0.12..1.0 speech waveform bar height.
double normalizeAmplitudeDbTo01(
  double dbCurrent, {
  double minDb = -52.0,
  double maxDb = -4.0,
}) {
  if (dbCurrent.isNaN || dbCurrent.isInfinite) return 0.12;
  final span = (maxDb - minDb).abs() < 1 ? 48.0 : (maxDb - minDb);
  final linear = ((dbCurrent - minDb) / span).clamp(0.0, 1.0);
  // Slight vocal-boost power curve so normal speaking reads clearly
  final boosted = math.pow(linear, 0.72) * 0.96 + 0.08;
  return double.parse(boosted.clamp(0.12, 1.0).toStringAsFixed(3));
}

List<double> pushRollingWaveformSample(
  List<double> prevBars,
  double level01, {
  int barCount = waveBarCount,
}) {
  final safeCount = math.max(1, barCount);
  final base = prevBars.length == safeCount
      ? prevBars
      : createIdleWaveform(barCount: safeCount);
  final clamped =
      double.parse(level01.clamp(0.12, 1.0).toStringAsFixed(3));
  return [...base.skip(1), clamped];
}

List<String> buildFocusSoundHints(
  List<WordPronunciationMatch> words,
  bool hasSpeech,
) {
  final flagged = words
      .where(
        (w) =>
            w.status == WordMatchStatus.missing ||
            w.status == WordMatchStatus.close,
      )
      .map((w) {
        if (w.status == WordMatchStatus.close &&
            (w.heardWord ?? '').isNotEmpty) {
          return 'Check "${w.word}" (heard "${w.heardWord}")';
        }
        return 'Articulate "${w.word}" clearly';
      })
      .take(4)
      .toList();

  if (flagged.isNotEmpty) return flagged;
  if (hasSpeech) {
    return const [
      'Great clarity! Next, match German sentence stress and crisp final consonants (-t, -d, -ch).',
    ];
  }
  return const [
    'Speak 15–20 cm from your device microphone at a steady pace.',
  ];
}
