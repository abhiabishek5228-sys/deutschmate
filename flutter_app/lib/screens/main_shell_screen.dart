import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/course_models.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';
import '../widgets/brand_logo.dart';
import '../widgets/language_picker_modal.dart';
import '../widgets/user_avatar_badge.dart';
import 'ai_doubt_chatbot_screen.dart';
import 'friends_zone_screen.dart';
import 'fun_zone_screen.dart';
import 'hannah_tutor_screen.dart';
import 'home_dashboard_screen.dart';
import 'klara_conversation_screen.dart';
import 'language_course_screen.dart';
import 'practice_exam_screen.dart';
import 'profile_settings_screen.dart';
import 'pronunciation_practice_screen.dart';
import 'smart_translator_screen.dart';
import 'tutor_dashboard_screen.dart';
import 'vocabulary_book_screen.dart';

class MainShellScreen extends StatelessWidget {
  const MainShellScreen({super.key});

  static const List<(AppSectionTab, String, IconData)> _navItems = [
    (AppSectionTab.home, 'Home', Icons.home_rounded),
    (AppSectionTab.course, 'Course', Icons.menu_book_rounded),
    (AppSectionTab.friendsZone, 'Friends', Icons.groups_rounded),
    (AppSectionTab.translate, 'Translate', Icons.translate_rounded),
    (AppSectionTab.vocabs, 'Vocabs', Icons.style_rounded),
    (AppSectionTab.profile, 'Profile', Icons.person_rounded),
  ];

  void _showNotificationsSheet(
      BuildContext context, DeutschMateAppState state) {
    showModalBottomSheet<void>(
      context: context,
      builder: (ctx) {
        return Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                children: [
                  const Text(
                    'Notifications',
                    style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
                  ),
                  const Spacer(),
                  TextButton(
                    onPressed: () {
                      state.markAllNotificationsRead();
                      Navigator.of(ctx).pop();
                    },
                    child: const Text('Mark All Read'),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              ...state.notifications.map((n) => ListTile(
                    leading: Icon(
                      n.unread
                          ? Icons.mark_chat_unread_rounded
                          : Icons.notifications_none_rounded,
                      color: n.unread ? DeutschMateColors.crimson : Colors.grey,
                    ),
                    title: Text(n.title,
                        style: const TextStyle(fontWeight: FontWeight.w700)),
                    subtitle: Text(n.message),
                    trailing:
                        Text(n.timeLabel, style: const TextStyle(fontSize: 11)),
                  )),
            ],
          ),
        );
      },
    );
  }

  String _subStudioTitle(SubStudioRoute r) {
    switch (r) {
      case SubStudioRoute.klara:
        return 'Klara Live AI Studio';
      case SubStudioRoute.hannah:
        return 'Hannah 4-Case Grammar Studio';
      case SubStudioRoute.pronunciation:
        return 'Pronunciation Practice';
      case SubStudioRoute.funZone:
        return 'Fun Zone · Spiel & Spaß';
      case SubStudioRoute.friendsZone:
        return 'Friends Zone · Study Chat';
      case SubStudioRoute.aiAssistant:
        return 'AI Study Assistant';
      case SubStudioRoute.none:
        return '';
    }
  }

  Widget _buildBody(DeutschMateAppState state) {
    switch (state.activeSubStudio) {
      case SubStudioRoute.klara:
        return const KlaraConversationScreen();
      case SubStudioRoute.hannah:
        return const HannahTutorScreen();
      case SubStudioRoute.pronunciation:
        return const PronunciationPracticeScreen();
      case SubStudioRoute.funZone:
        return const FunZoneScreen();
      case SubStudioRoute.friendsZone:
        return const FriendsZoneScreen();
      case SubStudioRoute.aiAssistant:
        return const AiDoubtChatbotScreen();
      case SubStudioRoute.none:
        switch (state.activeTab) {
          case AppSectionTab.home:
            return state.profile.isTutor
                ? const TutorDashboardScreen()
                : const HomeDashboardScreen();
          case AppSectionTab.course:
            return const LanguageCourseScreen();
          case AppSectionTab.friendsZone:
            return const FriendsZoneScreen();
          case AppSectionTab.translate:
            return const SmartTranslatorScreen();
          case AppSectionTab.vocabs:
            return const VocabularyBookScreen();
          case AppSectionTab.practice:
            return const PracticeExamScreen();
          case AppSectionTab.profile:
            return const ProfileSettingsScreen();
        }
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = context.watch<DeutschMateAppState>();
    final isDesktop = MediaQuery.of(context).size.width >= 900;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final isVocabsBg = state.activeSubStudio == SubStudioRoute.none &&
        state.activeTab == AppSectionTab.vocabs;

    return Scaffold(
      backgroundColor: isVocabsBg ? DeutschMateColors.vocabBlack : null,
      appBar: AppBar(
        elevation: 0,
        backgroundColor: isVocabsBg
            ? DeutschMateColors.vocabBlack
            : (isDark
                ? DeutschMateColors.darkCanvas
                : DeutschMateColors.lightSurface),
        titleSpacing: 16,
        leading: state.activeSubStudio != SubStudioRoute.none
            ? IconButton(
                icon: const Icon(Icons.arrow_back_rounded),
                onPressed: state.closeSubStudio,
              )
            : null,
        title: state.activeSubStudio != SubStudioRoute.none
            ? Text(
                _subStudioTitle(state.activeSubStudio),
                style:
                    const TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
              )
            : (!isDesktop ? const BrandLogo(size: 32, compactSubtitle: true) : null),
        actions: [
          // Active Level Pole Quick Switcher
          PopupMenuButton<CourseLevelId>(
            tooltip: 'Switch CEFR Level',
            onSelected: state.setActiveLevel,
            itemBuilder: (_) => CourseLevelId.values
                .map(
                  (l) => PopupMenuItem(
                    value: l,
                    child: Text('${l.code} · ${l.defaultExam}'),
                  ),
                )
                .toList(),
            child: Container(
              margin: const EdgeInsets.symmetric(vertical: 10),
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              decoration: BoxDecoration(
                color: DeutschMateColors.crimson.withValues(alpha: 0.14),
                borderRadius: BorderRadius.circular(10),
                border: Border.all(
                    color: DeutschMateColors.crimson.withValues(alpha: 0.45)),
              ),
              child: Row(
                children: [
                  Text(
                    state.activeLevel.code,
                    style: const TextStyle(
                      fontWeight: FontWeight.w800,
                      fontSize: 12.5,
                      color: DeutschMateColors.crimson,
                    ),
                  ),
                  const Icon(Icons.keyboard_arrow_down_rounded,
                      size: 16, color: DeutschMateColors.crimson),
                ],
              ),
            ),
          ),
          const SizedBox(width: 4),
          if (!isDesktop) ...[
            IconButton(
              tooltip: 'AI Study Assistant',
              onPressed: () => state.openAiDoubtChat(),
              icon: Icon(
                Icons.auto_awesome_rounded,
                color: state.activeSubStudio == SubStudioRoute.aiAssistant
                    ? DeutschMateColors.crimson
                    : DeutschMateColors.indigo,
              ),
            ),
            IconButton(
              tooltip: 'Fun Zone · Games & Music',
              onPressed: () => state.openSubStudio(SubStudioRoute.funZone),
              icon: Icon(
                Icons.sports_esports_rounded,
                color: state.activeSubStudio == SubStudioRoute.funZone
                    ? DeutschMateColors.crimson
                    : DeutschMateColors.vocabVioletSoft,
              ),
            ),
          ],
          // Native Language Picker Trigger
          IconButton(
            tooltip: 'Native Language (${state.nativeLanguage.name})',
            onPressed: () => showNativeLanguagePickerModal(
              context,
              currentCode: state.nativeLanguage.code,
              onSelected: state.setNativeLanguage,
            ),
            icon: Text(state.nativeLanguage.flag,
                style: const TextStyle(fontSize: 19)),
          ),
          // Notification Bell
          Stack(
            children: [
              IconButton(
                tooltip: 'Notifications',
                onPressed: () => _showNotificationsSheet(context, state),
                icon: const Icon(Icons.notifications_outlined),
              ),
              if (state.unreadNotificationCount > 0)
                Positioned(
                  right: 8,
                  top: 8,
                  child: Container(
                    width: 8,
                    height: 8,
                    decoration: const BoxDecoration(
                      color: DeutschMateColors.crimson,
                      shape: BoxShape.circle,
                    ),
                  ),
                ),
            ],
          ),
          // Theme Switcher
          IconButton(
            tooltip: 'Toggle Light / Dark theme',
            onPressed: state.toggleTheme,
            icon: Icon(
              isDark ? Icons.light_mode_rounded : Icons.dark_mode_rounded,
            ),
          ),
          const SizedBox(width: 6),
        ],
      ),
      body: Row(
        children: [
          if (isDesktop)
            Container(
              width: 244,
              decoration: BoxDecoration(
                color: isVocabsBg
                    ? DeutschMateColors.vocabCard
                    : (isDark
                        ? DeutschMateColors.darkSurface
                        : DeutschMateColors.lightSurface),
                border: Border(
                  right: BorderSide(
                    color: isVocabsBg
                        ? DeutschMateColors.vocabViolet.withValues(alpha: 0.35)
                        : (isDark
                            ? DeutschMateColors.darkBorder
                            : DeutschMateColors.lightBorder),
                  ),
                ),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Padding(
                    padding: EdgeInsets.fromLTRB(18, 18, 18, 14),
                    child: BrandLogo(size: 36),
                  ),
                  ..._navItems.map((item) {
                    final selected =
                        state.activeSubStudio == SubStudioRoute.none &&
                            state.activeTab == item.$1;
                    return Padding(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 10, vertical: 3),
                      child: ListTile(
                        shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14)),
                        selected: selected,
                        selectedTileColor:
                            DeutschMateColors.crimson.withValues(alpha: 0.14),
                        leading: Icon(
                          item.$3,
                          color: selected ? DeutschMateColors.crimson : null,
                        ),
                        title: Text(
                          item.$2,
                          style: TextStyle(
                            fontWeight:
                                selected ? FontWeight.w800 : FontWeight.w600,
                          ),
                        ),
                        onTap: () => state.setTab(item.$1),
                      ),
                    );
                  }),
                  const Divider(height: 24),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    child: Text(
                      'TUTORS & LABS',
                      style: TextStyle(
                        fontSize: 10.5,
                        fontWeight: FontWeight.w800,
                        color: Colors.grey.shade500,
                      ),
                    ),
                  ),
                  ListTile(
                    leading: const Icon(Icons.record_voice_over_rounded,
                        color: DeutschMateColors.emerald),
                    title: const Text('Klara Live AI',
                        style: TextStyle(fontSize: 13.5)),
                    onTap: () => state.openSubStudio(SubStudioRoute.klara),
                  ),
                  ListTile(
                    leading: const Icon(Icons.school_rounded,
                        color: DeutschMateColors.crimson),
                    title: const Text('Hannah Grammar',
                        style: TextStyle(fontSize: 13.5)),
                    onTap: () => state.openSubStudio(SubStudioRoute.hannah),
                  ),
                  ListTile(
                    leading: const Icon(Icons.mic_rounded,
                        color: DeutschMateColors.indigo),
                    title: const Text('Pronunciation',
                        style: TextStyle(fontSize: 13.5)),
                    onTap: () =>
                        state.openSubStudio(SubStudioRoute.pronunciation),
                  ),
                  ListTile(
                    leading: const Icon(Icons.sports_esports_rounded,
                        color: DeutschMateColors.vocabVioletSoft),
                    title: const Text('Fun Zone',
                        style: TextStyle(fontSize: 13.5)),
                    onTap: () => state.openSubStudio(SubStudioRoute.funZone),
                  ),
                  ListTile(
                    leading: const Icon(Icons.auto_awesome_rounded,
                        color: DeutschMateColors.indigo),
                    title: const Text('AI Study Tutor',
                        style: TextStyle(fontSize: 13.5)),
                    onTap: () => state.openAiDoubtChat(),
                  ),
                  const Spacer(),
                  InkWell(
                    onTap: () => state.setTab(AppSectionTab.profile),
                    child: Padding(
                      padding: const EdgeInsets.all(14),
                      child: Row(
                        children: [
                          UserAvatarBadge(
                            avatarId: state.profile.avatarId,
                            userName: state.profile.name,
                            size: 36,
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  state.profile.name,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                      fontWeight: FontWeight.w800,
                                      fontSize: 13),
                                ),
                                Text(
                                  '${state.activeLevel.code} · ${state.nativeLanguage.name}',
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                      fontSize: 11, color: Colors.grey),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          Expanded(child: _buildBody(state)),
        ],
      ),
      floatingActionButton: (!state.profile.isTutor &&
              state.activeSubStudio != SubStudioRoute.aiAssistant &&
              state.activeSubStudio != SubStudioRoute.friendsZone &&
              state.activeSubStudio != SubStudioRoute.hannah &&
              state.activeSubStudio != SubStudioRoute.klara &&
              !(state.activeSubStudio == SubStudioRoute.none &&
                  (state.activeTab == AppSectionTab.friendsZone ||
                      state.activeTab == AppSectionTab.course)))
          ? FloatingActionButton.extended(
              heroTag: 'ai_study_assistant_fab',
              elevation: 4,
              backgroundColor: DeutschMateColors.indigo,
              foregroundColor: Colors.white,
              onPressed: () => state.openAiDoubtChat(),
              icon: const Icon(Icons.auto_awesome_rounded, size: 20),
              label: const Text(
                'AI Study Tutor',
                style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13),
              ),
            )
          : null,
      floatingActionButtonLocation: FloatingActionButtonLocation.endFloat,
      bottomNavigationBar: isDesktop
          ? null
          : NavigationBarTheme(
              data: NavigationBarThemeData(
                labelTextStyle: WidgetStateProperty.resolveWith((states) {
                  final selected = states.contains(WidgetState.selected);
                  return TextStyle(
                    fontSize: 11,
                    fontWeight: selected ? FontWeight.w800 : FontWeight.w600,
                    overflow: TextOverflow.ellipsis,
                  );
                }),
              ),
              child: NavigationBar(
                height: 66,
                labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
                selectedIndex: _navItems
                    .indexWhere((item) => item.$1 == state.activeTab)
                    .clamp(0, _navItems.length - 1),
                onDestinationSelected: (idx) =>
                    state.setTab(_navItems[idx].$1),
                destinations: _navItems
                    .map(
                      (item) => NavigationDestination(
                        icon: Icon(item.$3, size: 22),
                        label: item.$2,
                      ),
                    )
                    .toList(),
              ),
            ),
    );
  }
}
