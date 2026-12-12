import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';
import '../widgets/audio_speed_bar.dart';

class SmartTranslatorScreen extends StatefulWidget {
  const SmartTranslatorScreen({super.key});

  @override
  State<SmartTranslatorScreen> createState() => _SmartTranslatorScreenState();
}

class _SmartTranslatorScreenState extends State<SmartTranslatorScreen> {
  final _inputCtrl = TextEditingController();
  String _direction = 'auto'; // 'auto' | 'en-to-de' | 'de-to-en'

  static const List<String> _samplePhrases = [
    'Ich hätte gern einen Kaffee mit Milch.',
    'Where is the nearest train station?',
    'Entschuldigung, können Sie mir helfen?',
    'Good morning, have a wonderful day!',
  ];

  @override
  void dispose() {
    _inputCtrl.dispose();
    super.dispose();
  }

  void _insertGermanChar(String ch) {
    final text = _inputCtrl.text;
    final sel = _inputCtrl.selection;
    final pos = sel.isValid ? sel.start : text.length;
    final updated = text.substring(0, pos) + ch + text.substring(pos);
    _inputCtrl.value = TextEditingValue(
      text: updated,
      selection: TextSelection.collapsed(offset: pos + ch.length),
    );
  }

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<DeutschMateAppState>();
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final entry = appState.activeTranslation;

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: const [
                    Expanded(
                      child: Text(
                        'Smart Trilingual Translator',
                        style: TextStyle(
                            fontSize: 18, fontWeight: FontWeight.w800),
                      ),
                    ),
                    AudioSpeedBar(),
                  ],
                ),
                const SizedBox(height: 4),
                Text(
                  'Translates German <-> English + ${appState.nativeLanguage.flag} ${appState.nativeLanguage.name} with IPA & grammar notes.',
                  style: TextStyle(
                    fontSize: 12.5,
                    color: isDark
                        ? DeutschMateColors.darkMuted
                        : DeutschMateColors.lightMuted,
                  ),
                ),
                const SizedBox(height: 12),
                Wrap(
                  spacing: 6,
                  children: [
                    ChoiceChip(
                      label: const Text('Auto Detect'),
                      selected: _direction == 'auto',
                      onSelected: (_) => setState(() => _direction = 'auto'),
                    ),
                    ChoiceChip(
                      label: const Text('EN → DE'),
                      selected: _direction == 'en-to-de',
                      onSelected: (_) =>
                          setState(() => _direction = 'en-to-de'),
                    ),
                    ChoiceChip(
                      label: const Text('DE → EN'),
                      selected: _direction == 'de-to-en',
                      onSelected: (_) =>
                          setState(() => _direction = 'de-to-en'),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: ['ä', 'ö', 'ü', 'Ä', 'Ö', 'Ü', 'ß']
                      .map((ch) => ActionChip(
                            visualDensity: VisualDensity.compact,
                            label: Text(ch,
                                style: const TextStyle(
                                    fontWeight: FontWeight.w800)),
                            onPressed: () => _insertGermanChar(ch),
                          ))
                      .toList(),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: _inputCtrl,
                  minLines: 2,
                  maxLines: 4,
                  decoration: InputDecoration(
                    hintText:
                        'Type German or English phrase to translate...',
                    suffixIcon: IconButton(
                      tooltip: 'Clear text',
                      onPressed: () => _inputCtrl.clear(),
                      icon: const Icon(Icons.clear_rounded),
                    ),
                  ),
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: _samplePhrases.map((s) {
                    return ActionChip(
                      label: Text(s, style: const TextStyle(fontSize: 11.5)),
                      onPressed: () {
                        _inputCtrl.text = s;
                        appState.runTranslation(s, direction: _direction);
                      },
                    );
                  }).toList(),
                ),
                const SizedBox(height: 14),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton.icon(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: DeutschMateColors.royalBlue,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 13),
                      shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14)),
                    ),
                    onPressed: appState.isTranslating
                        ? null
                        : () => appState.runTranslation(
                              _inputCtrl.text,
                              direction: _direction,
                            ),
                    icon: appState.isTranslating
                        ? const SizedBox(
                            width: 18,
                            height: 18,
                            child: CircularProgressIndicator(
                                strokeWidth: 2, color: Colors.white),
                          )
                        : const Icon(Icons.translate_rounded),
                    label: Text(
                      appState.isTranslating
                          ? 'Translating...'
                          : 'Translate & Analyze',
                      style: const TextStyle(fontWeight: FontWeight.w800),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
        if (entry != null) ...[
          const SizedBox(height: 14),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(18),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          entry.germanTranslation,
                          style: const TextStyle(
                            fontSize: 20,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                      SpeakButton(
                        text: entry.germanTranslation,
                        utteranceId: 'tr_${entry.id}',
                      ),
                      IconButton(
                        tooltip: 'Toggle Favorite Translation',
                        onPressed: () =>
                            appState.toggleTranslationFavorite(entry.id),
                        icon: Icon(
                          entry.isFavorite
                              ? Icons.star_rounded
                              : Icons.star_border_rounded,
                          color: entry.isFavorite
                              ? DeutschMateColors.amber
                              : Colors.grey,
                        ),
                      ),
                    ],
                  ),
                  if (entry.phonetic.isNotEmpty)
                    Text(
                      entry.phonetic,
                      style: const TextStyle(
                        fontSize: 13,
                        color: DeutschMateColors.royalBlue,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  const Divider(height: 20),
                  Text('English: ${entry.english}',
                      style: const TextStyle(
                          fontSize: 15, fontWeight: FontWeight.w700)),
                  if (entry.nativeLanguageCode != 'en') ...[
                    const SizedBox(height: 6),
                    Text(
                      '${entry.nativeLanguageName}: ${entry.nativeTranslation}',
                      style: const TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w700,
                        color: DeutschMateColors.emerald,
                      ),
                    ),
                  ],
                  if (entry.nativeTransliteration.isNotEmpty) ...[
                    const SizedBox(height: 4),
                    Text(
                      'Transliteration: ${entry.nativeTransliteration}',
                      style: const TextStyle(
                          fontSize: 12.5, fontStyle: FontStyle.italic),
                    ),
                  ],
                  if (entry.englishGrammarNote.isNotEmpty) ...[
                    const SizedBox(height: 10),
                    Text(
                      'Grammar Note: ${entry.englishGrammarNote}',
                      style: const TextStyle(fontSize: 13),
                    ),
                  ],
                  if (entry.exampleGerman.isNotEmpty) ...[
                    const SizedBox(height: 12),
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: isDark
                            ? DeutschMateColors.darkNested
                            : DeutschMateColors.lightSubtle,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Row(
                        children: [
                          Expanded(
                            child: Text(
                              '“${entry.exampleGerman}”\n${entry.exampleEnglish}',
                              style: const TextStyle(fontSize: 13),
                            ),
                          ),
                          SpeakButton(
                            text: entry.exampleGerman,
                            utteranceId: 'tr_ex_${entry.id}',
                            compact: true,
                          ),
                        ],
                      ),
                    ),
                  ],
                  const SizedBox(height: 12),
                  OutlinedButton.icon(
                    onPressed: () {
                      appState.saveTranslationToVocab(entry);
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                            content: Text('Saved to Vocabulary Book!')),
                      );
                    },
                    icon: const Icon(Icons.bookmark_add_rounded, size: 18),
                    label: const Text('Save to Vocabulary Book'),
                  ),
                ],
              ),
            ),
          ),
        ],
        if (appState.translationHistory.isNotEmpty) ...[
          const SizedBox(height: 16),
          const Text(
            'Recent Translations (Firestore Synced)',
            style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 8),
          ...appState.translationHistory.take(10).map((h) {
            return Card(
              child: ListTile(
                onTap: () => appState.selectHistoryTranslation(h),
                title: Text(h.germanTranslation,
                    style: const TextStyle(fontWeight: FontWeight.w700)),
                subtitle: Text('${h.english} · ${h.nativeTranslation}'),
                trailing: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    SpeakButton(
                      text: h.germanTranslation,
                      utteranceId: 'tr_hist_${h.id}',
                      compact: true,
                      label: '',
                    ),
                    IconButton(
                      tooltip: 'Favorite',
                      onPressed: () => appState.toggleTranslationFavorite(h.id),
                      icon: Icon(
                        h.isFavorite
                            ? Icons.star_rounded
                            : Icons.star_border_rounded,
                        size: 20,
                        color: h.isFavorite
                            ? DeutschMateColors.amber
                            : Colors.grey,
                      ),
                    ),
                    IconButton(
                      tooltip: 'Delete translation',
                      onPressed: () =>
                          appState.deleteTranslationFromHistory(h.id),
                      icon: const Icon(Icons.delete_outline_rounded,
                          size: 19, color: Colors.grey),
                    ),
                  ],
                ),
              ),
            );
          }),
        ],
      ],
    );
  }
}
