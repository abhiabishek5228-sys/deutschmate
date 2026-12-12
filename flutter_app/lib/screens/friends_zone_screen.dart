import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/friends_zone_models.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';

class FriendsZoneScreen extends StatefulWidget {
  const FriendsZoneScreen({super.key});

  @override
  State<FriendsZoneScreen> createState() => _FriendsZoneScreenState();
}

class _FriendsZoneScreenState extends State<FriendsZoneScreen> {
  final _composerCtrl = TextEditingController();
  final _scrollCtrl = ScrollController();

  static const List<String> _umlauts = ['ä', 'ö', 'ü', 'Ä', 'Ö', 'Ü', 'ß'];
  static const List<String> _starterPrompts = [
    '/afrin Explain Akkusativ vs Dativ simply',
    '/afrin How do I know der, die, or das?',
    'Hallo! Wie sagt man "Excuse me" auf Deutsch?',
    'Good luck for Goethe B1 tomorrow!',
  ];

  @override
  void dispose() {
    _composerCtrl.dispose();
    _scrollCtrl.dispose();
    super.dispose();
  }

  IconData _avatarIconFor(String avatarId) {
    switch (avatarId) {
      case 'afrin':
      case 'fox':
        return Icons.pets_rounded;
      case 'bear':
        return Icons.cruelty_free_rounded;
      case 'cat':
        return Icons.mood_rounded;
      case 'eagle':
        return Icons.flutter_dash_rounded;
      case 'compass':
        return Icons.explore_rounded;
      case 'owl':
      default:
        return Icons.psychology_alt_rounded;
    }
  }

  Color _levelBadgeColor(String level) {
    switch (level) {
      case 'CAT BOT':
        return DeutschMateColors.royalBlue;
      case 'A1':
      case 'A2':
        return DeutschMateColors.emerald;
      case 'B1':
      case 'B2':
        return DeutschMateColors.royalBlue;
      default:
        return DeutschMateColors.indigo;
    }
  }

  void _insertChar(String ch) {
    final text = _composerCtrl.text;
    final sel = _composerCtrl.selection;
    final idx = sel.isValid ? sel.start : text.length;
    final next = text.replaceRange(idx, idx, ch);
    _composerCtrl.value = TextEditingValue(
      text: next,
      selection: TextSelection.collapsed(offset: idx + ch.length),
    );
  }

  Future<void> _send(DeutschMateAppState appState, [String? overrideText]) async {
    final raw = overrideText ?? _composerCtrl.text;
    final outcome = await appState.sendFriendsZoneMessage(raw);
    if (!mounted) return;
    if (!outcome.ok) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(outcome.feedback ?? 'Could not send message.')),
      );
      return;
    }
    if (overrideText == null) {
      _composerCtrl.clear();
    }
    if (outcome.feedback != null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(outcome.feedback!)),
      );
    }
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollCtrl.hasClients) {
        _scrollCtrl.animateTo(
          _scrollCtrl.position.maxScrollExtent + 120,
          duration: const Duration(milliseconds: 220),
          curve: Curves.easeOut,
        );
      }
    });
  }

  Future<void> _confirmReport(
    BuildContext context,
    DeutschMateAppState appState,
    FriendsChatMessage msg,
  ) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Report Message'),
        content: Text(
          'Report message from ${msg.anonymousHandle} for spam, inappropriate language, or personal contact sharing?',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: DeutschMateColors.crimson,
            ),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Report & Hide'),
          ),
        ],
      ),
    );
    if (confirmed != true || !context.mounted) return;
    await appState.reportFriendsZoneMessage(msg.id);
    if (!context.mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Reported to moderators and hidden from your view.'),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<DeutschMateAppState>();
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final channel = appState.activeFriendsChannel;
    final myUid = appState.profile.uid;
    final myHandle = appState.friendsAnonymousHandle;

    return Column(
      children: [
        // Privacy & Anonymous Handle Header Card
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
                          color: DeutschMateColors.emerald.withValues(alpha: 0.14),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Icon(
                          _avatarIconFor(appState.friendsAnonymousAvatar),
                          color: DeutschMateColors.emerald,
                          size: 22,
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Text(
                                  myHandle,
                                  style: const TextStyle(
                                    fontSize: 15,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                                const SizedBox(width: 6),
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                      horizontal: 8, vertical: 2),
                                  decoration: BoxDecoration(
                                    color: _levelBadgeColor(appState.activeLevel.code)
                                        .withValues(alpha: 0.15),
                                    borderRadius: BorderRadius.circular(8),
                                  ),
                                  child: Text(
                                    appState.activeLevel.code,
                                    style: TextStyle(
                                      fontSize: 11,
                                      fontWeight: FontWeight.w800,
                                      color: _levelBadgeColor(
                                          appState.activeLevel.code),
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 2),
                            Text(
                              'Privacy Lock ON · Your email, phone, and real name stay hidden.',
                              style: TextStyle(
                                fontSize: 11.5,
                                color: isDark
                                    ? DeutschMateColors.darkMuted
                                    : DeutschMateColors.lightMuted,
                              ),
                            ),
                          ],
                        ),
                      ),
                      const Icon(
                        Icons.verified_user_rounded,
                        color: DeutschMateColors.emerald,
                        size: 20,
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  // Channel Switcher (All Learners / A1-A2 / B1-C2)
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: FriendsChannelId.values.map((c) {
                        final selected = c == channel;
                        return Padding(
                          padding: const EdgeInsets.only(right: 8),
                          child: ChoiceChip(
                            label: Text(c.label),
                            selected: selected,
                            onSelected: (_) =>
                                appState.setActiveFriendsChannel(c),
                          ),
                        );
                      }).toList(),
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    channel.description,
                    style: const TextStyle(fontSize: 11.5, color: Colors.grey),
                  ),
                ],
              ),
            ),
          ),
        ),
        // Real-time Firestore Stream + Offline Seed Fallback
        Expanded(
          child: StreamBuilder<List<FriendsChatMessage>>(
            stream: appState.watchFriendsZoneStream(),
            builder: (context, snapshot) {
              final cloudList = snapshot.data ?? const <FriendsChatMessage>[];
              final messages = appState.mergeFriendsZoneMessages(
                cloudMessages: cloudList,
                channel: channel,
              );

              if (snapshot.connectionState == ConnectionState.waiting &&
                  messages.isEmpty) {
                return const Center(child: CircularProgressIndicator());
              }

              if (messages.isEmpty && !appState.isAfrinTyping) {
                return Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Text(
                      'No messages in ${channel.label} yet.\nSay "Hallo!" or type /afrin followed by your German question to chat with Afrin the cat bot.',
                      textAlign: TextAlign.center,
                      style: const TextStyle(color: Colors.grey),
                    ),
                  ),
                );
              }

              return ListView.builder(
                controller: _scrollCtrl,
                padding: const EdgeInsets.fromLTRB(16, 4, 16, 12),
                itemCount: messages.length + (appState.isAfrinTyping ? 1 : 0),
                itemBuilder: (ctx, i) {
                  if (i >= messages.length) {
                    return const Padding(
                      padding: EdgeInsets.symmetric(vertical: 8),
                      child: Row(
                        children: [
                          Icon(Icons.pets_rounded,
                              size: 16, color: DeutschMateColors.royalBlue),
                          SizedBox(width: 8),
                          Text(
                            'Afrin is thinking... 🐾',
                            style: TextStyle(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w600,
                              color: DeutschMateColors.royalBlue,
                            ),
                          ),
                        ],
                      ),
                    );
                  }
                  final msg = messages[i];
                  final isBot = msg.isBot || msg.authorUid == afrinBotUid;
                  final isMine = !isBot && msg.authorUid == myUid;
                  final badgeColor = _levelBadgeColor(msg.cefrLevel);

                  return Align(
                    alignment:
                        isMine ? Alignment.centerRight : Alignment.centerLeft,
                    child: ConstrainedBox(
                      constraints: BoxConstraints(
                        maxWidth: MediaQuery.of(context).size.width * 0.84,
                      ),
                      child: Container(
                        margin: const EdgeInsets.only(bottom: 10),
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: isMine
                              ? DeutschMateColors.royalBlue
                                  .withValues(alpha: isDark ? 0.24 : 0.12)
                              : isBot
                                  ? DeutschMateColors.royalBlue
                                      .withValues(alpha: isDark ? 0.16 : 0.08)
                                  : (isDark
                                      ? DeutschMateColors.darkSurface
                                      : DeutschMateColors.lightSurface),
                          borderRadius: BorderRadius.only(
                            topLeft: const Radius.circular(18),
                            topRight: const Radius.circular(18),
                            bottomLeft: Radius.circular(isMine ? 18 : 4),
                            bottomRight: Radius.circular(isMine ? 4 : 18),
                          ),
                          border: Border.all(
                            color: isMine
                                ? DeutschMateColors.royalBlue
                                    .withValues(alpha: 0.4)
                                : (isDark
                                    ? DeutschMateColors.darkBorder
                                    : DeutschMateColors.lightBorder),
                          ),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  _avatarIconFor(msg.avatarId),
                                  size: 16,
                                  color: badgeColor,
                                ),
                                const SizedBox(width: 6),
                                Text(
                                  isMine
                                      ? '${msg.anonymousHandle} (You)'
                                      : msg.anonymousHandle,
                                  style: const TextStyle(
                                    fontSize: 12,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                                const SizedBox(width: 6),
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                      horizontal: 6, vertical: 1.5),
                                  decoration: BoxDecoration(
                                    color: badgeColor.withValues(alpha: 0.16),
                                    borderRadius: BorderRadius.circular(6),
                                  ),
                                  child: Text(
                                    msg.cefrLevel,
                                    style: TextStyle(
                                      fontSize: 10,
                                      fontWeight: FontWeight.w800,
                                      color: badgeColor,
                                    ),
                                  ),
                                ),
                                const Spacer(),
                                if (isMine && !msg.isSeedDemo)
                                  IconButton(
                                    visualDensity: VisualDensity.compact,
                                    padding: EdgeInsets.zero,
                                    constraints: const BoxConstraints(
                                        minWidth: 28, minHeight: 28),
                                    tooltip: 'Delete my message',
                                    icon: const Icon(
                                      Icons.delete_outline_rounded,
                                      size: 16,
                                      color: Colors.grey,
                                    ),
                                    onPressed: () => appState
                                        .deleteFriendsZoneMessage(msg.id),
                                  )
                                else if (!isMine && !isBot && !msg.isSeedDemo)
                                  IconButton(
                                    visualDensity: VisualDensity.compact,
                                    padding: EdgeInsets.zero,
                                    constraints: const BoxConstraints(
                                        minWidth: 28, minHeight: 28),
                                    tooltip: 'Report inappropriate message',
                                    icon: const Icon(
                                      Icons.flag_outlined,
                                      size: 16,
                                      color: Colors.grey,
                                    ),
                                    onPressed: () =>
                                        _confirmReport(context, appState, msg),
                                  ),
                              ],
                            ),
                            const SizedBox(height: 6),
                            Text(
                              msg.messageText,
                              style: const TextStyle(
                                fontSize: 13.5,
                                height: 1.38,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  );
                },
              );
            },
          ),
        ),
        // Quick Prompt Starters + Umlaut Helper + Composer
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
                    ..._starterPrompts.map(
                      (p) => Padding(
                        padding: const EdgeInsets.only(right: 6),
                        child: ActionChip(
                          label: Text(
                            p,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 11),
                          ),
                          visualDensity: VisualDensity.compact,
                          onPressed: () => _send(appState, p),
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
                      controller: _composerCtrl,
                      maxLength: 500,
                      maxLines: 2,
                      minLines: 1,
                      textInputAction: TextInputAction.send,
                      onSubmitted: (_) => _send(appState),
                      decoration: InputDecoration(
                        counterText: '',
                        hintText:
                            'Chat anonymously or type /afrin <question> in ${channel.label}...',
                        isDense: true,
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  FilledButton.icon(
                    onPressed: () => _send(appState),
                    icon: const Icon(Icons.send_rounded, size: 18),
                    label: const Text('Send'),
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
