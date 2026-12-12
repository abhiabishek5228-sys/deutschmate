import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/user_profile.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';
import '../widgets/brand_logo.dart';

class MasterLanguageWelcomeScreen extends StatelessWidget {
  const MasterLanguageWelcomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<DeutschMateAppState>();
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final muted = isDark ? DeutschMateColors.darkMuted : DeutschMateColors.lightMuted;

    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(22),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 540),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const BrandLogo(size: 48),
                      IconButton(
                        tooltip: 'Toggle Light / Dark theme',
                        onPressed: appState.toggleTheme,
                        icon: Icon(
                          isDark ? Icons.light_mode_rounded : Icons.dark_mode_rounded,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 24),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                    decoration: BoxDecoration(
                      color: DeutschMateColors.royalBlue.withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(
                        color: DeutschMateColors.royalBlue.withValues(alpha: 0.3),
                      ),
                    ),
                    child: const Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          Icons.translate_rounded,
                          size: 16,
                          color: DeutschMateColors.royalBlue,
                        ),
                        SizedBox(width: 8),
                        Text(
                          'Master German with English & Your Native Language',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w800,
                            color: DeutschMateColors.royalBlue,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),
                  const Text(
                    'Willkommen bei DeutschMate',
                    style: TextStyle(
                      fontSize: 28,
                      fontWeight: FontWeight.w800,
                      letterSpacing: -0.6,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Your all-in-one A1–C2 German studio featuring Klara Live AI, Hannah 4-case grammar tutor, 38+ native explanation languages (including Malayalam), voice pronunciation practice, and Goethe/telc mock exams.',
                    style: TextStyle(
                      fontSize: 14.5,
                      height: 1.5,
                      color: muted,
                    ),
                  ),
                  const SizedBox(height: 24),
                  _WelcomePathCard(
                    badgeText: 'LEARN A1–C2 GERMAN & STUDIOS',
                    title: 'Login / Sign Up as a Student',
                    description:
                        'Explore the 5-screen interactive tour, master the 30-letter German alphabet, chat with Klara AI, and track your daily vocabulary and study streaks.',
                    icon: Icons.school_rounded,
                    accent: DeutschMateColors.royalBlue,
                    ctaLabel: 'Continue as Student',
                    highlights: const [
                      'Covers A1 (45 days), A2 (55 days) & B1–C2 tracks',
                      'Includes 8 mini-games, Fun Zone, & Friends Zone chat',
                    ],
                    onTap: () => appState.selectOnboardingRole(UserRole.student),
                  ),
                  const SizedBox(height: 16),
                  _WelcomePathCard(
                    badgeText: 'VERIFIED B2+ TUTORS & EARNINGS',
                    title: 'Login / Sign Up as a Tutor',
                    description:
                        'For speakers who have passed CEFR B2, C1, or C2. Manage doubt sessions, review student writing, and track transparent platform earnings.',
                    icon: Icons.workspace_premium_rounded,
                    accent: DeutschMateColors.crimson,
                    ctaLabel: 'Continue as Tutor (B2+ Required)',
                    highlights: const [
                      'Mandatory CEFR B2+ qualification check',
                      'Tutor Dashboard with 15% platform fee & $10 payouts',
                    ],
                    onTap: () => appState.selectOnboardingRole(UserRole.tutor),
                  ),
                  const SizedBox(height: 20),
                  Text(
                    'Both iOS and Android apps support offline SQLite caching and secure Firebase Cloud sync.',
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 12, color: muted),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _WelcomePathCard extends StatelessWidget {
  final String badgeText;
  final String title;
  final String description;
  final IconData icon;
  final Color accent;
  final String ctaLabel;
  final List<String> highlights;
  final VoidCallback onTap;

  const _WelcomePathCard({
    required this.badgeText,
    required this.title,
    required this.description,
    required this.icon,
    required this.accent,
    required this.ctaLabel,
    required this.highlights,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final muted = isDark ? DeutschMateColors.darkMuted : DeutschMateColors.lightMuted;

    return Card(
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(22),
        side: BorderSide(color: accent.withValues(alpha: 0.38), width: 1.4),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(22),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: accent.withValues(alpha: 0.14),
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: Icon(icon, color: accent, size: 28),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                      decoration: BoxDecoration(
                        color: accent.withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Text(
                        badgeText,
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                          letterSpacing: 0.4,
                          color: accent,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              Text(
                title,
                style: const TextStyle(
                  fontSize: 19,
                  fontWeight: FontWeight.w800,
                  letterSpacing: -0.2,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                description,
                style: TextStyle(fontSize: 13.5, height: 1.45, color: muted),
              ),
              const SizedBox(height: 12),
              for (final item in highlights)
                Padding(
                  padding: const EdgeInsets.only(bottom: 5),
                  child: Row(
                    children: [
                      Icon(Icons.check_circle_rounded, size: 16, color: accent),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          item,
                          style: const TextStyle(
                            fontSize: 12.5,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              const SizedBox(height: 16),
              SizedBox(
                width: double.infinity,
                child: FilledButton.icon(
                  style: FilledButton.styleFrom(
                    backgroundColor: accent,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                    ),
                  ),
                  onPressed: onTap,
                  icon: const Icon(Icons.arrow_forward_rounded, size: 18),
                  label: Text(
                    ctaLabel,
                    style: const TextStyle(fontWeight: FontWeight.w800),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
