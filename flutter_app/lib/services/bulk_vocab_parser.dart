import '../models/vocab_word.dart';

class BulkVocabParser {
  BulkVocabParser._();

  static final RegExp _bulletPrefix =
      RegExp(r'^(\s*(?:[-*•]+|\d+[.)]|\[\s*\]|\[x\])\s*)+');
  static final RegExp _articlePrefix =
      RegExp(r'^(der|die|das)\s+(.+)$', caseSensitive: false);
  static final RegExp _posSuffix = RegExp(
    r'\s*\((?:noun|verb|adj|adverb|pronoun|masc|fem|neut|m|f|n|pl|singular|plural)\)\s*$',
    caseSensitive: false,
  );

  static String _stripMarkdown(String raw) {
    return raw
        .replaceAll('**', '')
        .replaceAll('__', '')
        .replaceAll('`', '')
        .trim();
  }

  static List<BulkVocabDraft> parsePastedList(
    String rawText, {
    String defaultLevel = 'A1',
  }) {
    final lines = rawText.split(RegExp(r'\r?\n'));
    final drafts = <BulkVocabDraft>[];
    final seen = <String>{};

    for (final originalLine in lines) {
      var line = originalLine.trim();
      if (line.isEmpty) continue;

      // Skip typical ChatGPT header/intro lines ending with ':'
      if (line.endsWith(':') &&
          !line.contains(' - ') &&
          !line.contains(' – ') &&
          !line.contains('\t')) {
        continue;
      }

      line = _stripMarkdown(line.replaceFirst(_bulletPrefix, '').trim());
      if (line.isEmpty) continue;

      String left = line;
      String right = '';

      // Priority separators: tab, spaced dash/en-dash/em-dash, equals, colon
      final sepPatterns = [
        RegExp(r'\t+'),
        RegExp(r'\s+[—–-]\s+'),
        RegExp(r'\s*=\s*'),
        RegExp(r'\s*:\s+'),
      ];

      for (final sep in sepPatterns) {
        final match = sep.firstMatch(line);
        if (match != null) {
          left = line.substring(0, match.start).trim();
          right = line.substring(match.end).trim();
          break;
        }
      }

      // Remove optional inline IPA brackets /.../ or [...] from left term
      var extractedIpa = '';
      final ipaMatch = RegExp(r'(\/[^\/]+\/)').firstMatch(left);
      if (ipaMatch != null) {
        extractedIpa = ipaMatch.group(1) ?? '';
        left = left.replaceFirst(ipaMatch.group(0)!, '').trim();
      }
      left = left.replaceFirst(_posSuffix, '').trim();
      right = right.replaceFirst(_posSuffix, '').trim();

      if (left.isEmpty) continue;

      var article = '';
      var german = left;
      final artMatch = _articlePrefix.firstMatch(left);
      if (artMatch != null) {
        article = artMatch.group(1)!.toLowerCase();
        final nounBody = artMatch.group(2)!.trim();
        german = '$article $nounBody';
      }

      final dedupeKey = german.toLowerCase();
      if (seen.contains(dedupeKey)) continue;
      seen.add(dedupeKey);

      final isVerb = article.isEmpty &&
          right.toLowerCase().startsWith('to ') &&
          (german.toLowerCase().endsWith('en') ||
              german.toLowerCase().endsWith('ern') ||
              german.toLowerCase().endsWith('eln'));

      if (isVerb) {
        article = 'Verb';
      }

      drafts.add(
        BulkVocabDraft(
          rawLine: originalLine.trim(),
          german: german,
          article: article,
          english: right,
          nativeMeaning: right,
          ipa: extractedIpa,
          level: defaultLevel,
          isVerb: isVerb,
          needsLookup: right.isEmpty || article.isEmpty,
        ),
      );
    }

    return drafts;
  }
}
