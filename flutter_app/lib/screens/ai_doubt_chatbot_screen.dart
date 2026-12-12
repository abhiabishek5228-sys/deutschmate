import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../services/openai_tutor_service.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';
import '../widgets/audio_speed_bar.dart';

class AiDoubtChatbotScreen extends StatefulWidget {
  const AiDoubtChatbotScreen({super.key});

  @override
  State<AiDoubtChatbotScreen> createState() => _AiDoubtChatbotScreenState();
}

class _AiDoubtChatbotScreenState extends State<AiDoubtChatbotScreen> {
  final _inputCtrl = TextEditingController();
  final _scrollCtrl = ScrollController();

  static const List<String> _umlauts = ['ä', 'ö', 'ü', 'Ä', 'Ö', 'Ü', 'ß'];

  @override
  void dispose() {
    _inputCtrl.dispose();
    _scrollCtrl.dispose();
    super.dispose();
  }

  void _insertChar(String ch) {
    final text = _inputCtrl.text;
    final sel = _inputCtrl.selection;
    final idx = sel.isValid ? sel.start : text.length;
    final next = text.replaceRange(idx, idx, ch);
    _inputCtrl.value = TextEditingValue(
      text: next,
      selection: TextSelection.collapsed(offset: idx + ch.length),
    );
  }

  Future<void> _submit(
    DeutschMateAppState appState, [
    String? quickPrompt,
  ]) async {
    final text = (quickPrompt ?? _inputCtrl.text).trim();
    if (text.isEmpty || appState.isDoubtChatLoading) return;
    if (quickPrompt == null) {
      _inputCtrl.clear();
    }
    await appState.askDoubtChatbot(text);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollCtrl.hasClients) {
        _scrollCtrl.animateTo(
          _scrollCtrl.position.maxScrollExtent + 140,
          duration: const Duration(milliseconds: 240),
          curve: Curves.easeOut,
        );
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<DeutschMateAppState>();
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final topic = appState.doubtChatTopicContext;
    final messages = appState.doubtChatMessages;

    const engineLabel = 'AI Tutor Ready';

    final quickPrompts = [
      if (topic != null && topic.isNotEmpty)
        'Explain "$topic" simply with 2 everyday German examples.',
      'Why does Dativ use "dem" while Akkusativ uses "den"?',
      'How can I guess der, die, or das easily?',
      'Explain German word order with "weil" and "dass".',
      'Compare Perfekt using haben vs sein with examples.',
    ];

    return Column(
      children: [
        // Tutor Engine & Language Selector Bar
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 10, 16, 6),
          child: Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(9),
                        decoration: BoxDecoration(
                          color: DeutschMateColors.indigo.withValues(alpha: 0.14),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: const Icon(
                          Icons.auto_awesome_rounded,
                          color: DeutschMateColors.indigo,
                          size: 22,
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'AI Study Assistant · Doubt Solver',
                              style: TextStyle(
                                fontSize: 15,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            Text(
                              '$engineLabel · CEFR ${appState.activeLevel.code}',
                              style: TextStyle(
                                fontSize: 11.5,
                                fontWeight: FontWeight.w600,
                                color: DeutschMateColors.royalBlue,
                              ),
                            ),
                          ],
                        ),
                      ),
                      if (messages.isNotEmpty)
                        IconButton(
                          tooltip: 'Clear conversation',
                          onPressed: appState.clearDoubtChat,
                          icon: const Icon(Icons.refresh_rounded),
                        ),
                    ],
                  ),
                  if (topic != null && topic.isNotEmpty) ...[
                    const SizedBox(height: 10),
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 10, vertical: 7),
                      decoration: BoxDecoration(
                        color: DeutschMateColors.royalBlue
                            .withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Row(
                        children: [
                          const Icon(
                            Icons.menu_book_rounded,
                            size: 16,
                            color: DeutschMateColors.royalBlue,
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              'Context: $topic',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                          InkWell(
                            onTap: () => appState.setDoubtChatTopicContext(null),
                            child: const Icon(Icons.close_rounded, size: 16),
                          ),
                        ],
                      ),
                    ),
                  ],
                  const SizedBox(height: 10),
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: [
                        const Text(
                          'Explain in: ',
                          style: TextStyle(
                              fontSize: 12, fontWeight: FontWeight.w700),
                        ),
                        ...TutorLanguageMode.values.map((m) {
                          final selected = appState.doubtLanguageMode == m;
                          final label = m == TutorLanguageMode.native
                              ? '${appState.nativeLanguage.flag} ${appState.nativeLanguage.name}'
                              : m.label;
                          return Padding(
                            padding: const EdgeInsets.only(right: 6),
                            child: ChoiceChip(
                              label: Text(label),
                              selected: selected,
                              visualDensity: VisualDensity.compact,
                              onSelected: (_) =>
                                  appState.setDoubtLanguageMode(m),
                            ),
                          );
                        }),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
        // Chat History Area
        Expanded(
          child: messages.isEmpty
              ? ListView(
                  padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
                  children: [
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'Stuck on a German rule, sentence, or exam task?',
                              style: TextStyle(
                                fontSize: 15,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            const SizedBox(height: 6),
                            Text(
                              'Ask anything in English, German, or Malayalam. DeutschMate AI & the built-in German grammar engine help step by step automatically.',
                              style: TextStyle(
                                fontSize: 12.5,
                                color: isDark
                                    ? DeutschMateColors.darkMuted
                                    : DeutschMateColors.lightMuted,
                              ),
                            ),
                            const SizedBox(height: 12),
                            const Text(
                              'Tap a quick doubt starter:',
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            const SizedBox(height: 8),
                            Wrap(
                              spacing: 8,
                              runSpacing: 8,
                              children: quickPrompts
                                  .map(
                                    (prompt) => ActionChip(
                                      avatar: const Icon(
                                        Icons.chat_bubble_outline_rounded,
                                        size: 15,
                                      ),
                                      label: Text(
                                        prompt,
                                        style: const TextStyle(fontSize: 12),
                                      ),
                                      onPressed: () =>
                                          _submit(appState, prompt),
                                    ),
                                  )
                                  .toList(),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                )
              : ListView.builder(
                  controller: _scrollCtrl,
                  padding: const EdgeInsets.fromLTRB(16, 6, 16, 12),
                  itemCount:
                      messages.length + (appState.isDoubtChatLoading ? 1 : 0),
                  itemBuilder: (ctx, i) {
                    if (i >= messages.length) {
                      return const Padding(
                        padding: EdgeInsets.symmetric(vertical: 12),
                        child: Row(
                          children: [
                            SizedBox(
                              width: 18,
                              height: 18,
                              child: CircularProgressIndicator(strokeWidth: 2),
                            ),
                            SizedBox(width: 10),
                            Text('Thinking about your German doubt...'),
                          ],
                        ),
                      );
                    }
                    final msg = messages[i];
                    final isUser = msg.role == 'user';
                    return Align(
                      alignment:
                          isUser ? Alignment.centerRight : Alignment.centerLeft,
                      child: ConstrainedBox(
                        constraints: BoxConstraints(
                          maxWidth: MediaQuery.of(context).size.width * 0.86,
                        ),
                        child: Container(
                          margin: const EdgeInsets.only(bottom: 12),
                          padding: const EdgeInsets.all(14),
                          decoration: BoxDecoration(
                            color: isUser
                                ? DeutschMateColors.indigo
                                    .withValues(alpha: isDark ? 0.28 : 0.12)
                                : (isDark
                                    ? DeutschMateColors.darkSurface
                                    : DeutschMateColors.lightSurface),
                            borderRadius: BorderRadius.only(
                              topLeft: const Radius.circular(18),
                              topRight: const Radius.circular(18),
                              bottomLeft: Radius.circular(isUser ? 18 : 4),
                              bottomRight: Radius.circular(isUser ? 4 : 18),
                            ),
                            border: Border.all(
                              color: isUser
                                  ? DeutschMateColors.indigo
                                      .withValues(alpha: 0.4)
                                  : (isDark
                                      ? DeutschMateColors.darkBorder
                                      : DeutschMateColors.lightBorder),
                            ),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              if (!isUser && msg.engineLabel.isNotEmpty) ...[
                                Row(
                                  children: [
                                    const Icon(
                                      Icons.auto_awesome_rounded,
                                      size: 14,
                                      color: DeutschMateColors.indigo,
                                    ),
                                    const SizedBox(width: 5),
                                    Text(
                                      '${msg.engineLabel} · ${msg.languageLabel}',
                                      style: const TextStyle(
                                        fontSize: 11,
                                        fontWeight: FontWeight.w800,
                                        color: DeutschMateColors.indigo,
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 6),
                              ],
                              Text(
                                msg.text,
                                style: const TextStyle(
                                  fontSize: 13.5,
                                  height: 1.42,
                                ),
                              ),
                              if (msg.germanExample.isNotEmpty) ...[
                                const SizedBox(height: 10),
                                Container(
                                  padding: const EdgeInsets.all(10),
                                  decoration: BoxDecoration(
                                    color: DeutschMateColors.royalBlue
                                        .withValues(alpha: 0.1),
                                    borderRadius: BorderRadius.circular(10),
                                  ),
                                  child: Row(
                                    children: [
                                      Expanded(
                                        child: Text(
                                          msg.germanExample,
                                          style: const TextStyle(
                                            fontSize: 13,
                                            fontWeight: FontWeight.w700,
                                          ),
                                        ),
                                      ),
                                      const SizedBox(width: 6),
                                      SpeakButton(
                                        text: msg.germanExample.split('—').first.trim(),
                                        utteranceId: 'doubt_ex_${msg.id}',
                                        compact: true,
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                              if (msg.quickTip.isNotEmpty) ...[
                                const SizedBox(height: 8),
                                Text(
                                  'Tip: ${msg.quickTip}',
                                  style: const TextStyle(
                                    fontSize: 12,
                                    fontWeight: FontWeight.w700,
                                    color: DeutschMateColors.emerald,
                                  ),
                                ),
                              ],
                            ],
                          ),
                        ),
                      ),
                    );
                  },
                ),
        ),
        // Bottom Umlaut Chips + Prompt Composer
        Container(
          padding: const EdgeInsets.fromLTRB(12, 8, 12, 12),
          decoration: BoxDecoration(
            color: isDark
                ? DeutschMateColors.darkSurface
                : DeutschMateColors.lightSurface,
            border: Border(
              top: BorderSide(
                color: isDark
                    ? DeutschMateColors.darkBorder
                    : DeutschMateColors.lightBorder,
              ),
            ),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              SizedBox(
                height: 30,
                child: ListView(
                  scrollDirection: Axis.horizontal,
                  children: [
                    ..._umlauts.map(
                      (u) => Padding(
                        padding: const EdgeInsets.only(right: 5),
                        child: ActionChip(
                          label: Text(u,
                              style:
                                  const TextStyle(fontWeight: FontWeight.w800)),
                          visualDensity: VisualDensity.compact,
                          onPressed: () => _insertChar(u),
                        ),
                      ),
                    ),
                    ...quickPrompts.take(2).map(
                          (q) => Padding(
                            padding: const EdgeInsets.only(right: 6),
                            child: ActionChip(
                              label: Text(
                                q,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(fontSize: 11),
                              ),
                              visualDensity: VisualDensity.compact,
                              onPressed: () => _submit(appState, q),
                            ),
                          ),
                        ),
                  ],
                ),
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _inputCtrl,
                      maxLines: 3,
                      minLines: 1,
                      textInputAction: TextInputAction.send,
                      onSubmitted: (_) => _submit(appState),
                      decoration: const InputDecoration(
                        hintText:
                            'Ask any German grammar or lesson doubt...',
                        isDense: true,
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  FilledButton.icon(
                    onPressed: appState.isDoubtChatLoading
                        ? null
                        : () => _submit(appState),
                    icon: const Icon(Icons.send_rounded, size: 18),
                    label: const Text('Ask'),
                  ),
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }
}
