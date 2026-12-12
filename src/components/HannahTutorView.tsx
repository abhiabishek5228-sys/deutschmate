import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Lock, Mic, RotateCcw, Send, Square, Volume2 } from 'lucide-react';
import { GRAMMAR_TOPICS } from '../data/seedData';
import {
  blobToBase64,
  classifyMicrophoneError,
  playGermanSpeech,
  prefetchGermanSpeech,
  stopActiveSpeech,
  VoiceRecorderController,
} from '../lib/audioRecorder';
import { parseCefrLevel } from '../lib/courseUtils';
import type { UserProfile } from '../lib/firestoreService';
import { findLanguageByCode } from '../lib/languages';
import { AudioSpeedControl, SpeechStatusBanner } from './AudioSpeedControl';
import { TutorAvatarCharacter } from './TutorAvatarCharacter';

interface HannahTutorViewProps {
  profile: UserProfile;
  onIncrementStudyMinutes: (minutes: number) => Promise<void>;
  onChangeSpeechRate?: (rate: number) => void;
}

interface TutorAnswer {
  answerEnglish: string;
  answerNative: string;
  germanExample: string;
  germanExampleIpa: string;
  germanExampleEnglish: string;
  followUpSuggestions: string[];
}

const ARTICLE_SHIFTS = [
  {
    gender: 'Masculine (der)',
    base: 'der Mann',
    dotColor: 'bg-[#4285F4]',
    nom: 'der',
    nomEx: 'der Mann',
    akk: 'den',
    akkEx: 'den Mann',
    dat: 'dem',
    datEx: 'dem Mann',
    gen: 'des (+s)',
    genEx: 'des Mannes',
  },
  {
    gender: 'Neuter (das)',
    base: 'das Kind',
    dotColor: 'bg-[#6DD58C]',
    nom: 'das',
    nomEx: 'das Kind',
    akk: 'das',
    akkEx: 'das Kind',
    dat: 'dem',
    datEx: 'dem Kind',
    gen: 'des (+s)',
    genEx: 'des Kindes',
  },
  {
    gender: 'Feminine (die)',
    base: 'die Frau',
    dotColor: 'bg-[#9B72CB]',
    nom: 'die',
    nomEx: 'die Frau',
    akk: 'die',
    akkEx: 'die Frau',
    dat: 'der',
    datEx: 'der Frau',
    gen: 'der',
    genEx: 'der Frau',
  },
  {
    gender: 'Plural (die)',
    base: 'die Freunde',
    dotColor: 'bg-amber-500',
    nom: 'die',
    nomEx: 'die Freunde',
    akk: 'die',
    akkEx: 'die Freunde',
    dat: 'den +n',
    datEx: 'den Freunden',
    gen: 'der',
    genEx: 'der Freunde',
  },
];



interface HannahGateState {
  unlockedTopicIds: string[];
  completedTopicIds: string[];
}

function getHannahGateStorageKey(uid: string): string {
  return `deutschmate_hannah_gate_v1_${uid}`;
}

function loadHannahGateState(uid: string): HannahGateState {
  try {
    const raw = localStorage.getItem(getHannahGateStorageKey(uid));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<HannahGateState>;
      const unlocked = Array.isArray(parsed.unlockedTopicIds) && parsed.unlockedTopicIds.length > 0
        ? parsed.unlockedTopicIds
        : [GRAMMAR_TOPICS[0].id];
      return {
        unlockedTopicIds: unlocked.includes(GRAMMAR_TOPICS[0].id)
          ? unlocked
          : [GRAMMAR_TOPICS[0].id, ...unlocked],
        completedTopicIds: Array.isArray(parsed.completedTopicIds) ? parsed.completedTopicIds : [],
      };
    }
  } catch {
    // Ignore storage error
  }
  return {
    unlockedTopicIds: [GRAMMAR_TOPICS[0].id],
    completedTopicIds: [],
  };
}

export function HannahTutorView({
  profile,
  onIncrementStudyMinutes,
  onChangeSpeechRate,
}: HannahTutorViewProps) {
  const nativeLang = findLanguageByCode(profile.nativeLanguageCode);
  const isNonEnglish = nativeLang.code !== 'en';
  const userCefr = parseCefrLevel(profile.level);

  const [gateState, setGateState] = useState<HannahGateState>(() =>
    loadHannahGateState(profile.uid),
  );
  const [topicId, setTopicId] = useState(GRAMMAR_TOPICS[0].id);
  const [lockNotice, setLockNotice] = useState<string | null>(null);
  const [speed, setSpeed] = useState<number>(profile.speechPlaybackRate || 1.0);
  const [activityIdx, setActivityIdx] = useState(0);
  const [activityAnswers, setActivityAnswers] = useState<Record<string, number>>({});
  const [speakingTarget, setSpeakingTarget] = useState<string | null>(null);

  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [answer, setAnswer] = useState<TutorAnswer | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const recorderRef = useRef<VoiceRecorderController | null>(null);

  useEffect(() => {
    setGateState(loadHannahGateState(profile.uid));
  }, [profile.uid]);

  useEffect(() => {
    setSpeed(profile.speechPlaybackRate || 1.0);
  }, [profile.speechPlaybackRate]);

  useEffect(() => {
    return () => {
      stopActiveSpeech();
      recorderRef.current?.cancel();
    };
  }, []);

  const persistGateState = (next: HannahGateState) => {
    setGateState(next);
    try {
      localStorage.setItem(getHannahGateStorageKey(profile.uid), JSON.stringify(next));
    } catch {
      // Ignore quota failure
    }
  };

  const activeTopicIndex = Math.max(
    0,
    GRAMMAR_TOPICS.findIndex((t) => t.id === topicId),
  );
  const activeTopic = GRAMMAR_TOPICS[activeTopicIndex] ?? GRAMMAR_TOPICS[0];

  useEffect(() => {
    const texts = activeTopic.examples.map((ex) => ex.german);
    if (texts.length > 0) {
      void prefetchGermanSpeech(texts, speed);
    }
  }, [activeTopic, speed]);

  const speakExample = async (key: string, text: string) => {
    setSpeakingTarget(key);
    try {
      await playGermanSpeech(text, speed, () => {
        setSpeakingTarget((curr) => (curr === key ? null : curr));
      });
    } catch {
      setSpeakingTarget((curr) => (curr === key ? null : curr));
    }
  };

  const handleSpeedChange = (nextRate: number) => {
    setSpeed(nextRate);
    onChangeSpeechRate?.(nextRate);
  };

  const nextTopic = GRAMMAR_TOPICS[activeTopicIndex + 1] ?? null;
  const activities = activeTopic.activities;
  const currentActivity = activities[Math.min(activityIdx, activities.length - 1)];
  const selectedActivityChoice = activityAnswers[currentActivity.id];
  const allActivitiesAnswered = activities.every((a) => activityAnswers[a.id] !== undefined);
  const correctActivityCount = activities.filter(
    (a) => activityAnswers[a.id] === a.correctIndex,
  ).length;
  const requiredPassCount = Math.ceil(activities.length * 0.6);
  const passedCurrentGate = allActivitiesAnswered && correctActivityCount >= requiredPassCount;

  const levelGrammarGuidance =
    userCefr === 'A1'
      ? 'A1 Level Focus: Start with Nominativ fundamentals first, then progress into Akkusativ, Dativ & Genitiv basics.'
      : userCefr === 'A2'
        ? 'A2 Level Focus: Consolidate Dativ/Akkusativ shifts, Modalverben & Trennbare Verben across everyday sentences.'
        : `${userCefr} Level Focus: Refine all 4 German cases, subordinate word order & nuanced register.`;

  const askQuestion = async (overrideQ?: string) => {
    const q = (overrideQ ?? question).trim();
    if (!q || loading) return;
    setLoading(true);
    setError(null);

    try {
      const resp = await fetch('/api/tutor/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          topic: activeTopic.title,
          level: profile.level,
          nativeLanguageCode: nativeLang.code,
          nativeLanguageName: nativeLang.name,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Tutor request failed.');
      setAnswer(data as TutorAnswer);
      if (!overrideQ) setQuestion('');
      await onIncrementStudyMinutes(1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not contact Hannah.');
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceQuestion = async () => {
    setError(null);
    if (isRecording) {
      setIsRecording(false);
      if (!recorderRef.current) return;
      try {
        setTranscribing(true);
        const rec = await recorderRef.current.stop();
        const audioBase64 = await blobToBase64(rec.blob);
        const resp = await fetch('/api/speech/transcribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            audioBase64,
            mimeType: rec.mimeType,
            languageHint: `${nativeLang.name}, English, or German`,
          }),
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || 'Transcription failed.');
        if (!data.hasSpeech || !data.transcript) {
          setError('No speech detected. Speak clearly or type your grammar question below.');
          return;
        }
        setQuestion(data.transcript);
        await askQuestion(data.transcript);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Voice question failed.');
      } finally {
        setTranscribing(false);
      }
      return;
    }

    stopActiveSpeech();
    const ctrl = new VoiceRecorderController();
    recorderRef.current = ctrl;
    try {
      await ctrl.start();
      setIsRecording(true);
    } catch (err) {
      const kind = classifyMicrophoneError(err);
      setError(
        kind === 'permission-denied'
          ? 'Microphone permission denied. Please type your grammar question below.'
          : 'Microphone unavailable in this browser. Type your grammar question below.',
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Hannah Profile & Grammar Focus Header */}
      <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <TutorAvatarCharacter
              persona="hannah"
              isSpeaking={speakingTarget !== null}
              isThinking={loading || transcribing}
              size="md"
              showStatusPill={false}
            />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg font-bold text-[#1F1F1F] dark:text-white">
                  AI Tutor · Hannah
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#2563EB]/12 text-[#1D4ED8] dark:text-[#7DD3FC]">
                  {speakingTarget !== null ? 'Speaking...' : 'Grammar Coach'}
                </span>
              </div>
              <p className="text-xs text-[#B45309] dark:text-[#FCD34D] font-semibold">
                Active Grammatik Session · Standardhochdeutsch · {profile.level}
              </p>
            </div>
          </div>

          <AudioSpeedControl rate={speed} onChangeRate={handleSpeedChange} />
        </div>

        <div className="p-3.5 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] text-xs text-[#5F6368] dark:text-[#9AA0A6] flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong className="text-[#1F1F1F] dark:text-[#E3E3E3]">{levelGrammarGuidance}</strong>
          </span>
          <span className="font-semibold text-[#1D4ED8] dark:text-[#7DD3FC] tabular-nums">
            Unlocked: {gateState.unlockedTopicIds.length} / {GRAMMAR_TOPICS.length} Topics
          </span>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {GRAMMAR_TOPICS.map((topic, idx) => {
            const isUnlocked = gateState.unlockedTopicIds.includes(topic.id);
            const isCompleted = gateState.completedTopicIds.includes(topic.id);
            const isActive = topic.id === topicId;
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => {
                  if (!isUnlocked) {
                    const blocker = GRAMMAR_TOPICS[Math.max(0, idx - 1)];
                    setLockNotice(
                      `Complete all ${blocker.shortTitle} Activity Gate questions (${Math.ceil(blocker.activities.length * 0.6)}/${blocker.activities.length} correct) to unlock "${topic.shortTitle}".`,
                    );
                    return;
                  }
                  setLockNotice(null);
                  setTopicId(topic.id);
                  setActivityIdx(0);
                }}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-[#2563EB] text-white shadow-xs'
                    : isUnlocked
                      ? 'bg-[#F1F3F4] dark:bg-[#282A2C] text-[#1F1F1F] dark:text-[#E3E3E3] hover:bg-slate-200 dark:hover:bg-[#39393A]'
                      : 'bg-[#F1F3F4]/70 dark:bg-[#131314] text-[#5F6368] dark:text-[#9AA0A6] border border-dashed border-slate-300 dark:border-[#39393A]'
                }`}
              >
                {!isUnlocked ? (
                  <Lock className="w-3 h-3 shrink-0" />
                ) : isCompleted ? (
                  <CheckCircle2 className="w-3 h-3 text-[#6DD58C] shrink-0" />
                ) : null}
                <span>
                  {topic.shortTitle} · {topic.level}
                </span>
              </button>
            );
          })}
        </div>

        {lockNotice && (
          <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs font-medium text-amber-900 dark:text-amber-200">
            {lockNotice}
          </div>
        )}
        <SpeechStatusBanner />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Hannah Lesson Card, Matrix & Drill */}
        <div className="lg:col-span-7 space-y-5">
          {/* Hannah Voice Intro Bubble */}
          <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F59E0B]/15 text-[#B45309] dark:text-[#FCD34D] text-xs font-bold uppercase tracking-wider">
              {activeTopic.title}
            </div>
            <p className="text-sm text-[#1F1F1F] dark:text-[#E3E3E3] leading-relaxed">
              {activeTopic.summary}
            </p>
            <button
              type="button"
              onClick={() =>
                void speakExample('intro', activeTopic.examples[0]?.german || activeTopic.title)
              }
              className="w-full sm:w-auto inline-flex items-center gap-3 px-4 py-2 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] hover:bg-slate-200 dark:hover:bg-[#39393A] text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3] transition-colors"
            >
              <span className="w-7 h-7 rounded-full brand-gradient text-white flex items-center justify-center">
                <Volume2 className={`w-3.5 h-3.5 ${speakingTarget === 'intro' ? 'animate-pulse' : ''}`} />
              </span>
              Listen to Tutor Example ({activeTopic.examples[0]?.german})
            </button>
          </div>

          {/* Definite Article Shifts Matrix (on Akk/Dat) or Examples List */}
          <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#1F1F1F] dark:text-white">
                {topicId === 'all_cases' || topicId === 'akk_dat' || topicId === 'nominativ'
                  ? '4-Case German Article Matrix (Nom · Akk · Dat · Gen)'
                  : 'Key Patterns & Examples'}
              </h2>
              <span className="text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6]">
                Rule Matrix
              </span>
            </div>

            {topicId === 'all_cases' || topicId === 'akk_dat' || topicId === 'nominativ' ? (
              <div className="grid grid-cols-1 gap-3">
                {ARTICLE_SHIFTS.map((row) => (
                  <div
                    key={row.gender}
                    className="p-3.5 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] space-y-2.5"
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-[#1F1F1F] dark:text-white">
                      <span className="inline-flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${row.dotColor}`} />
                        {row.gender}
                      </span>
                      <span className="text-[#5F6368] dark:text-[#9AA0A6]">{row.base}</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                      <div className="p-2.5 rounded-xl bg-white dark:bg-[#1E1F20]">
                        <div className="text-[10px] font-bold uppercase text-[#5F6368] dark:text-[#9AA0A6]">
                          Nominativ
                        </div>
                        <div className="text-sm font-bold text-[#1A73E8] dark:text-[#A8C7FA]">{row.nom}</div>
                        <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
                          {row.nomEx}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white dark:bg-[#1E1F20]">
                        <div className="text-[10px] font-bold uppercase text-[#5F6368] dark:text-[#9AA0A6]">
                          Akkusativ
                        </div>
                        <div className="text-sm font-bold text-[#7E57C2] dark:text-[#9B72CB]">{row.akk}</div>
                        <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
                          {row.akkEx}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white dark:bg-[#1E1F20]">
                        <div className="text-[10px] font-bold uppercase text-[#5F6368] dark:text-[#9AA0A6]">
                          Dativ
                        </div>
                        <div className="text-sm font-bold text-amber-600 dark:text-amber-400">{row.dat}</div>
                        <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
                          {row.datEx}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white dark:bg-[#1E1F20]">
                        <div className="text-[10px] font-bold uppercase text-[#5F6368] dark:text-[#9AA0A6]">
                          Genitiv
                        </div>
                        <div className="text-sm font-bold text-emerald-700 dark:text-[#6DD58C]">
                          {row.gen}
                        </div>
                        <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
                          {row.genEx}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] font-mono text-xs text-[#1F1F1F] dark:text-[#E3E3E3]">
                {activeTopic.rulePattern}
              </div>
            )}

            <div className="divide-y divide-slate-100 dark:divide-[#39393A] pt-1">
              {activeTopic.examples.map((ex, idx) => (
                <div key={idx} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-[#1F1F1F] dark:text-white">
                      {ex.german}
                    </div>
                    <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">{ex.english}</div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Play ${ex.german}`}
                    onClick={() => void speakExample(`ex-${idx}`, ex.german)}
                    className="p-2 rounded-full text-[#2563EB] dark:text-[#7DD3FC] hover:bg-[#F1F3F4] dark:hover:bg-[#282A2C] shrink-0"
                  >
                    <Volume2 className={`w-4 h-4 ${speakingTarget === `ex-${idx}` ? 'animate-pulse' : ''}`} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* English Formula Insight */}
          <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-5 shadow-xs space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-[#7DD3FC]">
              Grammar Tip · English Reference Formula
            </div>
            <p className="text-xs text-[#5F6368] dark:text-[#E3E3E3] leading-relaxed">
              {activeTopic.englishInsight}
            </p>
          </div>

          {/* Topic Unlock Activity Gate */}
          <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-[#7DD3FC]">
                Topic Activity Gate · Activity {activityIdx + 1} of {activities.length}
              </div>
              <div className="flex items-center gap-1.5">
                {activities.map((act, i) => {
                  const chosen = activityAnswers[act.id];
                  const isDone = chosen !== undefined;
                  const isRight = chosen === act.correctIndex;
                  return (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => setActivityIdx(i)}
                      className={`w-7 h-7 rounded-full text-xs font-bold tabular-nums transition-colors ${
                        i === activityIdx
                          ? 'bg-[#2563EB] text-white'
                          : isDone
                            ? isRight
                              ? 'bg-emerald-100 dark:bg-[#6DD58C]/20 text-emerald-700 dark:text-[#6DD58C]'
                              : 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300'
                            : 'bg-[#F1F3F4] dark:bg-[#282A2C] text-[#5F6368] dark:text-[#9AA0A6]'
                      }`}
                    >
                      {i + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="text-base font-bold text-[#1F1F1F] dark:text-white">
              {currentActivity.sentence}
            </div>
            <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
              {currentActivity.english}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              {currentActivity.options.map((opt, idx) => {
                const answered = selectedActivityChoice !== undefined;
                const isCorrect = idx === currentActivity.correctIndex;
                const isChosen = selectedActivityChoice === idx;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      const updated = { ...activityAnswers, [currentActivity.id]: idx };
                      setActivityAnswers(updated);
                      const nowAll = activities.every((a) => updated[a.id] !== undefined);
                      const nowCorrect = activities.filter(
                        (a) => updated[a.id] === a.correctIndex,
                      ).length;
                      if (nowAll && nowCorrect >= requiredPassCount) {
                        const unlocked = gateState.unlockedTopicIds.slice();
                        if (nextTopic && !unlocked.includes(nextTopic.id)) {
                          unlocked.push(nextTopic.id);
                        }
                        const completed = gateState.completedTopicIds.includes(activeTopic.id)
                          ? gateState.completedTopicIds
                          : [...gateState.completedTopicIds, activeTopic.id];
                        persistGateState({
                          unlockedTopicIds: unlocked,
                          completedTopicIds: completed,
                        });
                        setLockNotice(null);
                      }
                    }}
                    className={`py-2.5 px-4 rounded-full border text-xs font-bold transition-colors ${
                      !answered
                        ? 'bg-[#F1F3F4] dark:bg-[#131314] border-slate-200 dark:border-[#39393A] text-[#1F1F1F] dark:text-[#E3E3E3] hover:border-[#2563EB]'
                        : isCorrect
                          ? 'bg-emerald-50 dark:bg-[#6DD58C]/15 border-[#6DD58C] text-emerald-700 dark:text-[#6DD58C]'
                          : isChosen
                            ? 'bg-red-50 dark:bg-red-950/50 border-red-500 text-red-700 dark:text-red-300'
                            : 'bg-[#F1F3F4] dark:bg-[#131314] border-slate-200 dark:border-[#39393A] opacity-55'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {selectedActivityChoice !== undefined && (
              <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-[#6DD58C]/10 border border-emerald-200 dark:border-[#6DD58C]/30 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-[#6DD58C]">
                    <CheckCircle2 className="w-4 h-4" />
                    {selectedActivityChoice === currentActivity.correctIndex
                      ? 'Ausgezeichnet!'
                      : 'Review the pattern'}
                  </div>
                  {activityIdx < activities.length - 1 && (
                    <button
                      type="button"
                      onClick={() => setActivityIdx((i) => Math.min(activities.length - 1, i + 1))}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#2563EB] text-white text-xs font-semibold"
                    >
                      Next Activity <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <p className="text-xs text-[#1F1F1F] dark:text-[#E3E3E3] leading-relaxed">
                  {currentActivity.explanation}
                </p>
              </div>
            )}

            {allActivitiesAnswered && (
              <div className="pt-2 border-t border-slate-100 dark:border-[#39393A] flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]">
                  Gate Score: <span className="tabular-nums font-bold">{correctActivityCount}/{activities.length}</span>{' '}
                  {passedCurrentGate
                    ? '— Topic Completed!'
                    : `— Need ${requiredPassCount}/${activities.length} to unlock next topic`}
                </div>
                <div className="flex items-center gap-2">
                  {!passedCurrentGate && (
                    <button
                      type="button"
                      onClick={() => {
                        const cleared = { ...activityAnswers };
                        activities.forEach((a) => {
                          delete cleared[a.id];
                        });
                        setActivityAnswers(cleared);
                        setActivityIdx(0);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-200 dark:border-[#39393A] text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Retry Activities
                    </button>
                  )}
                  {passedCurrentGate && nextTopic && (
                    <button
                      type="button"
                      onClick={() => {
                        setTopicId(nextTopic.id);
                        setActivityIdx(0);
                        setLockNotice(null);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full brand-gradient text-white text-xs font-semibold shadow-xs"
                    >
                      Unlock & Open {nextTopic.shortTitle}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Interactive Hannah Q&A (Voice + Text) */}
        <div className="lg:col-span-5 bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-6 shadow-xs space-y-4 h-fit">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[#1F1F1F] dark:text-white">
              Ask Hannah Anything
            </h2>
            <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
              Ask by voice or text in English{isNonEnglish ? ` or ${nativeLang.name}` : ''}. Answers always show English{isNonEnglish ? ` + ${nativeLang.name}` : ''} and German audio.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void askQuestion();
            }}
            className="space-y-3"
          >
            <textarea
              rows={3}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={`Ask Hannah about ${activeTopic.shortTitle} in English${isNonEnglish ? ` or ${nativeLang.name}` : ''}...`}
              className="w-full rounded-2xl border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#131314] px-4 py-3 text-sm text-[#1F1F1F] dark:text-[#E3E3E3] placeholder:text-[#5F6368] dark:placeholder:text-[#9AA0A6] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/40"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={transcribing || loading}
                onClick={() => void handleVoiceQuestion()}
                aria-label={isRecording ? 'Stop voice question' : 'Ask Hannah with microphone'}
                className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full border text-xs font-semibold transition-colors shrink-0 ${
                  isRecording
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-[#F1F3F4] dark:bg-[#282A2C] border-slate-200 dark:border-[#39393A] text-[#1F1F1F] dark:text-[#E3E3E3] hover:opacity-90'
                }`}
              >
                {isRecording ? <Square className="w-3.5 h-3.5 fill-current" /> : <Mic className="w-4 h-4 text-[#2563EB] dark:text-[#7DD3FC]" />}
                {transcribing ? 'Transcribing...' : isRecording ? 'Stop' : 'Speak'}
              </button>

              <button
                type="submit"
                disabled={loading || !question.trim()}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full brand-gradient disabled:opacity-50 text-white text-sm font-semibold shadow-xs"
              >
                <Send className="w-4 h-4" />
                {loading ? 'Hannah is explaining...' : 'Ask Hannah'}
              </button>
            </div>
          </form>

          <div className="flex flex-wrap gap-1.5">
            {[
              'Explain all 4 German cases simply',
              "When do I use 'dem' vs 'den'?",
              'How does Genitiv work at A1-A2?',
              'How to talk about weather & time?',
            ].map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => {
                  setQuestion(prompt);
                  void askQuestion(prompt);
                }}
                className="px-3 py-1.5 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] hover:bg-slate-200 dark:hover:bg-[#39393A] text-[11px] font-medium text-[#1F1F1F] dark:text-[#E3E3E3] transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>

          {error && (
            <div className="p-3 rounded-2xl bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {answer && (
            <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-[#39393A]">
              <div className="space-y-1 p-3.5 rounded-2xl bg-[#2563EB]/8 dark:bg-[#2563EB]/12 border border-[#2563EB]/20">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-[#7DD3FC]">
                  English Explanation
                </div>
                <p className="text-xs text-[#1F1F1F] dark:text-[#E3E3E3] leading-relaxed">
                  {answer.answerEnglish}
                </p>
              </div>

              {isNonEnglish && (
                <div className="space-y-1 p-3.5 rounded-2xl bg-[#F59E0B]/10 dark:bg-[#F59E0B]/15 border border-[#F59E0B]/25">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#B45309] dark:text-[#FCD34D]">
                    {nativeLang.name} Explanation
                  </div>
                  <p className="text-xs text-[#1F1F1F] dark:text-white leading-relaxed">
                    {answer.answerNative}
                  </p>
                </div>
              )}

              {answer.germanExample && (
                <div className="p-3.5 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] flex items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold text-[#1F1F1F] dark:text-white">
                      {answer.germanExample}
                    </div>
                    {answer.germanExampleIpa && (
                      <div className="text-[11px] font-mono text-[#5F6368] dark:text-[#9AA0A6]">
                        {answer.germanExampleIpa}
                      </div>
                    )}
                    <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                      {answer.germanExampleEnglish}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Listen to Hannah example"
                    onClick={() => void speakExample('qa-example', answer.germanExample)}
                    className="p-2 rounded-full text-[#2563EB] dark:text-[#7DD3FC] hover:bg-slate-200 dark:hover:bg-[#282A2C] shrink-0"
                  >
                    <Volume2 className={`w-4 h-4 ${speakingTarget === 'qa-example' ? 'animate-pulse' : ''}`} />
                  </button>
                </div>
              )}

              {answer.followUpSuggestions?.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <div className="text-[11px] font-semibold text-[#5F6368] dark:text-[#9AA0A6]">
                    Suggested follow-ups
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {answer.followUpSuggestions.map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => {
                          setQuestion(f);
                          void askQuestion(f);
                        }}
                        className="px-3 py-1.5 rounded-full border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#282A2C] text-[11px] font-medium text-[#1F1F1F] dark:text-[#E3E3E3] hover:border-[#2563EB]"
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
