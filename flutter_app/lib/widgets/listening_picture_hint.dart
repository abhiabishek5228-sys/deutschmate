import 'package:flutter/material.dart';
import '../models/exam_models.dart';
import '../theme/app_theme.dart';

/// Pure visual picture-only cue card for Hören exam tracks.
/// Renders all 15 `PictureHintSceneId` scenes in pure vector graphics with
/// ZERO text clues or answer spoilers inside the scene.
class ListeningPictureHint extends StatelessWidget {
  final PictureHintSceneId sceneId;
  final double height;

  const ListeningPictureHint({
    super.key,
    required this.sceneId,
    this.height = 132,
  });

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Container(
      width: double.infinity,
      height: height,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(18),
        gradient: LinearGradient(
          colors: isDark
              ? const [Color(0xFF0F172A), Color(0xFF1E293B)]
              : const [Color(0xFFEFF6FF), Color(0xFFE2E8F0)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        border: Border.all(
          color: isDark
              ? DeutschMateColors.darkBorder
              : DeutschMateColors.lightBorder,
        ),
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(18),
        child: CustomPaint(
          painter: _PictureScenePainter(sceneId: sceneId, isDark: isDark),
        ),
      ),
    );
  }
}

class _PictureScenePainter extends CustomPainter {
  final PictureHintSceneId sceneId;
  final bool isDark;

  _PictureScenePainter({required this.sceneId, required this.isDark});

  @override
  void paint(Canvas canvas, Size size) {
    final cx = size.width / 2;
    final cy = size.height / 2;

    switch (sceneId) {
      case PictureHintSceneId.supermarketPrices:
        // Shopping basket & price tags (no digits/text)
        canvas.drawRect(
          Rect.fromLTWH(0, size.height * 0.74, size.width, size.height * 0.26),
          Paint()..color = DeutschMateColors.emerald.withValues(alpha: 0.14),
        );
        canvas.drawRRect(
          RRect.fromRectAndCorners(
            Rect.fromCenter(center: Offset(cx - 18, cy + 8), width: 76, height: 42),
            bottomLeft: const Radius.circular(12),
            bottomRight: const Radius.circular(12),
          ),
          Paint()..color = DeutschMateColors.emerald,
        );
        canvas.drawArc(
          Rect.fromCenter(center: Offset(cx - 18, cy - 12), width: 46, height: 30),
          3.14,
          3.14,
          false,
          Paint()
            ..color = DeutschMateColors.emeraldDark
            ..style = PaintingStyle.stroke
            ..strokeWidth = 4,
        );
        // Hanging price tags
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            Rect.fromCenter(center: Offset(cx + 52, cy - 4), width: 32, height: 44),
            const Radius.circular(6),
          ),
          Paint()..color = DeutschMateColors.amber,
        );
        canvas.drawCircle(
          Offset(cx + 52, cy - 18),
          3.5,
          Paint()..color = isDark ? const Color(0xFF0F172A) : Colors.white,
        );
        break;

      case PictureHintSceneId.cafeOrder:
        final cupPaint = Paint()..color = const Color(0xFFF59E0B);
        final steamPaint = Paint()
          ..color = (isDark ? Colors.white : Colors.brown).withValues(alpha: 0.45)
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2.5
          ..strokeCap = StrokeCap.round;

        canvas.drawRect(
          Rect.fromLTWH(0, size.height * 0.72, size.width, size.height * 0.28),
          Paint()..color = const Color(0xFF78350F).withValues(alpha: 0.25),
        );
        canvas.drawRRect(
          RRect.fromRectAndCorners(
            Rect.fromCenter(center: Offset(cx - 28, cy + 12), width: 46, height: 34),
            bottomLeft: const Radius.circular(14),
            bottomRight: const Radius.circular(14),
          ),
          cupPaint,
        );
        canvas.drawArc(
          Rect.fromCenter(center: Offset(cx - 3, cy + 12), width: 18, height: 18),
          -1.5,
          3.1,
          false,
          Paint()
            ..color = const Color(0xFFF59E0B)
            ..style = PaintingStyle.stroke
            ..strokeWidth = 4,
        );
        canvas.drawLine(Offset(cx - 35, cy - 12), Offset(cx - 32, cy - 28), steamPaint);
        canvas.drawLine(Offset(cx - 22, cy - 12), Offset(cx - 19, cy - 30), steamPaint);
        canvas.drawOval(
          Rect.fromCenter(center: Offset(cx + 46, cy + 18), width: 44, height: 24),
          Paint()..color = const Color(0xFFD97706),
        );
        break;

      case PictureHintSceneId.familyLivingRoom:
        // Cozy sofa & floor lamp silhouette
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            Rect.fromCenter(center: Offset(cx - 18, cy + 14), width: 92, height: 34),
            const Radius.circular(10),
          ),
          Paint()..color = DeutschMateColors.indigo,
        );
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            Rect.fromCenter(center: Offset(cx - 18, cy - 2), width: 76, height: 22),
            const Radius.circular(8),
          ),
          Paint()..color = DeutschMateColors.indigo.withValues(alpha: 0.75),
        );
        canvas.drawLine(
          Offset(cx + 52, cy - 22),
          Offset(cx + 52, cy + 32),
          Paint()
            ..color = Colors.grey
            ..strokeWidth = 3,
        );
        canvas.drawOval(
          Rect.fromCenter(center: Offset(cx + 52, cy - 26), width: 34, height: 20),
          Paint()..color = DeutschMateColors.amberLight,
        );
        break;

      case PictureHintSceneId.trainPlatform:
        canvas.drawRect(
          Rect.fromLTWH(0, size.height * 0.76, size.width, 6),
          Paint()..color = DeutschMateColors.royalBlue,
        );
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            Rect.fromCenter(center: Offset(cx, cy + 4), width: 150, height: 52),
            const Radius.circular(14),
          ),
          Paint()..color = const Color(0xFFE2E8F0),
        );
        canvas.drawRect(
          Rect.fromCenter(center: Offset(cx, cy + 12), width: 150, height: 8),
          Paint()..color = DeutschMateColors.crimson,
        );
        final winPaint = Paint()..color = const Color(0xFF1E293B);
        for (int i = -2; i <= 2; i++) {
          canvas.drawRRect(
            RRect.fromRectAndRadius(
              Rect.fromCenter(
                center: Offset(cx + i * 26.0, cy - 6),
                width: 18,
                height: 14,
              ),
              const Radius.circular(3),
            ),
            winPaint,
          );
        }
        break;

      case PictureHintSceneId.storeClosing:
        // Shop awning & closed door glass clock
        final roofPaint = Paint()..color = DeutschMateColors.crimson;
        for (int i = -3; i <= 2; i++) {
          canvas.drawRRect(
            RRect.fromRectAndCorners(
              Rect.fromLTWH(cx + i * 24.0, cy - 36, 22, 20),
              bottomLeft: const Radius.circular(8),
              bottomRight: const Radius.circular(8),
            ),
            i.isEven ? roofPaint : (Paint()..color = Colors.white),
          );
        }
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            Rect.fromCenter(center: Offset(cx, cy + 14), width: 70, height: 56),
            const Radius.circular(8),
          ),
          Paint()
            ..color = isDark ? const Color(0xFF334155) : const Color(0xFFCBD5E1),
        );
        canvas.drawCircle(
          Offset(cx, cy + 14),
          14,
          Paint()..color = DeutschMateColors.amber,
        );
        break;

      case PictureHintSceneId.airportGate:
        // Runway & airplane silhouette climbing
        canvas.drawLine(
          Offset(24, size.height * 0.8),
          Offset(size.width - 24, size.height * 0.8),
          Paint()
            ..color = Colors.grey.withValues(alpha: 0.45)
            ..strokeWidth = 3,
        );
        final planePath = Path()
          ..moveTo(cx - 50, cy + 6)
          ..lineTo(cx + 42, cy - 18)
          ..lineTo(cx + 56, cy - 12)
          ..lineTo(cx - 12, cy + 18)
          ..close();
        canvas.drawPath(planePath, Paint()..color = Colors.white);
        final wingPath = Path()
          ..moveTo(cx - 8, cy - 4)
          ..lineTo(cx - 26, cy - 34)
          ..lineTo(cx - 6, cy - 30)
          ..lineTo(cx + 12, cy - 8)
          ..close();
        canvas.drawPath(wingPath, Paint()..color = DeutschMateColors.royalBlue);
        break;

      case PictureHintSceneId.clinicCalendar:
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            Rect.fromCenter(center: Offset(cx, cy), width: 92, height: 78),
            const Radius.circular(12),
          ),
          Paint()..color = Colors.white,
        );
        canvas.drawRRect(
          RRect.fromRectAndCorners(
            Rect.fromLTWH(cx - 46, cy - 39, 92, 20),
            topLeft: const Radius.circular(12),
            topRight: const Radius.circular(12),
          ),
          Paint()..color = DeutschMateColors.crimson,
        );
        final crossPaint = Paint()..color = DeutschMateColors.crimson;
        canvas.drawRect(
          Rect.fromCenter(center: Offset(cx, cy + 10), width: 26, height: 8),
          crossPaint,
        );
        canvas.drawRect(
          Rect.fromCenter(center: Offset(cx, cy + 10), width: 8, height: 26),
          crossPaint,
        );
        break;

      case PictureHintSceneId.restaurantWater:
        // Carafe & sparkling bubbles glass
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            Rect.fromCenter(center: Offset(cx - 22, cy + 6), width: 32, height: 56),
            const Radius.circular(10),
          ),
          Paint()..color = const Color(0xFF38BDF8).withValues(alpha: 0.75),
        );
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            Rect.fromCenter(center: Offset(cx + 24, cy + 14), width: 24, height: 40),
            const Radius.circular(5),
          ),
          Paint()..color = const Color(0xFF7DD3FC).withValues(alpha: 0.85),
        );
        canvas.drawCircle(Offset(cx + 20, cy + 8), 2.5, Paint()..color = Colors.white);
        canvas.drawCircle(Offset(cx + 28, cy + 20), 2.5, Paint()..color = Colors.white);
        break;

      case PictureHintSceneId.classroomFloor:
        // Stacked classroom doors & stairs icon
        for (int s = 0; s < 3; s++) {
          canvas.drawRect(
            Rect.fromLTWH(cx - 56 + s * 22.0, cy + 20 - s * 14.0, 24, 14),
            Paint()..color = DeutschMateColors.royalBlue.withValues(alpha: 0.7 + s * 0.1),
          );
        }
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            Rect.fromLTWH(cx + 22, cy - 26, 36, 62),
            const Radius.circular(4),
          ),
          Paint()..color = DeutschMateColors.amber,
        );
        canvas.drawCircle(
          Offset(cx + 50, cy + 6),
          3,
          Paint()..color = const Color(0xFF1E293B),
        );
        break;

      case PictureHintSceneId.officeMeeting:
        // Conference desk & 3 seat circles + presentation board
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            Rect.fromCenter(center: Offset(cx, cy - 18), width: 92, height: 38),
            const Radius.circular(6),
          ),
          Paint()..color = Colors.white,
        );
        canvas.drawLine(
          Offset(cx - 32, cy - 12),
          Offset(cx - 8, cy - 24),
          Paint()
            ..color = DeutschMateColors.emerald
            ..strokeWidth = 3,
        );
        canvas.drawLine(
          Offset(cx - 8, cy - 24),
          Offset(cx + 24, cy - 16),
          Paint()
            ..color = DeutschMateColors.royalBlue
            ..strokeWidth = 3,
        );
        for (int i = -1; i <= 1; i++) {
          canvas.drawCircle(
            Offset(cx + i * 28.0, cy + 24),
            11,
            Paint()..color = DeutschMateColors.indigo,
          );
        }
        break;

      case PictureHintSceneId.weatherForecast:
        // Sun behind rain cloud + raindrops
        canvas.drawCircle(
          Offset(cx - 24, cy - 12),
          20,
          Paint()..color = DeutschMateColors.amber,
        );
        canvas.drawOval(
          Rect.fromCenter(center: Offset(cx + 6, cy), width: 76, height: 34),
          Paint()..color = const Color(0xFF94A3B8),
        );
        canvas.drawCircle(
          Offset(cx + 12, cy - 14),
          18,
          Paint()..color = const Color(0xFFCBD5E1),
        );
        for (int i = -1; i <= 1; i++) {
          canvas.drawLine(
            Offset(cx + i * 18.0, cy + 22),
            Offset(cx + i * 18.0 - 5, cy + 34),
            Paint()
              ..color = const Color(0xFF38BDF8)
              ..strokeWidth = 3
              ..strokeCap = StrokeCap.round,
          );
        }
        break;

      case PictureHintSceneId.pharmacyMedicine:
        // Green apothecary cross & bottle capsule
        final apPaint = Paint()..color = DeutschMateColors.emerald;
        canvas.drawRect(
          Rect.fromCenter(center: Offset(cx - 24, cy), width: 42, height: 14),
          apPaint,
        );
        canvas.drawRect(
          Rect.fromCenter(center: Offset(cx - 24, cy), width: 14, height: 42),
          apPaint,
        );
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            Rect.fromCenter(center: Offset(cx + 30, cy + 4), width: 30, height: 48),
            const Radius.circular(8),
          ),
          Paint()..color = Colors.white,
        );
        canvas.drawRect(
          Rect.fromCenter(center: Offset(cx + 30, cy - 22), width: 22, height: 8),
          Paint()..color = DeutschMateColors.crimson,
        );
        break;

      case PictureHintSceneId.universityLecture:
        // Stepped lecture hall podium & open book
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            Rect.fromCenter(center: Offset(cx, cy + 14), width: 86, height: 22),
            const Radius.circular(6),
          ),
          Paint()..color = const Color(0xFF92400E),
        );
        canvas.drawPath(
          Path()
            ..moveTo(cx - 34, cy - 4)
            ..lineTo(cx, cy - 18)
            ..lineTo(cx + 34, cy - 4)
            ..lineTo(cx, cy + 10)
            ..close(),
          Paint()..color = DeutschMateColors.indigo,
        );
        break;

      case PictureHintSceneId.cityCycling:
        // Bicycle wheels & frame (green lane)
        final wheelPaint = Paint()
          ..color = DeutschMateColors.emerald
          ..style = PaintingStyle.stroke
          ..strokeWidth = 4;
        canvas.drawCircle(Offset(cx - 30, cy + 14), 18, wheelPaint);
        canvas.drawCircle(Offset(cx + 30, cy + 14), 18, wheelPaint);
        final framePaint = Paint()
          ..color = Colors.white
          ..strokeWidth = 3.5;
        canvas.drawLine(Offset(cx - 30, cy + 14), Offset(cx - 4, cy - 12), framePaint);
        canvas.drawLine(Offset(cx - 4, cy - 12), Offset(cx + 22, cy - 12), framePaint);
        canvas.drawLine(Offset(cx + 22, cy - 12), Offset(cx + 30, cy + 14), framePaint);
        canvas.drawLine(Offset(cx - 4, cy - 12), Offset(cx + 4, cy + 14), framePaint);
        break;

      case PictureHintSceneId.conferenceStage:
        // Podium microphone & spotlights
        canvas.drawLine(
          Offset(cx - 48, cy - 36),
          Offset(cx, cy + 28),
          Paint()
            ..color = DeutschMateColors.amber.withValues(alpha: 0.25)
            ..strokeWidth = 18,
        );
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            Rect.fromCenter(center: Offset(cx, cy - 8), width: 16, height: 28),
            const Radius.circular(8),
          ),
          Paint()..color = Colors.white,
        );
        canvas.drawLine(
          Offset(cx, cy + 6),
          Offset(cx, cy + 32),
          Paint()
            ..color = Colors.grey
            ..strokeWidth = 4,
        );
        canvas.drawRect(
          Rect.fromCenter(center: Offset(cx, cy + 34), width: 42, height: 6),
          Paint()..color = DeutschMateColors.crimson,
        );
        break;
    }
  }

  @override
  bool shouldRepaint(covariant _PictureScenePainter oldDelegate) =>
      oldDelegate.sceneId != sceneId || oldDelegate.isDark != isDark;
}
