import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../data/seed_daily.dart';
import '../models/course_models.dart';
import '../models/vocab_word.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';
import '../widgets/audio_speed_bar.dart';
import '../widgets/goal_celebration_widgets.dart';

class HomeDashboardScreen extends StatefulWidget {
  const HomeDashboardScreen({super.key});

  @override
  State<HomeDashboardScreen> createState() => _HomeDashboardScreenState();
}

class _HomeDashboardScreenState extends State<HomeDashboardScreen> {
  bool _showConfetti = false;
  bool _celebratedThisSession = false;

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<DeutschMateAppState>();
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final dateKey = formatDateKey(DateTime.now());
    final word = getWordOfTheDayForDate(dateKey, offset: appState.wordOffset);
    final proverb = appState.dailyProverb;
    final goalMins = appState.profile.dailyGoalMinutes.clamp(5, 180);
    final studyMins = appState.profile.currentStudyMinutes;
    final isGoalComplete = studyMins >= goalMins;
    final goalProgress = (studyMins / goalMins).clamp(0.0, 1.0);

    if (isGoalComplete && !_celebratedThisSession && !_showConfetti) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted) return;
        setState(() {
          _celebratedThisSession = true;
          _showConfetti = true;
        });
      });
    } else if (!isGoalComplete && _celebratedThisSession) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted) return;
        setState(() => _celebratedThisSession = false);
      });
    }

    return Stack(
      children: [
        ListView(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
          children: [
            // Welcome & Level Hero Card
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(22),
                gradient: const LinearGradient(
                  colors: [
                    Color(0xFF1E3A8A),
                    Color(0xFF4F46E5),
                    Color(0xFF991B1B),
                  ],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 10, vertical: 4),
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.16),
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: Text(
                          '${appState.profile.isTutor ? "Tutor (${appState.profile.tutorCefrLevel.isEmpty ? "B2+" : appState.profile.tutorCefrLevel}) · " : ""}CEFR ${appState.activeLevel.code} · ${appState.nativeLanguage.flag} ${appState.nativeLanguage.name}',
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                      const Spacer(),
                      PulsingFlameBadge(
                        isGoalComplete: isGoalComplete,
                        streakDays: appState.profile.streakDays,
                        onTap: isGoalComplete
                            ? () => setState(() => _showConfetti = true)
                            : null,
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Text(
                    'Hallo ${appState.profile.name}! Bereit für ${appState.activeLevel.code}?',
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 22,
                      fontWeight: FontWeight.w800,
                      letterSpacing: -0.4,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    'Target: ${appState.profile.targetExam} · Start Day 1 with the 30-letter Alphabet & Numbers (0–20) or chat live with Klara.',
                    style: TextStyle(
                      color: Colors.white.withValues(alpha: 0.88),
                      fontSize: 13.5,
                    ),
                  ),
                  const SizedBox(height: 14),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      ElevatedButton.icon(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: Colors.white,
                          foregroundColor: DeutschMateColors.lightText,
                          shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(12)),
                        ),
                        onPressed: () => appState.setTab(AppSectionTab.course),
                        icon: const Icon(Icons.play_arrow_rounded),
                        label: const Text('Open Day 1 Course'),
                      ),
                      OutlinedButton.icon(
                        style: OutlinedButton.styleFrom(
                          foregroundColor: Colors.white,
                          side: const BorderSide(color: Colors.white54),
                          shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(12)),
                        ),
                        onPressed: () =>
                            appState.openSubStudio(SubStudioRoute.klara),
                        icon: const Icon(Icons.record_voice_over_rounded),
                        label: const Text('Talk to Klara AI'),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),
            // Daily Study Goal Progress & Celebration Card
            Card(
              color: isGoalComplete
                  ? DeutschMateColors.amber.withValues(alpha: 0.12)
                  : null,
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Icon(
                          Icons.local_fire_department_rounded,
                          color: isGoalComplete
                              ? DeutschMateColors.amber
                              : Colors.grey,
                          size: 22,
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            isGoalComplete
                                ? 'Daily Study Goal Complete! ($studyMins / ${goalMins}m)'
                                : 'Daily Study Goal: $studyMins / ${goalMins}m',
                            style: const TextStyle(
                              fontSize: 13.5,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ),
                        if (!isGoalComplete)
                          TextButton.icon(
                            onPressed: () => appState.logDailyStudyMinutes(10),
                            icon: const Icon(Icons.add_rounded, size: 18),
                            label: const Text('+10m'),
                          )
                        else
                          FilledButton.tonalIcon(
                            onPressed: () =>
                                setState(() => _showConfetti = true),
                            icon: const Icon(Icons.celebration_rounded,
                                size: 17),
                            label: const Text('Celebrate'),
                          ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(999),
                      child: LinearProgressIndicator(
                        value: goalProgress,
                        minHeight: 8,
                        backgroundColor: Colors.grey.withValues(alpha: 0.2),
                        color: isGoalComplete
                            ? DeutschMateColors.amber
                            : DeutschMateColors.royalBlue,
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 12),
            // Zero-start telemetry metrics row
            Row(
              children: [
                _MetricCard(
                  label: 'Lessons Done',
                  value: '${appState.profile.completedLessons}',
                  accent: DeutschMateColors.royalBlue,
                ),
                const SizedBox(width: 10),
                _MetricCard(
                  label: 'Words Mastered',
                  value: '${appState.profile.wordsLearned}',
                  accent: DeutschMateColors.emerald,
                ),
                const SizedBox(width: 10),
                _MetricCard(
                  label: 'Exam Readiness',
                  value: '${appState.moduleReadiness.overallReadiness}%',
                  accent: DeutschMateColors.crimson,
                ),
              ],
            ),
        const SizedBox(height: 16),
        // Quick Studio Launch Grid
        Text(
          'Interactive Studios',
          style: TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.w800,
            color:
                isDark ? DeutschMateColors.darkText : DeutschMateColors.lightText,
          ),
        ),
        const SizedBox(height: 10),
        GridView.count(
          crossAxisCount: MediaQuery.of(context).size.width > 720 ? 4 : 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          crossAxisSpacing: 10,
          mainAxisSpacing: 10,
          childAspectRatio: 1.55,
          children: [
            _StudioTile(
              title: 'Klara Live AI',
              subtitle: 'Instant stream voice chat',
              icon: Icons.spatial_audio_off_rounded,
              color: DeutschMateColors.emerald,
              onTap: () => appState.openSubStudio(SubStudioRoute.klara),
            ),
            _StudioTile(
              title: 'Hannah Tutor',
              subtitle: '4-Case grammar studio',
              icon: Icons.school_rounded,
              color: DeutschMateColors.crimson,
              onTap: () => appState.openSubStudio(SubStudioRoute.hannah),
            ),
            _StudioTile(
              title: 'Pronunciation',
              subtitle: 'Voice mic & AI waveform',
              icon: Icons.mic_rounded,
              color: DeutschMateColors.indigo,
              onTap: () =>
                  appState.openSubStudio(SubStudioRoute.pronunciation),
            ),
            _StudioTile(
              title: 'Mock Exams',
              subtitle: 'Goethe & telc 3-Teile',
              icon: Icons.assignment_turned_in_rounded,
              color: DeutschMateColors.amber,
              onTap: () => appState.setTab(AppSectionTab.practice),
            ),
          ],
        ),
        const SizedBox(height: 10),
        _FunZoneLaunchCard(
          xp: appState.funZoneProgress.totalXp,
          badgesCount: appState.funZoneProgress.unlockedBadgeIds.length,
          gamesPlayed: appState.funZoneProgress.gamesCompleted,
          onTap: () => appState.openSubStudio(SubStudioRoute.funZone),
        ),
        const SizedBox(height: 10),
        Row(
          children: [
            Expanded(
              child: _CommunityQuickCard(
                title: 'Friends Zone',
                subtitle:
                    'Anonymous group chat (${appState.friendsAnonymousHandle})',
                icon: Icons.groups_rounded,
                accent: DeutschMateColors.emerald,
                buttonLabel: 'Join Chat',
                onTap: () => appState.setTab(AppSectionTab.friendsZone),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: _CommunityQuickCard(
                title: 'AI Doubt Tutor',
                subtitle: 'ChatGPT-style English, DE & ML help',
                icon: Icons.auto_awesome_rounded,
                accent: DeutschMateColors.indigo,
                buttonLabel: 'Ask AI',
                onTap: () => appState.openAiDoubtChat(),
              ),
            ),
          ],
        ),
        const SizedBox(height: 18),
        // Word of the Day Card
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: DeutschMateColors.royalBlue
                            .withValues(alpha: 0.14),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: const Text(
                        'WORT DES TAGES',
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                          color: DeutschMateColors.royalBlue,
                        ),
                      ),
                    ),
                    const Spacer(),
                    const AudioSpeedBar(),
                  ],
                ),
                const SizedBox(height: 12),
                Row(
                  crossAxisAlignment: CrossAxisAlignment.center,
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            word.german,
                            style: const TextStyle(
                              fontSize: 22,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                          Text(
                            '${word.ipa} · ${word.genderLabel} · Pl: ${word.plural}',
                            style: TextStyle(
                              fontSize: 12.5,
                              color: isDark
                                  ? DeutschMateColors.darkMuted
                                  : DeutschMateColors.lightMuted,
                            ),
                          ),
                        ],
                      ),
                    ),
                    SpeakButton(
                      text: word.german,
                      utteranceId: 'wotd_${word.id}',
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Text(
                  word.english,
                  style: const TextStyle(
                      fontSize: 16, fontWeight: FontWeight.w700),
                ),
                const SizedBox(height: 6),
                Text(
                  '“${word.exampleGerman}”',
                  style: const TextStyle(
                    fontSize: 13.5,
                    fontStyle: FontStyle.italic,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                Text(
                  word.exampleEnglish,
                  style: TextStyle(
                    fontSize: 12.5,
                    color: isDark
                        ? DeutschMateColors.darkMuted
                        : DeutschMateColors.lightMuted,
                  ),
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    OutlinedButton.icon(
                      onPressed: () {
                        appState.addOrUpdateVocabWord(
                          VocabWord(
                            id: 'wotd_save_${word.id}',
                            uid: appState.profile.uid,
                            german: word.german,
                            article: word.article,
                            plural: word.plural,
                            ipa: word.ipa,
                            english: word.english,
                            nativeLanguageCode:
                                appState.profile.nativeLanguageCode,
                            nativeMeaning: word.english,
                            exampleGerman: word.exampleGerman,
                            exampleEnglish: word.exampleEnglish,
                            category: 'Word of the Day',
                            level: word.cefrLevel,
                            needsPractice: true,
                          ),
                        );
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content:
                                Text('Saved "${word.german}" to Vocabulary Book'),
                          ),
                        );
                      },
                      icon: const Icon(Icons.bookmark_add_outlined, size: 18),
                      label: const Text('Save Word'),
                    ),
                    const Spacer(),
                    TextButton.icon(
                      onPressed: appState.nextWordOfTheDay,
                      icon: const Icon(Icons.refresh_rounded, size: 18),
                      label: const Text('Next Word'),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
        // Daily German Proverb Card
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const Text(
                      'SPRICHWORT DES TAGES · DAILY PROVERB',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                        color: DeutschMateColors.amber,
                      ),
                    ),
                    const Spacer(),
                    SpeakButton(
                      text: proverb.german,
                      utteranceId: 'proverb_${proverb.dateKey}',
                      compact: true,
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Text(
                  '„${proverb.german}“',
                  style: const TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  proverb.english,
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                if (proverb.literalEnglish.isNotEmpty) ...[
                  const SizedBox(height: 4),
                  Text(
                    'Literally: "${proverb.literalEnglish}" — ${proverb.meaningNote}',
                    style: TextStyle(
                      fontSize: 12.5,
                      color: isDark
                          ? DeutschMateColors.darkMuted
                          : DeutschMateColors.lightMuted,
                    ),
                  ),
                ],
                Align(
                  alignment: Alignment.centerRight,
                  child: TextButton.icon(
                    onPressed: appState.nextProverbOfTheDay,
                    icon: const Icon(Icons.auto_awesome_rounded, size: 16),
                    label: const Text('Another Proverb'),
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    ),
        Positioned.fill(
          child: DailyGoalConfettiOverlay(
            active: _showConfetti,
            onCompleted: () {
              if (mounted) {
                setState(() => _showConfetti = false);
              }
            },
          ),
        ),
      ],
    );
  }
}

class _MetricCard extends StatelessWidget {
  final String label;
  final String value;
  final Color accent;

  const _MetricCard({
    required this.label,
    required this.value,
    required this.accent,
  });

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Card(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                value,
                style: TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.w800,
                  color: accent,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                label,
                style: const TextStyle(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _StudioTile extends StatelessWidget {
  final String title;
  final String subtitle;
  final IconData icon;
  final Color color;
  final VoidCallback onTap;

  const _StudioTile({
    required this.title,
    required this.subtitle,
    required this.icon,
    required this.color,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      child: InkWell(
        borderRadius: BorderRadius.circular(20),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: color.withValues(alpha: 0.14),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Icon(icon, color: color, size: 20),
              ),
              const Spacer(),
              Text(
                title,
                style: const TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w800,
                ),
              ),
              Text(
                subtitle,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontSize: 11.5, color: Colors.grey),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _FunZoneLaunchCard extends StatelessWidget {
  final int xp;
  final int badgesCount;
  final int gamesPlayed;
  final VoidCallback onTap;

  const _FunZoneLaunchCard({
    required this.xp,
    required this.badgesCount,
    required this.gamesPlayed,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      child: InkWell(
        borderRadius: BorderRadius.circular(20),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(20),
            gradient: LinearGradient(
              colors: [
                DeutschMateColors.vocabViolet.withValues(alpha: 0.16),
                DeutschMateColors.crimson.withValues(alpha: 0.10),
              ],
              begin: Alignment.centerLeft,
              end: Alignment.centerRight,
            ),
          ),
          child: Row(
            children: [
              Container(
                padding: const EdgeInsets.all(11),
                decoration: BoxDecoration(
                  color: DeutschMateColors.vocabViolet.withValues(alpha: 0.18),
                  borderRadius: BorderRadius.circular(14),
                ),
                child: const Icon(
                  Icons.sports_esports_rounded,
                  color: DeutschMateColors.vocabVioletSoft,
                  size: 26,
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'Fun Zone · Spiel & Spaß',
                      style: TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '8 mini-games, karaoke songs & short stories · $xp XP · $badgesCount badges',
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 12,
                        color: Colors.grey,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              FilledButton.tonal(
                onPressed: onTap,
                child: Text(gamesPlayed > 0 ? 'Continue' : 'Play'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _CommunityQuickCard extends StatelessWidget {
  final String title;
  final String subtitle;
  final IconData icon;
  final Color accent;
  final String buttonLabel;
  final VoidCallback onTap;

  const _CommunityQuickCard({
    required this.title,
    required this.subtitle,
    required this.icon,
    required this.accent,
    required this.buttonLabel,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      child: InkWell(
        borderRadius: BorderRadius.circular(20),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: accent.withValues(alpha: 0.14),
                      borderRadius: BorderRadius.circular(11),
                    ),
                    child: Icon(icon, color: accent, size: 20),
                  ),
                  const Spacer(),
                  Icon(Icons.arrow_forward_rounded, size: 18, color: accent),
                ],
              ),
              const SizedBox(height: 10),
              Text(
                title,
                style: const TextStyle(
                  fontSize: 14.5,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                subtitle,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontSize: 11.5, color: Colors.grey),
              ),
              const SizedBox(height: 10),
              FilledButton.tonal(
                onPressed: onTap,
                child: Text(buttonLabel),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

