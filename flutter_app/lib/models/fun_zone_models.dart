enum FunZoneTabId { games, music, videos, activities, rewards }

enum MiniGameId {
  wordMatch,
  wordScramble,
  articleChallenge,
  pictureQuiz,
  sentenceBuilder,
  listeningChallenge,
  speedChallenge,
  memoryCards,
}

extension MiniGameIdExt on MiniGameId {
  String get wireName {
    switch (this) {
      case MiniGameId.wordMatch:
        return 'word_match';
      case MiniGameId.wordScramble:
        return 'word_scramble';
      case MiniGameId.articleChallenge:
        return 'article_challenge';
      case MiniGameId.pictureQuiz:
        return 'picture_quiz';
      case MiniGameId.sentenceBuilder:
        return 'sentence_builder';
      case MiniGameId.listeningChallenge:
        return 'listening_challenge';
      case MiniGameId.speedChallenge:
        return 'speed_challenge';
      case MiniGameId.memoryCards:
        return 'memory_cards';
    }
  }

  String get title {
    switch (this) {
      case MiniGameId.wordMatch:
        return 'Word Match';
      case MiniGameId.wordScramble:
        return 'Word Scramble';
      case MiniGameId.articleChallenge:
        return 'Der / Die / Das';
      case MiniGameId.pictureQuiz:
        return 'Picture Quiz';
      case MiniGameId.sentenceBuilder:
        return 'Sentence Builder';
      case MiniGameId.listeningChallenge:
        return 'Listening Challenge';
      case MiniGameId.speedChallenge:
        return 'Speed Blitz';
      case MiniGameId.memoryCards:
        return 'Memory Cards';
    }
  }

  String get subtitle {
    switch (this) {
      case MiniGameId.wordMatch:
        return 'Pair German words & meanings fast';
      case MiniGameId.wordScramble:
        return 'Tap letters in order to spell';
      case MiniGameId.articleChallenge:
        return 'Master noun genders';
      case MiniGameId.pictureQuiz:
        return 'Match scene visuals to German';
      case MiniGameId.sentenceBuilder:
        return 'Assemble V2 & Nebensatz word order';
      case MiniGameId.listeningChallenge:
        return 'Hear announcements & answer';
      case MiniGameId.speedChallenge:
        return '45-second rapid sprint!';
      case MiniGameId.memoryCards:
        return 'Flip 12 cards & match 6 pairs';
    }
  }

  String get badgeTag {
    switch (this) {
      case MiniGameId.wordMatch:
        return 'Vocab · 90s';
      case MiniGameId.wordScramble:
        return 'Spelling';
      case MiniGameId.articleChallenge:
        return 'Articles';
      case MiniGameId.pictureQuiz:
        return 'Visual';
      case MiniGameId.sentenceBuilder:
        return 'Syntax';
      case MiniGameId.listeningChallenge:
        return 'Audio';
      case MiniGameId.speedChallenge:
        return '45s Blitz';
      case MiniGameId.memoryCards:
        return 'Memory';
    }
  }

  static MiniGameId? tryParse(String? raw) {
    if (raw == null) return null;
    for (final g in MiniGameId.values) {
      if (g.wireName == raw) return g;
    }
    return null;
  }
}

class FunZoneBadgeDef {
  final String id;
  final String title;
  final String germanTitle;
  final String description;
  final int xpBonus;

  const FunZoneBadgeDef({
    required this.id,
    required this.title,
    required this.germanTitle,
    required this.description,
    required this.xpBonus,
  });
}

class DailyChallengeDef {
  final String id;
  final String title;
  final String description;
  final int target;
  final int xpReward;
  final String unit;

  const DailyChallengeDef({
    required this.id,
    required this.title,
    required this.description,
    required this.target,
    required this.xpReward,
    required this.unit,
  });
}

const List<FunZoneBadgeDef> funZoneBadges = [
  FunZoneBadgeDef(
    id: 'badge_first_game',
    title: 'First Spark',
    germanTitle: 'Erster Funke',
    description: 'Complete your first Fun Zone mini game.',
    xpBonus: 25,
  ),
  FunZoneBadgeDef(
    id: 'badge_article_ace',
    title: 'Article Ace',
    germanTitle: 'Artikel-Profi',
    description: 'Score 80%+ in the Der / Die / Das Challenge.',
    xpBonus: 40,
  ),
  FunZoneBadgeDef(
    id: 'badge_sharp_ear',
    title: 'Sharp Ear',
    germanTitle: 'Gutes Gehör',
    description: 'Complete Listening Challenge or a Music Zone track.',
    xpBonus: 35,
  ),
  FunZoneBadgeDef(
    id: 'badge_story_watcher',
    title: 'Story Explorer',
    germanTitle: 'Geschichten-Fan',
    description: 'Finish a Short Video comprehension check.',
    xpBonus: 35,
  ),
  FunZoneBadgeDef(
    id: 'badge_daily_challenger',
    title: 'Daily Achiever',
    germanTitle: 'Tagesheld',
    description: 'Claim your first Daily Challenge reward.',
    xpBonus: 50,
  ),
  FunZoneBadgeDef(
    id: 'badge_game_collector',
    title: 'Polyglot Gamer',
    germanTitle: 'Spiele-Meister',
    description: 'Play at least 4 different mini games.',
    xpBonus: 60,
  ),
];

const List<DailyChallengeDef> dailyChallenges = [
  DailyChallengeDef(
    id: 'challenge_play_game',
    title: 'Warm-Up Round',
    description: 'Complete 1 mini game in Fun Zone today.',
    target: 1,
    xpReward: 40,
    unit: 'game',
  ),
  DailyChallengeDef(
    id: 'challenge_media_immersion',
    title: 'Audio & Story Immersion',
    description: 'Finish 1 Music Zone track or Short Video today.',
    target: 1,
    xpReward: 50,
    unit: 'item',
  ),
  DailyChallengeDef(
    id: 'challenge_daily_activities',
    title: 'Daily Habits',
    description: 'Complete 2 Daily Activities today.',
    target: 2,
    xpReward: 60,
    unit: 'activities',
  ),
  DailyChallengeDef(
    id: 'challenge_three_minute_sprint',
    title: 'Active Focus Sprint',
    description: 'Spend at least 3 active minutes (180s) in Fun Zone today.',
    target: 180,
    xpReward: 75,
    unit: 'sec',
  ),
];

class FunZoneGameCompletionResult {
  final FunZoneProgressState nextState;
  final int scorePct;
  final int xpEarned;
  final List<FunZoneBadgeDef> newlyUnlockedBadges;

  const FunZoneGameCompletionResult({
    required this.nextState,
    required this.scorePct,
    required this.xpEarned,
    required this.newlyUnlockedBadges,
  });
}

class FunZoneMediaRewardResult {
  final FunZoneProgressState nextState;
  final int xpEarned;
  final List<FunZoneBadgeDef> newlyUnlockedBadges;

  const FunZoneMediaRewardResult({
    required this.nextState,
    required this.xpEarned,
    required this.newlyUnlockedBadges,
  });
}

class FunZoneClaimResult {
  final FunZoneProgressState nextState;
  final int xpEarned;
  final bool claimed;
  final List<FunZoneBadgeDef> newlyUnlockedBadges;

  const FunZoneClaimResult({
    required this.nextState,
    required this.xpEarned,
    required this.claimed,
    required this.newlyUnlockedBadges,
  });
}

class FunZoneProgressState {
  final int totalXp;
  final int gamesCompleted;
  final Map<String, int> bestScorePctByGame;
  final List<String> playedGameIds;
  final int totalSecondsPlayed;
  final List<String> completedMusicIds;
  final List<String> completedVideoIds;
  final String dailyDateKey;
  final List<String> completedDailyActivityIds;
  final int dailyGamesCompletedToday;
  final int dailyMediaCompletedToday;
  final int dailySecondsToday;
  final List<String> claimedChallengeIds;
  final List<String> unlockedBadgeIds;

  const FunZoneProgressState({
    this.totalXp = 0,
    this.gamesCompleted = 0,
    this.bestScorePctByGame = const {},
    this.playedGameIds = const [],
    this.totalSecondsPlayed = 0,
    this.completedMusicIds = const [],
    this.completedVideoIds = const [],
    required this.dailyDateKey,
    this.completedDailyActivityIds = const [],
    this.dailyGamesCompletedToday = 0,
    this.dailyMediaCompletedToday = 0,
    this.dailySecondsToday = 0,
    this.claimedChallengeIds = const [],
    this.unlockedBadgeIds = const [],
  });

  factory FunZoneProgressState.zero({String? todayKey}) {
    return FunZoneProgressState(
      dailyDateKey: todayKey ?? formatFunZoneDateKey(DateTime.now()),
    );
  }

  FunZoneProgressState copyWith({
    int? totalXp,
    int? gamesCompleted,
    Map<String, int>? bestScorePctByGame,
    List<String>? playedGameIds,
    int? totalSecondsPlayed,
    List<String>? completedMusicIds,
    List<String>? completedVideoIds,
    String? dailyDateKey,
    List<String>? completedDailyActivityIds,
    int? dailyGamesCompletedToday,
    int? dailyMediaCompletedToday,
    int? dailySecondsToday,
    List<String>? claimedChallengeIds,
    List<String>? unlockedBadgeIds,
  }) {
    return FunZoneProgressState(
      totalXp: totalXp ?? this.totalXp,
      gamesCompleted: gamesCompleted ?? this.gamesCompleted,
      bestScorePctByGame: bestScorePctByGame ?? this.bestScorePctByGame,
      playedGameIds: playedGameIds ?? this.playedGameIds,
      totalSecondsPlayed: totalSecondsPlayed ?? this.totalSecondsPlayed,
      completedMusicIds: completedMusicIds ?? this.completedMusicIds,
      completedVideoIds: completedVideoIds ?? this.completedVideoIds,
      dailyDateKey: dailyDateKey ?? this.dailyDateKey,
      completedDailyActivityIds:
          completedDailyActivityIds ?? this.completedDailyActivityIds,
      dailyGamesCompletedToday:
          dailyGamesCompletedToday ?? this.dailyGamesCompletedToday,
      dailyMediaCompletedToday:
          dailyMediaCompletedToday ?? this.dailyMediaCompletedToday,
      dailySecondsToday: dailySecondsToday ?? this.dailySecondsToday,
      claimedChallengeIds: claimedChallengeIds ?? this.claimedChallengeIds,
      unlockedBadgeIds: unlockedBadgeIds ?? this.unlockedBadgeIds,
    );
  }

  FunZoneProgressState normalizeForDate([String? todayKey]) {
    final targetKey = todayKey ?? formatFunZoneDateKey(DateTime.now());
    if (dailyDateKey == targetKey) return this;
    return copyWith(
      dailyDateKey: targetKey,
      completedDailyActivityIds: const [],
      dailyGamesCompletedToday: 0,
      dailyMediaCompletedToday: 0,
      dailySecondsToday: 0,
      claimedChallengeIds: const [],
    );
  }

  int getChallengeProgressValue(String challengeId) {
    switch (challengeId) {
      case 'challenge_play_game':
        return dailyGamesCompletedToday;
      case 'challenge_media_immersion':
        return dailyMediaCompletedToday;
      case 'challenge_daily_activities':
        return completedDailyActivityIds.length;
      case 'challenge_three_minute_sprint':
        return dailySecondsToday;
      default:
        return 0;
    }
  }

  int get claimableChallengeCount {
    int count = 0;
    for (final c in dailyChallenges) {
      if (!claimedChallengeIds.contains(c.id) &&
          getChallengeProgressValue(c.id) >= c.target) {
        count++;
      }
    }
    return count;
  }

  static _BadgeEvalResult _evaluateUnlockedBadges(FunZoneProgressState state) {
    final existing = <String>{...state.unlockedBadgeIds};
    final newlyUnlocked = <FunZoneBadgeDef>[];

    final checks = <(String, bool)>[
      ('badge_first_game', state.gamesCompleted >= 1),
      (
        'badge_article_ace',
        (state.bestScorePctByGame['article_challenge'] ?? 0) >= 80,
      ),
      (
        'badge_sharp_ear',
        state.playedGameIds.contains('listening_challenge') ||
            state.completedMusicIds.isNotEmpty,
      ),
      ('badge_story_watcher', state.completedVideoIds.isNotEmpty),
      ('badge_daily_challenger', state.claimedChallengeIds.isNotEmpty),
      ('badge_game_collector', state.playedGameIds.length >= 4),
    ];

    int bonusXp = 0;
    for (final chk in checks) {
      if (chk.$2 && !existing.contains(chk.$1)) {
        for (final def in funZoneBadges) {
          if (def.id == chk.$1) {
            existing.add(chk.$1);
            newlyUnlocked.add(def);
            bonusXp += def.xpBonus;
            break;
          }
        }
      }
    }

    return _BadgeEvalResult(
      unlockedBadgeIds: existing.toList(),
      newlyUnlocked: newlyUnlocked,
      bonusXp: bonusXp,
    );
  }

  FunZoneGameCompletionResult recordMiniGameCompletion({
    required MiniGameId gameId,
    required int correctCount,
    required int totalCount,
    required int elapsedSeconds,
    String? todayKey,
  }) {
    final base = normalizeForDate(todayKey);
    final safeTotal = totalCount < 1 ? 1 : totalCount;
    final scorePct = ((correctCount / safeTotal) * 100).round().clamp(0, 100);
    final elapsed = elapsedSeconds < 1 ? 1 : elapsedSeconds;

    final rawBaseXp = correctCount * 10 + (scorePct >= 80 ? 15 : 0);
    final baseXp = rawBaseXp < 5 ? 5 : rawBaseXp;
    final wire = gameId.wireName;

    final nextPlayedIds = base.playedGameIds.contains(wire)
        ? base.playedGameIds
        : [...base.playedGameIds, wire];

    final prevBest = base.bestScorePctByGame[wire] ?? 0;
    final nextBestMap = Map<String, int>.from(base.bestScorePctByGame);
    nextBestMap[wire] = scorePct > prevBest ? scorePct : prevBest;

    final draft = base.copyWith(
      totalXp: base.totalXp + baseXp,
      gamesCompleted: base.gamesCompleted + 1,
      playedGameIds: nextPlayedIds,
      bestScorePctByGame: nextBestMap,
      totalSecondsPlayed: base.totalSecondsPlayed + elapsed,
      dailyGamesCompletedToday: base.dailyGamesCompletedToday + 1,
      dailySecondsToday: base.dailySecondsToday + elapsed,
    );

    final badgeEval = _evaluateUnlockedBadges(draft);
    final finalState = draft.copyWith(
      totalXp: draft.totalXp + badgeEval.bonusXp,
      unlockedBadgeIds: badgeEval.unlockedBadgeIds,
    );

    return FunZoneGameCompletionResult(
      nextState: finalState,
      scorePct: scorePct,
      xpEarned: baseXp + badgeEval.bonusXp,
      newlyUnlockedBadges: badgeEval.newlyUnlocked,
    );
  }

  FunZoneMediaRewardResult recordMusicTrackCompletion(
    String trackId, {
    int elapsedSeconds = 45,
    String? todayKey,
  }) {
    final base = normalizeForDate(todayKey);
    final alreadyCompleted = base.completedMusicIds.contains(trackId);
    final baseXp = alreadyCompleted ? 10 : 30;
    final elapsed = elapsedSeconds < 10 ? 10 : elapsedSeconds;

    final draft = base.copyWith(
      totalXp: base.totalXp + baseXp,
      completedMusicIds: alreadyCompleted
          ? base.completedMusicIds
          : [...base.completedMusicIds, trackId],
      totalSecondsPlayed: base.totalSecondsPlayed + elapsed,
      dailyMediaCompletedToday: base.dailyMediaCompletedToday + 1,
      dailySecondsToday: base.dailySecondsToday + elapsed,
    );

    final badgeEval = _evaluateUnlockedBadges(draft);
    final finalState = draft.copyWith(
      totalXp: draft.totalXp + badgeEval.bonusXp,
      unlockedBadgeIds: badgeEval.unlockedBadgeIds,
    );
    return FunZoneMediaRewardResult(
      nextState: finalState,
      xpEarned: baseXp + badgeEval.bonusXp,
      newlyUnlockedBadges: badgeEval.newlyUnlocked,
    );
  }

  FunZoneMediaRewardResult recordShortVideoCompletion(
    String videoId, {
    int elapsedSeconds = 45,
    String? todayKey,
  }) {
    final base = normalizeForDate(todayKey);
    final alreadyCompleted = base.completedVideoIds.contains(videoId);
    final baseXp = alreadyCompleted ? 10 : 35;
    final elapsed = elapsedSeconds < 10 ? 10 : elapsedSeconds;

    final draft = base.copyWith(
      totalXp: base.totalXp + baseXp,
      completedVideoIds: alreadyCompleted
          ? base.completedVideoIds
          : [...base.completedVideoIds, videoId],
      totalSecondsPlayed: base.totalSecondsPlayed + elapsed,
      dailyMediaCompletedToday: base.dailyMediaCompletedToday + 1,
      dailySecondsToday: base.dailySecondsToday + elapsed,
    );

    final badgeEval = _evaluateUnlockedBadges(draft);
    final finalState = draft.copyWith(
      totalXp: draft.totalXp + badgeEval.bonusXp,
      unlockedBadgeIds: badgeEval.unlockedBadgeIds,
    );
    return FunZoneMediaRewardResult(
      nextState: finalState,
      xpEarned: baseXp + badgeEval.bonusXp,
      newlyUnlockedBadges: badgeEval.newlyUnlocked,
    );
  }

  FunZoneMediaRewardResult recordDailyActivityCompletion(
    String activityId, {
    int elapsedSeconds = 30,
    String? todayKey,
  }) {
    final base = normalizeForDate(todayKey);
    if (base.completedDailyActivityIds.contains(activityId)) {
      return FunZoneMediaRewardResult(
        nextState: base,
        xpEarned: 0,
        newlyUnlockedBadges: const [],
      );
    }
    const baseXp = 25;
    final elapsed = elapsedSeconds < 5 ? 5 : elapsedSeconds;

    final draft = base.copyWith(
      totalXp: base.totalXp + baseXp,
      completedDailyActivityIds: [
        ...base.completedDailyActivityIds,
        activityId,
      ],
      totalSecondsPlayed: base.totalSecondsPlayed + elapsed,
      dailySecondsToday: base.dailySecondsToday + elapsed,
    );

    final badgeEval = _evaluateUnlockedBadges(draft);
    final finalState = draft.copyWith(
      totalXp: draft.totalXp + badgeEval.bonusXp,
      unlockedBadgeIds: badgeEval.unlockedBadgeIds,
    );
    return FunZoneMediaRewardResult(
      nextState: finalState,
      xpEarned: baseXp + badgeEval.bonusXp,
      newlyUnlockedBadges: badgeEval.newlyUnlocked,
    );
  }

  FunZoneClaimResult claimDailyChallengeReward(
    String challengeId, {
    String? todayKey,
  }) {
    final base = normalizeForDate(todayKey);
    if (base.claimedChallengeIds.contains(challengeId)) {
      return FunZoneClaimResult(
        nextState: base,
        xpEarned: 0,
        claimed: false,
        newlyUnlockedBadges: const [],
      );
    }
    DailyChallengeDef? def;
    for (final c in dailyChallenges) {
      if (c.id == challengeId) {
        def = c;
        break;
      }
    }
    if (def == null) {
      return FunZoneClaimResult(
        nextState: base,
        xpEarned: 0,
        claimed: false,
        newlyUnlockedBadges: const [],
      );
    }
    if (base.getChallengeProgressValue(challengeId) < def.target) {
      return FunZoneClaimResult(
        nextState: base,
        xpEarned: 0,
        claimed: false,
        newlyUnlockedBadges: const [],
      );
    }

    final draft = base.copyWith(
      totalXp: base.totalXp + def.xpReward,
      claimedChallengeIds: [...base.claimedChallengeIds, challengeId],
    );
    final badgeEval = _evaluateUnlockedBadges(draft);
    final finalState = draft.copyWith(
      totalXp: draft.totalXp + badgeEval.bonusXp,
      unlockedBadgeIds: badgeEval.unlockedBadgeIds,
    );
    return FunZoneClaimResult(
      nextState: finalState,
      xpEarned: def.xpReward + badgeEval.bonusXp,
      claimed: true,
      newlyUnlockedBadges: badgeEval.newlyUnlocked,
    );
  }

  Map<String, dynamic> toJson() => {
        'totalXp': totalXp,
        'gamesCompleted': gamesCompleted,
        'bestScorePctByGame': bestScorePctByGame,
        'playedGameIds': playedGameIds,
        'totalSecondsPlayed': totalSecondsPlayed,
        'completedMusicIds': completedMusicIds,
        'completedVideoIds': completedVideoIds,
        'dailyDateKey': dailyDateKey,
        'completedDailyActivityIds': completedDailyActivityIds,
        'dailyGamesCompletedToday': dailyGamesCompletedToday,
        'dailyMediaCompletedToday': dailyMediaCompletedToday,
        'dailySecondsToday': dailySecondsToday,
        'claimedChallengeIds': claimedChallengeIds,
        'unlockedBadgeIds': unlockedBadgeIds,
      };

  static const Set<String> _validGameWireNames = {
    'word_match',
    'word_scramble',
    'article_challenge',
    'picture_quiz',
    'sentence_builder',
    'listening_challenge',
    'speed_challenge',
    'memory_cards',
  };

  Map<String, dynamic> toFirestoreUpdatePayload() {
    final safeBestMap = <String, int>{};
    for (final entry in bestScorePctByGame.entries) {
      if (_validGameWireNames.contains(entry.key) && safeBestMap.length < 12) {
        safeBestMap[entry.key] = entry.value.clamp(0, 100);
      }
    }
    final safePlayed = playedGameIds
        .where(_validGameWireNames.contains)
        .take(12)
        .toList();
    final safeDateKey =
        RegExp(r'^[0-9]{4}-[0-9]{2}-[0-9]{2}$').hasMatch(dailyDateKey)
            ? dailyDateKey
            : formatFunZoneDateKey(DateTime.now());

    return {
      'totalXp': totalXp.clamp(0, 1000000),
      'gamesCompleted': gamesCompleted.clamp(0, 100000),
      'bestScorePctByGame': safeBestMap,
      'playedGameIds': safePlayed,
      'totalSecondsPlayed': totalSecondsPlayed.clamp(0, 10000000),
      'completedMusicIds': completedMusicIds
          .map((s) => s.length > 64 ? s.substring(0, 64) : s)
          .take(30)
          .toList(),
      'completedVideoIds': completedVideoIds
          .map((s) => s.length > 64 ? s.substring(0, 64) : s)
          .take(30)
          .toList(),
      'dailyDateKey': safeDateKey,
      'completedDailyActivityIds': completedDailyActivityIds
          .map((s) => s.length > 64 ? s.substring(0, 64) : s)
          .take(20)
          .toList(),
      'dailyGamesCompletedToday': dailyGamesCompletedToday.clamp(0, 1000),
      'dailyMediaCompletedToday': dailyMediaCompletedToday.clamp(0, 1000),
      'dailySecondsToday': dailySecondsToday.clamp(0, 86400),
      'claimedChallengeIds': claimedChallengeIds
          .map((s) => s.length > 64 ? s.substring(0, 64) : s)
          .take(10)
          .toList(),
      'unlockedBadgeIds': unlockedBadgeIds
          .map((s) => s.length > 64 ? s.substring(0, 64) : s)
          .take(20)
          .toList(),
    };
  }

  Map<String, dynamic> toFirestoreCreatePayload(
    String ownerUid, {
    String entryId = 'progress',
  }) {
    final safeId = entryId.replaceAll(RegExp(r'[^a-zA-Z0-9_\-]'), '_');
    return {
      'id': safeId.isEmpty ? 'progress' : safeId,
      'uid': ownerUid.length > 128 ? ownerUid.substring(0, 128) : ownerUid,
      ...toFirestoreUpdatePayload(),
    };
  }

  static List<String> _parseStringList(dynamic raw) {
    if (raw is! List) return const [];
    return raw.map((e) => e.toString()).toList();
  }

  factory FunZoneProgressState.fromJson(
    Map<String, dynamic> map, {
    String? todayKey,
  }) {
    final bestRaw = map['bestScorePctByGame'];
    final bestMap = <String, int>{};
    if (bestRaw is Map) {
      for (final entry in bestRaw.entries) {
        final v = entry.value;
        if (v is num) {
          bestMap[entry.key.toString()] = v.toInt();
        }
      }
    }
    final fallbackDate = todayKey ?? formatFunZoneDateKey(DateTime.now());
    final rawDate = (map['dailyDateKey'] as String?) ?? fallbackDate;

    final parsed = FunZoneProgressState(
      totalXp: (map['totalXp'] as num?)?.toInt() ?? 0,
      gamesCompleted: (map['gamesCompleted'] as num?)?.toInt() ?? 0,
      bestScorePctByGame: bestMap,
      playedGameIds: _parseStringList(map['playedGameIds']),
      totalSecondsPlayed: (map['totalSecondsPlayed'] as num?)?.toInt() ?? 0,
      completedMusicIds: _parseStringList(map['completedMusicIds']),
      completedVideoIds: _parseStringList(map['completedVideoIds']),
      dailyDateKey: rawDate,
      completedDailyActivityIds:
          _parseStringList(map['completedDailyActivityIds']),
      dailyGamesCompletedToday:
          (map['dailyGamesCompletedToday'] as num?)?.toInt() ?? 0,
      dailyMediaCompletedToday:
          (map['dailyMediaCompletedToday'] as num?)?.toInt() ?? 0,
      dailySecondsToday: (map['dailySecondsToday'] as num?)?.toInt() ?? 0,
      claimedChallengeIds: _parseStringList(map['claimedChallengeIds']),
      unlockedBadgeIds: _parseStringList(map['unlockedBadgeIds']),
    );
    return parsed.normalizeForDate(fallbackDate);
  }
}

class _BadgeEvalResult {
  final List<String> unlockedBadgeIds;
  final List<FunZoneBadgeDef> newlyUnlocked;
  final int bonusXp;

  const _BadgeEvalResult({
    required this.unlockedBadgeIds,
    required this.newlyUnlocked,
    required this.bonusXp,
  });
}

String formatFunZoneDateKey(DateTime date) {
  final yyyy = date.year.toString().padLeft(4, '0');
  final mm = date.month.toString().padLeft(2, '0');
  final dd = date.day.toString().padLeft(2, '0');
  return '$yyyy-$mm-$dd';
}

String formatMmSs(int totalSeconds) {
  final safe = totalSeconds < 0 ? 0 : totalSeconds;
  final mins = safe ~/ 60;
  final secs = safe % 60;
  return '${mins.toString().padLeft(2, '0')}:${secs.toString().padLeft(2, '0')}';
}
