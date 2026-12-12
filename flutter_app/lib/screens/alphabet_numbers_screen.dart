import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../data/seed_course.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';
import '../widgets/audio_speed_bar.dart';

class AlphabetNumbersStudio extends StatefulWidget {
  const AlphabetNumbersStudio({super.key});

  @override
  State<AlphabetNumbersStudio> createState() => _AlphabetNumbersStudioState();
}

class _AlphabetNumbersStudioState extends State<AlphabetNumbersStudio> {
  bool _showNumbersTab = false;

  @override
  Widget build(BuildContext context) {
    final tts = context.read<DeutschMateAppState>().audioService;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Wrap(
              spacing: 8,
              runSpacing: 8,
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                const Text(
                  'Day 1 Interactive Studio · 30 Letters & Numbers (0–20)',
                  style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800),
                ),
                const AudioSpeedBar(),
              ],
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: ChoiceChip(
                    label: const Center(
                        child: Text('30 Letters (A–Z, Ä, Ö, Ü, ß)')),
                    selected: !_showNumbersTab,
                    onSelected: (_) => setState(() => _showNumbersTab = false),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: ChoiceChip(
                    label: const Center(child: Text('Numbers (0–20 Zahlen)')),
                    selected: _showNumbersTab,
                    onSelected: (_) => setState(() => _showNumbersTab = true),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            ValueListenableBuilder<String?>(
              valueListenable: tts.activeUtteranceId,
              builder: (_, activeId, __) {
                final seqId =
                    _showNumbersTab ? 'seq_numbers_0_20' : 'seq_alphabet_30';
                final playingSeq = activeId == seqId;
                return Row(
                  children: [
                    ElevatedButton.icon(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: playingSeq
                            ? DeutschMateColors.crimson
                            : DeutschMateColors.royalBlue,
                        foregroundColor: Colors.white,
                      ),
                      onPressed: () {
                        if (playingSeq) {
                          tts.stopAll();
                        } else if (_showNumbersTab) {
                          tts.playSequence(
                            germanNumbersDayOne.map((n) => n.audioText).toList(),
                            sequenceId: seqId,
                          );
                        } else {
                          tts.playSequence(
                            germanAlphabet.map((a) => a.sampleAudioText).toList(),
                            sequenceId: seqId,
                          );
                        }
                      },
                      icon: Icon(playingSeq
                          ? Icons.stop_rounded
                          : Icons.playlist_play_rounded),
                      label: Text(
                        playingSeq
                            ? 'Stop Sequence'
                            : (_showNumbersTab
                                ? 'Count 0–20 Aloud'
                                : 'Play All 30 Letters'),
                      ),
                    ),
                    const SizedBox(width: 10),
                    const Expanded(
                      child: Text(
                        'Tap any tile to hear single-voice German + example.',
                        style: TextStyle(fontSize: 11.5, color: Colors.grey),
                      ),
                    ),
                  ],
                );
              },
            ),
            const SizedBox(height: 12),
            if (!_showNumbersTab) ...[
              GridView.builder(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                itemCount: germanAlphabet.length,
                gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                  crossAxisCount:
                      MediaQuery.of(context).size.width > 760 ? 5 : 3,
                  mainAxisSpacing: 8,
                  crossAxisSpacing: 8,
                  childAspectRatio: 1.05,
                ),
                itemBuilder: (ctx, idx) {
                  final card = germanAlphabet[idx];
                  return ValueListenableBuilder<String?>(
                    valueListenable: tts.activeUtteranceId,
                    builder: (_, activeId, __) {
                      final uId = 'alpha_${card.letter}';
                      final active = activeId == uId;
                      return InkWell(
                        borderRadius: BorderRadius.circular(14),
                        onTap: () {
                          if (active) {
                            tts.stopAll();
                          } else {
                            tts.speakGerman(card.sampleAudioText,
                                utteranceId: uId);
                          }
                        },
                        child: Container(
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(14),
                            color: active
                                ? DeutschMateColors.crimson
                                    .withValues(alpha: 0.16)
                                : (card.isSpecial
                                    ? DeutschMateColors.amber
                                        .withValues(alpha: 0.12)
                                    : (isDark
                                        ? DeutschMateColors.darkNested
                                        : DeutschMateColors.lightSubtle)),
                            border: Border.all(
                              color: active
                                  ? DeutschMateColors.crimson
                                  : (card.isSpecial
                                      ? DeutschMateColors.amber
                                          .withValues(alpha: 0.5)
                                      : (isDark
                                          ? DeutschMateColors.darkBorder
                                          : DeutschMateColors.lightBorder)),
                            ),
                          ),
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Text(
                                card.letter,
                                style: const TextStyle(
                                  fontSize: 17,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                              Text(
                                '${card.namePronunciation} ${card.ipa}',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontSize: 10.5,
                                  color: DeutschMateColors.royalBlue,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                card.sampleWord,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                    fontSize: 10.5,
                                    fontWeight: FontWeight.w600),
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  );
                },
              ),
              const SizedBox(height: 14),
              const Text(
                'Essential German Sound Clusters',
                style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 8),
              ...germanSoundClusters.map((c) {
                return ListTile(
                  dense: true,
                  contentPadding: const EdgeInsets.symmetric(horizontal: 6),
                  title: Text(
                    '${c.cluster}  →  ${c.soundTip}',
                    style: const TextStyle(
                        fontSize: 13, fontWeight: FontWeight.w700),
                  ),
                  subtitle: Text(c.example),
                  trailing: SpeakButton(
                    text: c.audio,
                    utteranceId: 'cluster_${c.cluster}',
                    compact: true,
                  ),
                );
              }),
            ] else ...[
              GridView.builder(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                itemCount: germanNumbersDayOne.length,
                gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                  crossAxisCount:
                      MediaQuery.of(context).size.width > 760 ? 5 : 3,
                  mainAxisSpacing: 8,
                  crossAxisSpacing: 8,
                  childAspectRatio: 1.05,
                ),
                itemBuilder: (ctx, idx) {
                  final numCard = germanNumbersDayOne[idx];
                  return ValueListenableBuilder<String?>(
                    valueListenable: tts.activeUtteranceId,
                    builder: (_, activeId, __) {
                      final uId = 'num_${numCard.numberLabel}';
                      final active = activeId == uId;
                      return InkWell(
                        borderRadius: BorderRadius.circular(14),
                        onTap: () {
                          if (active) {
                            tts.stopAll();
                          } else {
                            tts.speakGerman(numCard.audioText,
                                utteranceId: uId);
                          }
                        },
                        child: Container(
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(14),
                            color: active
                                ? DeutschMateColors.emerald
                                    .withValues(alpha: 0.18)
                                : (numCard.highlight
                                    ? DeutschMateColors.royalBlue
                                        .withValues(alpha: 0.1)
                                    : (isDark
                                        ? DeutschMateColors.darkNested
                                        : DeutschMateColors.lightSubtle)),
                            border: Border.all(
                              color: active
                                  ? DeutschMateColors.emerald
                                  : (isDark
                                      ? DeutschMateColors.darkBorder
                                      : DeutschMateColors.lightBorder),
                            ),
                          ),
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Text(
                                numCard.numberLabel,
                                style: const TextStyle(
                                  fontSize: 19,
                                  fontWeight: FontWeight.w800,
                                  color: DeutschMateColors.crimson,
                                ),
                              ),
                              Text(
                                numCard.german,
                                style: const TextStyle(
                                  fontSize: 13,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                              Text(
                                numCard.englishNote,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontSize: 10,
                                  color: Colors.grey,
                                ),
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  );
                },
              ),
            ],
          ],
        ),
      ),
    );
  }
}
