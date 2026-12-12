import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';

class AudioSpeedBar extends StatelessWidget {
  final bool neonStyle;

  const AudioSpeedBar({super.key, this.neonStyle = false});

  static const List<(double, String)> _presets = [
    (0.7, '0.7x Slow'),
    (1.0, '1.0x Normal'),
    (1.15, '1.15x Fast'),
  ];

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<DeutschMateAppState>();
    final current = appState.profile.speechPlaybackRate;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Wrap(
      spacing: 6,
      runSpacing: 6,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        Icon(
          Icons.speed_rounded,
          size: 16,
          color: neonStyle
              ? DeutschMateColors.vocabVioletText
              : (isDark
                  ? DeutschMateColors.darkMuted
                  : DeutschMateColors.lightMuted),
        ),
        ..._presets.map((p) {
          final selected = (current - p.$1).abs() < 0.05;
          final activeBg = neonStyle
              ? DeutschMateColors.vocabNeonRed
              : DeutschMateColors.royalBlue;
          final idleBg = neonStyle
              ? DeutschMateColors.vocabCard
              : (isDark
                  ? DeutschMateColors.darkNested
                  : DeutschMateColors.lightSubtle);

          return InkWell(
            borderRadius: BorderRadius.circular(10),
            onTap: () => appState.setSpeechRate(p.$1),
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 160),
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
              decoration: BoxDecoration(
                color: selected ? activeBg : idleBg,
                borderRadius: BorderRadius.circular(10),
                border: Border.all(
                  color: selected
                      ? activeBg
                      : (neonStyle
                          ? DeutschMateColors.vocabViolet.withValues(alpha: 0.45)
                          : (isDark
                              ? DeutschMateColors.darkBorder
                              : DeutschMateColors.lightBorder)),
                ),
              ),
              child: Text(
                p.$2,
                style: TextStyle(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w700,
                  color: selected
                      ? Colors.white
                      : (neonStyle
                          ? DeutschMateColors.vocabVioletText
                          : (isDark
                              ? DeutschMateColors.darkSecondary
                              : DeutschMateColors.lightSecondary)),
                ),
              ),
            ),
          );
        }),
      ],
    );
  }
}

class SpeakButton extends StatelessWidget {
  final String text;
  final String utteranceId;
  final String label;
  final bool compact;
  final bool neonStyle;

  const SpeakButton({
    super.key,
    required this.text,
    required this.utteranceId,
    this.label = 'Listen',
    this.compact = false,
    this.neonStyle = false,
  });

  @override
  Widget build(BuildContext context) {
    final tts = context.read<DeutschMateAppState>().audioService;

    return ValueListenableBuilder<String?>(
      valueListenable: tts.activeUtteranceId,
      builder: (context, activeId, _) {
        final isActive = activeId == utteranceId;
        final bg = isActive
            ? DeutschMateColors.crimson
            : (neonStyle
                ? DeutschMateColors.vocabViolet.withValues(alpha: 0.28)
                : DeutschMateColors.royalBlue.withValues(alpha: 0.14));
        final fg = isActive
            ? Colors.white
            : (neonStyle
                ? DeutschMateColors.vocabVioletText
                : DeutschMateColors.royalBlue);

        return InkWell(
          borderRadius: BorderRadius.circular(12),
          onTap: () {
            if (isActive) {
              tts.stopAll();
            } else {
              tts.speakGerman(text, utteranceId: utteranceId);
            }
          },
          child: Container(
            padding: EdgeInsets.symmetric(
              horizontal: compact ? 10 : 13,
              vertical: compact ? 6 : 8,
            ),
            decoration: BoxDecoration(
              color: bg,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(
                color: isActive
                    ? DeutschMateColors.crimson
                    : (neonStyle
                        ? DeutschMateColors.vocabVioletSoft.withValues(alpha: 0.45)
                        : DeutschMateColors.royalBlue.withValues(alpha: 0.3)),
              ),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(
                  isActive ? Icons.stop_rounded : Icons.volume_up_rounded,
                  size: compact ? 16 : 18,
                  color: fg,
                ),
                if (!compact || label.isNotEmpty) ...[
                  const SizedBox(width: 5),
                  Text(
                    isActive ? 'Stop' : label,
                    style: TextStyle(
                      fontSize: compact ? 12 : 13,
                      fontWeight: FontWeight.w700,
                      color: fg,
                    ),
                  ),
                ],
              ],
            ),
          ),
        );
      },
    );
  }
}
