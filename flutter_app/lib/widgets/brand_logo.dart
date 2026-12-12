import 'package:flutter/material.dart';
import '../theme/app_theme.dart';

class BrandLogo extends StatelessWidget {
  final double size;
  final bool showWordmark;
  final bool compactSubtitle;

  const BrandLogo({
    super.key,
    this.size = 38,
    this.showWordmark = true,
    this.compactSubtitle = false,
  });

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: size,
          height: size,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(size * 0.28),
            gradient: const LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [Color(0xFF111827), DeutschMateColors.crimson, Color(0xFFD97706)],
            ),
            boxShadow: [
              BoxShadow(
                color: DeutschMateColors.crimson.withValues(alpha: 0.28),
                blurRadius: 10,
                offset: const Offset(0, 3),
              ),
            ],
          ),
          child: Center(
            child: Text(
              'DM',
              style: TextStyle(
                color: Colors.white,
                fontWeight: FontWeight.w800,
                fontSize: size * 0.4,
                letterSpacing: -0.6,
              ),
            ),
          ),
        ),
        if (showWordmark) ...[
          const SizedBox(width: 10),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              RichText(
                text: TextSpan(
                  style: TextStyle(
                    fontSize: 17,
                    fontWeight: FontWeight.w800,
                    color: isDark ? Colors.white : DeutschMateColors.lightText,
                    letterSpacing: -0.4,
                  ),
                  children: const [
                    TextSpan(text: 'Deutsch'),
                    TextSpan(
                      text: 'Mate',
                      style: TextStyle(color: DeutschMateColors.crimson),
                    ),
                  ],
                ),
              ),
              if (!compactSubtitle)
                Text(
                  'A1–C2 Studio',
                  style: TextStyle(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w600,
                    color: isDark
                        ? DeutschMateColors.darkMuted
                        : DeutschMateColors.lightMuted,
                  ),
                ),
            ],
          ),
        ],
      ],
    );
  }
}
