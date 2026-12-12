import 'package:flutter/material.dart';
import '../data/languages_data.dart';

class UserAvatarBadge extends StatelessWidget {
  final String avatarId;
  final String userName;
  final double size;

  const UserAvatarBadge({
    super.key,
    required this.avatarId,
    required this.userName,
    this.size = 42,
  });

  @override
  Widget build(BuildContext context) {
    final option = resolveAvatarOption(avatarId);
    final displayText = option.id == 'dm_initial'
        ? (userName.trim().isNotEmpty
            ? userName.trim().substring(0, 1).toUpperCase()
            : 'A')
        : option.badgeGlyph;

    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            Color(option.primaryHex),
            Color(option.secondaryHex),
          ],
        ),
        border: Border.all(
          color: Colors.white.withValues(alpha: 0.25),
          width: 1.5,
        ),
      ),
      child: Center(
        child: Text(
          displayText,
          style: TextStyle(
            fontSize: option.id == 'dm_initial' ? size * 0.42 : size * 0.48,
            fontWeight: FontWeight.w800,
            color: Colors.white,
          ),
        ),
      ),
    );
  }
}
