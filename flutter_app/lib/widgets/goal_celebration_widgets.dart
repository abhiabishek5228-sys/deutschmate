import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../theme/app_theme.dart';

/// Lively pulsing flame icon badge for streak & completed daily goals.
class PulsingFlameBadge extends StatefulWidget {
  final bool isGoalComplete;
  final int streakDays;
  final VoidCallback? onTap;

  const PulsingFlameBadge({
    super.key,
    required this.isGoalComplete,
    required this.streakDays,
    this.onTap,
  });

  @override
  State<PulsingFlameBadge> createState() => _PulsingFlameBadgeState();
}

class _PulsingFlameBadgeState extends State<PulsingFlameBadge>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1400),
    )..repeat(reverse: true);
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final active = widget.isGoalComplete || widget.streakDays > 0;
    return InkWell(
      borderRadius: BorderRadius.circular(20),
      onTap: widget.onTap,
      child: AnimatedBuilder(
        animation: _controller,
        builder: (context, child) {
          final t = _controller.value;
          final scale = active ? 1.0 + (t * 0.16) : 1.0;
          final glowAlpha = active ? 0.25 + (t * 0.35) : 0.08;
          return Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
            decoration: BoxDecoration(
              color: Colors.amber.withValues(alpha: glowAlpha * 0.55),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(
                color: active
                    ? DeutschMateColors.amber.withValues(alpha: 0.85)
                    : Colors.white24,
              ),
              boxShadow: active
                  ? [
                      BoxShadow(
                        color: DeutschMateColors.amber.withValues(alpha: glowAlpha),
                        blurRadius: 12,
                        spreadRadius: 1,
                      ),
                    ]
                  : null,
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Transform.scale(
                  scale: scale,
                  child: Icon(
                    Icons.local_fire_department_rounded,
                    size: 18,
                    color: widget.isGoalComplete
                        ? const Color(0xFFFBBF24)
                        : Colors.amberAccent,
                  ),
                ),
                const SizedBox(width: 4),
                Text(
                  widget.isGoalComplete
                      ? '${widget.streakDays}d · Goal!'
                      : '${widget.streakDays}d Streak',
                  style: const TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.w800,
                    fontSize: 12,
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}

class _ConfettiPiece {
  final double originXRatio;
  final double vx;
  final double vy;
  final double size;
  final double rotationSpeed;
  final Color color;
  final bool isCircle;

  const _ConfettiPiece({
    required this.originXRatio,
    required this.vx,
    required this.vy,
    required this.size,
    required this.rotationSpeed,
    required this.color,
    required this.isCircle,
  });
}

/// Full-screen non-blocking celebratory confetti painter triggered when
/// daily study goal minutes are reached.
class DailyGoalConfettiOverlay extends StatefulWidget {
  final bool active;
  final VoidCallback? onCompleted;

  const DailyGoalConfettiOverlay({
    super.key,
    required this.active,
    this.onCompleted,
  });

  @override
  State<DailyGoalConfettiOverlay> createState() =>
      _DailyGoalConfettiOverlayState();
}

class _DailyGoalConfettiOverlayState extends State<DailyGoalConfettiOverlay>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;
  late final List<_ConfettiPiece> _pieces;

  static const _palette = [
    Color(0xFF2563EB),
    Color(0xFF0EA5E9),
    Color(0xFF7C3AED),
    Color(0xFFF59E0B),
    Color(0xFF10B981),
    Color(0xFFEC4899),
  ];

  @override
  void initState() {
    super.initState();
    final rng = math.Random(42);
    _pieces = List.generate(72, (i) {
      final fromLeft = i.isEven;
      final angle = (fromLeft ? -math.pi / 3 : -2 * math.pi / 3) +
          (rng.nextDouble() - 0.5) * 0.9;
      final speed = 180 + rng.nextDouble() * 240;
      return _ConfettiPiece(
        originXRatio: fromLeft ? 0.25 : 0.75,
        vx: math.cos(angle) * speed,
        vy: math.sin(angle) * speed - 40,
        size: 6 + rng.nextDouble() * 6,
        rotationSpeed: (rng.nextDouble() - 0.5) * 10,
        color: _palette[i % _palette.length],
        isCircle: i % 4 == 0,
      );
    });

    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2600),
    )..addStatusListener((status) {
        if (status == AnimationStatus.completed) {
          widget.onCompleted?.();
        }
      });

    if (widget.active) {
      _controller.forward(from: 0);
    }
  }

  @override
  void didUpdateWidget(covariant DailyGoalConfettiOverlay oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.active && !oldWidget.active) {
      _controller.forward(from: 0);
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (!widget.active) return const SizedBox.shrink();
    return IgnorePointer(
      child: AnimatedBuilder(
        animation: _controller,
        builder: (context, _) {
          return CustomPaint(
            painter: _ConfettiPainter(
              progress: _controller.value,
              pieces: _pieces,
            ),
            size: Size.infinite,
          );
        },
      ),
    );
  }
}

class _ConfettiPainter extends CustomPainter {
  final double progress;
  final List<_ConfettiPiece> pieces;

  _ConfettiPainter({required this.progress, required this.pieces});

  @override
  void paint(Canvas canvas, Size size) {
    final t = progress * 2.6; // seconds
    const gravity = 340.0;
    final fade = (1.0 - math.max(0.0, progress - 0.6) / 0.4).clamp(0.0, 1.0);

    for (final p in pieces) {
      final x = (size.width * p.originXRatio) + (p.vx * t);
      final y = (size.height * 0.28) + (p.vy * t) + (0.5 * gravity * t * t);
      if (y > size.height + 24) continue;

      final paint = Paint()..color = p.color.withValues(alpha: fade);
      canvas.save();
      canvas.translate(x, y);
      canvas.rotate(p.rotationSpeed * t);
      if (p.isCircle) {
        canvas.drawCircle(Offset.zero, p.size * 0.48, paint);
      } else {
        canvas.drawRect(
          Rect.fromCenter(
            center: Offset.zero,
            width: p.size,
            height: p.size * 0.62,
          ),
          paint,
        );
      }
      canvas.restore();
    }
  }

  @override
  bool shouldRepaint(covariant _ConfettiPainter oldDelegate) =>
      oldDelegate.progress != progress;
}
