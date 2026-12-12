import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Globe,
  Mic,
  Play,
  RotateCcw,
  Send,
  Shield,
  Square,
  Volume2,
} from 'lucide-react';
import { PRONUNCIATION_PROMPTS } from '../data/seedData';
import {
  blobToBase64,
  classifyMicrophoneError,
  playGermanSpeech,
  prefetchGermanSpeech,
  VoiceRecorderController,
  type RecordedAudioResult,
} from '../lib/audioRecorder';
import type { UserProfile } from '../lib/firestoreService';
import { findLanguageByCode } from '../lib/languages';
import { AudioSpeedControl, SpeechStatusBanner } from './AudioSpeedControl';
import {
  buildWebSpeechAssessment,
  computeWaveformBarsFromBytes,
  createIdleWaveform,
  pushRollingWaveformSample,
  WAVEFORM_BAR_COUNT,
  type WordMatchStatus,
} from '../lib/pronunciationUtils';

interface PronunciationAssessmentResult {
  recognized: boolean;
  status: 'Matched' | 'Partial' | 'NoMatch';
  assessmentEngine:
    | 'azure-speech-de-DE'
    | 'gemini-transcribe-word-alignment'
    | 'web-speech-de-DE';
  prosodySupported: boolean;
  recognizedText: string;
  referenceText: string;
  wordMatchScore: number;
  completenessScore: number;
  pronunciationScore?: number;
  fluencyScore?: number;
  words: Array<{
    word: string;
    heardWord?: string;
    status: WordMatchStatus;
    score: number;
  }>;
  englishFeedback: string;
  nativeFeedback: string;
  focusSounds: string[];
  privacyNotice: string;
}

type RecorderPhase =
  | 'idle'
  | 'recording'
  | 'speechRecording'
  | 'recordedReview'
  | 'submitting'
  | 'assessed'
  | 'permissionDenied'
  | 'error';

interface SpeechRecResultAlternative {
  transcript: string;
}

interface SpeechRecResultItem {
  isFinal: boolean;
  0: SpeechRecResultAlternative;
}

interface SpeechRecEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecResultItem>;
}

interface SpeechRecErrorEventLike {
  error: string;
}

interface SpeechRecLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onaudiostart: (() => void) | null;
  onsoundstart: (() => void) | null;
  onspeechstart: (() => void) | null;
  onresult: ((ev: SpeechRecEventLike) => void) | null;
  onerror: ((ev: SpeechRecErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface PronunciationPracticeViewProps {
  profile: UserProfile;
  onOpenLanguagePicker: () => void;
  onIncrementStudyMinutes: (minutes: number) => Promise<void>;
  onPronunciationScored?: (scorePct: number) => void;
  onChangeSpeechRate?: (rate: number) => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecLike) | undefined {
  if (typeof window === 'undefined') return undefined;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecLike;
    webkitSpeechRecognition?: new () => SpeechRecLike;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition;
}

export function PronunciationPracticeView({
  profile,
  onOpenLanguagePicker,
  onIncrementStudyMinutes,
  onPronunciationScored,
  onChangeSpeechRate,
}: PronunciationPracticeViewProps) {
  const nativeLang = findLanguageByCode(profile.nativeLanguageCode);
  const isNonEnglish = nativeLang.code !== 'en';

  const [selectedPromptId, setSelectedPromptId] = useState(PRONUNCIATION_PROMPTS[0].id);
  const [customPhrase, setCustomPhrase] = useState('');
  const [useCustom, setUseCustom] = useState(false);

  const [phase, setPhase] = useState<RecorderPhase>('idle');
  const [waveformBars, setWaveformBars] = useState<number[]>(() =>
    createIdleWaveform(WAVEFORM_BAR_COUNT),
  );
  const [elapsedSec, setElapsedSec] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [recorded, setRecorded] = useState<RecordedAudioResult | null>(null);
  const [assessment, setAssessment] = useState<PronunciationAssessmentResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastAttemptMode, setLastAttemptMode] = useState<'web-speech' | 'wav'>('web-speech');

  const recorderRef = useRef<VoiceRecorderController | null>(null);
  const speechRecRef = useRef<SpeechRecLike | null>(null);
  const timerRef = useRef<number | null>(null);
  const waveformRafRef = useRef<number | null>(null);
  const waveformStreamRef = useRef<MediaStream | null>(null);
  const waveformAudioCtxRef = useRef<AudioContext | null>(null);
  const speechFinalTextRef = useRef('');
  const speechInterimTextRef = useRef('');
  const speechAbortedRef = useRef(false);
  const speechSettledRef = useRef(false);

  const activePrompt =
    PRONUNCIATION_PROMPTS.find((p) => p.id === selectedPromptId) ?? PRONUNCIATION_PROMPTS[0];
  const targetGerman = useCustom && customPhrase.trim() ? customPhrase.trim() : activePrompt.german;

  const stopLiveWaveformMonitor = () => {
    if (waveformRafRef.current !== null) {
      window.cancelAnimationFrame(waveformRafRef.current);
      waveformRafRef.current = null;
    }
    if (waveformStreamRef.current) {
      waveformStreamRef.current.getTracks().forEach((t) => t.stop());
      waveformStreamRef.current = null;
    }
    if (waveformAudioCtxRef.current) {
      void waveformAudioCtxRef.current.close();
      waveformAudioCtxRef.current = null;
    }
  };

  const stopTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const startLiveWaveformMonitor = async (): Promise<boolean> => {
    stopLiveWaveformMonitor();
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        stream.getTracks().forEach((t) => t.stop());
        return false;
      }

      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.72;
      source.connect(analyser);

      waveformStreamRef.current = stream;
      waveformAudioCtxRef.current = ctx;

      const freqData = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        if (!waveformAudioCtxRef.current) return;
        analyser.getByteFrequencyData(freqData);
        setWaveformBars(computeWaveformBarsFromBytes(freqData, WAVEFORM_BAR_COUNT));
        waveformRafRef.current = window.requestAnimationFrame(tick);
      };
      waveformRafRef.current = window.requestAnimationFrame(tick);
      return true;
    } catch {
      return false;
    }
  };

  useEffect(() => {
    return () => {
      stopTimer();
      stopLiveWaveformMonitor();
      try {
        speechAbortedRef.current = true;
        speechRecRef.current?.abort();
      } catch {
        // Ignore cleanup errors
      }
      recorderRef.current?.cancel();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (recorded?.url) URL.revokeObjectURL(recorded.url);
    };
  }, [recorded?.url]);

  useEffect(() => {
    if (!targetGerman.trim()) return;
    void prefetchGermanSpeech([targetGerman], profile.speechPlaybackRate || 1.0);
  }, [targetGerman, profile.speechPlaybackRate]);

  const resetAttempt = () => {
    stopTimer();
    stopLiveWaveformMonitor();
    if (recorded?.url) URL.revokeObjectURL(recorded.url);
    setRecorded(null);
    setAssessment(null);
    setErrorMessage(null);
    setElapsedSec(0);
    setLiveTranscript('');
    setInterimTranscript('');
    speechFinalTextRef.current = '';
    speechInterimTextRef.current = '';
    setWaveformBars(createIdleWaveform(WAVEFORM_BAR_COUNT));
    setPhase('idle');
  };

  const finalizeWebSpeechSession = (capturedOverride?: string) => {
    if (speechSettledRef.current) return;
    speechSettledRef.current = true;
    stopTimer();
    stopLiveWaveformMonitor();
    setWaveformBars(createIdleWaveform(WAVEFORM_BAR_COUNT));

    const combined = (
      capturedOverride ?? `${speechFinalTextRef.current} ${speechInterimTextRef.current}`
    ).trim();

    const evaluated = buildWebSpeechAssessment({
      referenceText: targetGerman,
      recognizedText: combined,
      nativeLanguageName: nativeLang.name,
    });

    setAssessment(evaluated);
    setPhase('assessed');
    if (evaluated.recognized) {
      onPronunciationScored?.(evaluated.wordMatchScore);
      void onIncrementStudyMinutes(1);
    }
  };

  const handleStartRecordAnswer = async () => {
    resetAttempt();
    setLastAttemptMode('web-speech');

    const SpeechRecCtor = getSpeechRecognitionCtor();
    if (!SpeechRecCtor) {
      setPhase('error');
      setErrorMessage(
        'Web Speech API voice recognition is not supported in this browser. Use "Record WAV Audio" or switch to Chrome / Edge.',
      );
      return;
    }

    try {
      const rec = new SpeechRecCtor();
      rec.lang = 'de-DE';
      rec.interimResults = true;
      rec.continuous = true;
      rec.maxAlternatives = 1;

      speechAbortedRef.current = false;
      speechSettledRef.current = false;
      speechFinalTextRef.current = '';
      speechInterimTextRef.current = '';
      speechRecRef.current = rec;

      const startedAt = Date.now();
      setPhase('speechRecording');
      timerRef.current = window.setInterval(() => {
        setElapsedSec(Math.floor((Date.now() - startedAt) / 1000));
      }, 250);

      // Kick off real-time AudioContext AnalyserNode waveform if mic stream allows parallel access
      const micAnalyserActive = await startLiveWaveformMonitor();
      if (!micAnalyserActive) {
        // Gentle baseline listening pulse when analyser cannot attach simultaneously
        setWaveformBars((prev) => pushRollingWaveformSample(prev, 0.24));
      }

      rec.onaudiostart = () => {
        if (!waveformAudioCtxRef.current) {
          setWaveformBars((prev) => pushRollingWaveformSample(prev, 0.32));
        }
      };

      rec.onsoundstart = () => {
        if (!waveformAudioCtxRef.current) {
          setWaveformBars((prev) => pushRollingWaveformSample(prev, 0.56));
        }
      };

      rec.onspeechstart = () => {
        if (!waveformAudioCtxRef.current) {
          setWaveformBars((prev) => pushRollingWaveformSample(prev, 0.78));
        }
      };

      rec.onresult = (ev) => {
        let finals = '';
        let interims = '';
        for (let i = 0; i < ev.results.length; i += 1) {
          const item = ev.results[i];
          const text = item?.[0]?.transcript ?? '';
          if (item?.isFinal) {
            finals += `${text} `;
          } else {
            interims += `${text} `;
          }
        }
        speechFinalTextRef.current = finals.trim();
        speechInterimTextRef.current = interims.trim();
        setLiveTranscript(speechFinalTextRef.current);
        setInterimTranscript(speechInterimTextRef.current);

        if (!waveformAudioCtxRef.current) {
          const energy = interims.trim().length > 0 ? 0.82 : 0.64;
          setWaveformBars((prev) => pushRollingWaveformSample(prev, energy));
        }
      };

      rec.onerror = (ev) => {
        if (speechAbortedRef.current) return;
        const code = ev?.error || 'unknown';
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          speechSettledRef.current = true;
          stopTimer();
          stopLiveWaveformMonitor();
          setPhase('permissionDenied');
          setErrorMessage(
            'Microphone permission was denied for Web Speech API. Enable microphone access and try Record Answer again.',
          );
        } else if (code === 'audio-capture') {
          speechSettledRef.current = true;
          stopTimer();
          stopLiveWaveformMonitor();
          setPhase('permissionDenied');
          setErrorMessage(
            'No microphone input device was detected on this device. Connect a microphone and try again.',
          );
        } else if (code === 'no-speech') {
          finalizeWebSpeechSession('');
        } else if (code !== 'aborted') {
          speechSettledRef.current = true;
          stopTimer();
          stopLiveWaveformMonitor();
          setPhase('error');
          setErrorMessage(`Web Speech API recognition error (${code}). Please try again.`);
        }
      };

      rec.onend = () => {
        if (speechAbortedRef.current || speechSettledRef.current) return;
        finalizeWebSpeechSession();
      };

      rec.start();
    } catch (err) {
      stopTimer();
      stopLiveWaveformMonitor();
      setPhase('error');
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to start Web Speech API voice capture.',
      );
    }
  };

  const handleStopRecordAnswer = () => {
    try {
      speechRecRef.current?.stop();
    } catch {
      // Ignore stop error if already ended
    }
    finalizeWebSpeechSession();
  };

  const handleCancelRecordAnswer = () => {
    speechAbortedRef.current = true;
    speechSettledRef.current = true;
    try {
      speechRecRef.current?.abort();
    } catch {
      // Ignore abort error
    }
    resetAttempt();
  };

  const handleStartWavRecording = async () => {
    resetAttempt();
    setLastAttemptMode('wav');
    const ctrl = new VoiceRecorderController();
    recorderRef.current = ctrl;
    try {
      await ctrl.start((lvl) => {
        setWaveformBars((prev) => pushRollingWaveformSample(prev, lvl));
      });
      setPhase('recording');
      const started = Date.now();
      timerRef.current = window.setInterval(() => {
        setElapsedSec(Math.floor((Date.now() - started) / 1000));
      }, 250);
    } catch (err) {
      const kind = classifyMicrophoneError(err);
      if (kind === 'permission-denied') {
        setPhase('permissionDenied');
        setErrorMessage(
          'Microphone permission was denied. Enable microphone access in your browser site settings and click Retry Microphone.',
        );
      } else if (kind === 'no-microphone') {
        setPhase('permissionDenied');
        setErrorMessage(
          'No microphone input device was detected on this device. Connect a microphone and try again.',
        );
      } else if (kind === 'unsupported') {
        setPhase('error');
        setErrorMessage('Direct microphone capture is unsupported in this browser context.');
      } else {
        setPhase('error');
        setErrorMessage(err instanceof Error ? err.message : 'Unable to start microphone.');
      }
    }
  };

  const handleStopWavRecording = async () => {
    stopTimer();
    if (!recorderRef.current) return;
    try {
      const result = await recorderRef.current.stop();
      setRecorded(result);
      setWaveformBars(createIdleWaveform(WAVEFORM_BAR_COUNT));
      setPhase('recordedReview');
    } catch (err) {
      setPhase('error');
      setErrorMessage(err instanceof Error ? err.message : 'Failed to finalize audio recording.');
    }
  };

  const handleCancelWavRecording = () => {
    stopTimer();
    recorderRef.current?.cancel();
    resetAttempt();
  };

  const handleSubmitAssessment = async () => {
    if (!recorded) return;
    setPhase('submitting');
    setErrorMessage(null);

    try {
      const audioBase64 = await blobToBase64(recorded.blob);
      const resp = await fetch('/api/pronunciation/assess', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          mimeType: recorded.mimeType,
          referenceText: targetGerman,
          nativeLanguageCode: nativeLang.code,
          nativeLanguageName: nativeLang.name,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Pronunciation assessment failed.');
      }
      const typed = data as PronunciationAssessmentResult;
      setAssessment(typed);
      setPhase('assessed');
      onPronunciationScored?.(typed.wordMatchScore ?? 0);
      await onIncrementStudyMinutes(2);
    } catch (err) {
      setPhase('error');
      setErrorMessage(err instanceof Error ? err.message : 'Assessment request failed.');
    }
  };

  const statusTextClass = (st: WordMatchStatus) => {
    if (st === 'matched') return 'bg-emerald-50 dark:bg-[#6DD58C]/15 text-emerald-700 dark:text-[#6DD58C] border-emerald-200 dark:border-[#6DD58C]/35';
    if (st === 'close') return 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800';
    if (st === 'missing') return 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800';
    return 'bg-[#F1F3F4] dark:bg-[#282A2C] text-[#5F6368] dark:text-[#E3E3E3] border-slate-200 dark:border-[#39393A]';
  };

  const renderVisualWaveform = (label: string) => (
    <div
      role="img"
      aria-label={label}
      className="h-20 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] px-4 flex items-center justify-between gap-1.5"
    >
      {waveformBars.map((val, idx) => {
        const heightPct = Math.round(Math.min(1, Math.max(0.12, val)) * 100);
        return (
          <div
            key={idx}
            className="flex-1 flex items-center justify-center h-14"
          >
            <span
              className="w-full rounded-full brand-gradient transition-all duration-75"
              style={{
                height: `${heightPct}%`,
                opacity: val > 0.2 ? 1 : 0.45,
              }}
            />
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-[#1F1F1F] dark:text-white">
            Pronunciation Practice
          </h1>
          <p className="text-sm text-[#5F6368] dark:text-[#9AA0A6]">
            Speak German directly, review your live waveform &amp; transcript, and receive feedback in{' '}
            <span className="font-semibold text-[#1F1F1F] dark:text-white">
              {isNonEnglish ? `English + ${nativeLang.name}` : 'English'}
            </span>
            .
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenLanguagePicker}
          className="inline-flex items-center gap-2 self-start sm:self-auto px-4 py-2.5 rounded-full bg-white dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-sm font-semibold text-[#1F1F1F] dark:text-[#E3E3E3] shadow-xs"
        >
          <Globe className="w-4 h-4 text-[#F59E0B]" />
          {nativeLang.flag} {nativeLang.name}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#5F6368] dark:text-[#9AA0A6]">
              Select German Phrase
            </h2>
            <button
              type="button"
              onClick={() => {
                setUseCustom((v) => !v);
                resetAttempt();
              }}
              className="px-3 py-1 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] text-xs font-semibold text-[#1D4ED8] dark:text-[#7DD3FC] hover:opacity-90"
            >
              {useCustom ? 'Use Preset Phrases' : 'Enter Custom Phrase'}
            </button>
          </div>

          {useCustom ? (
            <div className="space-y-2">
              <textarea
                rows={3}
                value={customPhrase}
                onChange={(e) => setCustomPhrase(e.target.value)}
                placeholder="Type any German sentence you want to practice speaking..."
                className="w-full rounded-2xl border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#131314] px-4 py-3 text-sm text-[#1F1F1F] dark:text-[#E3E3E3] placeholder:text-[#5F6368] dark:placeholder:text-[#9AA0A6] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/40"
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-[#39393A]">
              {PRONUNCIATION_PROMPTS.map((item) => {
                const active = item.id === selectedPromptId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedPromptId(item.id);
                      resetAttempt();
                    }}
                    className={`w-full text-left py-3 px-3.5 rounded-2xl transition-colors ${
                      active
                        ? 'bg-[#2563EB]/10 dark:bg-[#2563EB]/15'
                        : 'hover:bg-[#F1F3F4] dark:hover:bg-[#282A2C]'
                    }`}
                  >
                    <div className="text-xs font-semibold text-[#1D4ED8] dark:text-[#7DD3FC]">{item.level}</div>
                    <div className="text-sm font-bold text-[#1F1F1F] dark:text-white mt-0.5">
                      {item.german}
                    </div>
                    <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6] mt-0.5">
                      {item.english}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="pt-2 border-t border-slate-100 dark:border-[#39393A] flex items-start gap-2 text-xs text-[#5F6368] dark:text-[#9AA0A6]">
            <Shield className="w-4 h-4 text-[#6DD58C] shrink-0 mt-0.5" />
            <span>
              Privacy: Voice waveform and microphone audio stay in browser memory for live feedback and transient assessment, and are never saved to disk or Firestore.
            </span>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-6 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div className="space-y-1.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#5F6368] dark:text-[#9AA0A6]">
                  Target German Phrase
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-[#1F1F1F] dark:text-white">
                  {targetGerman}
                </h2>
                {!useCustom && (
                  <>
                    <div className="text-xs font-mono text-[#5F6368] dark:text-[#9AA0A6]">
                      {activePrompt.phonetic}
                    </div>
                    <div className="text-sm text-[#5F6368] dark:text-[#E3E3E3]">
                      English: {activePrompt.english}
                    </div>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2 flex-wrap shrink-0">
                <AudioSpeedControl
                  compact
                  rate={profile.speechPlaybackRate || 1.0}
                  onChangeRate={(rate) => onChangeSpeechRate?.(rate)}
                />
                <button
                  type="button"
                  onClick={() => void playGermanSpeech(targetGerman, profile.speechPlaybackRate)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] hover:bg-slate-200 dark:hover:bg-[#39393A] text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3] shrink-0"
                >
                  <Volume2 className="w-4 h-4 text-[#2563EB] dark:text-[#7DD3FC]" />
                  Listen to Model
                </button>
              </div>
            </div>

            <SpeechStatusBanner />

            {!useCustom && (
              <div className="p-3.5 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                <span className="font-semibold text-[#1F1F1F] dark:text-white">
                  Articulation Focus:{' '}
                </span>
                {activePrompt.focusTip}
              </div>
            )}

            <div className="pt-3 border-t border-slate-100 dark:border-[#39393A] space-y-4">
              {phase === 'idle' && (
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                    Use <span className="font-semibold text-[#1F1F1F] dark:text-white">Record Answer</span> for instant Web Speech API capture &amp; live waveform, or record WAV audio for playback review.
                  </div>
                  <div className="flex items-center gap-2.5 flex-wrap shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleStartRecordAnswer()}
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full brand-gradient text-white text-sm font-semibold shadow-xs hover:opacity-95 transition-opacity shrink-0"
                    >
                      <Mic className="w-4 h-4" />
                      Record Answer
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleStartWavRecording()}
                      className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] hover:border-[#2563EB]/60 text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3] transition-colors shrink-0"
                    >
                      <Mic className="w-3.5 h-3.5 text-[#F59E0B]" />
                      Record WAV Audio
                    </button>
                  </div>
                </div>
              )}

              {phase === 'speechRecording' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2.5 text-sm font-semibold text-[#1D4ED8] dark:text-[#7DD3FC]">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB] animate-ping" />
                      <span>Listening via Web Speech API (de-DE)...</span>
                    </div>
                    <span className="font-mono text-sm font-bold tabular-nums text-[#1F1F1F] dark:text-white">
                      00:{String(elapsedSec).padStart(2, '0')}
                    </span>
                  </div>

                  {renderVisualWaveform('Live audio waveform feedback during Web Speech recording')}

                  <div className="p-3.5 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] space-y-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#5F6368] dark:text-[#9AA0A6]">
                      Live Spoken German Transcript
                    </div>
                    <div className="text-sm font-medium text-[#1F1F1F] dark:text-white min-h-5">
                      {liveTranscript || interimTranscript ? (
                        <>
                          <span>{liveTranscript}</span>
                          {interimTranscript && (
                            <span className="text-[#5F6368] dark:text-[#9AA0A6] italic">
                              {liveTranscript ? ' ' : ''}
                              {interimTranscript}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-[#5F6368] dark:text-[#9AA0A6] italic">
                          Speak the German phrase clearly into your microphone...
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleStopRecordAnswer}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#2563EB] text-white text-sm font-semibold shadow-xs"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                      Stop &amp; Evaluate
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelRecordAnswer}
                      className="px-4 py-2.5 rounded-full border border-slate-200 dark:border-[#39393A] text-sm font-semibold text-[#5F6368] dark:text-[#9AA0A6]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {phase === 'recording' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2.5 text-sm font-semibold text-[#B45309] dark:text-[#FCD34D]">
                      <Mic className="w-4 h-4" />
                      <span>Recording German voice (WAV)...</span>
                    </div>
                    <span className="font-mono text-sm font-bold tabular-nums text-[#1F1F1F] dark:text-white">
                      00:{String(elapsedSec).padStart(2, '0')}
                    </span>
                  </div>

                  {renderVisualWaveform('Live audio waveform feedback during WAV voice recording')}

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => void handleStopWavRecording()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#2563EB] text-white text-sm font-semibold shadow-xs"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                      Stop Recording
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelWavRecording}
                      className="px-4 py-2.5 rounded-full border border-slate-200 dark:border-[#39393A] text-sm font-semibold text-[#5F6368] dark:text-[#9AA0A6]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {(phase === 'recordedReview' || phase === 'submitting') && recorded && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6]">
                    <span>Review Your Recording</span>
                    <span className="font-mono tabular-nums">
                      {(recorded.durationMs / 1000).toFixed(1)}s · 16 kHz WAV
                    </span>
                  </div>

                  <audio src={recorded.url} controls className="w-full h-10" />

                  <div className="flex items-center gap-3 flex-wrap">
                    <button
                      type="button"
                      disabled={phase === 'submitting'}
                      onClick={() => void handleSubmitAssessment()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full brand-gradient disabled:opacity-60 text-white text-sm font-semibold shadow-xs"
                    >
                      <Send className="w-4 h-4" />
                      {phase === 'submitting' ? 'Assessing Pronunciation...' : 'Submit for Assessment'}
                    </button>
                    <button
                      type="button"
                      disabled={phase === 'submitting'}
                      onClick={resetAttempt}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-slate-200 dark:border-[#39393A] text-sm font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Re-record
                    </button>
                  </div>
                </div>
              )}

              {phase === 'permissionDenied' && (
                <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 space-y-3">
                  <div className="flex items-start gap-2.5 text-amber-800 dark:text-amber-300">
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <div className="text-sm font-bold">Microphone Access Required</div>
                      <p className="text-xs leading-relaxed">{errorMessage}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() =>
                        void (lastAttemptMode === 'web-speech'
                          ? handleStartRecordAnswer()
                          : handleStartWavRecording())
                      }
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#2563EB] text-white text-xs font-semibold"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Retry Microphone
                    </button>
                    <button
                      type="button"
                      onClick={resetAttempt}
                      className="px-4 py-2 rounded-full border border-amber-300 dark:border-amber-700 text-xs font-semibold text-amber-900 dark:text-amber-200"
                    >
                      Back
                    </button>
                  </div>
                </div>
              )}

              {phase === 'error' && (
                <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 space-y-3">
                  <div className="flex items-start gap-2.5 text-red-700 dark:text-red-300">
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <div className="text-sm font-bold">Voice Capture Notice</div>
                      <p className="text-xs leading-relaxed">{errorMessage}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {recorded && (
                      <button
                        type="button"
                        onClick={() => void handleSubmitAssessment()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full brand-gradient text-white text-xs font-semibold"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Retry Submission
                      </button>
                    )}
                    {lastAttemptMode === 'web-speech' && !recorded && (
                      <button
                        type="button"
                        onClick={() => void handleStartWavRecording()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full brand-gradient text-white text-xs font-semibold"
                      >
                        <Mic className="w-3.5 h-3.5" />
                        Record WAV Audio Instead
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={resetAttempt}
                      className="px-4 py-2 rounded-full border border-red-200 dark:border-red-800 text-xs font-semibold text-red-700 dark:text-red-300"
                    >
                      Record Again
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {phase === 'assessed' && assessment && (
            <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-6 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-100 dark:border-[#39393A]">
                <div className="flex items-center gap-2.5">
                  {assessment.recognized ? (
                    <CheckCircle2 className="w-5 h-5 text-[#6DD58C] shrink-0" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
                  )}
                  <div>
                    <h3 className="text-base font-bold text-[#1F1F1F] dark:text-white">
                      {assessment.status === 'NoMatch'
                        ? 'No Speech Detected (0%)'
                        : 'Pronunciation Assessment Result'}
                    </h3>
                    <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                      Engine: {assessment.assessmentEngine} ·{' '}
                      {assessment.prosodySupported
                        ? 'Phoneme & prosody enabled'
                        : 'Word accuracy & completeness measured'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={resetAttempt}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] hover:bg-slate-200 dark:hover:bg-[#39393A] text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Practice Again
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314]">
                  <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">Word Match</div>
                  <div className="text-xl font-bold tabular-nums text-[#1D4ED8] dark:text-[#7DD3FC] mt-0.5">
                    {assessment.wordMatchScore}%
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314]">
                  <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">Completeness</div>
                  <div className="text-xl font-bold tabular-nums text-[#B45309] dark:text-[#FCD34D] mt-0.5">
                    {assessment.completenessScore}%
                  </div>
                </div>
                {assessment.pronunciationScore !== undefined && (
                  <div className="p-3.5 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314]">
                    <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">Azure PronScore</div>
                    <div className="text-xl font-bold tabular-nums text-[#1F1F1F] dark:text-white mt-0.5">
                      {assessment.pronunciationScore}%
                    </div>
                  </div>
                )}
                {assessment.fluencyScore !== undefined && (
                  <div className="p-3.5 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314]">
                    <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">Fluency</div>
                    <div className="text-xl font-bold tabular-nums text-[#1F1F1F] dark:text-white mt-0.5">
                      {assessment.fluencyScore}%
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#5F6368] dark:text-[#9AA0A6]">
                  Heard German Speech
                </div>
                <div className="p-3.5 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] text-sm font-medium text-[#1F1F1F] dark:text-white">
                  {assessment.recognizedText || '— (No recognizable German speech captured)'}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#5F6368] dark:text-[#9AA0A6]">
                  Word-by-Word Alignment
                </div>
                <div className="flex flex-wrap gap-2">
                  {assessment.words.map((w, idx) => (
                    <span
                      key={`${w.word}-${idx}`}
                      className={`px-3 py-1 rounded-full border text-xs font-semibold ${statusTextClass(w.status)}`}
                    >
                      {w.word}
                      {w.status === 'close' && w.heardWord ? ` (heard: ${w.heardWord})` : ''}
                      {w.status === 'missing' ? ' (missed)' : ''}
                      {w.status === 'extra' ? ' (extra)' : ''}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-[#2563EB]/8 dark:bg-[#2563EB]/12 border border-[#2563EB]/20 space-y-1">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-[#7DD3FC]">
                    English Feedback
                  </div>
                  <p className="text-xs text-[#1F1F1F] dark:text-[#E3E3E3] leading-relaxed">
                    {assessment.englishFeedback}
                  </p>
                </div>

                {isNonEnglish && (
                  <div className="p-4 rounded-2xl bg-[#F59E0B]/10 dark:bg-[#F59E0B]/15 border border-[#F59E0B]/25 space-y-1">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#B45309] dark:text-[#FCD34D]">
                      {nativeLang.name} Feedback
                    </div>
                    <p className="text-xs text-[#1F1F1F] dark:text-white leading-relaxed">
                      {assessment.nativeFeedback}
                    </p>
                  </div>
                )}
              </div>

              {assessment.focusSounds.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#5F6368] dark:text-[#9AA0A6]">
                    Next Focus Tips
                  </div>
                  <ul className="list-disc pl-5 text-xs text-[#5F6368] dark:text-[#9AA0A6] space-y-1">
                    {assessment.focusSounds.map((tip, i) => (
                      <li key={i}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
