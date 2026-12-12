import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Film,
  Play,
  Square,
  Subtitles,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  SHORT_VIDEO_CLIPS,
  selectForLevel,
  type ShortVideoClip,
} from '../../data/funZoneData';
import { playGermanSpeech, stopActiveSpeech } from '../../lib/audioRecorder';
import type { CourseLevelId } from '../../lib/courseUtils';
import type { FunZoneProgressState } from '../../lib/funZoneUtils';
import { ListeningPictureHint } from '../ListeningPictureHint';

interface FunZoneShortVideosProps {
  activeLevel: CourseLevelId;
  speechRate: number;
  progress: FunZoneProgressState;
  onCompleteVideo: (videoId: string, elapsedSeconds: number) => { xpEarned: number };
}

type SubtitleMode = 'bilingual' | 'german' | 'off';

export function FunZoneShortVideos({
  activeLevel,
  speechRate,
  progress,
  onCompleteVideo,
}: FunZoneShortVideosProps) {
  const [showAllLevels, setShowAllLevels] = useState(false);
  const clips = useMemo(
    () =>
      showAllLevels
        ? SHORT_VIDEO_CLIPS
        : selectForLevel(SHORT_VIDEO_CLIPS, activeLevel, 3),
    [activeLevel, showAllLevels],
  );

  const [selectedClipId, setSelectedClipId] = useState<string>(clips[0]?.id ?? '');
  const activeClip: ShortVideoClip =
    clips.find((c) => c.id === selectedClipId) ?? clips[0] ?? SHORT_VIDEO_CLIPS[0];

  const [frameIdx, setFrameIdx] = useState(0);
  const [isPlayingStory, setIsPlayingStory] = useState(false);
  const [slowMode, setSlowMode] = useState(false);
  const [subtitleMode, setSubtitleMode] = useState<SubtitleMode>('bilingual');
  const [chosenAnswerIdx, setChosenAnswerIdx] = useState<number | null>(null);
  const [earnedXp, setEarnedXp] = useState<number | null>(null);

  const playTokenRef = useRef(0);
  const startTimeRef = useRef(Date.now());

  useEffect(() => {
    setFrameIdx(0);
    setChosenAnswerIdx(null);
    setEarnedXp(null);
    startTimeRef.current = Date.now();
  }, [activeClip.id]);

  useEffect(() => {
    return () => {
      playTokenRef.current += 1;
      stopActiveSpeech();
    };
  }, []);

  const stopStory = () => {
    playTokenRef.current += 1;
    stopActiveSpeech();
    setIsPlayingStory(false);
  };

  const handlePlayStory = async () => {
    if (isPlayingStory) {
      stopStory();
      return;
    }
    const token = playTokenRef.current + 1;
    playTokenRef.current = token;
    setIsPlayingStory(true);
    const rate = slowMode ? Math.min(0.85, speechRate) : speechRate;

    for (let i = frameIdx; i < activeClip.frames.length; i += 1) {
      if (playTokenRef.current !== token) break;
      setFrameIdx(i);
      const line = activeClip.frames[i].german;
      await new Promise<void>((resolve) => {
        playGermanSpeech(line, rate, () => resolve()).catch(() => resolve());
      });
      if (playTokenRef.current !== token) break;
      await new Promise((r) => window.setTimeout(r, 350));
    }

    if (playTokenRef.current === token) {
      setIsPlayingStory(false);
      setFrameIdx(0);
    }
  };

  const currentFrame = activeClip.frames[frameIdx] ?? activeClip.frames[0];
  const isCompleted = progress.completedVideoIds.includes(activeClip.id);

  const handleSubmitComprehension = (optIdx: number) => {
    if (chosenAnswerIdx !== null) return;
    setChosenAnswerIdx(optIdx);
    const elapsedSec = Math.max(15, Math.round((Date.now() - startTimeRef.current) / 1000));
    const res = onCompleteVideo(activeClip.id, elapsedSec);
    setEarnedXp(res.xpEarned);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#1F1F1F] dark:text-white">
            Short Videos · Kurzgeschichten ({activeLevel})
          </h2>
          <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
            Watch illustrated German micro-dialogues scene by scene, toggle German/English subtitles, and verify comprehension.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAllLevels((v) => !v)}
          className="px-4 py-2 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3] hover:border-[#2563EB]/60"
        >
          {showAllLevels ? `Filter for ${activeLevel}` : 'Browse All A1–B2 Stories'}
        </button>
      </div>

      {/* Story Picker */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {clips.map((clip) => {
          const selected = clip.id === activeClip.id;
          const done = progress.completedVideoIds.includes(clip.id);
          return (
            <button
              key={clip.id}
              type="button"
              onClick={() => {
                stopStory();
                setSelectedClipId(clip.id);
              }}
              className={`text-left p-4 rounded-3xl border transition-all space-y-1.5 ${
                selected
                  ? 'bg-[#2563EB]/10 dark:bg-[#2563EB]/15 border-[#2563EB]'
                  : 'bg-white dark:bg-[#1E1F20] border-slate-200 dark:border-[#39393A] hover:border-[#2563EB]/50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#1D4ED8] dark:text-[#7DD3FC]">
                  {clip.level} · {clip.frames.length} Scenes
                </span>
                {done && <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-[#6DD58C] shrink-0" />}
              </div>
              <div className="text-sm font-bold text-[#1F1F1F] dark:text-white">
                {clip.title}
              </div>
              <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
                {clip.setting}
              </div>
            </button>
          );
        })}
      </div>

      {/* Interactive Storyboard Video Stage */}
      <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl brand-gradient text-white flex items-center justify-center shrink-0 shadow-xs">
              <Film className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-[#7DD3FC]">
                  {activeClip.level} · {activeClip.setting}
                </span>
                {isCompleted && (
                  <span className="text-[11px] font-semibold text-emerald-600 dark:text-[#6DD58C]">✓ Watched</span>
                )}
              </div>
              <h3 className="text-base sm:text-lg font-bold text-[#1F1F1F] dark:text-white">
                {activeClip.title}
              </h3>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handlePlayStory()}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-full brand-gradient text-white text-xs font-semibold shadow-xs hover:opacity-95"
            >
              {isPlayingStory ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isPlayingStory ? 'Stop Story' : 'Play Dialogue'}
            </button>
            <button
              type="button"
              onClick={() => setSlowMode((s) => !s)}
              className={`px-3.5 py-2 rounded-full border text-xs font-semibold ${
                slowMode
                  ? 'border-[#F59E0B] text-[#B45309] dark:text-[#FCD34D] bg-[#F59E0B]/10'
                  : 'bg-[#F1F3F4] dark:bg-[#282A2C] border-slate-200 dark:border-[#39393A] text-[#5F6368] dark:text-[#E3E3E3]'
              }`}
            >
              {slowMode ? '0.85x' : '1.0x'}
            </button>
            <button
              type="button"
              onClick={() =>
                setSubtitleMode((m) =>
                  m === 'bilingual' ? 'german' : m === 'german' ? 'off' : 'bilingual',
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]"
            >
              <Subtitles className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#7DD3FC]" />
              Subtitles: {subtitleMode === 'bilingual' ? 'DE + EN' : subtitleMode === 'german' ? 'DE Only' : 'Off'}
            </button>
          </div>
        </div>

        {/* Visual Frame & Captions */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] rounded-3xl p-4 sm:p-5">
          <div className="lg:col-span-5">
            <ListeningPictureHint scene={activeClip.scene} />
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6]">
              <span>
                Scene {frameIdx + 1} of {activeClip.frames.length} · Mood: {currentFrame.mood}
              </span>
              <button
                type="button"
                onClick={() =>
                  void playGermanSpeech(
                    currentFrame.german,
                    slowMode ? Math.min(0.85, speechRate) : speechRate,
                  )
                }
                className="inline-flex items-center gap-1 text-[#1D4ED8] dark:text-[#7DD3FC] hover:underline"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Replay Line
              </button>
            </div>

            <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-[#282A2C] overflow-hidden">
              <div
                className="h-full brand-gradient rounded-full transition-all"
                style={{
                  width: `${Math.round(((frameIdx + 1) / activeClip.frames.length) * 100)}%`,
                }}
              />
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] space-y-2 min-h-24 flex flex-col justify-center">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#B45309] dark:text-[#FCD34D]">
                {currentFrame.speaker}
              </div>
              {subtitleMode === 'off' ? (
                <div className="text-xs italic text-[#5F6368] dark:text-[#9AA0A6]">
                  Subtitles hidden — listen carefully or toggle subtitles above.
                </div>
              ) : (
                <>
                  <p className="text-base font-bold text-[#1F1F1F] dark:text-white">
                    &ldquo;{currentFrame.german}&rdquo;
                  </p>
                  {subtitleMode === 'bilingual' && (
                    <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                      {currentFrame.english}
                    </p>
                  )}
                </>
              )}
            </div>

            <div className="flex items-center justify-between">
              <button
                type="button"
                disabled={frameIdx === 0 || isPlayingStory}
                onClick={() => setFrameIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] disabled:opacity-40 text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]"
              >
                <ChevronLeft className="w-4 h-4" />
                Prev Scene
              </button>
              <button
                type="button"
                disabled={frameIdx >= activeClip.frames.length - 1 || isPlayingStory}
                onClick={() =>
                  setFrameIdx((i) => Math.min(activeClip.frames.length - 1, i + 1))
                }
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] disabled:opacity-40 text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]"
              >
                Next Scene
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Comprehension Quiz */}
        <div className="p-4 sm:p-5 rounded-3xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-[#7DD3FC]">
            Video Comprehension Question
          </div>
          <div className="text-sm sm:text-base font-bold text-[#1F1F1F] dark:text-white">
            {activeClip.question}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {activeClip.options.map((opt, idx) => {
              const revealed = chosenAnswerIdx !== null;
              const chosen = chosenAnswerIdx === idx;
              const correct = idx === activeClip.correctIndex;
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={revealed}
                  onClick={() => handleSubmitComprehension(idx)}
                  className={`text-left px-4 py-3 rounded-2xl border text-xs sm:text-sm font-semibold transition-colors ${
                    !revealed
                      ? 'bg-white dark:bg-[#1E1F20] border-slate-200 dark:border-[#39393A] hover:border-[#2563EB] text-[#1F1F1F] dark:text-white'
                      : correct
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

          {chosenAnswerIdx !== null && (
            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-start gap-2">
                {chosenAnswerIdx === activeClip.correctIndex ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-[#6DD58C] shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                )}
                <div className="text-[#5F6368] dark:text-[#E3E3E3]">
                  <span className="font-bold text-[#1F1F1F] dark:text-white">
                    {chosenAnswerIdx === activeClip.correctIndex
                      ? 'Richtig!'
                      : `Correct Answer: ${activeClip.options[activeClip.correctIndex]}.`}{' '}
                  </span>
                  {activeClip.explanation}
                </div>
              </div>
              {earnedXp !== null && (
                <span className="font-bold brand-gradient-text whitespace-nowrap">
                  +{earnedXp} XP Recorded
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
