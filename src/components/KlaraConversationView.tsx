import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Keyboard,
  Mic,
  RotateCcw,
  Send,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { KLARA_SCENARIOS } from '../data/seedData';
import {
  blobToBase64,
  classifyMicrophoneError,
  ContinuousMicController,
  createKlaraSpeechPipeline,
  playGermanSpeech,
  prefetchGermanSpeech,
  prewarmAudioEngine,
  stopActiveSpeech,
  type PipelinedSpeechSession,
  type RecordedAudioResult,
} from '../lib/audioRecorder';
import type { UserProfile } from '../lib/firestoreService';
import { findLanguageByCode } from '../lib/languages';
import { AudioSpeedControl, SpeechStatusBanner } from './AudioSpeedControl';
import { TutorAvatarCharacter } from './TutorAvatarCharacter';

interface KlaraConversationViewProps {
  profile: UserProfile;
  onIncrementStudyMinutes: (minutes: number) => Promise<void>;
  onChangeSpeechRate?: (rate: number) => void;
}

interface KlaraSuggestedReply {
  german: string;
  english: string;
}

interface KlaraMessage {
  id: string;
  role: 'user' | 'assistant';
  german: string;
  ipa?: string;
  english?: string;
  native?: string;
  coachingTitle?: string;
  coachingTip?: string;
  coachingNativeTip?: string;
  suggestedReplies?: KlaraSuggestedReply[];
  audioUrl?: string;
  isStreaming?: boolean;
}

const SCENARIO_VOCAB_HINTS: Record<string, Array<{ de: string; en: string }>> = {
  free_chat: [
    { de: 'Hallo! Mir geht es gut, danke.', en: 'Hello! I am doing well, thanks.' },
    { de: 'Wie geht es dir heute?', en: 'How are you today?' },
    { de: 'Das Wetter ist heute schön.', en: 'The weather is nice today.' },
    { de: 'Kannst du das bitte wiederholen?', en: 'Can you repeat that please?' },
  ],
  cafe: [
    { de: 'Ich hätte gern...', en: 'I would like...' },
    { de: 'einen Kaffee mit Milch', en: 'a coffee with milk' },
    { de: 'Die Rechnung, bitte.', en: 'The bill, please.' },
    { de: 'Stimmt so!', en: 'Keep the change!' },
  ],
  station: [
    { de: 'eine Hin- und Rückfahrt', en: 'a round-trip ticket' },
    { de: 'Auf welchem Gleis?', en: 'On which platform?' },
    { de: 'Hat der Zug Verspätung?', en: 'Is the train delayed?' },
    { de: 'Wann muss ich umsteigen?', en: 'When do I have to transfer?' },
  ],
  doctor: [
    { de: 'Ich möchte einen Termin.', en: 'I would like an appointment.' },
    { de: 'Mir tut der Kopf weh.', en: 'My head hurts.' },
    { de: 'Ich habe Fieber.', en: 'I have a fever.' },
    { de: 'Brauche ich ein Rezept?', en: 'Do I need a prescription?' },
  ],
  smalltalk: [
    { de: 'Wie geht es dir?', en: 'How are you?' },
    { de: 'In meiner Freizeit...', en: 'In my free time...' },
    { de: 'Das klingt spannend!', en: 'That sounds exciting!' },
    { de: 'Wollen wir einen Kaffee trinken?', en: 'Shall we grab a coffee?' },
  ],
};

export function KlaraConversationView({
  profile,
  onIncrementStudyMinutes,
  onChangeSpeechRate,
}: KlaraConversationViewProps) {
  const nativeLang = findLanguageByCode(profile.nativeLanguageCode);
  const isNonEnglish = nativeLang.code !== 'en';

  const [scenarioId, setScenarioId] = useState<string>(KLARA_SCENARIOS[0].id);
  const activeScenario = KLARA_SCENARIOS.find((s) => s.id === scenarioId) ?? KLARA_SCENARIOS[0];

  const [speed, setSpeed] = useState<number>(profile.speechPlaybackRate || 1.0);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [showTranslations, setShowTranslations] = useState(true);
  const [showKeyboard, setShowKeyboard] = useState(true);
  const [showVocabHints, setShowVocabHints] = useState(false);

  const [callSeconds, setCallSeconds] = useState(0);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [micLive, setMicLive] = useState(false);
  const [micState, setMicState] = useState<'listening' | 'paused' | 'stopped'>('stopped');
  const [micVolume, setMicVolume] = useState(0);
  const [transcribing, setTranscribing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [input, setInput] = useState('');

  const continuousMicRef = useRef<ContinuousMicController | null>(null);
  const utteranceHandlerRef = useRef<(audio: RecordedAudioResult) => Promise<void>>(async () => {});
  const createdAudioUrlsRef = useRef<string[]>([]);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const activePipelineRef = useRef<PipelinedSpeechSession | null>(null);
  const streamAbortRef = useRef<AbortController | null>(null);

  const revokeAllTrackedAudioUrls = () => {
    for (const url of createdAudioUrlsRef.current) {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // Ignore already-revoked object URLs
      }
    }
    createdAudioUrlsRef.current = [];
  };

  const stopActivePipelineAndSpeech = () => {
    streamAbortRef.current?.abort();
    streamAbortRef.current = null;
    activePipelineRef.current?.stop();
    activePipelineRef.current = null;
    stopActiveSpeech();
  };

  const buildInitialMessage = (sc: (typeof KLARA_SCENARIOS)[number]): KlaraMessage => ({
    id: `init_${sc.id}`,
    role: 'assistant',
    german: sc.starterGerman,
    ipa: sc.starterIpa,
    english: sc.starterEnglish,
    suggestedReplies: [...sc.suggestedReplies],
  });

  const [messages, setMessages] = useState<KlaraMessage[]>([buildInitialMessage(activeScenario)]);

  useEffect(() => {
    prewarmAudioEngine();
    const id = window.setInterval(() => setCallSeconds((s) => s + 1), 1000);
    return () => {
      window.clearInterval(id);
      stopActivePipelineAndSpeech();
      continuousMicRef.current?.stopAll();
      revokeAllTrackedAudioUrls();
    };
  }, []);

  useEffect(() => {
    if (!micLive || !continuousMicRef.current) return;
    const shouldPause = speakingMsgId !== null || loading || transcribing;
    continuousMicRef.current.setPaused(shouldPause);
  }, [micLive, speakingMsgId, loading, transcribing]);

  useEffect(() => {
    setSpeed(profile.speechPlaybackRate || 1.0);
  }, [profile.speechPlaybackRate]);

  useEffect(() => {
    void prefetchGermanSpeech([activeScenario.starterGerman], speed);
  }, [activeScenario.starterGerman, speed]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length, loading]);

  const handleSpeedChange = (nextRate: number) => {
    setSpeed(nextRate);
    onChangeSpeechRate?.(nextRate);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const speakMessage = async (msgId: string, text: string) => {
    prewarmAudioEngine();
    stopActivePipelineAndSpeech();
    setSpeakingMsgId(msgId);
    try {
      await playGermanSpeech(text, speed, () =>
        setSpeakingMsgId((curr) => (curr === msgId ? null : curr)),
      );
    } catch {
      setSpeakingMsgId((curr) => (curr === msgId ? null : curr));
    }
  };

  const handleSelectScenario = (nextId: string) => {
    const sc = KLARA_SCENARIOS.find((s) => s.id === nextId) ?? KLARA_SCENARIOS[0];
    stopActivePipelineAndSpeech();
    revokeAllTrackedAudioUrls();
    setSpeakingMsgId(null);
    setLoading(false);
    setScenarioId(nextId);
    setError(null);
    setCallSeconds(0);
    setMessages([buildInitialMessage(sc)]);
  };

  const sendTurn = async (textOverride?: string, audioUrl?: string) => {
    const msg = (textOverride ?? input).trim();
    if (!msg || loading) return;

    prewarmAudioEngine();
    stopActivePipelineAndSpeech();

    const userEntry: KlaraMessage = {
      id: `user_${Date.now()}`,
      role: 'user',
      german: msg,
      audioUrl,
    };

    const replyId = `klara_${Date.now() + 1}`;
    const streamingPlaceholder: KlaraMessage = {
      id: replyId,
      role: 'assistant',
      german: '',
      isStreaming: true,
    };

    const historyPayload = [...messages, userEntry].map((m) => ({
      role: m.role,
      german: m.german,
    }));

    setMessages((prev) => [...prev, userEntry, streamingPlaceholder]);
    if (!textOverride) setInput('');
    setLoading(true);
    setError(null);

    const streamController = new AbortController();
    streamAbortRef.current = streamController;

    const pipeline = autoSpeak
      ? createKlaraSpeechPipeline(speed, () => {
          setSpeakingMsgId((curr) => (curr === replyId ? null : curr));
          if (activePipelineRef.current === pipeline) {
            activePipelineRef.current = null;
          }
        })
      : null;

    if (pipeline) {
      activePipelineRef.current = pipeline;
    }

    let streamedSentenceCount = 0;
    let receivedDone = false;

    const applyCompleteReply = (data: {
      replyGerman: string;
      replyIpa?: string;
      replyEnglish?: string;
      replyNative?: string;
      coachingTitle?: string;
      coachingTip?: string;
      coachingNativeTip?: string;
      suggestedReplies?: KlaraSuggestedReply[];
    }) => {
      receivedDone = true;
      setMessages((prev) =>
        prev.map((m) =>
          m.id === replyId
            ? {
                ...m,
                german: data.replyGerman || m.german,
                ipa: data.replyIpa,
                english: data.replyEnglish,
                native: data.replyNative,
                coachingTitle: data.coachingTitle,
                coachingTip: data.coachingTip,
                coachingNativeTip: data.coachingNativeTip,
                suggestedReplies: data.suggestedReplies,
                isStreaming: false,
              }
            : m,
        ),
      );
      if (pipeline) {
        if (streamedSentenceCount === 0 && data.replyGerman) {
          setSpeakingMsgId(replyId);
          pipeline.pushSentence(data.replyGerman);
        }
        pipeline.finishStream();
      } else if (data.replyGerman) {
        void prefetchGermanSpeech([data.replyGerman], speed);
      }
    };

    try {
      const payload = {
        history: historyPayload,
        userMessage: msg,
        level: profile.level,
        scenario: `${activeScenario.title} — ${activeScenario.subtitle}`,
        nativeLanguageCode: nativeLang.code,
        nativeLanguageName: nativeLang.name,
      };

      const resp = await fetch('/api/conversation/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: streamController.signal,
      });

      const contentType = resp.headers.get('content-type') || '';
      if (!resp.ok || !resp.body || !contentType.includes('text/event-stream')) {
        // Fallback to non-streaming turn endpoint if streaming isn't available
        const fallbackResp = await fetch('/api/conversation/turn', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: streamController.signal,
        });
        const fallbackData = await fallbackResp.json();
        if (!fallbackResp.ok) {
          throw new Error(fallbackData.error || 'Conversation request failed.');
        }
        applyCompleteReply(fallbackData);
        await onIncrementStudyMinutes(1);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let sseBuffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        sseBuffer += decoder.decode(value, { stream: true });

        let boundaryIdx = sseBuffer.indexOf('\n\n');
        while (boundaryIdx !== -1) {
          const rawEvent = sseBuffer.slice(0, boundaryIdx);
          sseBuffer = sseBuffer.slice(boundaryIdx + 2);
          boundaryIdx = sseBuffer.indexOf('\n\n');

          let eventName = 'message';
          const dataLines: string[] = [];
          for (const line of rawEvent.split('\n')) {
            if (line.startsWith('event:')) {
              eventName = line.slice(6).trim();
            } else if (line.startsWith('data:')) {
              dataLines.push(line.slice(5).trim());
            }
          }

          if (dataLines.length === 0) continue;
          const parsedData = JSON.parse(dataLines.join('\n')) as Record<string, unknown>;

          if (eventName === 'de_delta') {
            const germanText = String(parsedData.germanText || '');
            if (germanText) {
              setMessages((prev) =>
                prev.map((m) => (m.id === replyId ? { ...m, german: germanText } : m)),
              );
            }
          } else if (eventName === 'de_sentence') {
            const sentence = String(parsedData.sentence || '').trim();
            if (sentence) {
              streamedSentenceCount += 1;
              if (pipeline) {
                setSpeakingMsgId(replyId);
                pipeline.pushSentence(sentence);
              } else {
                void prefetchGermanSpeech([sentence], speed);
              }
            }
          } else if (eventName === 'done') {
            applyCompleteReply(
              parsedData as unknown as Parameters<typeof applyCompleteReply>[0],
            );
          } else if (eventName === 'error') {
            throw new Error(String(parsedData.error || 'Streaming conversation failed.'));
          }
        }
      }

      if (!receivedDone && !streamController.signal.aborted) {
        pipeline?.finishStream();
      }
      await onIncrementStudyMinutes(1);
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      pipeline?.stop();
      setSpeakingMsgId((curr) => (curr === replyId ? null : curr));
      setMessages((prev) => prev.filter((m) => !(m.id === replyId && !m.german.trim())));
      setError(err instanceof Error ? err.message : 'Unable to send reply.');
    } finally {
      if (streamAbortRef.current === streamController) {
        streamAbortRef.current = null;
      }
      setLoading(false);
    }
  };

  utteranceHandlerRef.current = async (audio: RecordedAudioResult) => {
    if (transcribing || loading) {
      if (audio.url) URL.revokeObjectURL(audio.url);
      return;
    }
    let attachedToTurn = false;
    try {
      setTranscribing(true);
      const audioBase64 = await blobToBase64(audio.blob);
      const resp = await fetch('/api/speech/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          mimeType: audio.mimeType,
          languageHint: 'German or English',
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Could not transcribe voice.');
      }
      if (!data.hasSpeech || !data.transcript) {
        // Stay continuously listening without interrupting the user's mic stream
        return;
      }
      if (audio.url) {
        createdAudioUrlsRef.current.push(audio.url);
        attachedToTurn = true;
      }
      await sendTurn(data.transcript, audio.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Voice turn failed.');
    } finally {
      if (!attachedToTurn && audio.url) {
        URL.revokeObjectURL(audio.url);
      }
      setTranscribing(false);
    }
  };

  const handleToggleMic = async () => {
    setError(null);
    if (micLive) {
      continuousMicRef.current?.stopAll();
      continuousMicRef.current = null;
      setMicLive(false);
      setMicState('stopped');
      setMicVolume(0);
      return;
    }

    prewarmAudioEngine();
    stopActivePipelineAndSpeech();
    setSpeakingMsgId(null);
    const ctrl = new ContinuousMicController();
    continuousMicRef.current = ctrl;
    try {
      await ctrl.start({
        onVolumeLevel: (lvl) => setMicVolume(lvl),
        onStateChange: (st) => setMicState(st),
        onUtteranceReady: (audio) => {
          void utteranceHandlerRef.current(audio);
        },
      });
      setMicLive(true);
    } catch (err) {
      continuousMicRef.current = null;
      setMicLive(false);
      setMicState('stopped');
      const kind = classifyMicrophoneError(err);
      setError(
        kind === 'permission-denied'
          ? 'Microphone access was blocked. Allow microphone permission or type your reply below.'
          : kind === 'no-microphone'
            ? 'No microphone was detected on this device. You can type your reply below.'
            : 'Unable to start continuous live microphone in this browser. Type your reply below.',
      );
    }
  };

  const latestAssistant = [...messages].reverse().find((m) => m.role === 'assistant');
  const vocabHints = SCENARIO_VOCAB_HINTS[scenarioId] ?? SCENARIO_VOCAB_HINTS.free_chat;

  return (
    <div className="space-y-5">
      {/* Call Top Controls Bar */}
      <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#2563EB]/12 text-xs font-bold text-[#1D4ED8] dark:text-[#7DD3FC]">
              <span className="w-2 h-2 rounded-full bg-[#6DD58C] animate-pulse" />
              LIVE SESSION · <span className="font-mono tabular-nums">{formatTimer(callSeconds)}</span>
            </span>
            <span className="px-2.5 py-1 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] text-xs font-bold text-[#1F1F1F] dark:text-[#E3E3E3]">
              {profile.level}
            </span>
            <SpeechStatusBanner />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <AudioSpeedControl compact rate={speed} onChangeRate={handleSpeedChange} />

            <button
              type="button"
              onClick={() => setShowTranslations((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                showTranslations
                  ? 'bg-[#F1F3F4] dark:bg-[#282A2C] text-[#1F1F1F] dark:text-[#E3E3E3]'
                  : 'bg-[#2563EB] text-white'
              }`}
            >
              {showTranslations ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              {showTranslations ? 'Translations On' : 'German Only'}
            </button>

            <button
              type="button"
              onClick={() => {
                if (autoSpeak) {
                  activePipelineRef.current?.stop();
                  activePipelineRef.current = null;
                  stopActiveSpeech();
                  setSpeakingMsgId(null);
                }
                setAutoSpeak((v) => !v);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                autoSpeak
                  ? 'bg-[#F59E0B]/15 text-[#B45309] dark:text-[#FCD34D]'
                  : 'bg-[#F1F3F4] dark:bg-[#282A2C] text-[#5F6368] dark:text-[#9AA0A6]'
              }`}
            >
              {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              {autoSpeak ? 'Klara Voice On' : 'Voice Muted'}
            </button>

            <button
              type="button"
              onClick={() => handleSelectScenario(scenarioId)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-slate-200 dark:border-[#39393A] text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#1F1F1F] dark:hover:text-white"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restart
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {KLARA_SCENARIOS.map((sc) => {
            const active = sc.id === scenarioId;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => handleSelectScenario(sc.id)}
                className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#2563EB] text-white shadow-xs'
                    : 'bg-[#F1F3F4] dark:bg-[#282A2C] text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#1F1F1F] dark:hover:text-white'
                }`}
              >
                {sc.title}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Klara Live Animated Avatar & Voice Controls */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-6 shadow-xs flex flex-col items-center text-center space-y-4">
            <div className="space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#B45309] dark:text-[#FCD34D]">
                Active Scenario
              </div>
              <h1 className="text-lg font-bold text-[#1F1F1F] dark:text-white">
                {activeScenario.title}
              </h1>
              <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                {activeScenario.subtitle}
              </p>
            </div>

            <TutorAvatarCharacter
              persona="klara"
              isSpeaking={speakingMsgId !== null}
              isListening={micLive && micState === 'listening'}
              isThinking={loading || transcribing}
              size="lg"
            />

            {micLive && (
              <div className="w-full space-y-2">
                <div className="h-2 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] overflow-hidden">
                  <div
                    className="h-full brand-gradient transition-all duration-75"
                    style={{ width: `${Math.max(8, Math.round(micVolume * 100))}%` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-emerald-600 dark:text-[#6DD58C]">
                  <span>
                    {micState === 'paused'
                      ? 'Mic paused while Klara speaks...'
                      : 'Continuous Mic Active — speak anytime'}
                  </span>
                  <button
                    type="button"
                    onClick={() => continuousMicRef.current?.flushNow()}
                    disabled={transcribing || loading || micState === 'paused'}
                    className="px-3 py-1 rounded-full bg-[#2563EB] disabled:opacity-50 text-white text-[10px] font-bold"
                  >
                    Send Now
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setShowKeyboard((k) => !k)}
                aria-label="Toggle keyboard input"
                className="w-11 h-11 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] hover:bg-slate-200 dark:hover:bg-[#39393A] flex items-center justify-center text-[#5F6368] dark:text-[#E3E3E3]"
              >
                <Keyboard className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => void handleToggleMic()}
                aria-label={micLive ? 'Turn Mic Off' : 'Start Continuous Live Mic'}
                className={`w-16 h-16 rounded-full flex items-center justify-center text-white shadow-lg transition-all ${
                  micLive
                    ? 'bg-[#1F1F1F] dark:bg-white dark:text-[#1F1F1F] ring-4 ring-[#6DD58C]/40'
                    : 'brand-gradient ring-4 ring-[#2563EB]/25 hover:scale-105'
                }`}
              >
                {micLive ? <Square className="w-5 h-5 fill-current" /> : <Mic className="w-6 h-6" />}
              </button>

              <button
                type="button"
                onClick={() =>
                  latestAssistant && void speakMessage(latestAssistant.id, latestAssistant.german)
                }
                aria-label="Replay Klara last reply"
                className="w-11 h-11 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] hover:bg-slate-200 dark:hover:bg-[#39393A] flex items-center justify-center text-[#2563EB] dark:text-[#7DD3FC]"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
              {transcribing
                ? 'Transcribing your German/English voice...'
                : micLive
                  ? 'Live Mic ON · Auto-sends after pauses until you tap Turn Mic Off'
                  : 'Tap Mic to start continuous voice chat with Klara'}
            </div>
          </div>

          {/* Vocabulary Hint Card */}
          <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#1F1F1F] dark:text-white">
                <BookOpen className="w-4 h-4 text-[#2563EB] dark:text-[#7DD3FC]" />
                Stuck on a phrase?
              </div>
              <button
                type="button"
                onClick={() => setShowVocabHints((v) => !v)}
                className="px-3.5 py-1.5 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] text-[#1F1F1F] dark:text-[#E3E3E3] text-xs font-semibold"
              >
                {showVocabHints ? 'Hide Hints' : 'Vocab Hint'}
              </button>
            </div>

            {showVocabHints && (
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-[#39393A]">
                {vocabHints.map((h) => (
                  <button
                    key={h.de}
                    type="button"
                    onClick={() => setInput((prev) => (prev ? `${prev} ${h.de}` : h.de))}
                    className="w-full text-left p-2.5 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] hover:bg-slate-200 dark:hover:bg-[#282A2C] flex items-center justify-between gap-2"
                  >
                    <span className="text-xs font-bold text-[#1F1F1F] dark:text-white">
                      {h.de}
                    </span>
                    <span className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">{h.en}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Live Dialogue Transcript & Coaching */}
        <div className="lg:col-span-8 bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl shadow-xs flex flex-col overflow-hidden">
          <div className="p-5 sm:p-6 space-y-4 flex-1 max-h-[540px] overflow-y-auto">
            {messages.map((m) => (
              <div key={m.id} className="space-y-2.5">
                <div className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <span className="text-[11px] font-semibold text-[#5F6368] dark:text-[#9AA0A6] mb-1">
                    {m.role === 'user' ? 'You · Du' : 'Klara · Native AI Partner'}
                  </span>

                  <div
                    className={`max-w-xl rounded-3xl px-4 py-3.5 space-y-2 ${
                      m.role === 'user'
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] text-[#1F1F1F] dark:text-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="text-sm sm:text-base font-bold leading-snug">
                        {m.german || (m.isStreaming ? 'Klara spricht...' : '')}
                      </span>
                      {m.role === 'assistant' && (
                        <button
                          type="button"
                          aria-label={`Play Klara message: ${m.german}`}
                          onClick={() => void speakMessage(m.id, m.german)}
                          className={`p-2 rounded-full shrink-0 transition-colors ${
                            speakingMsgId === m.id
                              ? 'brand-gradient text-white'
                              : 'bg-white dark:bg-[#282A2C] text-[#2563EB] dark:text-[#7DD3FC] border border-slate-200 dark:border-[#39393A]'
                          }`}
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {m.audioUrl && (
                      <audio src={m.audioUrl} controls className="w-full h-8 pt-1" />
                    )}

                    {m.ipa && (
                      <div className="text-xs font-mono text-[#5F6368] dark:text-[#9AA0A6]">
                        {m.ipa}
                      </div>
                    )}

                    {showTranslations && m.english && (
                      <div className="p-2.5 rounded-2xl bg-white dark:bg-[#1E1F20] text-xs text-[#1F1F1F] dark:text-[#E3E3E3]">
                        <span className="font-bold mr-1.5 text-[#1D4ED8] dark:text-[#7DD3FC]">EN</span>
                        {m.english}
                      </div>
                    )}

                    {showTranslations && isNonEnglish && m.native && (
                      <div className="p-2.5 rounded-2xl bg-[#F59E0B]/12 dark:bg-[#F59E0B]/18 text-xs text-[#1F1F1F] dark:text-white">
                        <span className="font-bold mr-1.5 text-[#B45309] dark:text-[#FCD34D]">
                          {nativeLang.code.toUpperCase()}
                        </span>
                        {m.native}
                      </div>
                    )}
                  </div>
                </div>

                {m.role === 'assistant' && m.coachingTip && (
                  <div className="max-w-xl p-4 rounded-2xl brand-gradient-soft border border-[#2563EB]/25 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#1D4ED8] dark:text-[#7DD3FC]">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-[#6DD58C]" />
                      Grammar Tip · {m.coachingTitle || 'Gut gemacht!'}
                    </div>
                    <p className="text-xs text-[#1F1F1F] dark:text-[#E3E3E3] leading-relaxed">
                      {m.coachingTip}
                    </p>
                    {isNonEnglish && m.coachingNativeTip && (
                      <p className="text-xs font-medium text-[#B45309] dark:text-[#FCD34D] leading-relaxed">
                        {nativeLang.name}: {m.coachingNativeTip}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="text-xs font-medium text-[#B45309] dark:text-[#FCD34D]">
                Klara is thinking of her German reply...
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {latestAssistant?.suggestedReplies && latestAssistant.suggestedReplies.length > 0 && (
            <div className="px-5 py-3 border-t border-slate-100 dark:border-[#39393A] bg-[#F1F3F4]/70 dark:bg-[#131314]/80 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#5F6368] dark:text-[#9AA0A6]">
                Suggested Quick Replies
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {latestAssistant.suggestedReplies.map((sug) => (
                  <button
                    key={sug.german}
                    type="button"
                    disabled={loading}
                    onClick={() => void sendTurn(sug.german)}
                    className="text-left px-4 py-2.5 rounded-2xl bg-white dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] hover:border-[#2563EB] transition-colors"
                  >
                    <div className="text-xs font-bold text-[#1F1F1F] dark:text-white">
                      &ldquo;{sug.german}&rdquo;
                    </div>
                    {sug.english && (
                      <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6] truncate">
                        {sug.english}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="mx-5 my-2 p-3 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {showKeyboard && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendTurn();
              }}
              className="p-4 border-t border-slate-200 dark:border-[#39393A] flex items-center gap-3"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Write or speak in German or English (e.g. 'Hallo, how are you?')..."
                className="flex-1 rounded-full border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#282A2C] px-4 py-2.5 text-sm text-[#1F1F1F] dark:text-[#E3E3E3] placeholder:text-[#5F6368] dark:placeholder:text-[#9AA0A6] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/40"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full brand-gradient disabled:opacity-50 text-white text-sm font-semibold shrink-0 shadow-xs"
              >
                <Send className="w-4 h-4" />
                Send
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
