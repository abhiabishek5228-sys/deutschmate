import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Languages,
  Music,
  Play,
  Sparkles,
  Square,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  MUSIC_ZONE_TRACKS,
  selectForLevel,
  type MusicZoneTrack,
} from '../../data/funZoneData';
import { playGermanSpeech, stopActiveSpeech } from '../../lib/audioRecorder';
import type { CourseLevelId } from '../../lib/courseUtils';
import type { FunZoneProgressState } from '../../lib/funZoneUtils';
import type { LanguageOption } from '../../lib/languages';

interface FunZoneMusicZoneProps {
  activeLevel: CourseLevelId;
  nativeLang: LanguageOption;
  speechRate: number;
  progress: FunZoneProgressState;
  onCompleteTrack: (trackId: string, elapsedSeconds: number) => { xpEarned: number };
}

function triggerSoftRhythmTick(accent: boolean): void {
  try {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = accent ? 660 : 440;
    gain.gain.setValueAtTime(0.035, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.085);
    window.setTimeout(() => void ctx.close(), 150);
  } catch {
    // Ignore Web Audio restriction errors
  }
}

export function FunZoneMusicZone({
  activeLevel,
  nativeLang,
  speechRate,
  progress,
  onCompleteTrack,
}: FunZoneMusicZoneProps) {
  const [showAllLevels, setShowAllLevels] = useState(false);
  const tracks = useMemo(
    () =>
      showAllLevels
        ? MUSIC_ZONE_TRACKS
        : selectForLevel(MUSIC_ZONE_TRACKS, activeLevel, 3),
    [activeLevel, showAllLevels],
  );

  const [selectedTrackId, setSelectedTrackId] = useState<string>(tracks[0]?.id ?? '');
  const activeTrack: MusicZoneTrack =
    tracks.find((t) => t.id === selectedTrackId) ?? tracks[0] ?? MUSIC_ZONE_TRACKS[0];

  const [isPlaying, setIsPlaying] = useState(false);
  const [activeLineIdx, setActiveLineIdx] = useState<number>(-1);
  const [slowMode, setSlowMode] = useState(false);
  const [beatPulseOn, setBeatPulseOn] = useState(true);
  const [showEnglishLyrics, setShowEnglishLyrics] = useState(true);

  const [chosenGapIdx, setChosenGapIdx] = useState<number | null>(null);
  const [earnedXpNotice, setEarnedXpNotice] = useState<number | null>(null);
  const [nativeStanzaHint, setNativeStanzaHint] = useState<string | null>(null);
  const [translatingNative, setTranslatingNative] = useState(false);

  const playSessionRef = useRef(0);
  const startedAtRef = useRef<number>(Date.now());

  useEffect(() => {
    startedAtRef.current = Date.now();
    setChosenGapIdx(null);
    setEarnedXpNotice(null);
    setNativeStanzaHint(null);
  }, [activeTrack.id]);

  useEffect(() => {
    if (!isPlaying || !beatPulseOn) return;
    const msPerBeat = Math.max(380, Math.round(60000 / activeTrack.tempoBpm));
    let beatCount = 0;
    const timer = window.setInterval(() => {
      beatCount += 1;
      triggerSoftRhythmTick(beatCount % 4 === 1);
    }, msPerBeat);
    return () => window.clearInterval(timer);
  }, [isPlaying, beatPulseOn, activeTrack.tempoBpm]);

  useEffect(() => {
    return () => {
      playSessionRef.current += 1;
      stopActiveSpeech();
    };
  }, []);

  const handleStopPlayback = () => {
    playSessionRef.current += 1;
    stopActiveSpeech();
    setIsPlaying(false);
    setActiveLineIdx(-1);
  };

  const handlePlayAllLyrics = async () => {
    if (isPlaying) {
      handleStopPlayback();
      return;
    }
    const session = playSessionRef.current + 1;
    playSessionRef.current = session;
    setIsPlaying(true);

    const effectiveRate = slowMode ? Math.min(0.85, speechRate) : speechRate;

    for (let i = 0; i < activeTrack.lyrics.length; i += 1) {
      if (playSessionRef.current !== session) break;
      setActiveLineIdx(i);
      await new Promise<void>((resolve) => {
        playGermanSpeech(activeTrack.lyrics[i].german, effectiveRate, () => resolve()).catch(
          () => resolve(),
        );
      });
      if (playSessionRef.current !== session) break;
      await new Promise((r) => window.setTimeout(r, 260));
    }

    if (playSessionRef.current === session) {
      setIsPlaying(false);
      setActiveLineIdx(-1);
    }
  };

  const handlePlaySingleLine = async (lineIdx: number, germanLine: string) => {
    playSessionRef.current += 1;
    setIsPlaying(false);
    setActiveLineIdx(lineIdx);
    const effectiveRate = slowMode ? Math.min(0.85, speechRate) : speechRate;
    try {
      await playGermanSpeech(germanLine, effectiveRate, () => setActiveLineIdx(-1));
    } catch {
      setActiveLineIdx(-1);
    }
  };

  const handleLocalizeLyrics = async () => {
    if (nativeLang.code === 'en' || translatingNative) return;
    setTranslatingNative(true);
    try {
      const joined = activeTrack.lyrics.map((l) => l.german).join(' ');
      const resp = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          germanText: joined,
          targetLanguageCode: nativeLang.code,
          targetLanguageName: nativeLang.name,
          direction: 'de-to-en',
        }),
      });
      if (resp.ok) {
        const data = (await resp.json()) as {
          nativeTranslation?: string;
          english?: string;
        };
        setNativeStanzaHint(
          data.nativeTranslation ||
            data.english ||
            'Translation loaded cleanly in your active native language.',
        );
      } else {
        setNativeStanzaHint('Could not translate lyrics right now — English meanings remain visible above.');
      }
    } catch {
      setNativeStanzaHint('Translation temporarily unavailable.');
    } finally {
      setTranslatingNative(false);
    }
  };

  const handleAnswerGap = (optionIdx: number) => {
    if (chosenGapIdx !== null) return;
    setChosenGapIdx(optionIdx);
    const elapsedSec = Math.max(15, Math.round((Date.now() - startedAtRef.current) / 1000));
    const res = onCompleteTrack(activeTrack.id, elapsedSec);
    setEarnedXpNotice(res.xpEarned);
  };

  const isTrackCompleted = progress.completedMusicIds.includes(activeTrack.id);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#1F1F1F] dark:text-white">
            Music Zone · Deutsch mit Rhythmus ({activeLevel})
          </h2>
          <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
            Sing along to leveled German rhythm chants with synchronized line highlighting, audio tempo controls, and lyric gap quizzes.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAllLevels((s) => !s)}
          className="px-4 py-2 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3] hover:border-[#2563EB]/60"
        >
          {showAllLevels ? `Filter for ${activeLevel}` : 'Browse All A1–B2 Tracks'}
        </button>
      </div>

      {/* Track selector cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {tracks.map((track) => {
          const selected = track.id === activeTrack.id;
          const done = progress.completedMusicIds.includes(track.id);
          return (
            <button
              key={track.id}
              type="button"
              onClick={() => {
                handleStopPlayback();
                setSelectedTrackId(track.id);
              }}
              className={`text-left p-4 rounded-3xl border transition-all space-y-2 ${
                selected
                  ? 'bg-[#2563EB]/10 dark:bg-[#2563EB]/15 border-[#2563EB]'
                  : 'bg-white dark:bg-[#1E1F20] border-slate-200 dark:border-[#39393A] hover:border-[#2563EB]/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] text-[#1D4ED8] dark:text-[#7DD3FC]">
                  {track.level} · {track.tempoBpm} BPM
                </span>
                {done && <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-[#6DD58C] shrink-0" />}
              </div>
              <div className="text-sm font-bold text-[#1F1F1F] dark:text-white">
                {track.title}
              </div>
              <p className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6] line-clamp-2">
                {track.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {/* Active Track Studio */}
      <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-[#39393A]">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl brand-gradient text-white flex items-center justify-center shrink-0 shadow-xs">
              <Music className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-[#7DD3FC]">
                  {activeTrack.level} · {activeTrack.styleLabel}
                </span>
                {isTrackCompleted && (
                  <span className="text-[11px] font-semibold text-emerald-600 dark:text-[#6DD58C]">
                    ✓ Completed
                  </span>
                )}
              </div>
              <h3 className="text-lg font-bold text-[#1F1F1F] dark:text-white">
                {activeTrack.title}
              </h3>
              <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">{activeTrack.subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handlePlayAllLyrics()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full brand-gradient text-white text-xs font-semibold shadow-xs hover:opacity-95"
            >
              {isPlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isPlaying ? 'Stop Track' : 'Play Vocals & Beat'}
            </button>
            <button
              type="button"
              onClick={() => setSlowMode((s) => !s)}
              className={`px-3.5 py-2 rounded-full border text-xs font-semibold transition-colors ${
                slowMode
                  ? 'border-[#F59E0B] text-[#B45309] dark:text-[#FCD34D] bg-[#F59E0B]/10'
                  : 'bg-[#F1F3F4] dark:bg-[#282A2C] border-slate-200 dark:border-[#39393A] text-[#5F6368] dark:text-[#E3E3E3]'
              }`}
            >
              {slowMode ? '0.85x Slow' : '1.0x Normal'}
            </button>
            <button
              type="button"
              onClick={() => setBeatPulseOn((b) => !b)}
              className={`px-3.5 py-2 rounded-full border text-xs font-semibold transition-colors ${
                beatPulseOn
                  ? 'border-emerald-500/60 text-[#1E8E3E] dark:text-[#6DD58C] bg-emerald-500/10'
                  : 'bg-[#F1F3F4] dark:bg-[#282A2C] border-slate-200 dark:border-[#39393A] text-[#5F6368] dark:text-[#9AA0A6]'
              }`}
            >
              Beat: {beatPulseOn ? 'On' : 'Off'}
            </button>
            <button
              type="button"
              onClick={() => setShowEnglishLyrics((s) => !s)}
              className="px-3.5 py-2 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-xs font-semibold text-[#5F6368] dark:text-[#E3E3E3]"
            >
              {showEnglishLyrics ? 'Hide EN' : 'Show EN'}
            </button>
          </div>
        </div>

        {/* Karaoke Lyric Lines */}
        <div className="space-y-2.5">
          {activeTrack.lyrics.map((line, idx) => {
            const isActiveLine = activeLineIdx === idx;
            return (
              <div
                key={line.german}
                className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-all ${
                  isActiveLine
                    ? 'brand-gradient-soft border-[#2563EB] shadow-xs'
                    : 'bg-[#F1F3F4] dark:bg-[#131314] border-slate-200 dark:border-[#39393A]'
                }`}
              >
                <div className="space-y-0.5">
                  <div
                    className={`text-sm sm:text-base font-bold ${
                      isActiveLine
                        ? 'text-[#1D4ED8] dark:text-[#7DD3FC]'
                        : 'text-[#1F1F1F] dark:text-white'
                    }`}
                  >
                    {line.german}
                  </div>
                  {showEnglishLyrics && (
                    <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                      {line.english}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  aria-label={`Play line ${idx + 1}`}
                  onClick={() => void handlePlaySingleLine(idx, line.german)}
                  className="p-2.5 rounded-full bg-white dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-[#1D4ED8] dark:text-[#7DD3FC] shrink-0"
                >
                  <Volume2 className={`w-4 h-4 ${isActiveLine ? 'animate-pulse' : ''}`} />
                </button>
              </div>
            );
          })}
        </div>

        {nativeLang.code !== 'en' && (
          <div className="p-4 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#1F1F1F] dark:text-white">
                {nativeLang.flag} Full Verse Meaning in {nativeLang.name}
              </span>
              <button
                type="button"
                onClick={() => void handleLocalizeLyrics()}
                disabled={translatingNative}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-xs font-semibold text-[#B45309] dark:text-[#FCD34D]"
              >
                <Languages className="w-3.5 h-3.5" />
                {translatingNative ? 'Translating...' : `Translate Verse to ${nativeLang.name}`}
              </button>
            </div>
            {nativeStanzaHint && (
              <p className="text-xs text-[#5F6368] dark:text-[#E3E3E3] leading-relaxed">
                {nativeStanzaHint}
              </p>
            )}
          </div>
        )}

        {/* Lyric Gap-Fill Check */}
        <div className="p-4 sm:p-5 rounded-3xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#B45309] dark:text-[#FCD34D]">
            <Sparkles className="w-3.5 h-3.5" />
            Lyric Memory Check (+XP)
          </div>
          <div className="text-sm sm:text-base font-bold text-[#1F1F1F] dark:text-white">
            Complete the missing word: &ldquo;{activeTrack.gapPromptGerman}&rdquo;
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {activeTrack.gapOptions.map((opt, idx) => {
              const chosen = chosenGapIdx === idx;
              const isAnswer = idx === activeTrack.gapCorrectIndex;
              const revealed = chosenGapIdx !== null;
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={revealed}
                  onClick={() => handleAnswerGap(idx)}
                  className={`px-4 py-3 rounded-2xl border text-sm font-bold transition-colors ${
                    !revealed
                      ? 'bg-white dark:bg-[#1E1F20] border-slate-200 dark:border-[#39393A] hover:border-[#2563EB] text-[#1F1F1F] dark:text-white'
                      : isAnswer
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-700 dark:text-[#6DD58C]'
                        : chosen
                          ? 'bg-red-50 dark:bg-red-950/40 border-red-500 text-red-700 dark:text-red-300'
                          : 'bg-white dark:bg-[#1E1F20] border-slate-200 dark:border-[#39393A] opacity-50'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {chosenGapIdx !== null && (
            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-start gap-2">
                {chosenGapIdx === activeTrack.gapCorrectIndex ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-[#6DD58C] shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                )}
                <div className="space-y-0.5 text-[#5F6368] dark:text-[#E3E3E3]">
                  <span className="font-bold text-[#1F1F1F] dark:text-white">
                    {chosenGapIdx === activeTrack.gapCorrectIndex
                      ? 'Richtig!'
                      : `Correct Answer: ${activeTrack.gapOptions[activeTrack.gapCorrectIndex]}.`}{' '}
                  </span>
                  {activeTrack.gapExplanation}
                </div>
              </div>
              {earnedXpNotice !== null && (
                <span className="font-bold brand-gradient-text whitespace-nowrap">
                  +{earnedXpNotice} XP Recorded
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
