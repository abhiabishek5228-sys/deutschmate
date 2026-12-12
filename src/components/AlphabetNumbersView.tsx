import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Hash,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import {
  GERMAN_ALPHABET,
  GERMAN_NUMBERS_DAY_ONE,
  GERMAN_SOUND_CLUSTERS,
  GERMAN_TENS_AND_ORDINALS,
} from '../data/courseCurriculum';
import {
  playAlphabetSequence,
  playGermanSpeech,
  prefetchGermanSpeech,
  stopActiveSpeech,
} from '../lib/audioRecorder';
import { AudioSpeedControl, SpeechStatusBanner } from './AudioSpeedControl';

interface AlphabetNumbersViewProps {
  speechRate: number;
  onChangeSpeechRate: (rate: number) => void;
  defaultSubTab?: 'alphabet' | 'numbers';
  onStartDayOne?: () => void;
}

type AlphabetFilter = 'all' | 'base26' | 'special4' | 'clusters';

export function AlphabetNumbersView({
  speechRate,
  onChangeSpeechRate,
  defaultSubTab = 'alphabet',
  onStartDayOne,
}: AlphabetNumbersViewProps) {
  const [subTab, setSubTab] = useState<'alphabet' | 'numbers'>(defaultSubTab);
  const [alphaFilter, setAlphaFilter] = useState<AlphabetFilter>('all');
  const [activeAudioKey, setActiveAudioKey] = useState<string | null>(null);
  const [quizActive, setQuizActive] = useState(false);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizSelected, setQuizSelected] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);

  useEffect(() => {
    setSubTab(defaultSubTab);
  }, [defaultSubTab]);

  useEffect(() => {
    return () => {
      stopActiveSpeech();
    };
  }, []);

  useEffect(() => {
    if (subTab === 'alphabet') {
      void prefetchGermanSpeech(
        ['A. Der Apfel.', 'Ä. Die Bäckerei.', 'Ö. Schön.', 'Ü. Das Frühstück.', 'Eszett. Die Straße.'],
        speechRate,
      );
    } else {
      void prefetchGermanSpeech(['Null.', 'Eins.', 'Zwölf.', 'Sechzehn.', 'Zwanzig.'], speechRate);
    }
  }, [subTab, speechRate]);

  const filteredAlphabet = useMemo(() => {
    if (alphaFilter === 'base26') return GERMAN_ALPHABET.filter((l) => !l.isSpecial);
    if (alphaFilter === 'special4') return GERMAN_ALPHABET.filter((l) => Boolean(l.isSpecial));
    return GERMAN_ALPHABET;
  }, [alphaFilter]);

  const handlePlayLetter = async (idx: number, letterDisplay: string, sampleWord: string) => {
    const key = `alpha-${letterDisplay}-${idx}`;
    if (activeAudioKey === key) {
      stopActiveSpeech();
      setActiveAudioKey(null);
      return;
    }
    const cleanLetter = letterDisplay.split(/\s+/)[0] === 'ß' ? 'Eszett' : letterDisplay.split(/\s+/)[0];
    setActiveAudioKey(key);
    try {
      await playAlphabetSequence(cleanLetter, sampleWord, speechRate, () => {
        setActiveAudioKey((prev) => (prev === key ? null : prev));
      });
    } catch {
      setActiveAudioKey((prev) => (prev === key ? null : prev));
    }
  };

  const handlePlaySimple = async (key: string, text: string) => {
    if (activeAudioKey === key) {
      stopActiveSpeech();
      setActiveAudioKey(null);
      return;
    }
    setActiveAudioKey(key);
    try {
      await playGermanSpeech(text, speechRate, () => {
        setActiveAudioKey((prev) => (prev === key ? null : prev));
      });
    } catch {
      setActiveAudioKey((prev) => (prev === key ? null : prev));
    }
  };

  const drillQuestions = useMemo(() => {
    return [
      {
        prompt: 'Listen & spot the special character for "street" (die Straße):',
        audioText: 'Eszett. Die Straße.',
        options: ['ß (Eszett)', 'Ö (Umlaut)', 'Y (Ypsilon)', 'Z (Tset)'],
        correctIndex: 0,
      },
      {
        prompt: 'Which Umlaut word means "breakfast"?',
        audioText: 'Ü. Das Frühstück.',
        options: ['das Frühstück (Ü)', 'die Bäckerei (Ä)', 'schön (Ö)', 'der Apfel (A)'],
        correctIndex: 0,
      },
      {
        prompt: 'Listen & match the German number 16 (watch the dropped -s):',
        audioText: 'Sechzehn.',
        options: ['sechzehn', 'sechszehn', 'siebzehn', 'zwanzig'],
        correctIndex: 0,
      },
      {
        prompt: 'Listen & pick how German says 21 ("one-and-twenty"):',
        audioText: 'Einundzwanzig.',
        options: ['einundzwanzig', 'zwanzigeins', 'einsundzwanzig', 'zwölf'],
        correctIndex: 0,
      },
      {
        prompt: 'Which letter sounds like English "yot" in German?',
        audioText: 'J. Ja.',
        options: ['J j (yot)', 'V v (fow)', 'W w (veh)', 'Y y (üpsilon)'],
        correctIndex: 0,
      },
    ];
  }, []);

  const currentDrill = drillQuestions[quizIndex];

  return (
    <div className="space-y-5">
      {/* Studio Header Card */}
      <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-[#7DD3FC]">
              <Sparkles className="w-3.5 h-3.5" />
              Complete Sound &amp; Number Mastery
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#1F1F1F] dark:text-white">
              German Alphabet (30 Letters) &amp; Numbers
            </h2>
            <p className="text-xs sm:text-sm text-[#5F6368] dark:text-[#C4C7C5]">
              Tap any letter card to hear the letter pronounced <strong className="text-[#1F1F1F] dark:text-white">twice slowly</strong> followed by its German sample word.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <AudioSpeedControl rate={speechRate} onChangeRate={onChangeSpeechRate} />
            {onStartDayOne && (
              <button
                type="button"
                onClick={onStartDayOne}
                className="px-3.5 py-2 rounded-full border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#282A2C] hover:border-[#2563EB] text-xs font-semibold text-[#1F1F1F] dark:text-white"
              >
                Open A1 Day 1 Lesson
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="inline-flex items-center gap-1.5 bg-[#F1F3F4] dark:bg-[#131314] p-1 rounded-full border border-slate-200 dark:border-[#39393A]">
            <button
              type="button"
              onClick={() => {
                stopActiveSpeech();
                setActiveAudioKey(null);
                setSubTab('alphabet');
              }}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                subTab === 'alphabet'
                  ? 'brand-gradient text-white shadow-xs'
                  : 'text-[#5F6368] dark:text-[#C4C7C5] hover:text-[#1F1F1F] dark:hover:text-white'
              }`}
            >
              Alphabet A–Z + Ä Ö Ü ß (30)
            </button>
            <button
              type="button"
              onClick={() => {
                stopActiveSpeech();
                setActiveAudioKey(null);
                setSubTab('numbers');
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                subTab === 'numbers'
                  ? 'brand-gradient text-white shadow-xs'
                  : 'text-[#5F6368] dark:text-[#C4C7C5] hover:text-[#1F1F1F] dark:hover:text-white'
              }`}
            >
              <Hash className="w-3.5 h-3.5" />
              Numbers 0–100 &amp; Ordinals
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              stopActiveSpeech();
              setQuizActive((prev) => !prev);
              setQuizIndex(0);
              setQuizSelected(null);
              setQuizScore(0);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#7C3AED]/12 dark:bg-[#8B5CF6]/20 border border-[#7C3AED]/40 text-xs font-semibold text-[#6D28D9] dark:text-[#C4B5FD] hover:bg-[#7C3AED]/20"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            {quizActive ? 'Hide Quick Sound Check' : 'Quick Sound & Number Check'}
          </button>
        </div>

        <SpeechStatusBanner />
      </div>

      {/* Quick Sound & Number Drill */}
      {quizActive && currentDrill && (
        <div className="bg-white dark:bg-[#1E1F20] border border-[#7C3AED]/40 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#6D28D9] dark:text-[#C4B5FD]">
                Sound &amp; Number Check · Question {quizIndex + 1} of {drillQuestions.length}
              </span>
              <h3 className="text-base font-bold text-[#1F1F1F] dark:text-white mt-0.5">
                {currentDrill.prompt}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handlePlaySimple('drill-audio', currentDrill.audioText)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full brand-gradient text-white text-xs font-semibold"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Play Prompt
              </button>
              <span className="text-xs font-bold text-[#5F6368] dark:text-[#9AA0A6] tabular-nums">
                Score {quizScore}/{drillQuestions.length}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {currentDrill.options.map((opt, idx) => {
              const answered = quizSelected !== null;
              const isSelected = quizSelected === idx;
              const isCorrect = idx === currentDrill.correctIndex;
              let cls =
                'bg-[#F1F3F4] dark:bg-[#131314] border-slate-200 dark:border-[#39393A] hover:border-[#2563EB] text-[#1F1F1F] dark:text-white';
              if (answered) {
                if (isCorrect) {
                  cls = 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-800 dark:text-emerald-200';
                } else if (isSelected) {
                  cls = 'bg-red-50 dark:bg-red-950/40 border-red-500 text-red-700 dark:text-red-300';
                }
              }
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={answered}
                  onClick={() => {
                    setQuizSelected(idx);
                    if (idx === currentDrill.correctIndex) {
                      setQuizScore((s) => s + 1);
                    }
                  }}
                  className={`px-4 py-3 rounded-2xl border text-left text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 transition-colors ${cls}`}
                >
                  <span>{opt}</span>
                  {answered && isCorrect && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                </button>
              );
            })}
          </div>

          {quizSelected !== null && (
            <div className="flex items-center justify-end gap-2">
              {quizIndex + 1 < drillQuestions.length ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuizIndex((i) => i + 1);
                    setQuizSelected(null);
                  }}
                  className="px-4 py-2 rounded-full brand-gradient text-white text-xs font-semibold"
                >
                  Next Question →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setQuizIndex(0);
                    setQuizSelected(null);
                    setQuizScore(0);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-xs font-semibold text-[#1F1F1F] dark:text-white"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restart Check ({quizScore}/{drillQuestions.length})
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {subTab === 'alphabet' ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2 flex-wrap">
            {(
              [
                { id: 'all', label: 'All 30 Characters' },
                { id: 'base26', label: 'A–Z Standard (26)' },
                { id: 'special4', label: 'Ä, Ö, Ü, ß Special (4)' },
                { id: 'clusters', label: 'Sound Clusters (ei, ie, sch)' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setAlphaFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  alphaFilter === tab.id
                    ? 'bg-[#2563EB]/12 dark:bg-[#2563EB]/25 border-[#2563EB] text-[#1D4ED8] dark:text-[#7DD3FC]'
                    : 'bg-white dark:bg-[#1E1F20] border-slate-200 dark:border-[#39393A] text-[#5F6368] dark:text-[#C4C7C5]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {alphaFilter === 'clusters' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {GERMAN_SOUND_CLUSTERS.map((cluster) => {
                const key = `cluster-${cluster.cluster}`;
                const isPlaying = activeAudioKey === key;
                return (
                  <button
                    key={cluster.cluster}
                    type="button"
                    onClick={() => void handlePlaySimple(key, cluster.audio)}
                    className={`text-left p-4 rounded-3xl border transition-all space-y-2 ${
                      isPlaying
                        ? 'bg-[#2563EB]/10 dark:bg-[#2563EB]/20 border-[#2563EB] shadow-sm'
                        : 'bg-white dark:bg-[#1E1F20] border-slate-200 dark:border-[#39393A] hover:border-[#2563EB]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-lg font-extrabold text-[#1D4ED8] dark:text-[#7DD3FC]">
                        {cluster.cluster}
                      </span>
                      {isPlaying ? (
                        <Square className="w-4 h-4 text-[#2563EB] fill-current" />
                      ) : (
                        <Volume2 className="w-4 h-4 text-[#2563EB] dark:text-[#7DD3FC]" />
                      )}
                    </div>
                    <div className="text-xs font-semibold text-[#1F1F1F] dark:text-white">
                      {cluster.soundTip}
                    </div>
                    <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                      {cluster.example}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
              {filteredAlphabet.map((item, idx) => {
                const key = `alpha-${item.letter}-${idx}`;
                const isPlaying = activeAudioKey === key;
                return (
                  <button
                    key={item.letter}
                    type="button"
                    onClick={() => void handlePlayLetter(idx, item.letter, item.sampleWord)}
                    className={`text-left p-3.5 rounded-3xl border transition-all space-y-1.5 ${
                      isPlaying
                        ? 'bg-[#2563EB]/12 dark:bg-[#2563EB]/25 border-[#2563EB] ring-2 ring-[#2563EB]/30'
                        : item.isSpecial
                          ? 'bg-[#7C3AED]/8 dark:bg-[#8B5CF6]/15 border-[#7C3AED]/45 hover:border-[#7C3AED]'
                          : 'bg-white dark:bg-[#1E1F20] border-slate-200 dark:border-[#39393A] hover:border-[#2563EB]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1">
                      <div>
                        <div className="text-xl font-extrabold text-[#1F1F1F] dark:text-white leading-tight">
                          {item.letter}
                        </div>
                        <div className="text-[11px] font-mono text-[#1D4ED8] dark:text-[#7DD3FC]">
                          {item.ipa} · &ldquo;{item.namePronunciation}&rdquo;
                        </div>
                      </div>
                      <span className="p-1.5 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] shrink-0">
                        {isPlaying ? (
                          <Square className="w-3.5 h-3.5 text-[#2563EB] fill-current" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#7DD3FC]" />
                        )}
                      </span>
                    </div>

                    <div className="pt-1 border-t border-slate-200/70 dark:border-[#39393A]/70">
                      <div className="text-xs font-bold text-[#1F1F1F] dark:text-white truncate">
                        {item.sampleWord}
                      </div>
                      <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6] truncate">
                        {item.sampleEnglish}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {/* Core 0–20 */}
          <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-5 space-y-3 shadow-xs">
            <h3 className="text-sm font-bold text-[#1F1F1F] dark:text-white">
              Core Numbers 0–20 (Zahlen null bis zwanzig)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-2.5">
              {GERMAN_NUMBERS_DAY_ONE.map((num) => {
                const key = `num-020-${num.numberLabel}`;
                const isPlaying = activeAudioKey === key;
                return (
                  <button
                    key={num.numberLabel}
                    type="button"
                    onClick={() => void handlePlaySimple(key, num.audioText)}
                    className={`text-left p-3 rounded-2xl border transition-all ${
                      isPlaying
                        ? 'bg-[#2563EB]/12 dark:bg-[#2563EB]/25 border-[#2563EB]'
                        : num.highlight
                          ? 'bg-amber-50/70 dark:bg-amber-950/25 border-amber-300 dark:border-amber-700/50 hover:border-amber-500'
                          : 'bg-[#F1F3F4] dark:bg-[#131314] border-slate-200 dark:border-[#39393A] hover:border-[#2563EB]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-lg font-extrabold text-[#1D4ED8] dark:text-[#7DD3FC] tabular-nums">
                        {num.numberLabel}
                      </span>
                      <Volume2 className="w-3.5 h-3.5 text-[#5F6368] dark:text-[#9AA0A6]" />
                    </div>
                    <div className="text-xs font-bold text-[#1F1F1F] dark:text-white mt-0.5">
                      {num.german}
                    </div>
                    <div className="text-[10px] text-[#5F6368] dark:text-[#9AA0A6]">
                      {num.englishNote}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tens 20–1000 & 21–99 Reverse Builder */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-5 space-y-3 shadow-xs">
              <h3 className="text-sm font-bold text-[#1F1F1F] dark:text-white">
                Tens &amp; Milestones (20–1000)
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {GERMAN_TENS_AND_ORDINALS.tens.map((item) => {
                  const key = `num-ten-${item.numberLabel}`;
                  return (
                    <button
                      key={item.numberLabel}
                      type="button"
                      onClick={() => void handlePlaySimple(key, item.audioText)}
                      className={`text-left p-3 rounded-2xl border transition-colors ${
                        activeAudioKey === key
                          ? 'bg-[#2563EB]/12 dark:bg-[#2563EB]/25 border-[#2563EB]'
                          : 'bg-[#F1F3F4] dark:bg-[#131314] border-slate-200 dark:border-[#39393A] hover:border-[#2563EB]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-base font-extrabold text-[#1D4ED8] dark:text-[#7DD3FC] tabular-nums">
                          {item.numberLabel}
                        </span>
                        <Volume2 className="w-3.5 h-3.5 text-[#5F6368] dark:text-[#9AA0A6]" />
                      </div>
                      <div className="text-xs font-bold text-[#1F1F1F] dark:text-white">
                        {item.german}
                      </div>
                      <div className="text-[10px] text-[#5F6368] dark:text-[#9AA0A6]">
                        {item.englishNote}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-5 space-y-4 shadow-xs">
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-[#1F1F1F] dark:text-white">
                  21–99 Reverse Rule (&ldquo;ones + und + tens&rdquo;)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {GERMAN_TENS_AND_ORDINALS.compoundExamples.map((item) => {
                    const key = `num-comp-${item.numberLabel}`;
                    return (
                      <button
                        key={item.numberLabel}
                        type="button"
                        onClick={() => void handlePlaySimple(key, item.audioText)}
                        className="text-left p-2.5 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] hover:border-[#2563EB] flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="text-xs font-bold text-[#1F1F1F] dark:text-white">
                            <span className="text-[#1D4ED8] dark:text-[#7DD3FC] tabular-nums mr-1.5">
                              {item.numberLabel}
                            </span>
                            {item.german}
                          </div>
                          <div className="text-[10px] text-[#5F6368] dark:text-[#9AA0A6]">
                            {item.englishNote}
                          </div>
                        </div>
                        <Volume2 className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#7DD3FC] shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-[#39393A]">
                <h3 className="text-sm font-bold text-[#1F1F1F] dark:text-white">
                  Ordinals for Dates &amp; Floors (1.–10.)
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {GERMAN_TENS_AND_ORDINALS.ordinals.map((item) => {
                    const key = `num-ord-${item.numberLabel}`;
                    return (
                      <button
                        key={item.numberLabel}
                        type="button"
                        onClick={() => void handlePlaySimple(key, item.audioText)}
                        className="text-left p-2.5 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] hover:border-[#7C3AED]"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#6D28D9] dark:text-[#C4B5FD] tabular-nums">
                            {item.numberLabel}
                          </span>
                          <Volume2 className="w-3 h-3 text-[#5F6368] dark:text-[#9AA0A6]" />
                        </div>
                        <div className="text-xs font-bold text-[#1F1F1F] dark:text-white">
                          {item.german}
                        </div>
                        <div className="text-[10px] text-[#5F6368] dark:text-[#9AA0A6]">
                          {item.englishNote}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
