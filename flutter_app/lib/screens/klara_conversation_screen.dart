import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../data/seed_tutors.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';
import '../widgets/audio_speed_bar.dart';
import '../widgets/tutor_avatar_painter.dart';

class KlaraConversationScreen extends StatefulWidget {
  const KlaraConversationScreen({super.key});

  @override
  State<KlaraConversationScreen> createState() =>
      _KlaraConversationScreenState();
}

class _KlaraConversationScreenState extends State<KlaraConversationScreen> {
  final _inputCtrl = TextEditingController();
  bool _autoVoice = true;

  @override
  void dispose() {
    _inputCtrl.dispose();
    super.dispose();
  }

  void _send(DeutschMateAppState state, [String? override]) {
    final text = (override ?? _inputCtrl.text).trim();
    if (text.isEmpty || state.isKlaraStreaming) return;
    if (override == null) _inputCtrl.clear();
    state.sendKlaraTurn(text, autoSpeak: _autoVoice);
  }

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<DeutschMateAppState>();
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final tts = appState.audioService;

    return Column(
      children: [
        // Klara Live Avatar & Scenario Header
        Container(
          margin: const EdgeInsets.fromLTRB(16, 10, 16, 8),
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(20),
            color: isDark
                ? DeutschMateColors.darkSurface
                : DeutschMateColors.lightSurface,
            border: Border.all(
              color: isDark
                  ? DeutschMateColors.darkBorder
                  : DeutschMateColors.lightBorder,
            ),
          ),
          child: Column(
            children: [
              Row(
                children: [
                  ValueListenableBuilder<bool>(
                    valueListenable: tts.isSpeaking,
                    builder: (_, speaking, __) => TutorAnimatedAvatar(
                      persona: TutorPersona.klara,
                      isSpeaking: speaking,
                      size: 68,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            const Flexible(
                              child: Text(
                                'Klara · Live AI Coach',
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                    fontSize: 16, fontWeight: FontWeight.w800),
                              ),
                            ),
                            const SizedBox(width: 8),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                  horizontal: 7, vertical: 2),
                              decoration: BoxDecoration(
                                color: DeutschMateColors.emerald
                                    .withValues(alpha: 0.16),
                                borderRadius: BorderRadius.circular(8),
                              ),
                              child: const Text(
                                'Instant Stream',
                                style: TextStyle(
                                  fontSize: 10.5,
                                  fontWeight: FontWeight.w800,
                                  color: DeutschMateColors.emerald,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 4),
                        const AudioSpeedBar(),
                      ],
                    ),
                  ),
                  ValueListenableBuilder<bool>(
                    valueListenable: tts.isSpeaking,
                    builder: (_, speaking, __) {
                      if (!speaking) return const SizedBox.shrink();
                      return IconButton(
                        tooltip: 'Stop Speaking',
                        onPressed: tts.stopAll,
                        icon: const Icon(
                          Icons.stop_circle_rounded,
                          color: DeutschMateColors.crimson,
                        ),
                      );
                    },
                  ),
                  IconButton(
                    tooltip: _autoVoice ? 'Auto Voice On' : 'Auto Voice Muted',
                    onPressed: () {
                      setState(() => _autoVoice = !_autoVoice);
                      if (!_autoVoice) tts.stopAll();
                    },
                    icon: Icon(
                      _autoVoice
                          ? Icons.volume_up_rounded
                          : Icons.volume_off_rounded,
                      color: _autoVoice
                          ? DeutschMateColors.emerald
                          : Colors.grey,
                    ),
                  ),
                  IconButton(
                    tooltip: 'Reset Chat',
                    onPressed: appState.isKlaraStreaming
                        ? null
                        : appState.clearKlaraConversation,
                    icon: const Icon(Icons.refresh_rounded, size: 20),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              SizedBox(
                height: 36,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: klaraScenarios.length,
                  separatorBuilder: (_, __) => const SizedBox(width: 6),
                  itemBuilder: (_, idx) {
                    final s = klaraScenarios[idx];
                    final selected = s.id == appState.activeKlaraScenarioId;
                    return ChoiceChip(
                      label: Text(s.title, style: const TextStyle(fontSize: 12)),
                      selected: selected,
                      onSelected: (_) => appState.selectKlaraScenario(s.id),
                    );
                  },
                ),
              ),
            ],
          ),
        ),
        // Chat Transcript List
        Expanded(
          child: ListView.builder(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 12),
            itemCount: appState.klaraMessages.length,
            itemBuilder: (_, idx) {
              final msg = appState.klaraMessages[idx];
              final isUser = msg.role == 'user';
              return Align(
                alignment:
                    isUser ? Alignment.centerRight : Alignment.centerLeft,
                child: Container(
                  constraints: const BoxConstraints(maxWidth: 520),
                  margin: const EdgeInsets.only(bottom: 10),
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(18),
                    color: isUser
                        ? DeutschMateColors.royalBlue
                        : (isDark
                            ? DeutschMateColors.darkSurface
                            : DeutschMateColors.lightSurface),
                    border: isUser
                        ? null
                        : Border.all(
                            color: isDark
                                ? DeutschMateColors.darkBorder
                                : DeutschMateColors.lightBorder,
                          ),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Expanded(
                            child: Text(
                              msg.german.isEmpty && msg.isStreaming
                                  ? 'Klara denkt...'
                                  : msg.german,
                              style: TextStyle(
                                fontSize: 15,
                                fontWeight: FontWeight.w700,
                                color: isUser ? Colors.white : null,
                              ),
                            ),
                          ),
                          if (!isUser && msg.german.isNotEmpty) ...[
                            SpeakButton(
                              text: msg.german,
                              utteranceId: 'kl_${msg.id}',
                              compact: true,
                              label: '',
                            ),
                            IconButton(
                              tooltip: 'Save phrase to Vocabulary Book',
                              padding: const EdgeInsets.only(left: 4),
                              constraints: const BoxConstraints(),
                              onPressed: () {
                                appState.savePhraseToVocab(
                                  german: msg.german,
                                  english: msg.english,
                                  ipa: msg.ipa,
                                  category: 'Klara Live',
                                );
                                ScaffoldMessenger.of(context).showSnackBar(
                                  const SnackBar(
                                    content: Text(
                                        'Klara phrase saved to Vocabulary Book!'),
                                  ),
                                );
                              },
                              icon: const Icon(
                                Icons.bookmark_add_outlined,
                                size: 20,
                                color: DeutschMateColors.emerald,
                              ),
                            ),
                          ],
                        ],
                      ),
                      if (!isUser && msg.ipa.isNotEmpty)
                        Padding(
                          padding: const EdgeInsets.only(top: 4),
                          child: Text(
                            msg.ipa,
                            style: const TextStyle(
                              fontSize: 11.5,
                              color: DeutschMateColors.royalBlue,
                            ),
                          ),
                        ),
                      if (!isUser && msg.english.isNotEmpty)
                        Padding(
                          padding: const EdgeInsets.only(top: 4),
                          child: Text(
                            msg.english,
                            style: const TextStyle(fontSize: 13),
                          ),
                        ),
                      if (!isUser && msg.nativeText.isNotEmpty)
                        Padding(
                          padding: const EdgeInsets.only(top: 3),
                          child: Text(
                            msg.nativeText,
                            style: const TextStyle(
                              fontSize: 12.5,
                              color: DeutschMateColors.emerald,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      if (!isUser && msg.coachingTip.isNotEmpty)
                        Container(
                          margin: const EdgeInsets.only(top: 8),
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                            color: DeutschMateColors.emerald
                                .withValues(alpha: 0.12),
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Text(
                            'Tip (${msg.coachingTitle}): ${msg.coachingTip}',
                            style: const TextStyle(
                                fontSize: 11.5, fontWeight: FontWeight.w600),
                          ),
                        ),
                      if (!isUser &&
                          idx == appState.klaraMessages.length - 1 &&
                          msg.suggestedReplies.isNotEmpty) ...[
                        const SizedBox(height: 8),
                        Wrap(
                          spacing: 6,
                          runSpacing: 6,
                          children: msg.suggestedReplies.map((r) {
                            return ActionChip(
                              label: Text(r.german,
                                  style: const TextStyle(fontSize: 11.5)),
                              onPressed: () => _send(appState, r.german),
                            );
                          }).toList(),
                        ),
                      ],
                    ],
                  ),
                ),
              );
            },
          ),
        ),
        // Input Composer
        SafeArea(
          top: false,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 12),
            child: Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _inputCtrl,
                    decoration: const InputDecoration(
                      hintText: 'Reply to Klara in German or English...',
                      isDense: true,
                    ),
                    onSubmitted: (_) => _send(appState),
                  ),
                ),
                const SizedBox(width: 8),
                ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: DeutschMateColors.crimson,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(
                        horizontal: 16, vertical: 14),
                    shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(14)),
                  ),
                  onPressed:
                      appState.isKlaraStreaming ? null : () => _send(appState),
                  child: const Icon(Icons.send_rounded, size: 18),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
