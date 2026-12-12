import 'dart:async';
import 'package:flutter/material.dart';

enum TutorPersona { klara, hannah }

class TutorAnimatedAvatar extends StatefulWidget {
  final TutorPersona persona;
  final bool isSpeaking;
  final double size;

  const TutorAnimatedAvatar({
    super.key,
    required this.persona,
    required this.isSpeaking,
    this.size = 96,
  });

  @override
  State<TutorAnimatedAvatar> createState() => _TutorAnimatedAvatarState();
}

class _TutorAnimatedAvatarState extends State<TutorAnimatedAvatar> {
  Timer? _animTimer;
  int _tick = 0;

  @override
  void initState() {
    super.initState();
    _animTimer = Timer.periodic(const Duration(milliseconds: 145), (_) {
      if (!mounted) return;
      setState(() => _tick = (_tick + 1) % 24);
    });
  }

  @override
  void dispose() {
    _animTimer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final mouthState = widget.isSpeaking ? (_tick % 4) : 0;
    final blinking = _tick == 21;

    return SizedBox(
      width: widget.size,
      height: widget.size,
      child: CustomPaint(
        painter: _TutorAvatarPainter(
          persona: widget.persona,
          mouthState: mouthState,
          blinking: blinking,
          isSpeaking: widget.isSpeaking,
        ),
      ),
    );
  }
}

class _TutorAvatarPainter extends CustomPainter {
  final TutorPersona persona;
  final int mouthState;
  final bool blinking;
  final bool isSpeaking;

  _TutorAvatarPainter({
    required this.persona,
    required this.mouthState,
    required this.blinking,
    required this.isSpeaking,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final cx = size.width / 2;
    final cy = size.height / 2;
    final r = size.width * 0.45;

    final isKlara = persona == TutorPersona.klara;
    final bgGradient = RadialGradient(
      colors: isKlara
          ? [const Color(0xFF0F766E), const Color(0xFF0B1120)]
          : [const Color(0xFF991B1B), const Color(0xFF1E1B4B)],
    );
    final bgPaint = Paint()
      ..shader = bgGradient.createShader(
        Rect.fromCircle(center: Offset(cx, cy), radius: r),
      );
    canvas.drawCircle(Offset(cx, cy), r, bgPaint);

    // Speaking aura ring
    if (isSpeaking) {
      final auraPaint = Paint()
        ..color = (isKlara ? const Color(0xFF34D399) : const Color(0xFFFB7185))
            .withValues(alpha: 0.75)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 3.0;
      canvas.drawCircle(Offset(cx, cy), r + 3, auraPaint);
    }

    // Shoulders & outfit
    final outfitPaint = Paint()
      ..color = isKlara ? const Color(0xFF14B8A6) : const Color(0xFFDC2626);
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromCenter(
          center: Offset(cx, cy + r * 0.62),
          width: r * 1.15,
          height: r * 0.56,
        ),
        Radius.circular(r * 0.35),
      ),
      outfitPaint,
    );

    // Hair back
    final hairPaint = Paint()
      ..color = isKlara ? const Color(0xFF451A03) : const Color(0xFF1E293B);
    canvas.drawCircle(Offset(cx, cy - r * 0.08), r * 0.52, hairPaint);

    // Head/skin
    final skinPaint = Paint()..color = const Color(0xFFFCD5B5);
    canvas.drawCircle(Offset(cx, cy - r * 0.02), r * 0.42, skinPaint);

    // Hannah's signature headband
    if (!isKlara) {
      final bandPaint = Paint()
        ..color = const Color(0xFFE11D48)
        ..style = PaintingStyle.stroke
        ..strokeWidth = r * 0.1;
      canvas.drawArc(
        Rect.fromCircle(center: Offset(cx, cy - r * 0.04), radius: r * 0.43),
        -2.55,
        1.95,
        false,
        bandPaint,
      );
    }

    // Eyes
    final eyePaint = Paint()..color = const Color(0xFF0F172A);
    final eyeY = cy - r * 0.06;
    final eyeDx = r * 0.16;
    if (blinking) {
      final linePaint = Paint()
        ..color = const Color(0xFF0F172A)
        ..strokeWidth = 2.0;
      canvas.drawLine(
        Offset(cx - eyeDx - 4, eyeY),
        Offset(cx - eyeDx + 4, eyeY),
        linePaint,
      );
      canvas.drawLine(
        Offset(cx + eyeDx - 4, eyeY),
        Offset(cx + eyeDx + 4, eyeY),
        linePaint,
      );
    } else {
      canvas.drawCircle(Offset(cx - eyeDx, eyeY), r * 0.052, eyePaint);
      canvas.drawCircle(Offset(cx + eyeDx, eyeY), r * 0.052, eyePaint);
    }

    // Hannah's round glasses
    if (!isKlara) {
      final glassesPaint = Paint()
        ..color = const Color(0xFF334155)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.8;
      canvas.drawCircle(Offset(cx - eyeDx, eyeY), r * 0.11, glassesPaint);
      canvas.drawCircle(Offset(cx + eyeDx, eyeY), r * 0.11, glassesPaint);
      canvas.drawLine(
        Offset(cx - eyeDx + r * 0.11, eyeY),
        Offset(cx + eyeDx - r * 0.11, eyeY),
        glassesPaint,
      );
    }

    // Animated lip-sync mouth (4 visemes)
    final mouthY = cy + r * 0.17;
    final mouthPaint = Paint()..color = const Color(0xFF9F1239);
    if (mouthState == 0) {
      final smilePaint = Paint()
        ..color = const Color(0xFF9F1239)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.4
        ..strokeCap = StrokeCap.round;
      canvas.drawArc(
        Rect.fromCenter(center: Offset(cx, mouthY - 2), width: r * 0.26, height: r * 0.16),
        0.2,
        2.7,
        false,
        smilePaint,
      );
    } else if (mouthState == 1) {
      canvas.drawOval(
        Rect.fromCenter(center: Offset(cx, mouthY), width: r * 0.18, height: r * 0.09),
        mouthPaint,
      );
    } else if (mouthState == 2) {
      canvas.drawOval(
        Rect.fromCenter(center: Offset(cx, mouthY), width: r * 0.24, height: r * 0.16),
        mouthPaint,
      );
    } else {
      canvas.drawCircle(Offset(cx, mouthY), r * 0.08, mouthPaint);
    }
  }

  @override
  bool shouldRepaint(covariant _TutorAvatarPainter oldDelegate) {
    return oldDelegate.mouthState != mouthState ||
        oldDelegate.blinking != blinking ||
        oldDelegate.isSpeaking != isSpeaking ||
        oldDelegate.persona != persona;
  }
}
