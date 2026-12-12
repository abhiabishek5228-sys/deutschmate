import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/course_models.dart';
import '../models/fun_zone_models.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';
import '../widgets/funzone_media_and_rewards.dart';
import '../widgets/funzone_mini_games.dart';

class FunZoneScreen extends StatefulWidget {
  const FunZoneScreen({super.key});

  @override
  State<FunZoneScreen> createState() => _FunZoneScreenState();
}

class _FunZoneScreenState extends State<FunZoneScreen> {
  FunZoneTabId _activeTab = FunZoneTabId.games;

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<DeutschMateAppState>();
    final progress = appState.funZoneProgress;
    final activeLevel = appState.activeLevel;
    final claimable = progress.claimableChallengeCount;

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
      children: [
        // Hero Header & Level Switcher
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(20),
            gradient: const LinearGradient(
              colors: [Color(0xFF1D4ED8), Color(0xFF7C3AED), Color(0xFFB91C1C)],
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
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.16),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: const Icon(Icons.sports_esports_rounded,
                        color: Colors.white),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Fun Zone · Spiel & Spaß (A1–C2)',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 18,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        Text(
                          'Games, Music, Stories & Rewards · ${appState.nativeLanguage.flag} ${appState.nativeLanguage.name}',
                          style: TextStyle(
                            color: Colors.white.withValues(alpha: 0.86),
                            fontSize: 12.5,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Row(
                  children: CourseLevelId.values.map((lvl) {
                    final selected = lvl == activeLevel;
                    return Padding(
                      padding: const EdgeInsets.only(right: 6),
                      child: ChoiceChip(
                        label: Text(lvl.code),
                        selected: selected,
                        onSelected: (_) => appState.setActiveLevel(lvl),
                      ),
                    );
                  }).toList(),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),

        // 4 KPI Summary Strip
        Row(
          children: [
            _FunKpiCard(
              label: 'Total XP',
              value: '${progress.totalXp}',
              accent: DeutschMateColors.royalBlue,
            ),
            const SizedBox(width: 8),
            _FunKpiCard(
              label: 'Completed',
              value: '${progress.gamesCompleted}',
              accent: DeutschMateColors.emerald,
            ),
            const SizedBox(width: 8),
            _FunKpiCard(
              label: 'Play Time',
              value: formatMmSs(progress.totalSecondsPlayed),
              accent: DeutschMateColors.amber,
            ),
            const SizedBox(width: 8),
            _FunKpiCard(
              label: 'Badges',
              value: '${progress.unlockedBadgeIds.length}/${funZoneBadges.length}',
              accent: DeutschMateColors.vocabVioletSoft,
            ),
          ],
        ),
        const SizedBox(height: 12),

        // Sub-Tab Selector
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: [
              _tabChip(FunZoneTabId.games, Icons.sports_esports_rounded,
                  'Mini Games'),
              _tabChip(
                  FunZoneTabId.music, Icons.music_note_rounded, 'Music Zone'),
              _tabChip(
                  FunZoneTabId.videos, Icons.movie_rounded, 'Short Videos'),
              _tabChip(FunZoneTabId.activities, Icons.task_alt_rounded,
                  'Daily Activities'),
              _tabChip(
                FunZoneTabId.rewards,
                Icons.emoji_events_rounded,
                claimable > 0
                    ? 'Rewards ($claimable ready)'
                    : 'Challenges & Rewards',
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),

        if (_activeTab == FunZoneTabId.games)
          FunZoneMiniGamesSection(activeLevel: activeLevel)
        else if (_activeTab == FunZoneTabId.music)
          FunZoneMusicZoneSection(activeLevel: activeLevel)
        else if (_activeTab == FunZoneTabId.videos)
          FunZoneShortVideosSection(activeLevel: activeLevel)
        else if (_activeTab == FunZoneTabId.activities)
          FunZoneActivitiesSection(activeLevel: activeLevel)
        else
          const FunZoneRewardsSection(),
      ],
    );
  }

  Widget _tabChip(FunZoneTabId id, IconData icon, String label) {
    final selected = _activeTab == id;
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: ChoiceChip(
        avatar: Icon(
          icon,
          size: 17,
          color: selected ? Colors.white : DeutschMateColors.royalBlue,
        ),
        label: Text(label),
        selected: selected,
        onSelected: (_) => setState(() => _activeTab = id),
      ),
    );
  }
}

class _FunKpiCard extends StatelessWidget {
  final String label;
  final String value;
  final Color accent;

  const _FunKpiCard({
    required this.label,
    required this.value,
    required this.accent,
  });

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Card(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                value,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w800,
                  color: accent,
                  fontFeatures: const [FontFeature.tabularFigures()],
                ),
              ),
              const SizedBox(height: 2),
              Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w600),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
