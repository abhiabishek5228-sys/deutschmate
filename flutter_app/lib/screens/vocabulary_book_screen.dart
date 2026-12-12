import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/vocab_word.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';
import '../widgets/audio_speed_bar.dart';

class VocabularyBookScreen extends StatefulWidget {
  const VocabularyBookScreen({super.key});

  @override
  State<VocabularyBookScreen> createState() => _VocabularyBookScreenState();
}

class _VocabularyBookScreenState extends State<VocabularyBookScreen> {
  String _search = '';
  String _filter = 'all'; // 'all' | 'practice' | 'favorites' | 'mastered'
  String _levelFilter = 'ALL'; // 'ALL' | 'A1'..'C2'
  String _mode = 'list'; // 'list' | 'flashcards' | 'quiz'
  int _flashIdx = 0;
  bool _flashFlipped = false;
  int _quizIdx = 0;
  int? _quizPicked;
  int _quizCorrectCount = 0;
  int _quizAttemptCount = 0;

  Color _articleColor(String article) {
    switch (article.toLowerCase()) {
      case 'der':
        return DeutschMateColors.royalBlue;
      case 'die':
        return DeutschMateColors.vocabNeonRed;
      case 'das':
        return DeutschMateColors.emeraldLight;
      case 'verb':
        return DeutschMateColors.amberLight;
      default:
        return DeutschMateColors.vocabVioletSoft;
    }
  }

  List<VocabWord> _filtered(List<VocabWord> all) {
    final q = _search.trim().toLowerCase();
    return all.where((w) {
      if (_filter == 'practice' && !w.needsPractice) return false;
      if (_filter == 'favorites' && !w.isFavorite) return false;
      if (_filter == 'mastered' && !w.isLearned) return false;
      if (_levelFilter != 'ALL' && w.level.toUpperCase() != _levelFilter) {
        return false;
      }
      if (q.isNotEmpty) {
        return w.german.toLowerCase().contains(q) ||
            w.english.toLowerCase().contains(q) ||
            w.nativeMeaning.toLowerCase().contains(q);
      }
      return true;
    }).toList();
  }

  Future<void> _openWordEditorModal(
    DeutschMateAppState appState, {
    VocabWord? existing,
  }) async {
    final germanCtrl = TextEditingController(text: existing?.german ?? '');
    final englishCtrl = TextEditingController(text: existing?.english ?? '');
    final exampleCtrl =
        TextEditingController(text: existing?.exampleGerman ?? '');
    final nativeCtrl =
        TextEditingController(text: existing?.nativeMeaning ?? '');
    var article = existing != null &&
            ['der', 'die', 'das', 'Verb', ''].contains(existing.article)
        ? existing.article
        : (existing == null ? 'der' : '');
    var level = existing?.level ?? appState.activeLevel.code;
    if (!['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].contains(level)) {
      level = 'A1';
    }
    var loadingAi = false;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: DeutschMateColors.vocabCard,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return StatefulBuilder(
          builder: (ctx, setSheetState) {
            return Padding(
              padding: EdgeInsets.fromLTRB(
                20,
                18,
                20,
                MediaQuery.of(ctx).viewInsets.bottom + 24,
              ),
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      children: [
                        Text(
                          existing == null
                              ? '+ Add Vocabulary Word'
                              : 'Edit Vocabulary Word',
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 17,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const Spacer(),
                        TextButton.icon(
                          onPressed: loadingAi
                              ? null
                              : () async {
                                  final w = germanCtrl.text.trim();
                                  if (w.isEmpty) return;
                                  setSheetState(() => loadingAi = true);
                                  try {
                                    final res = await appState
                                        .autofillSingleVocab(w, level);
                                    if (res != null) {
                                      setSheetState(() {
                                        germanCtrl.text =
                                            (res['german'] as String?) ?? w;
                                        englishCtrl.text =
                                            (res['english'] as String?) ?? '';
                                        nativeCtrl.text =
                                            (res['nativeMeaning'] as String?) ??
                                                '';
                                        exampleCtrl.text =
                                            (res['exampleGerman'] as String?) ??
                                                '';
                                        final a =
                                            (res['article'] as String?) ?? '';
                                        if (['der', 'die', 'das', 'Verb', '']
                                            .contains(a)) {
                                          article = a;
                                        }
                                      });
                                    }
                                  } catch (_) {} finally {
                                    setSheetState(() => loadingAi = false);
                                  }
                                },
                          icon: loadingAi
                              ? const SizedBox(
                                  width: 14,
                                  height: 14,
                                  child:
                                      CircularProgressIndicator(strokeWidth: 2),
                                )
                              : const Icon(Icons.auto_awesome_rounded,
                                  size: 16,
                                  color: DeutschMateColors.vocabVioletText),
                          label: const Text(
                            'Auto-fill with AI',
                            style: TextStyle(
                                color: DeutschMateColors.vocabVioletText),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    TextField(
                      controller: germanCtrl,
                      style: const TextStyle(color: Colors.white),
                      decoration: const InputDecoration(
                        labelText: 'German Word (e.g. die Wohnung)',
                        labelStyle:
                            TextStyle(color: DeutschMateColors.vocabVioletText),
                      ),
                    ),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Expanded(
                          child: DropdownButtonFormField<String>(
                            value: article,
                            dropdownColor: DeutschMateColors.vocabCard,
                            style: const TextStyle(color: Colors.white),
                            decoration:
                                const InputDecoration(labelText: 'Article'),
                            items: const [
                              DropdownMenuItem(value: 'der', child: Text('der')),
                              DropdownMenuItem(value: 'die', child: Text('die')),
                              DropdownMenuItem(value: 'das', child: Text('das')),
                              DropdownMenuItem(
                                  value: 'Verb', child: Text('Verb')),
                              DropdownMenuItem(value: '', child: Text('None')),
                            ],
                            onChanged: (v) =>
                                setSheetState(() => article = v ?? ''),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: DropdownButtonFormField<String>(
                            value: level,
                            dropdownColor: DeutschMateColors.vocabCard,
                            style: const TextStyle(color: Colors.white),
                            decoration:
                                const InputDecoration(labelText: 'CEFR Level'),
                            items: const ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
                                .map((l) =>
                                    DropdownMenuItem(value: l, child: Text(l)))
                                .toList(),
                            onChanged: (v) =>
                                setSheetState(() => level = v ?? 'A1'),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    TextField(
                      controller: englishCtrl,
                      style: const TextStyle(color: Colors.white),
                      decoration: const InputDecoration(
                        labelText: 'English Meaning',
                        labelStyle:
                            TextStyle(color: DeutschMateColors.vocabVioletText),
                      ),
                    ),
                    const SizedBox(height: 10),
                    if (appState.profile.nativeLanguageCode != 'en') ...[
                      TextField(
                        controller: nativeCtrl,
                        style: const TextStyle(color: Colors.white),
                        decoration: InputDecoration(
                          labelText:
                              '${appState.nativeLanguage.name} Meaning (Optional)',
                          labelStyle: const TextStyle(
                              color: DeutschMateColors.vocabVioletText),
                        ),
                      ),
                      const SizedBox(height: 10),
                    ],
                    TextField(
                      controller: exampleCtrl,
                      style: const TextStyle(color: Colors.white),
                      decoration: const InputDecoration(
                        labelText: 'Optional German Example Sentence',
                        labelStyle:
                            TextStyle(color: DeutschMateColors.vocabVioletText),
                      ),
                    ),
                    const SizedBox(height: 14),
                    ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: DeutschMateColors.vocabNeonRed,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                      ),
                      onPressed: () {
                        final g = germanCtrl.text.trim();
                        final en = englishCtrl.text.trim();
                        final nat = nativeCtrl.text.trim();
                        if (g.isEmpty) return;
                        final word = VocabWord(
                          id: existing?.id ??
                              'custom_${DateTime.now().millisecondsSinceEpoch}',
                          uid: appState.profile.uid,
                          german: g,
                          article: article,
                          ipa: existing?.ipa ?? '',
                          english: en.isEmpty ? 'Custom word' : en,
                          nativeLanguageCode:
                              appState.profile.nativeLanguageCode,
                          nativeMeaning: nat.isNotEmpty
                              ? nat
                              : (en.isEmpty ? 'Custom word' : en),
                          exampleGerman: exampleCtrl.text.trim(),
                          exampleEnglish: existing?.exampleEnglish ?? '',
                          category: existing?.category ?? 'Personal',
                          level: level,
                          isVerb: article == 'Verb',
                          isFavorite: existing?.isFavorite ?? false,
                          isLearned: existing?.isLearned ?? false,
                          needsPractice: existing?.needsPractice ?? true,
                        );
                        appState.addOrUpdateVocabWord(
                          word,
                          isCoreEdit: existing != null,
                        );
                        Navigator.of(ctx).pop();
                      },
                      child: Text(
                        existing == null
                            ? 'Save Word to Deck'
                            : 'Save Changes',
                        style: const TextStyle(fontWeight: FontWeight.w800),
                      ),
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );
    germanCtrl.dispose();
    englishCtrl.dispose();
    exampleCtrl.dispose();
    nativeCtrl.dispose();
  }

  Future<void> _openBulkPasteModal(DeutschMateAppState appState) async {
    final pasteCtrl = TextEditingController();
    List<BulkVocabDraft> preview = [];
    bool enriching = false;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: DeutschMateColors.vocabCard,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return StatefulBuilder(
          builder: (ctx, setSheetState) {
            return Padding(
              padding: EdgeInsets.fromLTRB(
                20,
                18,
                20,
                MediaQuery.of(ctx).viewInsets.bottom + 24,
              ),
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Text(
                      'Paste List / Bulk Import (ChatGPT Ready)',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 16.5,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(height: 6),
                    const Text(
                      'Paste lines like "die Wohnung - apartment" or "1. **das Fenster** - window".',
                      style: TextStyle(
                          fontSize: 12,
                          color: DeutschMateColors.vocabVioletText),
                    ),
                    const SizedBox(height: 10),
                    TextField(
                      controller: pasteCtrl,
                      minLines: 4,
                      maxLines: 7,
                      style: const TextStyle(color: Colors.white),
                      decoration: const InputDecoration(
                        hintText:
                            '1. die Wohnung - apartment\n2. der Schlüssel - key\n3. bestellen - to order',
                      ),
                      onChanged: (v) {
                        setSheetState(() {
                          preview = appState.parseBulkVocab(v);
                        });
                      },
                    ),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Text(
                          '${preview.length} words detected',
                          style: const TextStyle(
                            color: DeutschMateColors.vocabVioletText,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const Spacer(),
                        if (preview.isNotEmpty)
                          TextButton.icon(
                            onPressed: enriching
                                ? null
                                : () async {
                                    setSheetState(() => enriching = true);
                                    try {
                                      final updated = await appState
                                          .enrichBulkDraftsWithAi(preview);
                                      setSheetState(() => preview = updated);
                                    } catch (_) {} finally {
                                      setSheetState(() => enriching = false);
                                    }
                                  },
                            icon: const Icon(Icons.auto_awesome_rounded,
                                size: 16),
                            label: Text(
                                enriching ? 'Enriching...' : 'AI Enrich All'),
                          ),
                      ],
                    ),
                    if (preview.isNotEmpty) ...[
                      const SizedBox(height: 6),
                      ...preview.take(8).map((d) => ListTile(
                            dense: true,
                            contentPadding: EdgeInsets.zero,
                            title: Text(
                              d.german,
                              style: const TextStyle(
                                  color: Colors.white,
                                  fontWeight: FontWeight.w700),
                            ),
                            subtitle: Text(
                              d.english.isEmpty
                                  ? 'Needs AI lookup'
                                  : d.english,
                              style: const TextStyle(
                                  color: DeutschMateColors.vocabVioletText),
                            ),
                            trailing: Text(
                              d.article.isEmpty ? d.level : d.article,
                              style: const TextStyle(
                                  color: DeutschMateColors.vocabNeonRed,
                                  fontWeight: FontWeight.w700),
                            ),
                          )),
                      const SizedBox(height: 10),
                      ElevatedButton(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: DeutschMateColors.vocabViolet,
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(vertical: 14),
                        ),
                        onPressed: () {
                          appState.importBulkDrafts(preview);
                          Navigator.of(ctx).pop();
                        },
                        child: Text(
                          'Import ${preview.length} Words to Deck',
                          style: const TextStyle(fontWeight: FontWeight.w800),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            );
          },
        );
      },
    );
    pasteCtrl.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<DeutschMateAppState>();
    final deck = _filtered(appState.vocabWords);
    final practiceDeck =
        appState.vocabWords.where((w) => w.needsPractice).toList();

    return Container(
      color: DeutschMateColors.vocabBlack,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
        children: [
          // Signature Neon Red / Black / Violet Header
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              color: DeutschMateColors.vocabCard,
              borderRadius: BorderRadius.circular(22),
              border: Border.all(
                color: DeutschMateColors.vocabViolet.withValues(alpha: 0.45),
              ),
              boxShadow: [
                BoxShadow(
                  color: DeutschMateColors.vocabNeonRed.withValues(alpha: 0.14),
                  blurRadius: 18,
                ),
              ],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  alignment: WrapAlignment.spaceBetween,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: const [
                    Text(
                      'Vocabulary Book · Neon Deck',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 19,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    AudioSpeedBar(neonStyle: true),
                  ],
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    ElevatedButton.icon(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: DeutschMateColors.vocabNeonRed,
                        foregroundColor: Colors.white,
                      ),
                      onPressed: () => _openWordEditorModal(appState),
                      icon: const Icon(Icons.add_rounded, size: 18),
                      label: const Text('+ Add Word'),
                    ),
                    OutlinedButton.icon(
                      style: OutlinedButton.styleFrom(
                        foregroundColor: DeutschMateColors.vocabVioletText,
                        side: const BorderSide(
                            color: DeutschMateColors.vocabVioletSoft),
                      ),
                      onPressed: () => _openBulkPasteModal(appState),
                      icon: const Icon(Icons.playlist_add_rounded, size: 18),
                      label: const Text('Paste List / Import'),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                TextField(
                  style: const TextStyle(color: Colors.white),
                  decoration: InputDecoration(
                    filled: true,
                    fillColor: DeutschMateColors.vocabBlack,
                    hintText: 'Search German, English, or native meaning...',
                    hintStyle: const TextStyle(
                        color: DeutschMateColors.vocabVioletText),
                    prefixIcon: const Icon(Icons.search_rounded,
                        color: DeutschMateColors.vocabVioletText),
                    isDense: true,
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: const BorderSide(
                          color: DeutschMateColors.vocabViolet),
                    ),
                  ),
                  onChanged: (v) => setState(() => _search = v),
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    ChoiceChip(
                      label: Text('Deck (${appState.vocabWords.length})'),
                      selected: _mode == 'list',
                      onSelected: (_) => setState(() => _mode = 'list'),
                    ),
                    ChoiceChip(
                      label: const Text('Flashcards'),
                      selected: _mode == 'flashcards',
                      onSelected: (_) => setState(() {
                        _mode = 'flashcards';
                        _flashIdx = 0;
                        _flashFlipped = false;
                      }),
                    ),
                    ChoiceChip(
                      label: Text('Practice Quiz (${practiceDeck.length})'),
                      selected: _mode == 'quiz',
                      onSelected: (_) => setState(() {
                        _mode = 'quiz';
                        _quizIdx = 0;
                        _quizPicked = null;
                      }),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          if (_mode == 'list') ...[
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: [
                FilterChip(
                  label: const Text('All'),
                  selected: _filter == 'all',
                  onSelected: (_) => setState(() => _filter = 'all'),
                ),
                FilterChip(
                  label: const Text('Needs Practice'),
                  selected: _filter == 'practice',
                  onSelected: (_) => setState(() => _filter = 'practice'),
                ),
                FilterChip(
                  label: const Text('Favorites'),
                  selected: _filter == 'favorites',
                  onSelected: (_) => setState(() => _filter = 'favorites'),
                ),
                FilterChip(
                  label: const Text('Mastered'),
                  selected: _filter == 'mastered',
                  onSelected: (_) => setState(() => _filter = 'mastered'),
                ),
              ],
            ),
            const SizedBox(height: 6),
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: ['ALL', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((lvl) {
                  return Padding(
                    padding: const EdgeInsets.only(right: 6),
                    child: ChoiceChip(
                      visualDensity: VisualDensity.compact,
                      label: Text(lvl),
                      selected: _levelFilter == lvl,
                      onSelected: (_) => setState(() => _levelFilter = lvl),
                    ),
                  );
                }).toList(),
              ),
            ),
            const SizedBox(height: 10),
            if (deck.isEmpty)
              const Padding(
                padding: EdgeInsets.all(24),
                child: Center(
                  child: Text(
                    'No words match the active search or filter.',
                    style: TextStyle(color: Colors.white70),
                  ),
                ),
              ),
            ...deck.map((w) {
              final accent = _articleColor(w.article);
              return Container(
                margin: const EdgeInsets.only(bottom: 10),
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: DeutschMateColors.vocabCard,
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(color: accent.withValues(alpha: 0.4)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 8, vertical: 3),
                          decoration: BoxDecoration(
                            color: accent.withValues(alpha: 0.16),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            '${w.article.isEmpty ? w.level : w.article} · ${w.level}',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                              color: accent,
                            ),
                          ),
                        ),
                        const Spacer(),
                        SpeakButton(
                          text: w.german,
                          utteranceId: 'v_${w.id}',
                          compact: true,
                          neonStyle: true,
                        ),
                        IconButton(
                          tooltip: 'Favorite',
                          icon: Icon(
                            w.isFavorite
                                ? Icons.star_rounded
                                : Icons.star_border_rounded,
                            color: w.isFavorite
                                ? DeutschMateColors.amberLight
                                : DeutschMateColors.vocabVioletText,
                          ),
                          onPressed: () => appState.toggleVocabFavorite(w.id),
                        ),
                        IconButton(
                          tooltip: 'Edit word',
                          icon: const Icon(
                            Icons.edit_outlined,
                            size: 19,
                            color: DeutschMateColors.vocabVioletText,
                          ),
                          onPressed: () =>
                              _openWordEditorModal(appState, existing: w),
                        ),
                        IconButton(
                          tooltip: 'Delete word',
                          icon: const Icon(
                            Icons.delete_outline_rounded,
                            size: 19,
                            color: Colors.white54,
                          ),
                          onPressed: () => appState.deleteVocabWord(w.id),
                        ),
                      ],
                    ),
                    Text(
                      w.german,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    Text(
                      '${w.english}${w.ipa.isNotEmpty ? ' · ${w.ipa}' : ''}',
                      style: const TextStyle(
                        color: DeutschMateColors.vocabVioletText,
                        fontSize: 13.5,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    if (w.nativeMeaning.isNotEmpty &&
                        w.nativeMeaning != w.english)
                      Padding(
                        padding: const EdgeInsets.only(top: 2),
                        child: Text(
                          w.nativeMeaning,
                          style: const TextStyle(
                            color: DeutschMateColors.emeraldLight,
                            fontSize: 12.5,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    if (w.exampleGerman.isNotEmpty) ...[
                      const SizedBox(height: 6),
                      Text(
                        '“${w.exampleGerman}”',
                        style: const TextStyle(
                          color: Colors.white70,
                          fontSize: 12.5,
                          fontStyle: FontStyle.italic,
                        ),
                      ),
                    ],
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      children: [
                        TextButton.icon(
                          onPressed: () =>
                              appState.toggleVocabNeedsPractice(w.id),
                          icon: Icon(
                            w.needsPractice
                                ? Icons.flag_rounded
                                : Icons.outlined_flag_rounded,
                            size: 16,
                            color: w.needsPractice
                                ? DeutschMateColors.vocabNeonRed
                                : Colors.white54,
                          ),
                          label: Text(
                            w.needsPractice
                                ? 'Needs Practice'
                                : 'Mark Practice',
                            style: TextStyle(
                              fontSize: 12,
                              color: w.needsPractice
                                  ? DeutschMateColors.vocabNeonRed
                                  : Colors.white70,
                            ),
                          ),
                        ),
                        TextButton.icon(
                          onPressed: () =>
                              appState.markVocabLearned(w.id, !w.isLearned),
                          icon: Icon(
                            w.isLearned
                                ? Icons.check_circle_rounded
                                : Icons.check_circle_outline_rounded,
                            size: 16,
                            color: w.isLearned
                                ? DeutschMateColors.emeraldLight
                                : Colors.white54,
                          ),
                          label: Text(
                            w.isLearned ? 'Mastered' : 'Mark Mastered',
                            style: TextStyle(
                              fontSize: 12,
                              color: w.isLearned
                                  ? DeutschMateColors.emeraldLight
                                  : Colors.white70,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              );
            }),
          ] else if (_mode == 'flashcards') ...[
            if (deck.isEmpty)
              const Center(
                child: Padding(
                  padding: EdgeInsets.all(32),
                  child: Text('No cards match this filter.',
                      style: TextStyle(color: Colors.white70)),
                ),
              )
            else
              Builder(builder: (_) {
                final card = deck[_flashIdx % deck.length];
                return InkWell(
                  onTap: () => setState(() => _flashFlipped = !_flashFlipped),
                  child: Container(
                    padding: const EdgeInsets.all(28),
                    decoration: BoxDecoration(
                      color: DeutschMateColors.vocabCard,
                      borderRadius: BorderRadius.circular(24),
                      border: Border.all(
                          color: DeutschMateColors.vocabVioletSoft, width: 1.5),
                    ),
                    child: Column(
                      children: [
                        Text(
                          'Card ${(_flashIdx % deck.length) + 1} / ${deck.length} · Tap to flip',
                          style: const TextStyle(
                              color: DeutschMateColors.vocabVioletText,
                              fontSize: 12),
                        ),
                        const SizedBox(height: 18),
                        Text(
                          _flashFlipped ? card.english : card.german,
                          textAlign: TextAlign.center,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 26,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(height: 10),
                        Text(
                          _flashFlipped ? card.exampleGerman : card.ipa,
                          textAlign: TextAlign.center,
                          style: const TextStyle(
                              color: DeutschMateColors.vocabVioletText),
                        ),
                        const SizedBox(height: 20),
                        Wrap(
                          spacing: 10,
                          runSpacing: 8,
                          alignment: WrapAlignment.center,
                          children: [
                            SpeakButton(
                              text: card.german,
                              utteranceId: 'flash_${card.id}',
                              neonStyle: true,
                            ),
                            OutlinedButton.icon(
                              style: OutlinedButton.styleFrom(
                                foregroundColor: DeutschMateColors.emeraldLight,
                                side: const BorderSide(
                                    color: DeutschMateColors.emeraldLight),
                              ),
                              onPressed: () {
                                appState.markVocabLearned(
                                    card.id, !card.isLearned);
                              },
                              icon: Icon(
                                card.isLearned
                                    ? Icons.check_circle_rounded
                                    : Icons.check_circle_outline_rounded,
                                size: 17,
                              ),
                              label: Text(card.isLearned ? 'Mastered' : 'Master'),
                            ),
                            ElevatedButton(
                              style: ElevatedButton.styleFrom(
                                backgroundColor: DeutschMateColors.vocabNeonRed,
                                foregroundColor: Colors.white,
                              ),
                              onPressed: () => setState(() {
                                _flashIdx++;
                                _flashFlipped = false;
                              }),
                              child: const Text('Next Card →'),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                );
              }),
          ] else ...[
            if (practiceDeck.isEmpty)
              const Center(
                child: Padding(
                  padding: EdgeInsets.all(32),
                  child: Text(
                    'Mark words with "Needs Practice" to quiz them here.',
                    style: TextStyle(color: Colors.white70),
                  ),
                ),
              )
            else
              Builder(builder: (_) {
                final target = practiceDeck[_quizIdx % practiceDeck.length];
                final distractors = appState.vocabWords
                    .where((w) => w.id != target.id)
                    .take(3)
                    .toList();
                final choices = [target, ...distractors]
                  ..sort((a, b) => a.german.compareTo(b.german));
                return Container(
                  padding: const EdgeInsets.all(20),
                  decoration: BoxDecoration(
                    color: DeutschMateColors.vocabCard,
                    borderRadius: BorderRadius.circular(22),
                    border:
                        Border.all(color: DeutschMateColors.vocabVioletSoft),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Row(
                        children: [
                          const Text(
                            'NEEDS PRACTICE QUIZ (4-CHOICE)',
                            style: TextStyle(
                              color: DeutschMateColors.vocabNeonRed,
                              fontSize: 11.5,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                          const Spacer(),
                          Text(
                            'Score: $_quizCorrectCount/$_quizAttemptCount',
                            style: const TextStyle(
                              color: DeutschMateColors.emeraldLight,
                              fontSize: 12,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 10),
                      Text(
                        'What is the German word for "${target.english}"?',
                        style: const TextStyle(
                            color: Colors.white,
                            fontSize: 18,
                            fontWeight: FontWeight.w800),
                      ),
                      const SizedBox(height: 14),
                      ...List.generate(choices.length, (i) {
                        final opt = choices[i];
                        final isRight = opt.id == target.id;
                        final picked = _quizPicked == i;
                        return Padding(
                          padding: const EdgeInsets.only(bottom: 8),
                          child: OutlinedButton(
                            style: OutlinedButton.styleFrom(
                              foregroundColor: Colors.white,
                              backgroundColor: _quizPicked != null
                                  ? (isRight
                                      ? DeutschMateColors.emerald
                                          .withValues(alpha: 0.35)
                                      : (picked
                                          ? DeutschMateColors.vocabNeonRed
                                              .withValues(alpha: 0.35)
                                          : null))
                                  : null,
                            ),
                            onPressed: _quizPicked != null
                                ? null
                                : () {
                                    setState(() {
                                      _quizPicked = i;
                                      _quizAttemptCount++;
                                      if (isRight) _quizCorrectCount++;
                                    });
                                    if (isRight) {
                                      appState.markVocabLearned(
                                          target.id, true);
                                    }
                                  },
                            child: Text(opt.german),
                          ),
                        );
                      }),
                      if (_quizPicked != null)
                        ElevatedButton(
                          style: ElevatedButton.styleFrom(
                            backgroundColor: DeutschMateColors.vocabViolet,
                            foregroundColor: Colors.white,
                          ),
                          onPressed: () => setState(() {
                            _quizIdx++;
                            _quizPicked = null;
                          }),
                          child: const Text('Next Quiz Word →'),
                        ),
                    ],
                  ),
                );
              }),
          ],
        ],
      ),
    );
  }
}
