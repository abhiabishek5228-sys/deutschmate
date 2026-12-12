import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/user_profile.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';
import '../widgets/brand_logo.dart';

class RoleSelectionOnboardingScreen extends StatelessWidget {
  const RoleSelectionOnboardingScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<DeutschMateAppState>();
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final muted =
        isDark ? DeutschMateColors.darkMuted : DeutschMateColors.lightMuted;

    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(20),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 520),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const BrandLogo(size: 44),
                      IconButton(
                        tooltip: 'Toggle Light / Dark theme',
                        onPressed: appState.toggleTheme,
                        icon: Icon(
                          isDark
                              ? Icons.light_mode_rounded
                              : Icons.dark_mode_rounded,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 20),
                  Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                    decoration: BoxDecoration(
                      color: DeutschMateColors.royalBlue.withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(
                        color:
                            DeutschMateColors.royalBlue.withValues(alpha: 0.3),
                      ),
                    ),
                    child: const Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          Icons.verified_user_rounded,
                          size: 16,
                          color: DeutschMateColors.royalBlue,
                        ),
                        SizedBox(width: 6),
                        Text(
                          'Step 1 · Choose Your DeutschMate Role',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w800,
                            color: DeutschMateColors.royalBlue,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 14),
                  const Text(
                    'Willkommen bei DeutschMate',
                    style: TextStyle(
                      fontSize: 26,
                      fontWeight: FontWeight.w800,
                      letterSpacing: -0.5,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    'Select how you want to enter DeutschMate today. You can switch roles cleanly anytime.',
                    style: TextStyle(
                      fontSize: 14,
                      height: 1.45,
                      color: muted,
                    ),
                  ),
                  const SizedBox(height: 22),
                  _RoleChoiceCard(
                    badgeText: 'LEARN A1–C2 GERMAN',
                    title: 'Login / Sign Up as a Student',
                    description:
                        'Start your structured 45-day A1 or A2–C2 course, practice with Klara & Hannah AI, master vocabulary, and prepare for Goethe / telc exams.',
                    icon: Icons.school_rounded,
                    accent: DeutschMateColors.royalBlue,
                    ctaLabel: 'Continue as Student',
                    highlights: const [
                      '30-letter Alphabet, 4-Case Grammar & AI Doubt Tutor',
                      'Interactive feature walkthrough right after login',
                    ],
                    onTap: () =>
                        appState.selectOnboardingRole(UserRole.student),
                  ),
                  const SizedBox(height: 14),
                  _RoleChoiceCard(
                    badgeText: 'MINIMUM CEFR B2 REQUIRED',
                    title: 'Login / Sign Up as a Tutor',
                    description:
                        'For learners and speakers who have passed at least CEFR B2 (B2, C1, or C2) and want a verified DeutschMate Tutor profile.',
                    icon: Icons.workspace_premium_rounded,
                    accent: DeutschMateColors.crimson,
                    ctaLabel: 'Continue as Tutor (B2+)',
                    highlights: const [
                      'Requires B2, C1, or C2 German qualification',
                      'A1, A2, and B1 levels are blocked from tutor signup',
                    ],
                    onTap: () => appState.selectOnboardingRole(UserRole.tutor),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    'Both iOS & Android keep your local offline cache and Firestore sync intact when switching roles.',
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

class _RoleChoiceCard extends StatelessWidget {
  final String badgeText;
  final String title;
  final String description;
  final IconData icon;
  final Color accent;
  final String ctaLabel;
  final List<String> highlights;
  final VoidCallback onTap;

  const _RoleChoiceCard({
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
    final muted =
        isDark ? DeutschMateColors.darkMuted : DeutschMateColors.lightMuted;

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
                    padding: const EdgeInsets.all(11),
                    decoration: BoxDecoration(
                      color: accent.withValues(alpha: 0.14),
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: Icon(icon, color: accent, size: 26),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 10, vertical: 5),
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
              const SizedBox(height: 14),
              Text(
                title,
                style: const TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w800,
                  letterSpacing: -0.2,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                description,
                style: TextStyle(fontSize: 13.5, height: 1.4, color: muted),
              ),
              const SizedBox(height: 12),
              for (final item in highlights)
                Padding(
                  padding: const EdgeInsets.only(bottom: 4),
                  child: Row(
                    children: [
                      Icon(Icons.check_circle_rounded, size: 15, color: accent),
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
              const SizedBox(height: 14),
              SizedBox(
                width: double.infinity,
                child: FilledButton.icon(
                  style: FilledButton.styleFrom(
                    backgroundColor: accent,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 13),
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
