import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';
import '../widgets/brand_logo.dart';

class StudentWalkthroughSlide {
  final String tag;
  final String title;
  final String description;
  final List<String> highlights;
  final IconData icon;
  final Color accent;

  const StudentWalkthroughSlide({
    required this.tag,
    required this.title,
    required this.description,
    required this.highlights,
    required this.icon,
    required this.accent,
  });
}

const List<StudentWalkthroughSlide> studentOnboardingSlides = [
  StudentWalkthroughSlide(
    tag: 'STUDIO 1 OF 5 · CURRICULUM',
    title: 'Structured A1–C2 Curriculum & 30-Letter Alphabet',
    description:
        'Follow day-by-day German tracks (45 days for A1, 55 days for A2, plus B1–C2 tracks) starting with the 30-letter German alphabet and numbers 0–20.',
    highlights: [
      'Covers A–Z plus Ä, Ö, Ü, and ß with spoken audio',
      'Sequential day lock with optional Preview Mode unlock',
    ],
    icon: Icons.menu_book_rounded,
    accent: DeutschMateColors.royalBlue,
  ),
  StudentWalkthroughSlide(
    tag: 'STUDIO 2 OF 5 · LIVE VOICE',
    title: 'Klara Live AI Conversation & Hannah Grammar Tutor',
    description:
        'Practice speaking and chatting in German with Klara using fast streaming responses and sentence-by-sentence voice playback, plus Hannah for the 4 grammatical cases.',
    highlights: [
      'Real-life coffee shop, travel & interview roleplays',
      'Nominativ, Akkusativ, Dativ & Genitiv article matrices',
    ],
    icon: Icons.spatial_audio_off_rounded,
    accent: DeutschMateColors.emerald,
  ),
  StudentWalkthroughSlide(
    tag: 'STUDIO 3 OF 5 · WORTSCHATZ',
    title: 'Vocabulary Book & Offline SQLite Sync',
    description:
        'Master der/die/das nouns, verbs, and daily phrases with speed controls, single-word AI auto-fill, and ChatGPT bulk paste import, fully available offline.',
    highlights: [
      'Full offline SQLite caching keeps words ready anywhere',
      'Needs Practice filters & Firebase Firestore cloud backup',
    ],
    icon: Icons.bookmarks_rounded,
    accent: DeutschMateColors.vocabViolet,
  ),
  StudentWalkthroughSlide(
    tag: 'STUDIO 4 OF 5 · VOICE STUDIO',
    title: 'Pronunciation Practice & Fun Zone Mini-Games',
    description:
      'Record your German voice with live waveform feedback, and stay motivated with 8 mini-games, rhythmic German songs, XP points, and daily challenges.',
    highlights: [
      'Adjustable 0.7x / 1.0x / 1.15x German reference speed',
      'Word Match, Scramble, Der/Die/Das & Memory Cards',
    ],
    icon: Icons.mic_rounded,
    accent: DeutschMateColors.indigo,
  ),
  StudentWalkthroughSlide(
    tag: 'STUDIO 5 OF 5 · COMMUNITY & DOUBTS',
    title: 'Friends Zone Chat & AI Doubt Assistant',
    description:
        'Practice German together in anonymous study group chats and get instant ChatGPT-style help in English, German, or Malayalam whenever you are stuck.',
    highlights: [
      '100% privacy via GermanLearner_XXX handles',
      'AI Study Assistant chatbot inside lessons & grammar',
    ],
    icon: Icons.groups_rounded,
    accent: DeutschMateColors.emerald,
  ),
];

class StudentOnboardingWalkthroughScreen extends StatefulWidget {
  const StudentOnboardingWalkthroughScreen({super.key});

  @override
  State<StudentOnboardingWalkthroughScreen> createState() =>
      _StudentOnboardingWalkthroughScreenState();
}

class _StudentOnboardingWalkthroughScreenState
    extends State<StudentOnboardingWalkthroughScreen> {
  final PageController _pageController = PageController();
  int _currentIndex = 0;

  @override
  void dispose() {
    _pageController.dispose();
    super.dispose();
  }

  void _goNext(DeutschMateAppState appState) {
    if (_currentIndex >= studentOnboardingSlides.length - 1) {
      appState.completeStudentOnboarding();
      return;
    }
    _pageController.nextPage(
      duration: const Duration(milliseconds: 280),
      curve: Curves.easeOutCubic,
    );
  }

  void _goBack() {
    if (_currentIndex <= 0) return;
    _pageController.previousPage(
      duration: const Duration(milliseconds: 250),
      curve: Curves.easeOutCubic,
    );
  }

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<DeutschMateAppState>();
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final muted =
        isDark ? DeutschMateColors.darkMuted : DeutschMateColors.lightMuted;
    final total = studentOnboardingSlides.length;
    final slide = studentOnboardingSlides[_currentIndex];
    final isLast = _currentIndex == total - 1;

    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 14, 16, 8),
              child: Row(
                children: [
                  const BrandLogo(size: 34),
                  const Spacer(),
                  TextButton(
                    onPressed: appState.completeStudentOnboarding,
                    child: const Text(
                      'Skip Tour',
                      style: TextStyle(fontWeight: FontWeight.w700),
                    ),
                  ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 20),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(999),
                child: LinearProgressIndicator(
                  value: (_currentIndex + 1) / total,
                  minHeight: 6,
                  backgroundColor: Colors.grey.withValues(alpha: 0.2),
                  color: slide.accent,
                ),
              ),
            ),
            Expanded(
              child: PageView.builder(
                controller: _pageController,
                itemCount: total,
                onPageChanged: (idx) => setState(() => _currentIndex = idx),
                itemBuilder: (context, index) {
                  final item = studentOnboardingSlides[index];
                  return Center(
                    child: SingleChildScrollView(
                      padding: const EdgeInsets.all(20),
                      child: ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 520),
                        child: Card(
                          child: Padding(
                            padding: const EdgeInsets.all(24),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                      horizontal: 10, vertical: 5),
                                  decoration: BoxDecoration(
                                    color: item.accent.withValues(alpha: 0.14),
                                    borderRadius: BorderRadius.circular(10),
                                  ),
                                  child: Text(
                                    item.tag,
                                    style: TextStyle(
                                      fontSize: 11,
                                      fontWeight: FontWeight.w800,
                                      letterSpacing: 0.4,
                                      color: item.accent,
                                    ),
                                  ),
                                ),
                                const SizedBox(height: 18),
                                Container(
                                  width: 64,
                                  height: 64,
                                  decoration: BoxDecoration(
                                    color: item.accent.withValues(alpha: 0.15),
                                    borderRadius: BorderRadius.circular(18),
                                  ),
                                  child: Icon(
                                    item.icon,
                                    size: 34,
                                    color: item.accent,
                                  ),
                                ),
                                const SizedBox(height: 18),
                                Text(
                                  item.title,
                                  style: const TextStyle(
                                    fontSize: 22,
                                    fontWeight: FontWeight.w800,
                                    letterSpacing: -0.4,
                                    height: 1.2,
                                  ),
                                ),
                                const SizedBox(height: 10),
                                Text(
                                  item.description,
                                  style: TextStyle(
                                    fontSize: 14.5,
                                    height: 1.5,
                                    color: muted,
                                  ),
                                ),
                                const SizedBox(height: 18),
                                for (final point in item.highlights)
                                  Padding(
                                    padding: const EdgeInsets.only(bottom: 8),
                                    child: Row(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        Icon(
                                          Icons.check_circle_rounded,
                                          size: 18,
                                          color: item.accent,
                                        ),
                                        const SizedBox(width: 10),
                                        Expanded(
                                          child: Text(
                                            point,
                                            style: const TextStyle(
                                              fontSize: 13.5,
                                              fontWeight: FontWeight.w600,
                                              height: 1.35,
                                            ),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 6, 20, 20),
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 520),
                child: Column(
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: List.generate(total, (i) {
                        final active = i == _currentIndex;
                        return AnimatedContainer(
                          duration: const Duration(milliseconds: 220),
                          margin: const EdgeInsets.symmetric(horizontal: 3),
                          width: active ? 20 : 7,
                          height: 7,
                          decoration: BoxDecoration(
                            color: active
                                ? slide.accent
                                : Colors.grey.withValues(alpha: 0.35),
                            borderRadius: BorderRadius.circular(999),
                          ),
                        );
                      }),
                    ),
                    const SizedBox(height: 14),
                    Row(
                      children: [
                        if (_currentIndex > 0)
                          OutlinedButton.icon(
                            onPressed: _goBack,
                            icon: const Icon(Icons.arrow_back_rounded, size: 18),
                            label: const Text('Back'),
                          )
                        else
                          const SizedBox(width: 4),
                        const Spacer(),
                        FilledButton.icon(
                          style: FilledButton.styleFrom(
                            backgroundColor: slide.accent,
                            foregroundColor: Colors.white,
                            padding: const EdgeInsets.symmetric(
                                horizontal: 22, vertical: 14),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(14),
                            ),
                          ),
                          onPressed: () => _goNext(appState),
                          icon: Icon(
                            isLast
                                ? Icons.rocket_launch_rounded
                                : Icons.arrow_forward_rounded,
                            size: 18,
                          ),
                          label: Text(
                            isLast ? 'Get Started' : 'Next Feature',
                            style: const TextStyle(fontWeight: FontWeight.w800),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
