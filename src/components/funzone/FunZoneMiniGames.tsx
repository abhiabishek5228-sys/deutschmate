import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Eye,
  Headphones,
  Image as ImageIcon,
  Layers,
  Puzzle,
  RotateCcw,
  Shuffle,
  Sparkles,
  Timer,
  Trophy,
  Volume2,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  ARTICLE_CHALLENGE_POOL,
  LISTENING_CHALLENGE_POOL,
  MEMORY_CARDS_POOL,
  PICTURE_QUIZ_POOL,
  SENTENCE_BUILDER_POOL,
  SPEED_CHALLENGE_POOL,
  WORD_MATCH_POOL,
  WORD_SCRAMBLE_POOL,
  selectForLevel,
} from '../../data/funZoneData';
import { playGermanSpeech, stopActiveSpeech } from '../../lib/audioRecorder';
import type { CourseLevelId } from '../../lib/courseUtils';
import {
  formatMmSs,
  type FunZoneBadgeDef,
  type FunZoneProgressState,
  type MiniGameId,
} from '../../lib/funZoneUtils';
import type { LanguageOption } from '../../lib/languages';
import { ListeningPictureHint } from '../ListeningPictureHint';

interface FunZoneMiniGamesProps {
  activeLevel: CourseLevelId;
  nativeLang: LanguageOption;
  speechRate: number;
  progress: FunZoneProgressState;
  onCompleteGame: (params: {
    gameId: MiniGameId;
    correctCount: number;
    totalCount: number;
    elapsedSeconds: number;
  }) => {
    scorePct: number;
    xpEarned: number;
    newlyUnlockedBadges: FunZoneBadgeDef[];
  };
}

interface GameMeta {
  id: MiniGameId;
  title: string;
  germanTag: string;
  description: string;
  countdownSeconds: number;
  icon: typeof Zap;
  accentClass: string;
}

const MINI_GAMES_META: GameMeta[] = [
  {
    id: 'word_match',
    title: 'Word Match',
    germanTag: 'Wortpaare finden',
    description: 'Pair German words with their English meanings against the clock.',
    countdownSeconds: 90,
    icon: Puzzle,
    accentClass: 'text-[#1D4ED8] dark:text-[#7DD3FC] bg-[#2563EB]/10 dark:bg-[#2563EB]/15',
  },
  {
    id: 'word_scramble',
    title: 'Word Scramble',
    germanTag: 'Buchstaben-Salat',
    description: 'Unscramble letter tiles to spell German nouns and words.',
    countdownSeconds: 105,
    icon: Shuffle,
    accentClass: 'text-[#B45309] dark:text-[#FCD34D] bg-[#F59E0B]/12 dark:bg-[#F59E0B]/15',
  },
  {
    id: 'article_challenge',
    title: 'Der / Die / Das Challenge',
    germanTag: 'Artikel-Trainer',
    description: 'Pick the exact German grammatical gender with plural & rule notes.',
    countdownSeconds: 75,
    icon: Layers,
    accentClass: 'text-[#1E8E3E] dark:text-[#6DD58C] bg-emerald-500/10 dark:bg-emerald-500/15',
  },
  {
    id: 'picture_quiz',
    title: 'Picture Quiz',
    germanTag: 'Bild-Quiz',
    description: 'Identify everyday German scenes from visual illustrations.',
    countdownSeconds: 90,
    icon: ImageIcon,
    accentClass: 'text-amber-600 dark:text-amber-300 bg-amber-500/10 dark:bg-amber-500/15',
  },
  {
    id: 'sentence_builder',
    title: 'Sentence Builder',
    germanTag: 'Satzbau-Profi',
    description: 'Arrange German word tiles in proper V2 and subordinate word order.',
    countdownSeconds: 120,
    icon: Sparkles,
    accentClass: 'text-[#6D28D9] dark:text-[#C4B5FD] bg-[#7C3AED]/10 dark:bg-[#7C3AED]/15',
  },
  {
    id: 'listening_challenge',
    title: 'Listening Challenge',
    germanTag: 'Hör-Sprint',
    description: 'Listen to spoken German phrases and answer comprehension questions.',
    countdownSeconds: 105,
    icon: Headphones,
    accentClass: 'text-[#B45309] dark:text-[#FCD34D] bg-[#F59E0B]/12 dark:bg-[#F59E0B]/15',
  },
  {
    id: 'speed_challenge',
    title: 'Speed Challenge',
    germanTag: 'Blitz-Runde',
    description: '45-second rapid-fire German vocabulary and grammar sprint.',
    countdownSeconds: 45,
    icon: Zap,
    accentClass: 'text-[#1D4ED8] dark:text-[#7DD3FC] bg-[#2563EB]/10 dark:bg-[#2563EB]/15',
  },
  {
    id: 'memory_cards',
    title: 'Memory Cards',
    germanTag: 'Gedächtnisspiel',
    description: 'Flip cards to match German vocabulary with English pairs.',
    countdownSeconds: 120,
    icon: Eye,
    accentClass: 'text-[#1E8E3E] dark:text-[#6DD58C] bg-emerald-500/10 dark:bg-emerald-500/15',
  },
];

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

interface InstantFeedback {
  isCorrect: boolean;
  correctAnswer: string;
  explanation: string;
  audioText?: string;
}

interface RoundSummary {
  scorePct: number;
  correctCount: number;
  totalCount: number;
  elapsedSeconds: number;
  xpEarned: number;
  timedOut: boolean;
  newlyUnlockedBadges: FunZoneBadgeDef[];
}

export function FunZoneMiniGames({
  activeLevel,
  nativeLang,
  speechRate,
  progress,
  onCompleteGame,
}: FunZoneMiniGamesProps) {
  const [activeGameId, setActiveGameId] = useState<MiniGameId | null>(null);
  const [sessionSeed, setSessionSeed] = useState(1);

  const [countdownSec, setCountdownSec] = useState(60);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [questionIdx, setQuestionIdx] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [feedback, setFeedback] = useState<InstantFeedback | null>(null);
  const [summary, setSummary] = useState<RoundSummary | null>(null);

  // Word Match state
  const [selectedGermanId, setSelectedGermanId] = useState<string | null>(null);
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([]);
  const [matchAttempts, setMatchAttempts] = useState(0);

  // Word Scramble state
  const [scrambleSlots, setScrambleSlots] = useState<Array<{ tileIdx: number; char: string }>>([]);

  // Sentence Builder state
  const [sentenceChosenIdxs, setSentenceChosenIdxs] = useState<number[]>([]);

  // Memory Cards state
  const [flippedCardKeys, setFlippedCardKeys] = useState<string[]>([]);
  const [matchedMemoryIds, setMatchedMemoryIds] = useState<string[]>([]);
  const [memoryMoves, setMemoryMoves] = useState(0);

  const elapsedRef = useRef(0);
  elapsedRef.current = elapsedSec;
  const correctRef = useRef(0);
  correctRef.current = correctCount;
  const flipResetTimerRef = useRef<number | null>(null);

  const clearFlipResetTimer = () => {
    if (flipResetTimerRef.current !== null) {
      window.clearTimeout(flipResetTimerRef.current);
      flipResetTimerRef.current = null;
    }
  };

  const activeMeta = MINI_GAMES_META.find((g) => g.id === activeGameId) ?? null;

  const articleItems = useMemo(
    () => shuffleArray(selectForLevel(ARTICLE_CHALLENGE_POOL, activeLevel, 5)).slice(0, 5),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeLevel, sessionSeed],
  );
  const wordMatchItems = useMemo(
    () => selectForLevel(WORD_MATCH_POOL, activeLevel, 5).slice(0, 5),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeLevel, sessionSeed],
  );
  const shuffledWordMatchEnglish = useMemo(
    () => shuffleArray(wordMatchItems),
    [wordMatchItems],
  );
  const scrambleItems = useMemo(
    () => shuffleArray(selectForLevel(WORD_SCRAMBLE_POOL, activeLevel, 4)).slice(0, 4),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeLevel, sessionSeed],
  );
  const pictureItems = useMemo(
    () => shuffleArray(selectForLevel(PICTURE_QUIZ_POOL, activeLevel, 4)).slice(0, 4),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeLevel, sessionSeed],
  );
  const sentenceItems = useMemo(
    () => shuffleArray(selectForLevel(SENTENCE_BUILDER_POOL, activeLevel, 4)).slice(0, 4),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeLevel, sessionSeed],
  );
  const listeningItems = useMemo(
    () => shuffleArray(selectForLevel(LISTENING_CHALLENGE_POOL, activeLevel, 4)).slice(0, 4),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeLevel, sessionSeed],
  );
  const speedItems = useMemo(
    () => shuffleArray(selectForLevel(SPEED_CHALLENGE_POOL, activeLevel, 6)).slice(0, 6),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeLevel, sessionSeed],
  );
  const memoryPairs = useMemo(
    () => selectForLevel(MEMORY_CARDS_POOL, activeLevel, 6).slice(0, 6),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeLevel, sessionSeed],
  );
  const memoryDeck = useMemo(() => {
    const cards = memoryPairs.flatMap((pair) => [
      { key: `${pair.id}_de`, pairId: pair.id, label: pair.german, side: 'DE' as const, note: pair.note },
      { key: `${pair.id}_en`, pairId: pair.id, label: pair.english, side: 'EN' as const, note: pair.note },
    ]);
    return shuffleArray(cards);
  }, [memoryPairs]);

  const activeScrambleItem = scrambleItems[questionIdx];
  const scrambledLetters = useMemo(() => {
    if (!activeScrambleItem) return [];
    const chars = activeScrambleItem.word.split('');
    const shuffled = shuffleArray(chars);
    if (shuffled.join('') === activeScrambleItem.word && chars.length > 1) {
      [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
    }
    return shuffled;
  }, [activeScrambleItem]);

  const activeSentenceItem = sentenceItems[questionIdx];
  const shuffledSentenceTokens = useMemo(() => {
    if (!activeSentenceItem) return [];
    const indexed = activeSentenceItem.tokens.map((token, idx) => ({ token, origIdx: idx }));
    const shuffled = shuffleArray(indexed);
    if (
      shuffled.map((x) => x.token).join(' ') === activeSentenceItem.tokens.join(' ') &&
      shuffled.length > 1
    ) {
      [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
    }
    return shuffled;
  }, [activeSentenceItem]);

  const getRoundTotalCount = (gameId: MiniGameId): number => {
    switch (gameId) {
      case 'word_match':
        return wordMatchItems.length;
      case 'word_scramble':
        return scrambleItems.length;
      case 'article_challenge':
        return articleItems.length;
      case 'picture_quiz':
        return pictureItems.length;
      case 'sentence_builder':
        return sentenceItems.length;
      case 'listening_challenge':
        return listeningItems.length;
      case 'speed_challenge':
        return speedItems.length;
      case 'memory_cards':
        return memoryPairs.length;
    }
  };

  const finalizeRound = (
    gameId: MiniGameId,
    finalCorrect: number,
    totalCount: number,
    timedOut: boolean,
  ) => {
    clearFlipResetTimer();
    stopActiveSpeech();
    const elapsed = Math.max(1, elapsedRef.current);
    const result = onCompleteGame({
      gameId,
      correctCount: finalCorrect,
      totalCount,
      elapsedSeconds: elapsed,
    });
    setSummary({
      scorePct: result.scorePct,
      correctCount: finalCorrect,
      totalCount,
      elapsedSeconds: elapsed,
      xpEarned: result.xpEarned,
      timedOut,
      newlyUnlockedBadges: result.newlyUnlockedBadges,
    });
  };

  const startGame = (gameId: MiniGameId) => {
    clearFlipResetTimer();
    stopActiveSpeech();
    const meta = MINI_GAMES_META.find((g) => g.id === gameId);
    setSessionSeed((s) => s + 1);
    setActiveGameId(gameId);
    setCountdownSec(meta?.countdownSeconds ?? 60);
    setElapsedSec(0);
    setQuestionIdx(0);
    setCorrectCount(0);
    setFeedback(null);
    setSummary(null);
    setSelectedGermanId(null);
    setMatchedPairIds([]);
    setMatchAttempts(0);
    setScrambleSlots([]);
    setSentenceChosenIdxs([]);
    setFlippedCardKeys([]);
    setMatchedMemoryIds([]);
    setMemoryMoves(0);
  };

  // Countdown + Elapsed timer loop
  useEffect(() => {
    if (!activeGameId || summary) return;
    const id = window.setInterval(() => {
      setElapsedSec((e) => e + 1);
      setCountdownSec((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeGameId, summary]);

  useEffect(() => {
    if (!activeGameId || summary || countdownSec > 0) return;
    const total = getRoundTotalCount(activeGameId);
    finalizeRound(activeGameId, correctRef.current, total, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countdownSec, activeGameId, summary]);

  useEffect(() => {
    return () => {
      clearFlipResetTimer();
      stopActiveSpeech();
    };
  }, []);

  if (!activeGameId || !activeMeta) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[#1F1F1F] dark:text-white">
              8 Interactive Mini Games ({activeLevel})
            </h2>
            <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
              Every game includes a live countdown timer, elapsed time tracking, instant feedback, and German/English explanations.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6] tabular-nums">
            Played: {progress.playedGameIds.length}/8 games
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {MINI_GAMES_META.map((game) => {
            const Icon = game.icon;
            const bestPct = progress.bestScorePctByGame[game.id];
            return (
              <button
                key={game.id}
                type="button"
                onClick={() => startGame(game.id)}
                className="text-left bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] hover:border-[#2563EB]/60 rounded-3xl p-5 shadow-xs flex flex-col justify-between space-y-4 transition-all group"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${game.accentClass}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] text-[#5F6368] dark:text-[#E3E3E3] tabular-nums">
                      {formatMmSs(game.countdownSeconds)}
                    </span>
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-[#7DD3FC]">
                      {game.germanTag}
                    </div>
                    <div className="text-base font-bold text-[#1F1F1F] dark:text-white mt-0.5">
                      {game.title}
                    </div>
                    <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] mt-1 leading-relaxed">
                      {game.description}
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-[#39393A] flex items-center justify-between text-xs font-semibold">
                  <span className="text-[#5F6368] dark:text-[#9AA0A6] tabular-nums">
                    {bestPct !== undefined ? `Best: ${bestPct}%` : 'Not attempted (0%)'}
                  </span>
                  <span className="text-[#2563EB] dark:text-[#7DD3FC] group-hover:underline">Play →</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const totalQuestions = getRoundTotalCount(activeGameId);

  const handleAdvanceStep = (nextCorrectTotal: number) => {
    setFeedback(null);
    setScrambleSlots([]);
    setSentenceChosenIdxs([]);
    if (questionIdx + 1 >= totalQuestions) {
      finalizeRound(activeGameId, nextCorrectTotal, totalQuestions, false);
    } else {
      setQuestionIdx((i) => i + 1);
    }
  };

  const handleSelectWordMatchEnglish = (engItemId: string) => {
    if (!selectedGermanId || matchedPairIds.includes(engItemId)) return;
    const germanItem = wordMatchItems.find((w) => w.id === selectedGermanId);
    const chosenEngItem = wordMatchItems.find((w) => w.id === engItemId);
    if (!germanItem || !chosenEngItem) return;

    const nextAttempts = matchAttempts + 1;
    setMatchAttempts(nextAttempts);

    if (germanItem.id === chosenEngItem.id) {
      const nextMatched = [...matchedPairIds, germanItem.id];
      const nextCorrect = correctCount + 1;
      setMatchedPairIds(nextMatched);
      setCorrectCount(nextCorrect);
      setSelectedGermanId(null);
      setFeedback({
        isCorrect: true,
        correctAnswer: `${germanItem.german} = ${germanItem.english}`,
        explanation: germanItem.explanation,
        audioText: germanItem.german,
      });
      if (nextMatched.length >= wordMatchItems.length) {
        finalizeRound('word_match', nextCorrect, wordMatchItems.length, false);
      }
    } else {
      setSelectedGermanId(null);
      setFeedback({
        isCorrect: false,
        correctAnswer: `${germanItem.german} = ${germanItem.english}`,
        explanation: `You paired "${germanItem.german}" with "${chosenEngItem.english}". ${germanItem.explanation}`,
        audioText: germanItem.german,
      });
    }
  };

  const handleMemoryCardFlip = (card: (typeof memoryDeck)[number]) => {
    if (matchedMemoryIds.includes(card.pairId)) return;
    if (flippedCardKeys.includes(card.key)) return;
    if (flippedCardKeys.length >= 2) return;

    const nextFlipped = [...flippedCardKeys, card.key];
    setFlippedCardKeys(nextFlipped);

    if (nextFlipped.length === 2) {
      setMemoryMoves((m) => m + 1);
      const first = memoryDeck.find((c) => c.key === nextFlipped[0]);
      const second = memoryDeck.find((c) => c.key === nextFlipped[1]);
      if (first && second && first.pairId === second.pairId) {
        const pair = memoryPairs.find((p) => p.id === first.pairId);
        const nextMatched = [...matchedMemoryIds, first.pairId];
        const nextCorrect = correctCount + 1;
        setMatchedMemoryIds(nextMatched);
        setCorrectCount(nextCorrect);
        setFlippedCardKeys([]);
        if (pair) {
          setFeedback({
            isCorrect: true,
            correctAnswer: `${pair.german} = ${pair.english}`,
            explanation: `Note: ${pair.note}`,
            audioText: pair.german,
          });
        }
        if (nextMatched.length >= memoryPairs.length) {
          finalizeRound('memory_cards', nextCorrect, memoryPairs.length, false);
        }
      } else {
        setFeedback({
          isCorrect: false,
          correctAnswer: 'Not a matching pair — look closely and flip again!',
          explanation: `${first?.label ?? ''} and ${second?.label ?? ''} belong to different words.`,
        });
        clearFlipResetTimer();
        flipResetTimerRef.current = window.setTimeout(() => {
          flipResetTimerRef.current = null;
          setFlippedCardKeys([]);
        }, 700);
      }
    }
  };

  return (
    <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-5 sm:p-6 shadow-xs space-y-5">
      {/* Top Game HUD Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-[#39393A]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              clearFlipResetTimer();
              stopActiveSpeech();
              setActiveGameId(null);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3] hover:bg-slate-200 dark:hover:bg-[#39393A]"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#7DD3FC]" />
            All Games
          </button>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-[#7DD3FC]">
              {activeMeta.germanTag} · {activeLevel}
            </div>
            <h2 className="text-base font-bold text-[#1F1F1F] dark:text-white">
              {activeMeta.title}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] text-xs font-mono font-bold tabular-nums text-[#1F1F1F] dark:text-white">
            <Trophy className="w-3.5 h-3.5 text-amber-500" />
            Score: {correctCount}/{totalQuestions}
          </div>
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] text-xs font-mono font-bold tabular-nums text-[#5F6368] dark:text-[#E3E3E3]">
            <Timer className="w-3.5 h-3.5 text-[#1E8E3E] dark:text-[#6DD58C]" />
            Elapsed: {formatMmSs(elapsedSec)}
          </div>
          <div
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-mono font-bold tabular-nums ${
              countdownSec <= 10
                ? 'bg-red-100 dark:bg-red-950/60 border border-red-500 text-red-700 dark:text-red-300 animate-pulse'
                : 'bg-[#F1F3F4] dark:bg-[#282A2C] text-[#1F1F1F] dark:text-white'
            }`}
          >
            <Clock
              className={`w-3.5 h-3.5 ${
                countdownSec <= 10 ? 'text-red-600 dark:text-red-400' : 'text-[#F59E0B]'
              }`}
            />
            Left: {formatMmSs(countdownSec)}
          </div>
        </div>
      </div>

      {summary ? (
        <div className="py-4 space-y-5">
          <div className="p-6 rounded-3xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] text-center space-y-3">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl brand-gradient text-white mx-auto shadow-xs">
              <Trophy className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-[#1F1F1F] dark:text-white">
              {summary.timedOut ? 'Time Up · Runde beendet!' : 'Round Complete · Gut gemacht!'}
            </h3>
            <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
              {activeMeta.title} ({activeLevel}) finished in {formatMmSs(summary.elapsedSeconds)}.
            </p>
            <div className="grid grid-cols-3 gap-3 max-w-md mx-auto pt-2">
              <div className="p-3 rounded-2xl bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A]">
                <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">Score</div>
                <div className="text-lg font-bold tabular-nums text-[#1F1F1F] dark:text-white">
                  {summary.correctCount}/{summary.totalCount} ({summary.scorePct}%)
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A]">
                <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">Time Played</div>
                <div className="text-lg font-bold tabular-nums text-[#1F1F1F] dark:text-white">
                  {formatMmSs(summary.elapsedSeconds)}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A]">
                <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">XP Earned</div>
                <div className="text-lg font-bold tabular-nums brand-gradient-text">
                  +{summary.xpEarned} XP
                </div>
              </div>
            </div>

            {summary.newlyUnlockedBadges.length > 0 && (
              <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-[#6DD58C] max-w-md mx-auto">
                Badge Unlocked: {summary.newlyUnlockedBadges.map((b) => `${b.title} (${b.germanTitle})`).join(', ')}!
              </div>
            )}

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => startGame(activeGameId)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full brand-gradient text-white text-xs font-semibold shadow-xs hover:opacity-95"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Play Again
              </button>
              <button
                type="button"
                onClick={() => setActiveGameId(null)}
                className="px-5 py-2.5 rounded-full bg-white dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]"
              >
                Choose Another Game
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* 1. WORD MATCH */}
          {activeGameId === 'word_match' && (
            <div className="space-y-4">
              <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                Tap a German word on the left, then tap its matching English meaning on the right. Matched: {matchedPairIds.length}/{wordMatchItems.length} (Attempts: {matchAttempts})
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#5F6368] dark:text-[#9AA0A6]">
                    German Words
                  </div>
                  {wordMatchItems.map((item) => {
                    const matched = matchedPairIds.includes(item.id);
                    const selected = selectedGermanId === item.id;
                    return (
                      <div key={item.id} className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={matched}
                          onClick={() => setSelectedGermanId(item.id)}
                          className={`flex-1 text-left px-4 py-3 rounded-2xl border text-sm font-bold transition-colors ${
                            matched
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 text-emerald-700 dark:text-[#6DD58C] opacity-75'
                              : selected
                                ? 'bg-[#2563EB] border-[#2563EB] text-white'
                                : 'bg-[#F1F3F4] dark:bg-[#131314] border-slate-200 dark:border-[#39393A] text-[#1F1F1F] dark:text-white hover:border-[#2563EB]/60'
                          }`}
                        >
                          {item.german}{' '}
                          <span className={`text-[11px] font-mono ${selected ? 'text-white/80' : 'text-[#5F6368] dark:text-[#9AA0A6]'}`}>
                            {item.ipa}
                          </span>
                        </button>
                        <button
                          type="button"
                          aria-label={`Listen to ${item.german}`}
                          onClick={() => void playGermanSpeech(item.german, speechRate)}
                          className="p-3 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-[#1D4ED8] dark:text-[#7DD3FC] hover:bg-slate-200 dark:hover:bg-[#39393A]"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#5F6368] dark:text-[#9AA0A6]">
                    English Meanings
                  </div>
                  {shuffledWordMatchEnglish.map((item) => {
                    const matched = matchedPairIds.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={matched || !selectedGermanId}
                        onClick={() => handleSelectWordMatchEnglish(item.id)}
                        className={`w-full text-left px-4 py-3 rounded-2xl border text-sm font-semibold transition-colors ${
                          matched
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 text-emerald-700 dark:text-[#6DD58C] opacity-75'
                            : selectedGermanId
                              ? 'bg-white dark:bg-[#282A2C] border-slate-300 dark:border-[#39393A] text-[#1F1F1F] dark:text-white hover:border-[#2563EB]'
                              : 'bg-[#F1F3F4] dark:bg-[#131314] border-slate-200 dark:border-[#39393A] text-[#5F6368] dark:text-[#9AA0A6]'
                        }`}
                      >
                        {item.english}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 2. WORD SCRAMBLE */}
          {activeGameId === 'word_scramble' && activeScrambleItem && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6]">
                <span>Word {questionIdx + 1} of {scrambleItems.length}</span>
                <span>English: &ldquo;{activeScrambleItem.english}&rdquo;</span>
              </div>
              <div className="p-4 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] space-y-1">
                <div className="text-xs font-bold text-[#1D4ED8] dark:text-[#7DD3FC]">Clue</div>
                <p className="text-sm font-semibold text-[#1F1F1F] dark:text-white">
                  {activeScrambleItem.hint} ({activeScrambleItem.word.length} letters)
                </p>
              </div>

              <div className="min-h-14 p-3 rounded-2xl border-2 border-dashed border-slate-300 dark:border-[#39393A] flex flex-wrap items-center gap-2">
                {scrambleSlots.length === 0 ? (
                  <span className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">Tap scrambled letters below in order...</span>
                ) : (
                  scrambleSlots.map((slot, sIdx) => (
                    <button
                      key={`${slot.tileIdx}_${sIdx}`}
                      type="button"
                      disabled={Boolean(feedback)}
                      onClick={() =>
                        setScrambleSlots((prev) => prev.filter((_, idx) => idx !== sIdx))
                      }
                      className="w-10 h-10 rounded-full bg-[#2563EB] text-white font-bold text-sm"
                    >
                      {slot.char}
                    </button>
                  ))
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {scrambledLetters.map((char, idx) => {
                  const used = scrambleSlots.some((s) => s.tileIdx === idx);
                  return (
                    <button
                      key={`${char}_${idx}`}
                      type="button"
                      disabled={used || Boolean(feedback)}
                      onClick={() => setScrambleSlots((prev) => [...prev, { tileIdx: idx, char }])}
                      className={`w-11 h-11 rounded-full border text-sm font-bold transition-colors ${
                        used
                          ? 'bg-[#F1F3F4] dark:bg-[#282A2C] border-slate-200 dark:border-[#39393A] text-slate-400 opacity-40'
                          : 'bg-white dark:bg-[#131314] border-slate-300 dark:border-[#39393A] text-[#1F1F1F] dark:text-white hover:border-[#2563EB]'
                      }`}
                    >
                      {char}
                    </button>
                  );
                })}
              </div>

              {!feedback && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={scrambleSlots.length !== activeScrambleItem.word.length}
                    onClick={() => {
                      const built = scrambleSlots.map((s) => s.char).join('');
                      const isOk = built.toUpperCase() === activeScrambleItem.word.toUpperCase();
                      if (isOk) setCorrectCount((c) => c + 1);
                      setFeedback({
                        isCorrect: isOk,
                        correctAnswer: `${activeScrambleItem.displayWithArticle} (${activeScrambleItem.english})`,
                        explanation: activeScrambleItem.explanation,
                        audioText: activeScrambleItem.displayWithArticle,
                      });
                    }}
                    className="px-5 py-2.5 rounded-full brand-gradient disabled:opacity-40 text-white text-xs font-semibold"
                  >
                    Check Spelling
                  </button>
                  <button
                    type="button"
                    onClick={() => setScrambleSlots([])}
                    className="px-4 py-2.5 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-xs font-semibold text-[#5F6368] dark:text-[#E3E3E3]"
                  >
                    Clear
                  </button>
                </div>
              )}
            </div>
          )}

          {/* 3. DER / DIE / DAS CHALLENGE */}
          {activeGameId === 'article_challenge' && articleItems[questionIdx] && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6]">
                <span>Noun {questionIdx + 1} of {articleItems.length}</span>
                <span>Plural: {articleItems[questionIdx].plural}</span>
              </div>
              <div className="p-6 rounded-3xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] text-center space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#5F6368] dark:text-[#9AA0A6]">
                  Choose the exact German article
                </div>
                <div className="text-3xl font-bold text-[#1F1F1F] dark:text-white">
                  ___ {articleItems[questionIdx].noun}
                </div>
                <div className="text-sm text-[#5F6368] dark:text-[#9AA0A6]">
                  English: {articleItems[questionIdx].english}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {(['der', 'die', 'das'] as const).map((art) => (
                  <button
                    key={art}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => {
                      const item = articleItems[questionIdx];
                      const isOk = art === item.article;
                      if (isOk) setCorrectCount((c) => c + 1);
                      setFeedback({
                        isCorrect: isOk,
                        correctAnswer: `${item.article} ${item.noun} (${item.plural})`,
                        explanation: item.explanation,
                        audioText: `${item.article} ${item.noun}`,
                      });
                    }}
                    className={`py-4 rounded-full border-2 bg-white dark:bg-[#131314] text-base font-bold disabled:opacity-60 transition-colors ${
                      art === 'der'
                        ? 'border-slate-200 dark:border-[#39393A] hover:border-[#4285F4] text-[#1A73E8] dark:text-[#A8C7FA]'
                        : art === 'die'
                          ? 'border-slate-200 dark:border-[#39393A] hover:border-[#9B72CB] text-[#7E57C2] dark:text-[#9B72CB]'
                          : 'border-slate-200 dark:border-[#39393A] hover:border-[#6DD58C] text-[#1E8E3E] dark:text-[#6DD58C]'
                    }`}
                  >
                    {art}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 4. PICTURE QUIZ */}
          {activeGameId === 'picture_quiz' && pictureItems[questionIdx] && (
            <div className="space-y-4">
              <div className="text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6]">
                Scene {questionIdx + 1} of {pictureItems.length}
              </div>
              <div className="max-w-sm mx-auto">
                <ListeningPictureHint scene={pictureItems[questionIdx].scene} />
              </div>
              <div className="space-y-1 text-center">
                <h3 className="text-base font-bold text-[#1F1F1F] dark:text-white">
                  {pictureItems[questionIdx].question}
                </h3>
                <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">{pictureItems[questionIdx].englishCue}</p>
              </div>
              <div className="space-y-2">
                {pictureItems[questionIdx].options.map((opt, idx) => (
                  <button
                    key={opt}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => {
                      const item = pictureItems[questionIdx];
                      const isOk = idx === item.correctIndex;
                      if (isOk) setCorrectCount((c) => c + 1);
                      setFeedback({
                        isCorrect: isOk,
                        correctAnswer: item.options[item.correctIndex],
                        explanation: item.explanation,
                        audioText: item.options[item.correctIndex],
                      });
                    }}
                    className="w-full text-left px-4 py-3 rounded-2xl border border-slate-200 dark:border-[#39393A] hover:border-[#2563EB] bg-[#F1F3F4] dark:bg-[#131314] text-sm font-semibold text-[#1F1F1F] dark:text-white disabled:opacity-60"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 5. SENTENCE BUILDER */}
          {activeGameId === 'sentence_builder' && activeSentenceItem && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6]">
                <span>Sentence {questionIdx + 1} of {sentenceItems.length}</span>
                <span className="text-[#B45309] dark:text-[#FCD34D]">{activeSentenceItem.grammarTag}</span>
              </div>
              <div className="p-4 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A]">
                <div className="text-[11px] font-bold uppercase text-[#5F6368] dark:text-[#9AA0A6]">Build this German sentence</div>
                <div className="text-sm font-bold text-[#1F1F1F] dark:text-white mt-0.5">
                  &ldquo;{activeSentenceItem.english}&rdquo;
                </div>
              </div>

              <div className="min-h-14 p-3 rounded-2xl border-2 border-dashed border-slate-300 dark:border-[#39393A] flex flex-wrap items-center gap-2">
                {sentenceChosenIdxs.length === 0 ? (
                  <span className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">Tap German word tiles in order...</span>
                ) : (
                  sentenceChosenIdxs.map((origIdx, pos) => {
                    const tok = shuffledSentenceTokens.find((t) => t.origIdx === origIdx)?.token ?? '';
                    return (
                      <button
                        key={`${origIdx}_${pos}`}
                        type="button"
                        disabled={Boolean(feedback)}
                        onClick={() =>
                          setSentenceChosenIdxs((prev) => prev.filter((_, p) => p !== pos))
                        }
                        className="px-3.5 py-1.5 rounded-full bg-[#2563EB] text-white text-xs font-bold"
                      >
                        {tok}
                      </button>
                    );
                  })
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {shuffledSentenceTokens.map(({ token, origIdx }) => {
                  const used = sentenceChosenIdxs.includes(origIdx);
                  return (
                    <button
                      key={origIdx}
                      type="button"
                      disabled={used || Boolean(feedback)}
                      onClick={() => setSentenceChosenIdxs((prev) => [...prev, origIdx])}
                      className={`px-3.5 py-2 rounded-full border text-xs font-bold ${
                        used
                          ? 'opacity-35 border-slate-200 dark:border-[#39393A]'
                          : 'bg-white dark:bg-[#131314] border-slate-300 dark:border-[#39393A] text-[#1F1F1F] dark:text-white hover:border-[#2563EB]'
                      }`}
                    >
                      {token}
                    </button>
                  );
                })}
              </div>

              {!feedback && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={sentenceChosenIdxs.length !== activeSentenceItem.tokens.length}
                    onClick={() => {
                      const built = sentenceChosenIdxs
                        .map((oid) => shuffledSentenceTokens.find((t) => t.origIdx === oid)?.token ?? '')
                        .join(' ');
                      const target = activeSentenceItem.tokens.join(' ');
                      const isOk = built === target;
                      if (isOk) setCorrectCount((c) => c + 1);
                      setFeedback({
                        isCorrect: isOk,
                        correctAnswer: target,
                        explanation: activeSentenceItem.explanation,
                        audioText: target,
                      });
                    }}
                    className="px-5 py-2.5 rounded-full brand-gradient disabled:opacity-40 text-white text-xs font-semibold"
                  >
                    Check Sentence
                  </button>
                  <button
                    type="button"
                    onClick={() => setSentenceChosenIdxs([])}
                    className="px-4 py-2.5 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-xs font-semibold text-[#5F6368] dark:text-[#E3E3E3]"
                  >
                    Reset
                  </button>
                </div>
              )}
            </div>
          )}

          {/* 6. LISTENING CHALLENGE */}
          {activeGameId === 'listening_challenge' && listeningItems[questionIdx] && (
            <div className="space-y-4">
              <div className="text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6]">
                Track {questionIdx + 1} of {listeningItems.length}
              </div>
              <div className="p-5 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold uppercase text-[#1D4ED8] dark:text-[#7DD3FC]">German Audio Prompt</div>
                  <p className="text-sm font-bold text-[#1F1F1F] dark:text-white mt-1">
                    {listeningItems[questionIdx].question}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void playGermanSpeech(listeningItems[questionIdx].audioGerman, speechRate)
                  }
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full brand-gradient text-white text-xs font-semibold shrink-0"
                >
                  <Volume2 className="w-4 h-4" />
                  Play German Audio
                </button>
              </div>
              <div className="space-y-2">
                {listeningItems[questionIdx].options.map((opt, idx) => (
                  <button
                    key={opt}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => {
                      const item = listeningItems[questionIdx];
                      const isOk = idx === item.correctIndex;
                      if (isOk) setCorrectCount((c) => c + 1);
                      setFeedback({
                        isCorrect: isOk,
                        correctAnswer: `${item.options[item.correctIndex]} — Transcript: "${item.audioGerman}"`,
                        explanation: `${item.explanation} (EN: ${item.englishMeaning})`,
                        audioText: item.audioGerman,
                      });
                    }}
                    className="w-full text-left px-4 py-3 rounded-2xl border border-slate-200 dark:border-[#39393A] hover:border-[#2563EB] bg-white dark:bg-[#131314] text-sm font-semibold text-[#1F1F1F] dark:text-white disabled:opacity-60"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 7. SPEED CHALLENGE */}
          {activeGameId === 'speed_challenge' && speedItems[questionIdx] && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6]">
                <span>Blitz Question {questionIdx + 1} of {speedItems.length}</span>
                <span className="text-[#B45309] dark:text-[#FCD34D]">Fast Answer Bonus!</span>
              </div>
              <div className="p-5 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A]">
                <h3 className="text-base font-bold text-[#1F1F1F] dark:text-white">
                  {speedItems[questionIdx].prompt}
                </h3>
              </div>
              <div className="space-y-2">
                {speedItems[questionIdx].options.map((opt, idx) => (
                  <button
                    key={opt}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => {
                      const item = speedItems[questionIdx];
                      const isOk = idx === item.correctIndex;
                      if (isOk) setCorrectCount((c) => c + 1);
                      setFeedback({
                        isCorrect: isOk,
                        correctAnswer: item.options[item.correctIndex],
                        explanation: item.explanation,
                        audioText: item.options[item.correctIndex],
                      });
                    }}
                    className="w-full text-left px-4 py-3 rounded-2xl border border-slate-200 dark:border-[#39393A] hover:border-[#2563EB] bg-white dark:bg-[#131314] text-sm font-semibold text-[#1F1F1F] dark:text-white disabled:opacity-60"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 8. MEMORY CARDS */}
          {activeGameId === 'memory_cards' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                <span>Flip two cards to match each German word with its English meaning.</span>
                <span className="font-mono font-bold tabular-nums text-[#1F1F1F] dark:text-white">
                  Pairs: {matchedMemoryIds.length}/{memoryPairs.length} · Moves: {memoryMoves}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {memoryDeck.map((card) => {
                  const isMatched = matchedMemoryIds.includes(card.pairId);
                  const isFlipped = flippedCardKeys.includes(card.key) || isMatched;
                  return (
                    <button
                      key={card.key}
                      type="button"
                      disabled={isMatched || isFlipped}
                      onClick={() => handleMemoryCardFlip(card)}
                      className={`h-24 rounded-2xl border p-3 flex flex-col items-center justify-center text-center transition-all ${
                        isMatched
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 text-emerald-700 dark:text-[#6DD58C]'
                          : isFlipped
                            ? 'bg-white dark:bg-[#131314] border-[#2563EB] text-[#1F1F1F] dark:text-white'
                            : 'bg-[#F1F3F4] dark:bg-[#282A2C] border-slate-300 dark:border-[#39393A] text-[#5F6368] dark:text-[#E3E3E3] hover:border-[#2563EB]'
                      }`}
                    >
                      {isFlipped ? (
                        <>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-[#7DD3FC]">
                            {card.side}
                          </span>
                          <span className="text-sm font-bold mt-0.5">{card.label}</span>
                        </>
                      ) : (
                        <span className="text-xs font-bold tracking-wider uppercase text-[#5F6368] dark:text-[#9AA0A6]">
                          DeutschMate
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* INSTANT FEEDBACK & EXPLANATION BANNER */}
          {feedback && (
            <div
              className={`p-4 rounded-2xl border space-y-2 ${
                feedback.isCorrect
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800'
                  : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  {feedback.isCorrect ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-[#6DD58C] shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-1">
                    <div className="text-sm font-bold text-[#1F1F1F] dark:text-white">
                      {feedback.isCorrect ? 'Richtig! Correct' : 'Nicht ganz — Correct Answer:'}{' '}
                      <span className="font-semibold">{feedback.correctAnswer}</span>
                    </div>
                    <p className="text-xs text-[#5F6368] dark:text-[#E3E3E3]">
                      {feedback.explanation}
                    </p>
                    {nativeLang.code !== 'en' && (
                      <p className="text-[11px] font-medium text-[#B45309] dark:text-[#FCD34D]">
                        {nativeLang.flag} {nativeLang.name} session active — listen to German pronunciation alongside English cue.
                      </p>
                    )}
                  </div>
                </div>

                {feedback.audioText && (
                  <button
                    type="button"
                    onClick={() => void playGermanSpeech(feedback.audioText!, speechRate)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-xs font-semibold text-[#1D4ED8] dark:text-[#7DD3FC] shrink-0"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Hear
                  </button>
                )}
              </div>

              {activeGameId !== 'word_match' && activeGameId !== 'memory_cards' && (
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => handleAdvanceStep(correctCount)}
                    className="px-5 py-2 rounded-full bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1D4ED8]"
                  >
                    {questionIdx + 1 >= totalQuestions ? 'Finish Round' : 'Next →'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
