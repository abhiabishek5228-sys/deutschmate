import 'package:deutschmate/data/seed_funzone.dart';
import 'package:deutschmate/models/course_models.dart';
import 'package:deutschmate/models/fun_zone_models.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('FunZoneProgressState & Rewards Logic', () {
    test('Starts at zero defaults and resets daily counters on date change', () {
      final zero = FunZoneProgressState.zero(todayKey: '2026-12-10');
      expect(zero.totalXp, 0);
      expect(zero.gamesCompleted, 0);
      expect(zero.unlockedBadgeIds, isEmpty);

      final res = zero.recordMiniGameCompletion(
        gameId: MiniGameId.wordMatch,
        correctCount: 5,
        totalCount: 5,
        elapsedSeconds: 40,
        todayKey: '2026-12-10',
      );
      expect(res.scorePct, 100);
      // 5*10 + 15 bonus + 25 First Spark badge = 90
      expect(res.xpEarned, 90);
      expect(res.nextState.unlockedBadgeIds, contains('badge_first_game'));
      expect(res.nextState.dailyGamesCompletedToday, 1);
      expect(res.nextState.claimableChallengeCount, 1);

      // Claim daily Warm-Up Round challenge
      final claimed = res.nextState.claimDailyChallengeReward(
        'challenge_play_game',
        todayKey: '2026-12-10',
      );
      expect(claimed.claimed, isTrue);
      // 40 challenge XP + 50 Daily Achiever badge bonus = 90
      expect(claimed.xpEarned, 90);
      expect(
        claimed.nextState.unlockedBadgeIds,
        contains('badge_daily_challenger'),
      );

      // Advancing date resets daily counters while keeping lifetime XP & badges
      final nextDay = claimed.nextState.normalizeForDate('2026-12-11');
      expect(nextDay.dailyDateKey, '2026-12-11');
      expect(nextDay.dailyGamesCompletedToday, 0);
      expect(nextDay.dailySecondsToday, 0);
      expect(nextDay.claimedChallengeIds, isEmpty);
      expect(nextDay.totalXp, claimed.nextState.totalXp);
      expect(nextDay.gamesCompleted, 1);
      expect(nextDay.unlockedBadgeIds, contains('badge_first_game'));
    });

    test('Unlocks Article Ace, Sharp Ear, Story Explorer & Polyglot Gamer badges',
        () {
      var state = FunZoneProgressState.zero(todayKey: '2026-12-10');
      state = state
          .recordMiniGameCompletion(
            gameId: MiniGameId.articleChallenge,
            correctCount: 5,
            totalCount: 6, // 83%
            elapsedSeconds: 30,
            todayKey: '2026-12-10',
          )
          .nextState;
      expect(state.unlockedBadgeIds, contains('badge_article_ace'));

      state = state
          .recordMiniGameCompletion(
            gameId: MiniGameId.wordScramble,
            correctCount: 4,
            totalCount: 5,
            elapsedSeconds: 25,
            todayKey: '2026-12-10',
          )
          .nextState;
      state = state
          .recordMiniGameCompletion(
            gameId: MiniGameId.pictureQuiz,
            correctCount: 4,
            totalCount: 5,
            elapsedSeconds: 25,
            todayKey: '2026-12-10',
          )
          .nextState;
      state = state
          .recordMusicTrackCompletion(
            musicZoneTracks.first.id,
            elapsedSeconds: 50,
            todayKey: '2026-12-10',
          )
          .nextState;
      expect(state.unlockedBadgeIds, contains('badge_sharp_ear'));

      state = state
          .recordShortVideoCompletion(
            shortVideoClips.first.id,
            elapsedSeconds: 45,
            todayKey: '2026-12-10',
          )
          .nextState;
      expect(state.unlockedBadgeIds, contains('badge_story_watcher'));

      state = state
          .recordMiniGameCompletion(
            gameId: MiniGameId.memoryCards,
            correctCount: 6,
            totalCount: 6,
            elapsedSeconds: 35,
            todayKey: '2026-12-10',
          )
          .nextState;
      expect(state.playedGameIds.length, 4);
      expect(state.unlockedBadgeIds, contains('badge_game_collector'));
    });

    test('Firestore payload matches firestore.rules bounded keys and formats', () {
      var state = FunZoneProgressState.zero(todayKey: '2026-12-10');
      state = state
          .recordMiniGameCompletion(
            gameId: MiniGameId.speedChallenge,
            correctCount: 8,
            totalCount: 8,
            elapsedSeconds: 42,
            todayKey: '2026-12-10',
          )
          .nextState;

      final createPayload = state.toFirestoreCreatePayload('uid_anjana_1');
      expect(
        createPayload.keys.toSet(),
        equals({
          'id',
          'uid',
          'totalXp',
          'gamesCompleted',
          'bestScorePctByGame',
          'playedGameIds',
          'totalSecondsPlayed',
          'completedMusicIds',
          'completedVideoIds',
          'dailyDateKey',
          'completedDailyActivityIds',
          'dailyGamesCompletedToday',
          'dailyMediaCompletedToday',
          'dailySecondsToday',
          'claimedChallengeIds',
          'unlockedBadgeIds',
        }),
      );
      expect(createPayload['id'], 'progress');
      expect(createPayload['dailyDateKey'], '2026-12-10');
      expect(createPayload['bestScorePctByGame']['speed_challenge'], 100);
    });

    test('Seed pools cover all levels A1-C2 cleanly', () {
      for (final lvl in CourseLevelId.values) {
        final articles = selectFunZoneForLevel(articleChallengePool, lvl.code,
            minCount: 6);
        final matches =
            selectFunZoneForLevel(wordMatchPool, lvl.code, minCount: 6);
        final memory =
            selectFunZoneForLevel(memoryCardsPool, lvl.code, minCount: 6);
        expect(articles.length, greaterThanOrEqualTo(6));
        expect(matches.length, greaterThanOrEqualTo(6));
        expect(memory.length, greaterThanOrEqualTo(6));
      }
      expect(musicZoneTracks.length, 4);
      expect(shortVideoClips.length, 4);
      expect(dailyActivitiesList.length, 5);
    });
  });
}
