import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  BookmarkPlus,
  Check,
  Copy,
  Globe,
  Mic,
  MicOff,
  RotateCcw,
  Star,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { playGermanSpeech, prefetchGermanSpeech } from '../lib/audioRecorder';
import type { TranslationRecord, UserProfile, VocabularyWord } from '../lib/firestoreService';
import { findLanguageByCode } from '../lib/languages';
import { validateTranslationInput } from '../lib/validation';
import { AudioSpeedControl, SpeechStatusBanner } from './AudioSpeedControl';

interface SmartTranslatorViewProps {
  profile: UserProfile;
  history: TranslationRecord[];
  onOpenLanguagePicker: () => void;
  onSaveTranslation: (
    entry: Omit<TranslationRecord, 'id' | 'uid' | 'createdAtMs'>,
  ) => Promise<void>;
  onToggleFavorite: (id: string, nextFav: boolean) => Promise<void>;
  onDeleteTranslation: (id: string) => Promise<void>;
  onSaveToVocabulary: (
    word: Omit<VocabularyWord, 'id' | 'uid' | 'updatedAtMs'>,
  ) => Promise<void>;
  onIncrementStudyMinutes: (minutes: number) => Promise<void>;
  onChangeSpeechRate?: (rate: number) => void;
}

interface SpeechRecLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function SmartTranslatorView({
  profile,
  history,
  onOpenLanguagePicker,
  onSaveTranslation,
  onToggleFavorite,
  onDeleteTranslation,
  onSaveToVocabulary,
  onIncrementStudyMinutes,
  onChangeSpeechRate,
}: SmartTranslatorViewProps) {
  const nativeLang = findLanguageByCode(profile.nativeLanguageCode);
  const isNonEnglish = nativeLang.code !== 'en';

  const [sourceInput, setSourceInput] = useState('das Frühstück');
  const [direction, setDirection] = useState<'auto' | 'en-to-de' | 'de-to-en'>('auto');
  const [speed, setSpeed] = useState<number>(profile.speechPlaybackRate || 1.0);
  const [compareMode, setCompareMode] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<'all' | 'starred'>('all');
  const [loading, setLoading] = useState(false);
  const [retryStatus, setRetryStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorRetryable, setErrorRetryable] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savedVocabNotice, setSavedVocabNotice] = useState(false);
  const [dictating, setDictating] = useState(false);
  const [dictationNotice, setDictationNotice] = useState<string | null>(null);
  const translateAttemptIdRef = useRef(0);
  const [activeResult, setActiveResult] = useState<
    (Omit<TranslationRecord, 'id' | 'uid' | 'createdAtMs'> & {
      detectedDirection?: 'en-to-de' | 'de-to-en';
      inputText?: string;
    }) | null
  >(null);

  useEffect(() => {
    setSpeed(profile.speechPlaybackRate || 1.0);
  }, [profile.speechPlaybackRate]);

  useEffect(() => {
    return () => {
      translateAttemptIdRef.current += 1;
    };
  }, []);

  useEffect(() => {
    if (activeResult?.sourceGerman) {
      const clips = [activeResult.sourceGerman];
      if (activeResult.exampleGerman) clips.push(activeResult.exampleGerman);
      void prefetchGermanSpeech(clips, speed);
    }
  }, [activeResult?.sourceGerman, activeResult?.exampleGerman, speed]);

  const handleSpeedChange = (nextRate: number) => {
    setSpeed(nextRate);
    onChangeSpeechRate?.(nextRate);
  };

  const runTranslate = async (textOverride?: string) => {
    const candidate = textOverride ?? sourceInput;
    const validationErr = validateTranslationInput(candidate);
    if (validationErr) {
      setError(validationErr);
      setErrorRetryable(false);
      return;
    }

    const requestToken = ++translateAttemptIdRef.current;
    setLoading(true);
    setError(null);
    setErrorRetryable(false);
    setRetryStatus(null);
    setSavedVocabNotice(false);

    const maxAutoAttempts = 3;
    try {
      for (let attempt = 1; attempt <= maxAutoAttempts; attempt += 1) {
        if (translateAttemptIdRef.current !== requestToken) return;

        const resp = await fetch('/api/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            germanText: candidate.trim(),
            direction,
            targetLanguageCode: nativeLang.code,
            targetLanguageName: nativeLang.name,
            includeTransliteration:
              profile.useManglishTransliteration || nativeLang.code !== 'en',
          }),
        });

        let data: Record<string, unknown> = {};
        try {
          data = (await resp.json()) as Record<string, unknown>;
        } catch {
          data = {};
        }

        const isTransient =
          resp.status === 429 ||
          resp.status === 503 ||
          resp.status === 502 ||
          resp.status === 504 ||
          Boolean(data.retryable);

        if (!resp.ok) {
          if (isTransient && attempt < maxAutoAttempts) {
            const waitSec = Math.min(5, Math.max(2, Number(data.retryAfterSeconds) || 3));
            for (let rem = waitSec; rem >= 1; rem -= 1) {
              if (translateAttemptIdRef.current !== requestToken) return;
              setRetryStatus(
                `Translation service is busy due to high demand — retrying automatically in ${rem}s (attempt ${attempt + 1}/${maxAutoAttempts})...`,
              );
              await new Promise((r) => setTimeout(r, 1000));
            }
            setRetryStatus(null);
            continue;
          }
          setErrorRetryable(isTransient);
          throw new Error(
            String(
              data.error ||
                (isTransient
                  ? 'Translation service is temporarily busy due to high demand.'
                  : 'Translation request failed.'),
            ),
          );
        }

        if (translateAttemptIdRef.current !== requestToken) return;

        const nextEntry: Omit<TranslationRecord, 'id' | 'uid' | 'createdAtMs'> = {
          sourceGerman: String(data.sourceGerman || candidate.trim()),
          phonetic: String(data.phonetic || ''),
          english: String(data.english || ''),
          englishGrammarNote: String(data.englishGrammarNote || ''),
          nativeLanguageCode: String(data.nativeLanguageCode || nativeLang.code),
          nativeLanguageName: String(data.nativeLanguageName || nativeLang.name),
          nativeTranslation: String(data.nativeTranslation || data.english || ''),
          nativeTransliteration: String(data.nativeTransliteration || ''),
          nativeCulturalNote: String(data.nativeCulturalNote || ''),
          exampleGerman: String(data.exampleGerman || ''),
          exampleEnglish: String(data.exampleEnglish || ''),
          exampleNative: String(data.exampleNative || ''),
          isFavorite: false,
        };

        setActiveResult({
          ...nextEntry,
          detectedDirection:
            data.detectedDirection === 'en-to-de' || data.detectedDirection === 'de-to-en'
              ? data.detectedDirection
              : undefined,
          inputText: String(data.inputText || candidate.trim()),
        });
        await onSaveTranslation(nextEntry);
        await onIncrementStudyMinutes(1);
        return;
      }
    } catch (err) {
      if (translateAttemptIdRef.current !== requestToken) return;
      const msg = err instanceof Error ? err.message : 'Unable to translate right now.';
      if (/503|429|demand|busy|fetch|network/i.test(msg)) {
        setErrorRetryable(true);
      }
      setError(msg);
    } finally {
      if (translateAttemptIdRef.current === requestToken) {
        setRetryStatus(null);
        setLoading(false);
      }
    }
  };

  const handleDictateGerman = () => {
    setDictationNotice(null);
    const SpeechRecCtor =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecLike }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecLike })
        .webkitSpeechRecognition;

    if (!SpeechRecCtor) {
      setDictationNotice(
        'Voice dictation requires browser SpeechRecognition support. Type German text directly or use Pronunciation Practice for microphone recording.',
      );
      return;
    }

    try {
      const rec = new SpeechRecCtor();
      rec.lang = 'de-DE';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setDictating(true);
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript || '';
        if (transcript.trim()) {
          setSourceInput(transcript.trim());
        }
        setDictating(false);
      };
      rec.onerror = () => {
        setDictating(false);
        setDictationNotice('Could not capture German voice input. Check microphone access or type directly.');
      };
      rec.onend = () => setDictating(false);
      rec.start();
    } catch {
      setDictating(false);
      setDictationNotice('Voice dictation is unavailable in this browser.');
    }
  };

  const handleCopy = async () => {
    if (!activeResult) return;
    const lines = [
      `German: ${activeResult.sourceGerman}`,
      `English: ${activeResult.english}`,
      isNonEnglish ? `${activeResult.nativeLanguageName}: ${activeResult.nativeTranslation}` : null,
      activeResult.exampleGerman ? `Example (DE): ${activeResult.exampleGerman}` : null,
      activeResult.exampleEnglish ? `Example (EN): ${activeResult.exampleEnglish}` : null,
      isNonEnglish && activeResult.exampleNative
        ? `Example (${activeResult.nativeLanguageName}): ${activeResult.exampleNative}`
        : null,
    ].filter(Boolean);
    await navigator.clipboard.writeText(lines.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleAddVocab = async () => {
    if (!activeResult) return;
    const lowered = activeResult.sourceGerman.trim().toLowerCase();
    const article = lowered.startsWith('der ')
      ? 'der'
      : lowered.startsWith('die ')
        ? 'die'
        : lowered.startsWith('das ')
          ? 'das'
          : '';
    await onSaveToVocabulary({
      german: activeResult.sourceGerman,
      article,
      plural: '',
      ipa: activeResult.phonetic,
      english: activeResult.english,
      nativeLanguageCode: activeResult.nativeLanguageCode,
      nativeMeaning: activeResult.nativeTranslation,
      exampleGerman: activeResult.exampleGerman,
      exampleEnglish: activeResult.exampleEnglish,
      exampleNative: activeResult.exampleNative,
      category: 'Translator',
      level: 'A1',
      isVerb: false,
      isFavorite: false,
      isLearned: false,
      needsPractice: true,
    });
    setSavedVocabNotice(true);
    setTimeout(() => setSavedVocabNotice(false), 2400);
  };

  const filteredHistory = history.filter((item) =>
    historyFilter === 'starred' ? item.isFavorite : true,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-[#1F1F1F] dark:text-white">
            Smart Bilingual Translator
          </h1>
          <p className="text-sm text-[#5F6368] dark:text-[#9AA0A6]">
            German ↔ English{isNonEnglish ? ` + ${nativeLang.name}` : ''} translation with IPA, grammar notes &amp; voice playback.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenLanguagePicker}
          className="inline-flex items-center gap-2 self-start sm:self-auto px-4 py-2 rounded-full bg-white dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] hover:border-[#2563EB]/60 text-sm font-semibold text-[#1F1F1F] dark:text-[#E3E3E3] shadow-xs transition-colors"
        >
          <Globe className="w-4 h-4 text-[#2563EB] dark:text-[#7DD3FC]" />
          <span>
            {nativeLang.flag} German ↔ EN{isNonEnglish ? ` + ${nativeLang.name}` : ''}
          </span>
        </button>
      </div>

      <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="inline-flex items-center rounded-full border border-slate-200 dark:border-[#39393A] p-1 bg-[#F1F3F4] dark:bg-[#282A2C]">
            {([
              { id: 'auto', label: 'Auto Detect' },
              { id: 'en-to-de', label: 'English → German' },
              { id: 'de-to-en', label: 'Deutsch → English' },
            ] as const).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDirection(opt.id)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-full transition-colors ${
                  direction === opt.id
                    ? 'bg-[#2563EB] text-white shadow-xs'
                    : 'text-[#5F6368] dark:text-[#C4C7C5] hover:text-[#1F1F1F] dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <AudioSpeedControl compact rate={speed} onChangeRate={handleSpeedChange} />

            <button
              type="button"
              onClick={handleDictateGerman}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-semibold transition-colors ${
                dictating
                  ? 'brand-gradient border-transparent text-white'
                  : 'border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#282A2C] text-[#1F1F1F] dark:text-[#E3E3E3] hover:border-[#2563EB]/60'
              }`}
            >
              {dictating ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#7DD3FC]" />}
              {dictating ? 'Listening...' : 'Voice'}
            </button>
          </div>
        </div>
        <SpeechStatusBanner />

        {/* Source Input Well */}
        <div className="rounded-2xl border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#131314] p-4 space-y-2 focus-within:ring-2 focus-within:ring-[#2563EB]/30 focus-within:border-[#2563EB]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-[#7DD3FC]">
              SOURCE • DEUTSCH / ENGLISH
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono tabular-nums text-[#5F6368] dark:text-[#9AA0A6]">
                {sourceInput.length} / 500
              </span>
              {sourceInput.length > 0 && (
                <button
                  type="button"
                  aria-label="Clear source input"
                  onClick={() => setSourceInput('')}
                  className="p-1 rounded-full text-[#5F6368] dark:text-[#9AA0A6] hover:bg-slate-200 dark:hover:bg-[#282A2C] hover:text-[#1F1F1F] dark:hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <textarea
            rows={3}
            maxLength={500}
            value={sourceInput}
            onChange={(e) => setSourceInput(e.target.value)}
            placeholder="Type German or English, e.g. das Frühstück OR Good morning, I would like a coffee..."
            className="w-full bg-transparent text-base text-[#1F1F1F] dark:text-white placeholder:text-[#5F6368] dark:placeholder:text-[#9AA0A6] focus:outline-none resize-none"
          />
        </div>

        {dictationNotice && (
          <p className="text-xs text-amber-700 dark:text-amber-300">{dictationNotice}</p>
        )}

        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            {[
              'das Frühstück',
              'Good morning, I would like a coffee',
              'Where is the train station?',
              'Ich hätte gern einen Kaffee',
            ].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setSourceInput(sample);
                  void runTranslate(sample);
                }}
                className="px-3.5 py-1.5 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] hover:bg-slate-200 dark:hover:bg-[#39393A] text-xs font-medium text-[#1F1F1F] dark:text-[#E3E3E3] transition-colors"
              >
                {sample}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => void runTranslate()}
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full brand-gradient disabled:opacity-60 text-white text-sm font-semibold shadow-sm hover:opacity-95 transition-opacity"
          >
            {loading ? (retryStatus ? 'Waiting to Retry...' : 'Translating...') : 'Translate'}
          </button>
        </div>

        {retryStatus && (
          <div
            role="status"
            aria-live="polite"
            className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-xs font-medium text-amber-800 dark:text-amber-200 flex items-center gap-2"
          >
            <RotateCcw className="w-3.5 h-3.5 animate-spin shrink-0" />
            <span>{retryStatus}</span>
          </div>
        )}

        {error && (
          <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-300 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-red-700 dark:text-red-300">
                    {error}
                  </div>
                  {errorRetryable && (
                    <p className="text-[11px] text-red-600/90 dark:text-red-200/80">
                      Tip: Shorten long sentences or retry in a few seconds. You can also browse saved phrases below or review offline Vocabulary cards while demand settles.
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void runTranslate()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-[#282A2C] border border-red-300 dark:border-red-700 text-xs font-semibold text-red-700 dark:text-red-200 hover:opacity-90 shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Retry Now
              </button>
            </div>
          </div>
        )}
      </div>

      {activeResult && (
        <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-6 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-4 border-b border-slate-100 dark:border-[#39393A]">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider brand-gradient-text">
                <span>
                  {activeResult.detectedDirection === 'en-to-de'
                    ? `English → German${isNonEnglish ? ` + ${activeResult.nativeLanguageName}` : ''}`
                    : `Deutsch → English${isNonEnglish ? ` + ${activeResult.nativeLanguageName}` : ''}`}
                </span>
              </div>
              <div className="text-2xl font-bold text-[#1F1F1F] dark:text-white">
                {activeResult.sourceGerman}
              </div>
              {activeResult.phonetic && (
                <div className="text-xs font-mono text-[#5F6368] dark:text-[#9AA0A6]">
                  {activeResult.phonetic}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => void playGermanSpeech(activeResult.sourceGerman, speed)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] hover:bg-slate-200 dark:hover:bg-[#39393A] text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3] transition-colors"
              >
                <Volume2 className="w-4 h-4 text-[#2563EB] dark:text-[#7DD3FC]" />
                Listen ({speed}x)
              </button>

              {isNonEnglish && (
                <button
                  type="button"
                  onClick={() => setCompareMode((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-semibold transition-colors ${
                    compareMode
                      ? 'border-[#2563EB] bg-[#2563EB]/15 text-[#1D4ED8] dark:text-[#7DD3FC]'
                      : 'border-slate-200 dark:border-[#39393A] text-[#5F6368] dark:text-[#C4C7C5]'
                  }`}
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  Compare Mode
                </button>
              )}

              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-slate-200 dark:border-[#39393A] text-xs font-semibold text-[#5F6368] dark:text-[#E3E3E3] hover:bg-[#F1F3F4] dark:hover:bg-[#282A2C]"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#6DD58C]" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>

              <button
                type="button"
                onClick={() => void handleAddVocab()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-slate-200 dark:border-[#39393A] text-xs font-semibold text-[#5F6368] dark:text-[#E3E3E3] hover:bg-[#F1F3F4] dark:hover:bg-[#282A2C]"
              >
                <BookmarkPlus className="w-3.5 h-3.5 text-[#D97706] dark:text-[#FCD34D]" />
                {savedVocabNotice ? 'Saved to Vocabulary' : 'Save Word'}
              </button>
            </div>
          </div>

          <div
            className={`grid gap-4 ${
              isNonEnglish && compareMode ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            <div className="p-4 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200/70 dark:border-[#39393A] space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-[#7DD3FC]">
                <span className="w-2 h-2 rounded-full bg-[#2563EB] dark:bg-[#7DD3FC]" />
                English
              </div>
              <div className="text-lg font-bold text-[#1F1F1F] dark:text-white">
                {activeResult.english}
              </div>
              {activeResult.englishGrammarNote && (
                <p className="text-xs text-[#5F6368] dark:text-[#C4C7C5] leading-relaxed">
                  {activeResult.englishGrammarNote}
                </p>
              )}
            </div>

            {isNonEnglish && (
              <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-[#F59E0B]/10 border border-[#F59E0B]/30 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#B45309] dark:text-[#FCD34D]">
                  <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
                  {activeResult.nativeLanguageName}
                </div>
                <div className="text-lg font-bold text-[#1F1F1F] dark:text-white">
                  {activeResult.nativeTranslation}
                </div>
                {activeResult.nativeTransliteration && (
                  <p className="text-xs font-mono text-[#5F6368] dark:text-[#C4C7C5]">
                    Pronunciation guide: {activeResult.nativeTransliteration}
                  </p>
                )}
                {activeResult.nativeCulturalNote && (
                  <p className="text-xs text-[#5F6368] dark:text-[#C4C7C5] leading-relaxed">
                    {activeResult.nativeCulturalNote}
                  </p>
                )}
              </div>
            )}
          </div>

          {activeResult.exampleGerman && (
            <div className="pt-3 border-t border-slate-100 dark:border-[#39393A] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#5F6368] dark:text-[#9AA0A6]">
                  Example Sentence ({isNonEnglish ? `German · English · ${activeResult.nativeLanguageName}` : 'German · English'})
                </span>
                <button
                  type="button"
                  onClick={() => void playGermanSpeech(activeResult.exampleGerman, speed)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] text-xs font-semibold text-[#1D4ED8] dark:text-[#7DD3FC]"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Play Example
                </button>
              </div>
              <p className="text-sm font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]">
                DE: {activeResult.exampleGerman}
              </p>
              <p className="text-xs text-[#5F6368] dark:text-[#C4C7C5]">
                EN: {activeResult.exampleEnglish}
              </p>
              {isNonEnglish && activeResult.exampleNative && (
                <p className="text-xs font-medium text-[#B45309] dark:text-[#FCD34D]">
                  {activeResult.nativeLanguageName}: {activeResult.exampleNative}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-[#39393A] flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#1F1F1F] dark:text-white">
            Recent Translations ({filteredHistory.length})
          </h2>

          <div className="inline-flex rounded-full border border-slate-200 dark:border-[#39393A] p-0.5 bg-[#F1F3F4] dark:bg-[#282A2C]">
            {(['all', 'starred'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setHistoryFilter(tab)}
                className={`px-3.5 py-1 text-xs font-semibold rounded-full capitalize transition-colors ${
                  historyFilter === tab
                    ? 'bg-white dark:bg-[#2563EB] text-[#1F1F1F] dark:text-white shadow-xs'
                    : 'text-[#5F6368] dark:text-[#9AA0A6]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#5F6368] dark:text-[#9AA0A6]">
            {historyFilter === 'starred'
              ? 'No starred translations yet. Click the star icon on any saved phrase.'
              : 'Translate a German word or sentence above to build your bilingual history.'}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-[#39393A]">
            {filteredHistory.map((item) => (
              <div
                key={item.id}
                className="px-5 py-3.5 flex items-start justify-between gap-4 hover:bg-[#F1F3F4]/60 dark:hover:bg-[#282A2C]/50 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => {
                    setSourceInput(item.sourceGerman);
                    setActiveResult({
                      sourceGerman: item.sourceGerman,
                      phonetic: item.phonetic,
                      english: item.english,
                      englishGrammarNote: item.englishGrammarNote,
                      nativeLanguageCode: item.nativeLanguageCode,
                      nativeLanguageName: item.nativeLanguageName,
                      nativeTranslation: item.nativeTranslation,
                      nativeTransliteration: item.nativeTransliteration,
                      nativeCulturalNote: item.nativeCulturalNote,
                      exampleGerman: item.exampleGerman,
                      exampleEnglish: item.exampleEnglish,
                      exampleNative: item.exampleNative,
                      isFavorite: item.isFavorite,
                    });
                  }}
                  className="text-left min-w-0 flex-1 space-y-1"
                >
                  <div className="text-sm font-bold text-[#1F1F1F] dark:text-white truncate">
                    {item.sourceGerman}
                  </div>
                  <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                    EN: {item.english}
                    {item.nativeLanguageCode !== 'en' && item.nativeTranslation
                      ? ` · ${item.nativeLanguageName}: ${item.nativeTranslation}`
                      : ''}
                  </div>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={item.isFavorite ? 'Remove star' : 'Star translation'}
                    onClick={() => void onToggleFavorite(item.id, !item.isFavorite)}
                    className="p-2 rounded-full text-[#5F6368] dark:text-[#9AA0A6] hover:text-amber-500 hover:bg-[#F1F3F4] dark:hover:bg-[#282A2C]"
                  >
                    <Star
                      className={`w-4 h-4 ${item.isFavorite ? 'fill-amber-400 text-amber-500' : ''}`}
                    />
                  </button>
                  <button
                    type="button"
                    aria-label="Delete translation"
                    onClick={() => void onDeleteTranslation(item.id)}
                    className="p-2 rounded-full text-[#5F6368] dark:text-[#9AA0A6] hover:text-red-500 hover:bg-[#F1F3F4] dark:hover:bg-[#282A2C]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
