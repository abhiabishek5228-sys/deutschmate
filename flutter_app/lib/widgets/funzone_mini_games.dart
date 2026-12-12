import 'dart:async';
import 'dart:math';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../data/seed_funzone.dart';
import '../models/course_models.dart';
import '../models/fun_zone_models.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';
import '../widgets/audio_speed_bar.dart';
import '../widgets/listening_picture_hint.dart';

class FunZoneMiniGamesSection extends StatefulWidget {
  final CourseLevelId activeLevel;

  const FunZoneMiniGamesSection({
    super.key,
    required this.activeLevel,
  });

  @override
  State<FunZoneMiniGamesSection> createState() =>
      _FunZoneMiniGamesSectionState();
}

class _FunZoneMiniGamesSectionState extends State<FunZoneMiniGamesSection> {
  final Random _rng = Random();

  MiniGameId? _activeGameId;
  Timer? _roundTimer;
  Timer? _flipResetTimer;

  int _countdownSec = 60;
  int _elapsedSec = 0;
  int _questionIdx = 0;
  int _correctCount = 0;
  _InstantFeedback? _feedback;
  _RoundSummary? _summary;

  // Per-round datasets
  List<ArticleChallengeItem> _articleItems = const [];
  List<WordMatchItem> _wordMatchItems = const [];
  List<WordMatchItem> _shuffledWordMatchEnglish = const [];
  List<WordScrambleItem> _scrambleItems = const [];
  List<PictureQuizItem> _pictureItems = const [];
  List<SentenceBuilderItem> _sentenceItems = const [];
  List<ListeningChallengeItem> _listeningItems = const [];
  List<SpeedChallengeItem> _speedItems = const [];
  List<MemoryCardPair> _memoryPairs = const [];
  List<_MemoryDeckCard> _memoryDeck = const [];

  // Word Match state
  String? _selectedGermanId;
  List<String> _matchedPairIds = [];

  // Word Scramble state
  List<String> _scrambledLetters = const [];
  List<int> _chosenLetterIndices = [];

  // Sentence Builder state
  List<_IndexedToken> _shuffledTokens = const [];
  List<int> _chosenTokenIndices = [];

  // Memory Cards state
  List<String> _flippedCardKeys = [];
  List<String> _matchedMemoryIds = [];
  int _memoryMoves = 0;

  // Single-choice highlight state
  int? _selectedChoiceIdx;

  @override
  void dispose() {
    _roundTimer?.cancel();
    _flipResetTimer?.cancel();
    super.dispose();
  }

  List<T> _shuffled<T>(List<T> source) {
    final copy = List<T>.from(source);
    copy.shuffle(_rng);
    return copy;
  }

  int _countdownForGame(MiniGameId id) {
    switch (id) {
      case MiniGameId.wordMatch:
        return 90;
      case MiniGameId.wordScramble:
        return 105;
      case MiniGameId.articleChallenge:
        return 75;
      case MiniGameId.pictureQuiz:
        return 90;
      case MiniGameId.sentenceBuilder:
        return 120;
      case MiniGameId.listeningChallenge:
        return 105;
      case MiniGameId.speedChallenge:
        return 45;
      case MiniGameId.memoryCards:
        return 120;
    }
  }

  IconData _iconForGame(MiniGameId id) {
    switch (id) {
      case MiniGameId.wordMatch:
        return Icons.extension_rounded;
      case MiniGameId.wordScramble:
        return Icons.shuffle_rounded;
      case MiniGameId.articleChallenge:
        return Icons.layers_rounded;
      case MiniGameId.pictureQuiz:
        return Icons.image_rounded;
      case MiniGameId.sentenceBuilder:
        return Icons.auto_awesome_rounded;
      case MiniGameId.listeningChallenge:
        return Icons.headphones_rounded;
      case MiniGameId.speedChallenge:
        return Icons.bolt_rounded;
      case MiniGameId.memoryCards:
        return Icons.grid_view_rounded;
    }
  }

  Color _colorForGame(MiniGameId id) {
    switch (id) {
      case MiniGameId.wordMatch:
        return DeutschMateColors.royalBlue;
      case MiniGameId.wordScramble:
        return DeutschMateColors.amber;
      case MiniGameId.articleChallenge:
        return DeutschMateColors.emerald;
      case MiniGameId.pictureQuiz:
        return DeutschMateColors.indigo;
      case MiniGameId.sentenceBuilder:
        return DeutschMateColors.vocabViolet;
      case MiniGameId.listeningChallenge:
        return DeutschMateColors.crimson;
      case MiniGameId.speedChallenge:
        return DeutschMateColors.royalBlue;
      case MiniGameId.memoryCards:
        return DeutschMateColors.emerald;
    }
  }

  void _prepareScrambleLettersForIndex(int idx) {
    if (idx >= _scrambleItems.length) {
      _scrambledLetters = const [];
      return;
    }
    final word = _scrambleItems[idx].word;
    final chars = word.split('');
    final mixed = _shuffled(chars);
    if (mixed.join() == word && mixed.length > 1) {
      final tmp = mixed[0];
      mixed[0] = mixed[1];
      mixed[1] = tmp;
    }
    _scrambledLetters = mixed;
    _chosenLetterIndices = [];
  }

  void _prepareSentenceTokensForIndex(int idx) {
    if (idx >= _sentenceItems.length) {
      _shuffledTokens = const [];
      return;
    }
    final tokens = _sentenceItems[idx].tokens;
    final indexed = [
      for (int i = 0; i < tokens.length; i++)
        _IndexedToken(token: tokens[i], origIdx: i),
    ];
    final mixed = _shuffled(indexed);
    if (mixed.map((e) => e.token).join(' ') == tokens.join(' ') &&
        mixed.length > 1) {
      final tmp = mixed[0];
      mixed[0] = mixed[1];
      mixed[1] = tmp;
    }
    _shuffledTokens = mixed;
    _chosenTokenIndices = [];
  }

  int _totalQuestionsFor(MiniGameId id) {
    switch (id) {
      case MiniGameId.wordMatch:
        return _wordMatchItems.length;
      case MiniGameId.wordScramble:
        return _scrambleItems.length;
      case MiniGameId.articleChallenge:
        return _articleItems.length;
      case MiniGameId.pictureQuiz:
        return _pictureItems.length;
      case MiniGameId.sentenceBuilder:
        return _sentenceItems.length;
      case MiniGameId.listeningChallenge:
        return _listeningItems.length;
      case MiniGameId.speedChallenge:
        return _speedItems.length;
      case MiniGameId.memoryCards:
        return _memoryPairs.length;
    }
  }

  void _startGame(MiniGameId gameId) {
    _roundTimer?.cancel();
    _flipResetTimer?.cancel();
    context.read<DeutschMateAppState>().audioService.stopAll();

    final lvl = widget.activeLevel;
    _articleItems = _shuffled(
      selectFunZoneForLevel(articleChallengePool, (e) => e.level, lvl, minCount: 5),
    ).take(5).toList();
    _wordMatchItems = selectFunZoneForLevel(
      wordMatchPool,
      (e) => e.level,
      lvl,
      minCount: 5,
    ).take(5).toList();
    _shuffledWordMatchEnglish = _shuffled(_wordMatchItems);
    _scrambleItems = _shuffled(
      selectFunZoneForLevel(wordScramblePool, (e) => e.level, lvl, minCount: 4),
    ).take(4).toList();
    _pictureItems = _shuffled(
      selectFunZoneForLevel(pictureQuizPool, (e) => e.level, lvl, minCount: 4),
    ).take(4).toList();
    _sentenceItems = _shuffled(
      selectFunZoneForLevel(sentenceBuilderPool, (e) => e.level, lvl, minCount: 4),
    ).take(4).toList();
    _listeningItems = _shuffled(
      selectFunZoneForLevel(listeningChallengePool, (e) => e.level, lvl, minCount: 4),
    ).take(4).toList();
    _speedItems = _shuffled(
      selectFunZoneForLevel(speedChallengePool, (e) => e.level, lvl, minCount: 6),
    ).take(6).toList();
    _memoryPairs = selectFunZoneForLevel(
      memoryCardsPool,
      (e) => e.level,
      lvl,
      minCount: 6,
    ).take(6).toList();
    final deck = <_MemoryDeckCard>[];
    for (final p in _memoryPairs) {
      deck.add(_MemoryDeckCard(
        key: '${p.id}_de',
        pairId: p.id,
        label: p.german,
        side: 'DE',
        note: p.note,
      ));
      deck.add(_MemoryDeckCard(
        key: '${p.id}_en',
        pairId: p.id,
        label: p.english,
        side: 'EN',
        note: p.note,
      ));
    }
    _memoryDeck = _shuffled(deck);

    setState(() {
      _activeGameId = gameId;
      _countdownSec = _countdownForGame(gameId);
      _elapsedSec = 0;
      _questionIdx = 0;
      _correctCount = 0;
      _feedback = null;
      _summary = null;
      _selectedGermanId = null;
      _matchedPairIds = [];
      _flippedCardKeys = [];
      _matchedMemoryIds = [];
      _memoryMoves = 0;
      _selectedChoiceIdx = null;
      _prepareScrambleLettersForIndex(0);
      _prepareSentenceTokensForIndex(0);
    });

    _roundTimer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (!mounted || _activeGameId == null || _summary != null) return;
      setState(() {
        _elapsedSec += 1;
        if (_countdownSec > 0) _countdownSec -= 1;
      });
      if (_countdownSec <= 0) {
        _finalizeRound(timedOut: true);
      }
    });
  }

  void _finalizeRound({bool timedOut = false}) {
    final gameId = _activeGameId;
    if (gameId == null || _summary != null) return;
    _roundTimer?.cancel();
    _flipResetTimer?.cancel();

    final appState = context.read<DeutschMateAppState>();
    appState.audioService.stopAll();
    final total = _totalQuestionsFor(gameId);
    final elapsed = _elapsedSec < 1 ? 1 : _elapsedSec;

    final result = appState.completeFunZoneGame(
      gameId: gameId,
      correctCount: _correctCount,
      totalCount: total,
      elapsedSeconds: elapsed,
    );

    setState(() {
      _summary = _RoundSummary(
        scorePct: result.scorePct,
        correctCount: _correctCount,
        totalCount: total,
        elapsedSeconds: elapsed,
        xpEarned: result.xpEarned,
        timedOut: timedOut,
        newlyUnlockedBadges: result.newlyUnlockedBadges,
      );
    });
  }

  void _advanceQuestion() {
    final gameId = _activeGameId;
    if (gameId == null) return;
    final total = _totalQuestionsFor(gameId);
    if (_questionIdx + 1 >= total) {
      _finalizeRound();
    } else {
      setState(() {
        _questionIdx += 1;
        _feedback = null;
        _selectedChoiceIdx = null;
        if (gameId == MiniGameId.wordScramble) {
          _prepareScrambleLettersForIndex(_questionIdx);
        } else if (gameId == MiniGameId.sentenceBuilder) {
          _prepareSentenceTokensForIndex(_questionIdx);
        }
      });
    }
  }

  void _exitGame() {
    _roundTimer?.cancel();
    _flipResetTimer?.cancel();
    context.read<DeutschMateAppState>().audioService.stopAll();
    setState(() {
      _activeGameId = null;
      _summary = null;
      _feedback = null;
    });
  }

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<DeutschMateAppState>();
    final progress = appState.funZoneProgress;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    if (_activeGameId == null) {
      return _buildGameCatalog(context, progress, isDark);
    }

    final gameId = _activeGameId!;
    final total = _totalQuestionsFor(gameId);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // Active Game Header Card
        Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Wrap(
              spacing: 10,
              runSpacing: 10,
              crossAxisAlignment: WrapCrossAlignment.center,
              alignment: WrapAlignment.spaceBetween,
              children: [
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    IconButton(
                      tooltip: 'Back to Games',
                      onPressed: _exitGame,
                      icon: const Icon(Icons.arrow_back_rounded),
                    ),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          gameId.title,
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        Text(
                          '${widget.activeLevel.code} · Progress: '
                          '${gameId == MiniGameId.wordMatch ? _matchedPairIds.length : (gameId == MiniGameId.memoryCards ? _matchedMemoryIds.length : (_questionIdx + 1))}/$total',
                          style: TextStyle(
                            fontSize: 12,
                            color: isDark
                                ? DeutschMateColors.darkMuted
                                : DeutschMateColors.lightMuted,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
                Wrap(
                  spacing: 8,
                  children: [
                    _TimerPill(
                      icon: Icons.timer_outlined,
                      label: 'Left ${formatMmSs(_countdownSec)}',
                      color: _countdownSec <= 15
                          ? DeutschMateColors.crimson
                          : DeutschMateColors.royalBlue,
                    ),
                    _TimerPill(
                      icon: Icons.schedule_rounded,
                      label: formatMmSs(_elapsedSec),
                      color: DeutschMateColors.emerald,
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),

        if (_summary != null)
          _buildRoundSummary(context, gameId, _summary!)
        else ...[
          _buildActiveGameBody(context, appState, gameId, isDark),
          if (_feedback != null) ...[
            const SizedBox(height: 12),
            _buildFeedbackCard(context, gameId, _feedback!),
          ],
        ],
      ],
    );
  }

  Widget _buildGameCatalog(
    BuildContext context,
    FunZoneProgressState progress,
    bool isDark,
  ) {
    final wide = MediaQuery.of(context).size.width >= 760;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '8 Interactive Mini Games (${widget.activeLevel.code})',
                    style: const TextStyle(
                      fontSize: 17,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  Text(
                    'Live countdown timer, audio drills, and instant grammar tips.',
                    style: TextStyle(
                      fontSize: 12.5,
                      color: isDark
                          ? DeutschMateColors.darkMuted
                          : DeutschMateColors.lightMuted,
                    ),
                  ),
                ],
              ),
            ),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
              decoration: BoxDecoration(
                color: DeutschMateColors.royalBlue.withValues(alpha: 0.14),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Text(
                '${progress.playedGameIds.length}/8 Played',
                style: const TextStyle(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w800,
                  color: DeutschMateColors.royalBlue,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        GridView.count(
          crossAxisCount: wide ? 4 : 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          crossAxisSpacing: 10,
          mainAxisSpacing: 10,
          childAspectRatio: wide ? 1.15 : 0.92,
          children: MiniGameId.values.map((game) {
            final best = progress.bestScorePctByGame[game.wireName];
            final color = _colorForGame(game);
            return Card(
              child: InkWell(
                borderRadius: BorderRadius.circular(20),
                onTap: () => _startGame(game),
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Container(
                            padding: const EdgeInsets.all(8),
                            decoration: BoxDecoration(
                              color: color.withValues(alpha: 0.14),
                              borderRadius: BorderRadius.circular(10),
                            ),
                            child: Icon(_iconForGame(game),
                                color: color, size: 20),
                          ),
                          const Spacer(),
                          Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 7, vertical: 3),
                            decoration: BoxDecoration(
                              color: isDark
                                  ? DeutschMateColors.darkNested
                                  : DeutschMateColors.lightSubtle,
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Text(
                              formatMmSs(_countdownForGame(game)),
                              style: const TextStyle(
                                fontSize: 10.5,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 10),
                      Text(
                        game.badgeTag.toUpperCase(),
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w800,
                          color: color,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        game.title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const SizedBox(height: 3),
                      Expanded(
                        child: Text(
                          game.subtitle,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 11.5,
                            color: isDark
                                ? DeutschMateColors.darkMuted
                                : DeutschMateColors.lightMuted,
                          ),
                        ),
                      ),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            best != null ? 'Best: $best%' : '0% yet',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: best != null
                                  ? DeutschMateColors.emerald
                                  : Colors.grey,
                            ),
                          ),
                          Text(
                            'Play →',
                            style: TextStyle(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w800,
                              color: color,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            );
          }).toList(),
        ),
      ],
    );
  }

  Widget _buildRoundSummary(
    BuildContext context,
    MiniGameId gameId,
    _RoundSummary s,
  ) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          children: [
            Icon(
              s.timedOut
                  ? Icons.timer_off_rounded
                  : Icons.emoji_events_rounded,
              size: 46,
              color: s.scorePct >= 80
                  ? DeutschMateColors.emerald
                  : DeutschMateColors.amber,
            ),
            const SizedBox(height: 10),
            Text(
              s.timedOut ? 'Time Up · Round Complete!' : 'Super! Round Complete!',
              style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 6),
            Text(
              '${s.scorePct}% Accuracy · ${s.correctCount}/${s.totalCount} Correct · ${formatMmSs(s.elapsedSeconds)}',
              style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
            ),
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
              decoration: BoxDecoration(
                color: DeutschMateColors.royalBlue.withValues(alpha: 0.14),
                borderRadius: BorderRadius.circular(14),
              ),
              child: Text(
                '+${s.xpEarned} XP Earned',
                style: const TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w800,
                  color: DeutschMateColors.royalBlue,
                ),
              ),
            ),
            if (s.newlyUnlockedBadges.isNotEmpty) ...[
              const SizedBox(height: 14),
              ...s.newlyUnlockedBadges.map((b) => Container(
                    margin: const EdgeInsets.only(bottom: 6),
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: DeutschMateColors.emerald.withValues(alpha: 0.14),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Row(
                      children: [
                        const Icon(Icons.military_tech_rounded,
                            color: DeutschMateColors.emerald),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            'Badge Unlocked: ${b.title} (${b.germanTitle}) +${b.xpBonus} XP!',
                            style: const TextStyle(
                              fontWeight: FontWeight.w700,
                              color: DeutschMateColors.emerald,
                            ),
                          ),
                        ),
                      ],
                    ),
                  )),
            ],
            const SizedBox(height: 16),
            Wrap(
              spacing: 10,
              runSpacing: 10,
              children: [
                ElevatedButton.icon(
                  onPressed: () => _startGame(gameId),
                  icon: const Icon(Icons.replay_rounded),
                  label: const Text('Play Again'),
                ),
                OutlinedButton(
                  onPressed: _exitGame,
                  child: const Text('All Mini Games'),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildFeedbackCard(
    BuildContext context,
    MiniGameId gameId,
    _InstantFeedback fb,
  ) {
    final isSingleStep = gameId != MiniGameId.wordMatch &&
        gameId != MiniGameId.memoryCards;
    return Card(
      color: fb.isCorrect
          ? DeutschMateColors.emerald.withValues(alpha: 0.12)
          : DeutschMateColors.crimson.withValues(alpha: 0.12),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(
                  fb.isCorrect
                      ? Icons.check_circle_rounded
                      : Icons.cancel_rounded,
                  color: fb.isCorrect
                      ? DeutschMateColors.emerald
                      : DeutschMateColors.crimson,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    fb.correctAnswer,
                    style: const TextStyle(
                      fontSize: 14.5,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
                if (fb.audioText != null && fb.audioText!.isNotEmpty)
                  SpeakButton(
                    text: fb.audioText!,
                    utteranceId: 'fz_fb_${fb.audioText}',
                    compact: true,
                    label: 'Hear',
                  ),
              ],
            ),
            const SizedBox(height: 6),
            Text(fb.explanation, style: const TextStyle(fontSize: 13)),
            if (isSingleStep) ...[
              const SizedBox(height: 10),
              Align(
                alignment: Alignment.centerRight,
                child: ElevatedButton.icon(
                  onPressed: _advanceQuestion,
                  icon: const Icon(Icons.arrow_forward_rounded, size: 18),
                  label: Text(
                    _questionIdx + 1 >= _totalQuestionsFor(gameId)
                        ? 'See Results'
                        : 'Next Question',
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _buildActiveGameBody(
    BuildContext context,
    DeutschMateAppState appState,
    MiniGameId gameId,
    bool isDark,
  ) {
    switch (gameId) {
      case MiniGameId.wordMatch:
        return _buildWordMatch(appState, isDark);
      case MiniGameId.wordScramble:
        return _buildWordScramble(isDark);
      case MiniGameId.articleChallenge:
        return _buildArticleChallenge();
      case MiniGameId.pictureQuiz:
        return _buildPictureQuiz();
      case MiniGameId.sentenceBuilder:
        return _buildSentenceBuilder(isDark);
      case MiniGameId.listeningChallenge:
        return _buildListeningChallenge(appState);
      case MiniGameId.speedChallenge:
        return _buildSpeedChallenge();
      case MiniGameId.memoryCards:
        return _buildMemoryCards(isDark);
    }
  }

  Widget _buildWordMatch(DeutschMateAppState appState, bool isDark) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Tap a German word on the left, then tap its matching English meaning on the right.',
              style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
            ),
            const SizedBox(height: 12),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: Column(
                    children: _wordMatchItems.map((item) {
                      final matched = _matchedPairIds.contains(item.id);
                      final selected = _selectedGermanId == item.id;
                      return Container(
                        margin: const EdgeInsets.only(bottom: 8),
                        child: InkWell(
                          borderRadius: BorderRadius.circular(14),
                          onTap: matched
                              ? null
                              : () {
                                  setState(() => _selectedGermanId = item.id);
                                  appState.audioService.speakGerman(
                                    item.german,
                                    utteranceId: 'wm_${item.id}',
                                  );
                                },
                          child: Container(
                            width: double.infinity,
                            padding: const EdgeInsets.all(12),
                            decoration: BoxDecoration(
                              color: matched
                                  ? DeutschMateColors.emerald
                                      .withValues(alpha: 0.16)
                                  : (selected
                                      ? DeutschMateColors.royalBlue
                                          .withValues(alpha: 0.18)
                                      : (isDark
                                          ? DeutschMateColors.darkNested
                                          : DeutschMateColors.lightSubtle)),
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(
                                color: matched
                                    ? DeutschMateColors.emerald
                                    : (selected
                                        ? DeutschMateColors.royalBlue
                                        : Colors.grey.withValues(alpha: 0.3)),
                              ),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  item.german,
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w800,
                                    fontSize: 13.5,
                                  ),
                                ),
                                Text(
                                  item.ipa,
                                  style: const TextStyle(
                                      fontSize: 11, color: Colors.grey),
                                ),
                              ],
                            ),
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    children: _shuffledWordMatchEnglish.map((item) {
                      final matched = _matchedPairIds.contains(item.id);
                      return Container(
                        margin: const EdgeInsets.only(bottom: 8),
                        child: InkWell(
                          borderRadius: BorderRadius.circular(14),
                          onTap: (matched || _selectedGermanId == null)
                              ? null
                              : () {
                                  WordMatchItem? germanItem;
                                  for (final g in _wordMatchItems) {
                                    if (g.id == _selectedGermanId) {
                                      germanItem = g;
                                      break;
                                    }
                                  }
                                  if (germanItem == null) return;
                                  if (germanItem.id == item.id) {
                                    setState(() {
                                      _matchedPairIds.add(item.id);
                                      _correctCount += 1;
                                      _selectedGermanId = null;
                                      _feedback = _InstantFeedback(
                                        isCorrect: true,
                                        correctAnswer:
                                            '${item.german} = ${item.english}',
                                        explanation: item.explanation,
                                        audioText: item.german,
                                      );
                                    });
                                    if (_matchedPairIds.length >=
                                        _wordMatchItems.length) {
                                      _finalizeRound();
                                    }
                                  } else {
                                    setState(() {
                                      _selectedGermanId = null;
                                      _feedback = _InstantFeedback(
                                        isCorrect: false,
                                        correctAnswer:
                                            'Try again: ${germanItem!.german}',
                                        explanation:
                                            'You paired "${germanItem.german}" with "${item.english}". ${germanItem.explanation}',
                                        audioText: germanItem.german,
                                      );
                                    });
                                  }
                                },
                          child: Container(
                            width: double.infinity,
                            padding: const EdgeInsets.symmetric(
                                horizontal: 12, vertical: 16),
                            decoration: BoxDecoration(
                              color: matched
                                  ? DeutschMateColors.emerald
                                      .withValues(alpha: 0.16)
                                  : (isDark
                                      ? DeutschMateColors.darkNested
                                      : DeutschMateColors.lightSubtle),
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(
                                color: matched
                                    ? DeutschMateColors.emerald
                                    : Colors.grey.withValues(alpha: 0.3),
                              ),
                            ),
                            child: Text(
                              item.english,
                              style: const TextStyle(
                                fontWeight: FontWeight.w700,
                                fontSize: 13.5,
                              ),
                            ),
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildWordScramble(bool isDark) {
    final item = _scrambleItems[_questionIdx];
    final builtWord =
        _chosenLetterIndices.map((idx) => _scrambledLetters[idx]).join();

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Text(
                  'Meaning: ${item.english}',
                  style: const TextStyle(
                      fontSize: 17, fontWeight: FontWeight.w800),
                ),
                const Spacer(),
                SpeakButton(
                  text: item.displayWithArticle,
                  utteranceId: 'ws_${item.id}',
                  compact: true,
                  label: 'Hint Audio',
                ),
              ],
            ),
            const SizedBox(height: 4),
            Text(
              'Hint: ${item.hint}',
              style: TextStyle(
                fontSize: 12.5,
                color: isDark
                    ? DeutschMateColors.darkMuted
                    : DeutschMateColors.lightMuted,
              ),
            ),
            const SizedBox(height: 14),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: isDark
                    ? DeutschMateColors.darkNested
                    : DeutschMateColors.lightSubtle,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: Colors.grey.withValues(alpha: 0.3)),
              ),
              child: Text(
                builtWord.isEmpty ? 'Tap letters below to spell...' : builtWord,
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: builtWord.isEmpty ? 13 : 22,
                  letterSpacing: builtWord.isEmpty ? 0 : 4,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ),
            const SizedBox(height: 14),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (int i = 0; i < _scrambledLetters.length; i++)
                  ChoiceChip(
                    label: Text(
                      _scrambledLetters[i],
                      style: const TextStyle(
                          fontSize: 16, fontWeight: FontWeight.w800),
                    ),
                    selected: _chosenLetterIndices.contains(i),
                    onSelected: _feedback != null
                        ? null
                        : (sel) {
                            setState(() {
                              if (sel) {
                                _chosenLetterIndices.add(i);
                              } else {
                                _chosenLetterIndices.remove(i);
                              }
                            });
                          },
                  ),
              ],
            ),
            const SizedBox(height: 14),
            Row(
              children: [
                TextButton(
                  onPressed: _feedback != null
                      ? null
                      : () => setState(() => _chosenLetterIndices = []),
                  child: const Text('Clear'),
                ),
                const Spacer(),
                ElevatedButton(
                  onPressed: (_feedback != null ||
                          _chosenLetterIndices.length <
                              _scrambledLetters.length)
                      ? null
                      : () {
                          final ok = builtWord == item.word;
                          setState(() {
                            if (ok) _correctCount += 1;
                            _feedback = _InstantFeedback(
                              isCorrect: ok,
                              correctAnswer:
                                  '${item.displayWithArticle} (${item.english})',
                              explanation: item.explanation,
                              audioText: item.displayWithArticle,
                            );
                          });
                        },
                  child: const Text('Check Spelling'),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildArticleChallenge() {
    final item = _articleItems[_questionIdx];
    const options = ['der', 'die', 'das'];
    const colors = [
      DeutschMateColors.royalBlue,
      DeutschMateColors.crimson,
      DeutschMateColors.emerald,
    ];

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          children: [
            Text(
              'Pick the exact German article:',
              style: TextStyle(fontSize: 13, color: Colors.grey.shade500),
            ),
            const SizedBox(height: 10),
            Text(
              item.noun,
              style: const TextStyle(fontSize: 30, fontWeight: FontWeight.w900),
            ),
            const SizedBox(height: 4),
            Text(
              '${item.english} · Plural: ${item.plural}',
              style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
            ),
            const SizedBox(height: 18),
            Row(
              children: [
                for (int i = 0; i < 3; i++)
                  Expanded(
                    child: Padding(
                      padding: EdgeInsets.only(right: i < 2 ? 10 : 0),
                      child: ElevatedButton(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: colors[i],
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(vertical: 16),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                        ),
                        onPressed: _feedback != null
                            ? null
                            : () {
                                final ok = options[i] == item.article;
                                setState(() {
                                  if (ok) _correctCount += 1;
                                  _feedback = _InstantFeedback(
                                    isCorrect: ok,
                                    correctAnswer:
                                        '${item.article} ${item.noun} (${item.english})',
                                    explanation: item.explanation,
                                    audioText: '${item.article} ${item.noun}',
                                  );
                                });
                              },
                        child: Text(
                          options[i],
                          style: const TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.w900,
                          ),
                        ),
                      ),
                    ),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildPictureQuiz() {
    final item = _pictureItems[_questionIdx];
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            ListeningPictureHint(sceneId: item.scene, height: 150),
            const SizedBox(height: 12),
            Text(
              item.question,
              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
            ),
            Text(
              item.englishCue,
              style: const TextStyle(fontSize: 12.5, color: Colors.grey),
            ),
            const SizedBox(height: 12),
            ..._buildMcqOptions(
              options: item.options,
              correctIndex: item.correctIndex,
              explanation: item.explanation,
              audioText: item.options[item.correctIndex],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildSentenceBuilder(bool isDark) {
    final item = _sentenceItems[_questionIdx];
    final builtSentence = _chosenTokenIndices
        .map((i) => _shuffledTokens[i].token)
        .join(' ');

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              decoration: BoxDecoration(
                color: DeutschMateColors.vocabViolet.withValues(alpha: 0.14),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Text(
                item.grammarTag,
                style: const TextStyle(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w800,
                  color: DeutschMateColors.vocabVioletSoft,
                ),
              ),
            ),
            const SizedBox(height: 8),
            Text(
              'Translate: “${item.english}”',
              style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 12),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: isDark
                    ? DeutschMateColors.darkNested
                    : DeutschMateColors.lightSubtle,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: Colors.grey.withValues(alpha: 0.3)),
              ),
              child: Text(
                builtSentence.isEmpty
                    ? 'Tap word tiles below in German word order...'
                    : builtSentence,
                style: TextStyle(
                  fontSize: builtSentence.isEmpty ? 13 : 16,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
            const SizedBox(height: 12),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (int i = 0; i < _shuffledTokens.length; i++)
                  ChoiceChip(
                    label: Text(_shuffledTokens[i].token),
                    selected: _chosenTokenIndices.contains(i),
                    onSelected: _feedback != null
                        ? null
                        : (sel) {
                            setState(() {
                              if (sel) {
                                _chosenTokenIndices.add(i);
                              } else {
                                _chosenTokenIndices.remove(i);
                              }
                            });
                          },
                  ),
              ],
            ),
            const SizedBox(height: 14),
            Row(
              children: [
                TextButton(
                  onPressed: _feedback != null
                      ? null
                      : () => setState(() => _chosenTokenIndices = []),
                  child: const Text('Reset'),
                ),
                const Spacer(),
                ElevatedButton(
                  onPressed: (_feedback != null ||
                          _chosenTokenIndices.length < item.tokens.length)
                      ? null
                      : () {
                          final target = item.tokens.join(' ');
                          final ok = builtSentence == target;
                          setState(() {
                            if (ok) _correctCount += 1;
                            _feedback = _InstantFeedback(
                              isCorrect: ok,
                              correctAnswer: target,
                              explanation: item.explanation,
                              audioText: target,
                            );
                          });
                        },
                  child: const Text('Check Sentence'),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildListeningChallenge(DeutschMateAppState appState) {
    final item = _listeningItems[_questionIdx];
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                SpeakButton(
                  text: item.audioGerman,
                  utteranceId: 'lc_${item.id}',
                  label: 'Play German Audio',
                ),
                const SizedBox(width: 10),
                const AudioSpeedBar(),
              ],
            ),
            const SizedBox(height: 14),
            Text(
              item.question,
              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
            ),
            if (_feedback != null) ...[
              const SizedBox(height: 4),
              Text(
                'Heard: “${item.audioGerman}” (${item.englishMeaning})',
                style: const TextStyle(
                  fontSize: 12.5,
                  fontStyle: FontStyle.italic,
                  color: Colors.grey,
                ),
              ),
            ],
            const SizedBox(height: 12),
            ..._buildMcqOptions(
              options: item.options,
              correctIndex: item.correctIndex,
              explanation: item.explanation,
              audioText: item.audioGerman,
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildSpeedChallenge() {
    final item = _speedItems[_questionIdx];
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              item.prompt,
              style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 12),
            ..._buildMcqOptions(
              options: item.options,
              correctIndex: item.correctIndex,
              explanation: item.explanation,
              audioText: item.options[item.correctIndex],
            ),
          ],
        ),
      ),
    );
  }

  List<Widget> _buildMcqOptions({
    required List<String> options,
    required int correctIndex,
    required String explanation,
    String? audioText,
  }) {
    return [
      for (int i = 0; i < options.length; i++)
        Padding(
          padding: const EdgeInsets.only(bottom: 8),
          child: SizedBox(
            width: double.infinity,
            child: OutlinedButton(
              style: OutlinedButton.styleFrom(
                alignment: Alignment.centerLeft,
                padding:
                    const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
                side: BorderSide(
                  color: _feedback == null
                      ? Colors.grey.withValues(alpha: 0.35)
                      : (i == correctIndex
                          ? DeutschMateColors.emerald
                          : (_selectedChoiceIdx == i
                              ? DeutschMateColors.crimson
                              : Colors.grey.withValues(alpha: 0.25))),
                  width: _feedback != null && i == correctIndex ? 2 : 1,
                ),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                ),
              ),
              onPressed: _feedback != null
                  ? null
                  : () {
                      final ok = i == correctIndex;
                      setState(() {
                        _selectedChoiceIdx = i;
                        if (ok) _correctCount += 1;
                        _feedback = _InstantFeedback(
                          isCorrect: ok,
                          correctAnswer: options[correctIndex],
                          explanation: explanation,
                          audioText: audioText,
                        );
                      });
                    },
              child: Text(
                options[i],
                style: const TextStyle(fontWeight: FontWeight.w700),
              ),
            ),
          ),
        ),
    ];
  }

  Widget _buildMemoryCards(bool isDark) {
    final wide = MediaQuery.of(context).size.width >= 680;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  'Match all ${_memoryPairs.length} German/English pairs',
                  style: const TextStyle(
                      fontSize: 13.5, fontWeight: FontWeight.w700),
                ),
                Text(
                  'Moves: $_memoryMoves',
                  style: const TextStyle(fontSize: 12.5, color: Colors.grey),
                ),
              ],
            ),
            const SizedBox(height: 12),
            GridView.count(
              crossAxisCount: wide ? 4 : 3,
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              crossAxisSpacing: 8,
              mainAxisSpacing: 8,
              childAspectRatio: 1.35,
              children: _memoryDeck.map((card) {
                final isMatched = _matchedMemoryIds.contains(card.pairId);
                final isFlipped =
                    isMatched || _flippedCardKeys.contains(card.key);

                return InkWell(
                  borderRadius: BorderRadius.circular(14),
                  onTap: isFlipped
                      ? null
                      : () {
                          if (_flippedCardKeys.length >= 2) return;
                          final next = [..._flippedCardKeys, card.key];
                          setState(() => _flippedCardKeys = next);
                          if (card.side == 'DE') {
                            context
                                .read<DeutschMateAppState>()
                                .audioService
                                .speakGerman(card.label,
                                    utteranceId: 'mem_${card.key}');
                          }
                          if (next.length == 2) {
                            setState(() => _memoryMoves += 1);
                            final first = _memoryDeck
                                .firstWhere((c) => c.key == next[0]);
                            final second = _memoryDeck
                                .firstWhere((c) => c.key == next[1]);
                            if (first.pairId == second.pairId) {
                              final pair = _memoryPairs
                                  .firstWhere((p) => p.id == first.pairId);
                              setState(() {
                                _matchedMemoryIds.add(first.pairId);
                                _correctCount += 1;
                                _flippedCardKeys = [];
                                _feedback = _InstantFeedback(
                                  isCorrect: true,
                                  correctAnswer:
                                      '${pair.german} = ${pair.english}',
                                  explanation: pair.note,
                                  audioText: pair.german,
                                );
                              });
                              if (_matchedMemoryIds.length >=
                                  _memoryPairs.length) {
                                _finalizeRound();
                              }
                            } else {
                              _flipResetTimer?.cancel();
                              _flipResetTimer = Timer(
                                const Duration(milliseconds: 700),
                                () {
                                  if (!mounted) return;
                                  setState(() => _flippedCardKeys = []);
                                },
                              );
                            }
                          }
                        },
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 180),
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: isMatched
                          ? DeutschMateColors.emerald.withValues(alpha: 0.16)
                          : (isFlipped
                              ? DeutschMateColors.royalBlue
                                  .withValues(alpha: 0.14)
                              : (isDark
                                  ? DeutschMateColors.darkNested
                                  : DeutschMateColors.lightSubtle)),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(
                        color: isMatched
                            ? DeutschMateColors.emerald
                            : (isFlipped
                                ? DeutschMateColors.royalBlue
                                : Colors.grey.withValues(alpha: 0.3)),
                      ),
                    ),
                    child: Center(
                      child: isFlipped
                          ? Column(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Text(
                                  card.side,
                                  style: TextStyle(
                                    fontSize: 9.5,
                                    fontWeight: FontWeight.w800,
                                    color: card.side == 'DE'
                                        ? DeutschMateColors.royalBlue
                                        : DeutschMateColors.amber,
                                  ),
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  card.label,
                                  textAlign: TextAlign.center,
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontSize: 12,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                              ],
                            )
                          : const Icon(
                              Icons.help_outline_rounded,
                              color: Colors.grey,
                              size: 22,
                            ),
                    ),
                  ),
                );
              }).toList(),
            ),
          ],
        ),
      ),
    );
  }
}

class _TimerPill extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color color;

  const _TimerPill({
    required this.icon,
    required this.label,
    required this.color,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.14),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 15, color: color),
          const SizedBox(width: 5),
          Text(
            label,
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w800,
              color: color,
              fontFeatures: const [FontFeature.tabularFigures()],
            ),
          ),
        ],
      ),
    );
  }
}

class _InstantFeedback {
  final bool isCorrect;
  final String correctAnswer;
  final String explanation;
  final String? audioText;

  const _InstantFeedback({
    required this.isCorrect,
    required this.correctAnswer,
    required this.explanation,
    this.audioText,
  });
}

class _RoundSummary {
  final int scorePct;
  final int correctCount;
  final int totalCount;
  final int elapsedSeconds;
  final int xpEarned;
  final bool timedOut;
  final List<FunZoneBadgeDef> newlyUnlockedBadges;

  const _RoundSummary({
    required this.scorePct,
    required this.correctCount,
    required this.totalCount,
    required this.elapsedSeconds,
    required this.xpEarned,
    required this.timedOut,
    required this.newlyUnlockedBadges,
  });
}

class _IndexedToken {
  final String token;
  final int origIdx;

  const _IndexedToken({required this.token, required this.origIdx});
}

class _MemoryDeckCard {
  final String key;
  final String pairId;
  final String label;
  final String side;
  final String note;

  const _MemoryDeckCard({
    required this.key,
    required this.pairId,
    required this.label,
    required this.side,
    required this.note,
  });
}
