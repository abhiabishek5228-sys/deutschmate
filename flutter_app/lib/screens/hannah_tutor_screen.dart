import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../data/seed_tutors.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';
import '../widgets/audio_speed_bar.dart';
import '../widgets/tutor_avatar_painter.dart';

class HannahTutorScreen extends StatefulWidget {
  const HannahTutorScreen({super.key});

  @override
  State<HannahTutorScreen> createState() => _HannahTutorScreenState();
}

class _HannahTutorScreenState extends State<HannahTutorScreen> {
  final _questionCtrl = TextEditingController();
  final Map<String, int?> _activitySelections = {};
  bool _showMatrix = true;

  @override
  void dispose() {
    _questionCtrl.dispose();
    super.dispose();
  }

  static const List<List<String>> _caseMatrixRows = [
    ['Nominativ (Wer?)', 'der / ein', 'die / eine', 'das / ein', 'die / keine'],
    ['Akkusativ (Wen?)', 'den / einen', 'die / eine', 'das / ein', 'die / keine'],
    ['Dativ (Wem?)', 'dem / einem', 'der / einer', 'dem / einem', 'den / keinen (+n)'],
    ['Genitiv (Wessen?)', 'des / eines (+s)', 'der / einer', 'des / eines (+s)', 'der / keiner'],
  ];

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<DeutschMateAppState>();
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final topic = hannahGrammarTopics.firstWhere(
      (t) => t.id == appState.activeGrammarTopicId,
      orElse: () => hannahGrammarTopics.first,
    );

    final allActivitiesAnsweredCorrectly = topic.activities.every(
      (a) => _activitySelections[a.id] == a.correctIndex,
    );

    return Stack(
      children: [
        ListView(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 88),
          children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Row(
              children: [
                TutorAnimatedAvatar(
                  persona: TutorPersona.hannah,
                  isSpeaking: appState.isHannahLoading,
                  size: 72,
                ),
                const SizedBox(width: 14),
                const Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Hannah · 4-Case Grammar Tutor',
                        style: TextStyle(
                            fontSize: 17, fontWeight: FontWeight.w800),
                      ),
                      SizedBox(height: 4),
                      Text(
                        'Master Nominativ, Akkusativ, Dativ, Genitiv & V2 word order. Pass each checkpoint to unlock the next topic.',
                        style: TextStyle(fontSize: 12.5, color: Colors.grey),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 10),
        // Interactive 4-Case Declension Matrix
        Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                InkWell(
                  onTap: () => setState(() => _showMatrix = !_showMatrix),
                  child: Row(
                    children: [
                      const Icon(Icons.table_chart_rounded,
                          size: 18, color: DeutschMateColors.royalBlue),
                      const SizedBox(width: 8),
                      const Expanded(
                        child: Text(
                          '4-Case German Article Overview Matrix',
                          style: TextStyle(
                              fontSize: 14, fontWeight: FontWeight.w800),
                        ),
                      ),
                      Icon(_showMatrix
                          ? Icons.keyboard_arrow_up_rounded
                          : Icons.keyboard_arrow_down_rounded),
                    ],
                  ),
                ),
                if (_showMatrix) ...[
                  const SizedBox(height: 10),
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: DataTable(
                      columnSpacing: 14,
                      headingRowHeight: 34,
                      dataRowMinHeight: 34,
                      dataRowMaxHeight: 40,
                      columns: const [
                        DataColumn(
                            label: Text('Case',
                                style: TextStyle(
                                    fontWeight: FontWeight.w800,
                                    fontSize: 12))),
                        DataColumn(
                            label: Text('Maskulin',
                                style: TextStyle(
                                    fontWeight: FontWeight.w800,
                                    color: DeutschMateColors.royalBlue,
                                    fontSize: 12))),
                        DataColumn(
                            label: Text('Feminin',
                                style: TextStyle(
                                    fontWeight: FontWeight.w800,
                                    color: DeutschMateColors.crimson,
                                    fontSize: 12))),
                        DataColumn(
                            label: Text('Neutrum',
                                style: TextStyle(
                                    fontWeight: FontWeight.w800,
                                    color: DeutschMateColors.emerald,
                                    fontSize: 12))),
                        DataColumn(
                            label: Text('Plural',
                                style: TextStyle(
                                    fontWeight: FontWeight.w800,
                                    color: DeutschMateColors.amber,
                                    fontSize: 12))),
                      ],
                      rows: _caseMatrixRows
                          .map(
                            (r) => DataRow(
                              cells: [
                                DataCell(Text(r[0],
                                    style: const TextStyle(
                                        fontWeight: FontWeight.w700,
                                        fontSize: 11.5))),
                                DataCell(Text(r[1],
                                    style: const TextStyle(fontSize: 11.5))),
                                DataCell(Text(r[2],
                                    style: const TextStyle(fontSize: 11.5))),
                                DataCell(Text(r[3],
                                    style: const TextStyle(fontSize: 11.5))),
                                DataCell(Text(r[4],
                                    style: const TextStyle(fontSize: 11.5))),
                              ],
                            ),
                          )
                          .toList(),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
        const SizedBox(height: 10),
        SizedBox(
          height: 42,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            itemCount: hannahGrammarTopics.length,
            separatorBuilder: (_, __) => const SizedBox(width: 6),
            itemBuilder: (_, idx) {
              final t = hannahGrammarTopics[idx];
              final unlocked = appState.unlockedGrammarTopicIds.contains(t.id) ||
                  appState.previewUnlockAllDays;
              final selected = t.id == topic.id;
              return ChoiceChip(
                avatar: Icon(
                  unlocked ? Icons.lock_open_rounded : Icons.lock_rounded,
                  size: 15,
                ),
                label: Text(t.shortTitle),
                selected: selected,
                onSelected: (_) {
                  if (!unlocked) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(
                        content: Text(
                            'Complete the current topic activity gate to unlock!'),
                      ),
                    );
                    return;
                  }
                  appState.selectGrammarTopic(t.id);
                },
              );
            },
          ),
        ),
        const SizedBox(height: 12),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '${topic.title} (${topic.level})',
                  style: const TextStyle(
                      fontSize: 18, fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 6),
                Text(topic.summary),
                const SizedBox(height: 10),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: DeutschMateColors.crimson.withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Text(
                    'Pattern: ${topic.rulePattern}\nInsight: ${topic.englishInsight}',
                    style: const TextStyle(
                        fontSize: 13, fontWeight: FontWeight.w600),
                  ),
                ),
                const SizedBox(height: 12),
                ...topic.examples.map((ex) {
                  return ListTile(
                    contentPadding: EdgeInsets.zero,
                    title: Text(ex.german,
                        style: const TextStyle(fontWeight: FontWeight.w700)),
                    subtitle: Text(ex.english),
                    trailing: SpeakButton(
                      text: ex.german,
                      utteranceId: 'han_${topic.id}_${ex.german}',
                      compact: true,
                    ),
                  );
                }),
                const Divider(height: 24),
                const Text(
                  'Topic Activity Gate (Answer to Unlock Next)',
                  style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 10),
                ...topic.activities.map((q) {
                  final picked = _activitySelections[q.id];
                  return Container(
                    margin: const EdgeInsets.only(bottom: 12),
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: isDark
                          ? DeutschMateColors.darkNested
                          : DeutschMateColors.lightSubtle,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(q.sentence,
                            style: const TextStyle(
                                fontSize: 14, fontWeight: FontWeight.w700)),
                        Text(q.english,
                            style: const TextStyle(
                                fontSize: 12, color: Colors.grey)),
                        const SizedBox(height: 8),
                        Wrap(
                          spacing: 8,
                          children: List.generate(q.options.length, (i) {
                            final chosen = picked == i;
                            final right = i == q.correctIndex;
                            return ChoiceChip(
                              label: Text(q.options[i]),
                              selected: chosen,
                              selectedColor: right
                                  ? DeutschMateColors.emerald
                                      .withValues(alpha: 0.3)
                                  : DeutschMateColors.crimson
                                      .withValues(alpha: 0.3),
                              onSelected: (_) {
                                setState(() => _activitySelections[q.id] = i);
                                final doneNow = topic.activities.every(
                                  (a) =>
                                      (a.id == q.id ? i : _activitySelections[a.id]) ==
                                      a.correctIndex,
                                );
                                if (doneNow) {
                                  appState.unlockNextGrammarTopic(topic.id);
                                }
                              },
                            );
                          }),
                        ),
                        if (picked != null)
                          Padding(
                            padding: const EdgeInsets.only(top: 6),
                            child: Text(
                              q.explanation,
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                                color: picked == q.correctIndex
                                    ? DeutschMateColors.emerald
                                    : DeutschMateColors.crimson,
                              ),
                            ),
                          ),
                      ],
                    ),
                  );
                }),
                if (allActivitiesAnsweredCorrectly)
                  const Text(
                    'Checkpoint Passed! Next grammar topic unlocked above.',
                    style: TextStyle(
                        color: DeutschMateColors.emerald,
                        fontWeight: FontWeight.w800),
                  ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
        // Ask Hannah Q&A
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Ask Hannah a Grammar Question',
                  style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 8),
                ...appState.hannahMessages.map((m) {
                  final isUser = m['role'] == 'user';
                  return Container(
                    width: double.infinity,
                    margin: const EdgeInsets.only(bottom: 8),
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(12),
                      color: isUser
                          ? DeutschMateColors.royalBlue.withValues(alpha: 0.14)
                          : (isDark
                              ? DeutschMateColors.darkNested
                              : DeutschMateColors.lightSubtle),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(m['text'] ?? '',
                            style:
                                const TextStyle(fontWeight: FontWeight.w600)),
                        if ((m['native'] ?? '').isNotEmpty &&
                            appState.profile.nativeLanguageCode != 'en') ...[
                          const SizedBox(height: 4),
                          Text(
                            m['native']!,
                            style: const TextStyle(
                              fontSize: 12.5,
                              color: DeutschMateColors.emerald,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                        if ((m['example'] ?? '').isNotEmpty) ...[
                          const SizedBox(height: 6),
                          Row(
                            children: [
                              Expanded(
                                child: Text(
                                  'Example: ${m['example']}',
                                  style: const TextStyle(
                                    color: DeutschMateColors.royalBlue,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ),
                              SpeakButton(
                                text: m['example']!,
                                utteranceId: 'h_ans_${m['example']}',
                                compact: true,
                              ),
                            ],
                          ),
                        ],
                      ],
                    ),
                  );
                }),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _questionCtrl,
                        decoration: const InputDecoration(
                          hintText: 'Why does "mit" take Dativ?',
                          isDense: true,
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    ElevatedButton(
                      onPressed: appState.isHannahLoading
                          ? null
                          : () {
                              final q = _questionCtrl.text.trim();
                              if (q.isEmpty) return;
                              _questionCtrl.clear();
                              appState.askHannah(q);
                            },
                      child: Text(appState.isHannahLoading ? '...' : 'Ask'),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ],
    ),
        Positioned(
          right: 16,
          bottom: 16,
          child: FloatingActionButton.extended(
            heroTag: 'hannah_ask_ai_fab',
            backgroundColor: DeutschMateColors.indigo,
            foregroundColor: Colors.white,
            onPressed: () => appState.openAiDoubtChat(
              topicContext: '${topic.title} (${topic.level}) — ${topic.rulePattern}',
            ),
            icon: const Icon(Icons.auto_awesome_rounded),
            label: const Text(
              'Ask AI Doubt',
              style: TextStyle(fontWeight: FontWeight.w800),
            ),
          ),
        ),
      ],
    );
  }
}
