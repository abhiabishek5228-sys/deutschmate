import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ClipboardPaste,
  Globe,
  HelpCircle,
  Layers,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  Volume2,
  Wand2,
  X,
} from 'lucide-react';
import { playGermanSpeech, prefetchGermanSpeech } from '../lib/audioRecorder';
import { parseCefrLevel } from '../lib/courseUtils';
import type { CefrVocabLevel, UserProfile, VocabularyWord } from '../lib/firestoreService';
import { findLanguageByCode } from '../lib/languages';
import { validateCustomWordInput } from '../lib/validation';
import {
  CEFR_VOCAB_LEVELS,
  computeVocabQuizSummary,
  countVocabularyByLevel,
  detectArticleFromGerman,
  extractVocabCategories,
  filterVocabularyWords,
  generatePracticeQuizQuestions,
  parseBulkVocabularyLines,
  type ParsedBulkVocabCandidate,
  type VocabQuizDirection,
  type VocabQuizQuestion,
  type VocabStatusFilter,
} from '../lib/vocabUtils';
import { AudioSpeedControl, SpeechStatusBanner } from './AudioSpeedControl';

interface VocabularyBookViewProps {
  profile: UserProfile;
  words: VocabularyWord[];
  onAddWord: (word: Omit<VocabularyWord, 'id' | 'uid' | 'updatedAtMs'>) => Promise<void>;
  onAddWordsBatch?: (words: Array<Omit<VocabularyWord, 'id' | 'uid' | 'updatedAtMs'>>) => Promise<void>;
  onChangeSpeechRate?: (rate: number) => void;
  onUpdateStatus: (
    wordId: string,
    updates: Partial<
      Pick<
        VocabularyWord,
        | 'isFavorite'
        | 'isLearned'
        | 'needsPractice'
        | 'nativeLanguageCode'
        | 'nativeMeaning'
        | 'exampleNative'
      >
    >,
  ) => Promise<void>;
  onDeleteWord: (wordId: string) => Promise<void>;
}

interface AiGeneratedCard {
  german: string;
  article: string;
  plural: string;
  ipa: string;
  english: string;
  nativeMeaning: string;
  exampleGerman: string;
  exampleEnglish: string;
  exampleNative: string;
  category: string;
  level: CefrVocabLevel;
  isVerb: boolean;
  detectedDirection?: 'en-to-de' | 'de-to-en';
}

const LEVELS: Array<'All' | CefrVocabLevel> = ['All', ...CEFR_VOCAB_LEVELS];

function articleTextColor(article?: string, isVerb?: boolean): string {
  if (isVerb || article === 'Verb') return 'text-amber-600 dark:text-[#FBBF24]';
  if (article === 'der') return 'text-[#1A73E8] dark:text-[#A8C7FA]';
  if (article === 'die') return 'text-[#7E57C2] dark:text-[#9B72CB]';
  if (article === 'das') return 'text-[#1E8E3E] dark:text-[#6DD58C]';
  return 'text-[#1F1F1F] dark:text-white';
}

function articleBadgeStyle(article?: string, isVerb?: boolean): string {
  if (isVerb || article === 'Verb') {
    return 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-[#FBBF24] border-amber-200 dark:border-amber-500/30';
  }
  if (article === 'der') {
    return 'bg-[#4285F4]/12 dark:bg-[#4285F4]/20 text-[#1A73E8] dark:text-[#A8C7FA] border-[#4285F4]/30';
  }
  if (article === 'die') {
    return 'bg-[#9B72CB]/12 dark:bg-[#9B72CB]/20 text-[#7E57C2] dark:text-[#9B72CB] border-[#9B72CB]/30';
  }
  if (article === 'das') {
    return 'bg-[#6DD58C]/15 dark:bg-[#6DD58C]/20 text-[#1E8E3E] dark:text-[#6DD58C] border-[#6DD58C]/30';
  }
  return 'bg-[#F1F3F4] dark:bg-[#282A2C] text-[#5F6368] dark:text-[#C4C7C5] border-slate-200 dark:border-[#39393A]';
}

export function VocabularyBookView({
  profile,
  words,
  onAddWord,
  onAddWordsBatch,
  onChangeSpeechRate,
  onUpdateStatus,
  onDeleteWord,
}: VocabularyBookViewProps) {
  const nativeLang = findLanguageByCode(profile.nativeLanguageCode);
  const isNonEnglish = nativeLang.code !== 'en';

  const userCefrLevel = parseCefrLevel(profile.level);
  const [levelFilter, setLevelFilter] = useState<'All' | CefrVocabLevel>(userCefrLevel);
  const [categoryFilter, setCategoryFilter] = useState<string>('All Categories');
  const [statusFilter, setStatusFilter] = useState<VocabStatusFilter>('all');
  const [search, setSearch] = useState('');

  const [aiCards, setAiCards] = useState<AiGeneratedCard[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [localizingBatch, setLocalizingBatch] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [savedKeys, setSavedKeys] = useState<Set<string>>(() => new Set());
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addModalTab, setAddModalTab] = useState<'single' | 'bulk'>('single');
  const [newGerman, setNewGerman] = useState('');
  const [newArticle, setNewArticle] = useState('der');
  const [newEnglish, setNewEnglish] = useState('');
  const [newNative, setNewNative] = useState('');
  const [newIpa, setNewIpa] = useState('');
  const [newCategory, setNewCategory] = useState('Custom');
  const [newLevel, setNewLevel] = useState<CefrVocabLevel>(userCefrLevel);
  const [newExampleDe, setNewExampleDe] = useState('');
  const [newExampleEn, setNewExampleEn] = useState('');
  const [newExampleNative, setNewExampleNative] = useState('');
  const [singleAutofilling, setSingleAutofilling] = useState(false);
  const [savingSingle, setSavingSingle] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [bulkRawText, setBulkRawText] = useState('');
  const [bulkPreview, setBulkPreview] = useState<
    Array<
      ParsedBulkVocabCandidate & {
        selected: boolean;
        ipa?: string;
        exampleEnglish?: string;
        exampleNative?: string;
        category?: string;
      }
    >
  >([]);
  const [bulkAutofilling, setBulkAutofilling] = useState(false);
  const [bulkSaving, setBulkSaving] = useState(false);
  const [bulkNotice, setBulkNotice] = useState<string | null>(null);
  const [bulkError, setBulkError] = useState<string | null>(null);

  const [flashcardIndex, setFlashcardIndex] = useState<number | null>(null);
  const [flashcardFlipped, setFlashcardFlipped] = useState(false);

  const [quizOpen, setQuizOpen] = useState(false);
  const [quizDirection, setQuizDirection] = useState<VocabQuizDirection>('mixed');
  const [quizQuestions, setQuizQuestions] = useState<VocabQuizQuestion[]>([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizSelectedIdx, setQuizSelectedIdx] = useState<number | null>(null);
  const [quizResults, setQuizResults] = useState<Array<{ wordId: string; correct: boolean }>>([]);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [quizMasteredSaved, setQuizMasteredSaved] = useState(false);

  useEffect(() => {
    setLevelFilter(userCefrLevel);
    setNewLevel(userCefrLevel);
  }, [userCefrLevel]);

  const needsPracticeWords = useMemo(
    () => words.filter((w) => w.needsPractice),
    [words],
  );

  const startNeedsPracticeQuiz = (dir: VocabQuizDirection = quizDirection) => {
    const generated = generatePracticeQuizQuestions(words, {
      maxQuestions: 10,
      direction: dir,
      seed: Date.now(),
      useNativeMeaning: isNonEnglish,
    });
    setQuizDirection(dir);
    setQuizQuestions(generated);
    setQuizIndex(0);
    setQuizSelectedIdx(null);
    setQuizResults([]);
    setQuizCompleted(false);
    setQuizMasteredSaved(false);
    setQuizOpen(true);
  };

  const activeQuizQuestion =
    quizOpen && !quizCompleted && quizQuestions[quizIndex] ? quizQuestions[quizIndex] : null;
  const quizSummary = useMemo(() => computeVocabQuizSummary(quizResults), [quizResults]);

  useEffect(() => {
    if (activeQuizQuestion?.word.german) {
      void prefetchGermanSpeech(
        [activeQuizQuestion.word.german],
        profile.speechPlaybackRate || 1.0,
      );
    }
  }, [activeQuizQuestion?.word.german, profile.speechPlaybackRate]);

  const levelCounts = useMemo(() => countVocabularyByLevel(words), [words]);
  const categories = useMemo(() => extractVocabCategories(words), [words]);
  const filtered = useMemo(
    () => filterVocabularyWords(words, levelFilter, statusFilter, search, categoryFilter),
    [words, levelFilter, statusFilter, search, categoryFilter],
  );

  const scopeWords = useMemo(
    () => (levelFilter === 'All' ? words : words.filter((w) => w.level === levelFilter)),
    [words, levelFilter],
  );
  const scopeLearnedCount = useMemo(
    () => scopeWords.filter((w) => w.isLearned).length,
    [scopeWords],
  );
  const scopeMasteryPct =
    scopeWords.length > 0 ? Math.round((scopeLearnedCount / scopeWords.length) * 100) : 0;

  const pendingNativeCount = useMemo(() => {
    if (!isNonEnglish) return 0;
    return filtered.filter((w) => w.nativeLanguageCode !== nativeLang.code).length;
  }, [filtered, isNonEnglish, nativeLang.code]);

  const localizeVisibleBatch = async (targetWords: VocabularyWord[]) => {
    if (!isNonEnglish || targetWords.length === 0 || localizingBatch) return;
    const batch = targetWords
      .filter((w) => w.nativeLanguageCode !== nativeLang.code)
      .slice(0, 12);
    if (batch.length === 0) return;

    setLocalizingBatch(true);
    try {
      const resp = await fetch('/api/vocabulary/localize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: batch.map((w) => ({
            id: w.id,
            german: w.german,
            english: w.english,
            exampleGerman: w.exampleGerman,
            exampleEnglish: w.exampleEnglish,
          })),
          targetLanguageCode: nativeLang.code,
          targetLanguageName: nativeLang.name,
        }),
      });
      if (!resp.ok) return;
      const data = (await resp.json()) as {
        items?: Array<{ id: string; nativeMeaning: string; exampleNative: string }>;
      };
      const translated = Array.isArray(data.items) ? data.items : [];
      await Promise.all(
        translated.map((item) =>
          onUpdateStatus(item.id, {
            nativeLanguageCode: nativeLang.code,
            nativeMeaning: item.nativeMeaning,
            exampleNative: item.exampleNative,
          }).catch(() => undefined),
        ),
      );
    } finally {
      setLocalizingBatch(false);
    }
  };

  useEffect(() => {
    if (!isNonEnglish || pendingNativeCount === 0 || localizingBatch) return;
    const firstBatch = filtered
      .filter((w) => w.nativeLanguageCode !== nativeLang.code)
      .slice(0, 8);
    if (firstBatch.length > 0) {
      void localizeVisibleBatch(firstBatch);
    }
    // Only trigger on language/filter change cleanly
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nativeLang.code, levelFilter, categoryFilter]);

  const speakText = async (key: string, text: string) => {
    setSpeakingKey(key);
    try {
      await playGermanSpeech(text, profile.speechPlaybackRate, () =>
        setSpeakingKey((curr) => (curr === key ? null : curr)),
      );
    } catch {
      setSpeakingKey((curr) => (curr === key ? null : curr));
    }
  };

  const runAiVocabLookup = async (queryText?: string) => {
    const targetLevel: CefrVocabLevel = levelFilter === 'All' ? 'A1' : levelFilter;
    setAiLoading(true);
    setAiError(null);

    try {
      const existingGerman = [
        ...words.map((w) => w.german),
        ...aiCards.map((c) => c.german),
      ];
      const resp = await fetch('/api/vocabulary/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: queryText ?? '',
          level: targetLevel,
          count: queryText ? 3 : 4,
          excludeGermanWords: existingGerman.slice(0, 40),
          nativeLanguageCode: nativeLang.code,
          nativeLanguageName: nativeLang.name,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not look up vocabulary.');
      const incoming = Array.isArray(data.words) ? (data.words as AiGeneratedCard[]) : [];
      setAiCards((prev) => (queryText ? incoming : [...incoming, ...prev]));
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI vocabulary lookup failed.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveAiCard = async (card: AiGeneratedCard) => {
    await onAddWord({
      german: card.german,
      article: detectArticleFromGerman(card.german, card.article),
      plural: card.plural,
      ipa: card.ipa,
      english: card.english,
      nativeLanguageCode: nativeLang.code,
      nativeMeaning: card.nativeMeaning || card.english,
      exampleGerman: card.exampleGerman,
      exampleEnglish: card.exampleEnglish,
      exampleNative: card.exampleNative,
      category: card.category,
      level: card.level,
      isVerb: card.isVerb,
      isFavorite: false,
      isLearned: false,
      needsPractice: true,
    });
    setSavedKeys((prev) => new Set(prev).add(card.german));
  };

  const handleAutofillSingleWord = async () => {
    const query = newGerman.trim() || newEnglish.trim();
    if (!query) {
      setFormError('Enter a German or English word first to auto-fill with AI.');
      return;
    }
    setFormError(null);
    setSingleAutofilling(true);
    try {
      const resp = await fetch('/api/vocabulary/autofill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: [{ word: newGerman.trim() || newEnglish.trim(), englishHint: newEnglish.trim(), level: newLevel }],
          nativeLanguageCode: nativeLang.code,
          nativeLanguageName: nativeLang.name,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Could not auto-fill word details.');
      }
      const item = Array.isArray(data.items) ? data.items[0] : null;
      if (!item) {
        throw new Error('No lexical entry returned for that input. Please refine or enter manually.');
      }
      setNewGerman(item.german || newGerman);
      setNewArticle(
        item.isVerb
          ? 'Verb'
          : item.article === 'der' || item.article === 'die' || item.article === 'das' || item.article === 'Adj'
            ? item.article
            : detectArticleFromGerman(item.german || '', item.article) || 'none',
      );
      setNewEnglish(item.english || newEnglish);
      setNewNative(item.nativeMeaning || item.english || newNative);
      setNewIpa(item.ipa || '');
      setNewCategory(item.category || 'Custom');
      if (CEFR_VOCAB_LEVELS.includes(item.level)) {
        setNewLevel(item.level);
      }
      setNewExampleDe(item.exampleGerman || newExampleDe);
      setNewExampleEn(item.exampleEnglish || '');
      setNewExampleNative(item.exampleNative || '');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Auto-fill with AI failed.');
    } finally {
      setSingleAutofilling(false);
    }
  };

  const handleSaveCustomWord = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateCustomWordInput(newGerman, newEnglish);
    if (err) {
      setFormError(err);
      return;
    }
    setFormError(null);
    setSavingSingle(true);
    try {
      const resolvedArticle =
        newArticle === 'none'
          ? detectArticleFromGerman(newGerman.trim())
          : newArticle;
      await onAddWord({
        german: newGerman.trim(),
        article: resolvedArticle === 'Verb' ? 'Verb' : resolvedArticle,
        plural: '',
        ipa: newIpa.trim(),
        english: newEnglish.trim(),
        nativeLanguageCode: nativeLang.code,
        nativeMeaning: newNative.trim() || newEnglish.trim(),
        exampleGerman: newExampleDe.trim(),
        exampleEnglish: newExampleEn.trim(),
        exampleNative: newExampleNative.trim(),
        category: newCategory.trim() || 'Custom',
        level: newLevel,
        isVerb: resolvedArticle === 'Verb',
        isFavorite: false,
        isLearned: false,
        needsPractice: true,
      });
      setNewGerman('');
      setNewEnglish('');
      setNewNative('');
      setNewIpa('');
      setNewCategory('Custom');
      setNewExampleDe('');
      setNewExampleEn('');
      setNewExampleNative('');
      setAddModalOpen(false);
    } finally {
      setSavingSingle(false);
    }
  };

  const handleParseBulkInput = (text: string) => {
    setBulkRawText(text);
    setBulkError(null);
    setBulkNotice(null);
    const parsed = parseBulkVocabularyLines(text, newLevel);
    setBulkPreview(
      parsed.map((item) => ({
        ...item,
        selected: true,
        category: 'Imported',
      })),
    );
  };

  const handleAutofillBulkMissing = async (enrichAll = false) => {
    const candidates = bulkPreview.filter(
      (item) => item.selected && (enrichAll || !item.english.trim() || !item.exampleGerman.trim()),
    );
    if (candidates.length === 0) {
      setBulkError('All selected items already have meanings and examples.');
      return;
    }
    setBulkError(null);
    setBulkNotice(null);
    setBulkAutofilling(true);
    try {
      const chunks: typeof candidates[] = [];
      for (let i = 0; i < candidates.length; i += 12) {
        chunks.push(candidates.slice(i, i + 12));
      }

      const enrichedByInput = new Map<string, Record<string, unknown>>();
      for (const chunk of chunks) {
        const resp = await fetch('/api/vocabulary/autofill', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: chunk.map((c) => ({
              word: c.german,
              englishHint: c.english,
              level: c.level,
            })),
            nativeLanguageCode: nativeLang.code,
            nativeLanguageName: nativeLang.name,
          }),
        });
        const data = await resp.json();
        if (!resp.ok) {
          throw new Error(data.error || 'Bulk AI auto-fill failed.');
        }
        const rows = Array.isArray(data.items) ? data.items : [];
        for (const r of rows) {
          enrichedByInput.set(String(r.inputWord || '').toLowerCase(), r);
        }
      }

      setBulkPreview((prev) =>
        prev.map((row) => {
          const hit = enrichedByInput.get(row.german.toLowerCase());
          if (!hit) return row;
          const german = String(hit.german || row.german);
          const english = String(hit.english || row.english);
          return {
            ...row,
            german,
            article: String(hit.article || row.article || detectArticleFromGerman(german)),
            isVerb: Boolean(hit.isVerb),
            english,
            nativeMeaning: String(hit.nativeMeaning || english),
            ipa: String(hit.ipa || row.ipa || ''),
            exampleGerman: String(hit.exampleGerman || row.exampleGerman),
            exampleEnglish: String(hit.exampleEnglish || row.exampleEnglish || ''),
            exampleNative: String(hit.exampleNative || row.exampleNative || ''),
            category: String(hit.category || 'Imported'),
            needsLookup: !english,
          };
        }),
      );
      setBulkNotice('AI filled missing meanings, articles & example sentences.');
    } catch (err) {
      setBulkError(err instanceof Error ? err.message : 'Unable to auto-fill list.');
    } finally {
      setBulkAutofilling(false);
    }
  };

  const handleSaveBulkWords = async () => {
    const selected = bulkPreview.filter((item) => item.selected && item.german.trim());
    if (selected.length === 0) {
      setBulkError('Paste at least one German word and keep it checked before saving.');
      return;
    }
    const missingMeaning = selected.find((item) => !item.english.trim());
    if (missingMeaning) {
      setBulkError(
        `Word "${missingMeaning.german}" has no translation yet. Fill it in or click "Auto-fill Missing with AI".`,
      );
      return;
    }

    setBulkError(null);
    setBulkSaving(true);
    try {
      const payloads: Array<Omit<VocabularyWord, 'id' | 'uid' | 'updatedAtMs'>> = selected.map(
        (item) => ({
          german: item.german.trim(),
          article:
            item.article === 'none'
              ? detectArticleFromGerman(item.german.trim())
              : item.article || detectArticleFromGerman(item.german.trim()),
          plural: '',
          ipa: item.ipa || '',
          english: item.english.trim(),
          nativeLanguageCode: nativeLang.code,
          nativeMeaning: item.nativeMeaning.trim() || item.english.trim(),
          exampleGerman: item.exampleGerman.trim(),
          exampleEnglish: item.exampleEnglish || '',
          exampleNative: item.exampleNative || '',
          category: item.category || 'Imported',
          level: item.level || newLevel,
          isVerb: item.isVerb || item.article === 'Verb',
          isFavorite: false,
          isLearned: false,
          needsPractice: true,
        }),
      );

      if (onAddWordsBatch) {
        await onAddWordsBatch(payloads);
      } else {
        for (const p of payloads) {
          await onAddWord(p);
        }
      }
      setBulkRawText('');
      setBulkPreview([]);
      setBulkNotice(null);
      setAddModalOpen(false);
    } catch (err) {
      setBulkError(err instanceof Error ? err.message : 'Failed to save imported words.');
    } finally {
      setBulkSaving(false);
    }
  };

  const activeFlashcard =
    flashcardIndex !== null && filtered[flashcardIndex] ? filtered[flashcardIndex] : null;

  useEffect(() => {
    if (activeFlashcard?.german) {
      const clips = [activeFlashcard.german];
      if (activeFlashcard.exampleGerman) clips.push(activeFlashcard.exampleGerman);
      void prefetchGermanSpeech(clips, profile.speechPlaybackRate || 1.0);
    }
  }, [activeFlashcard?.german, activeFlashcard?.exampleGerman, profile.speechPlaybackRate]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-widest text-[#1D4ED8] dark:text-[#7DD3FC]">
            Vocabs Studio · A1–C2 Wortschatz
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F1F1F] dark:text-white">
            Vocabs · German Lexicon (A1–C2)
          </h1>
          <p className="text-sm text-[#5F6368] dark:text-[#9AA0A6]">
            Grammar Key: <span className="text-[#1A73E8] dark:text-[#A8C7FA] font-semibold">der (m)</span> ·{' '}
            <span className="text-[#7E57C2] dark:text-[#9B72CB] font-semibold">die (f)</span> ·{' '}
            <span className="text-[#1E8E3E] dark:text-[#6DD58C] font-semibold">das (n)</span> ·{' '}
            <span className="text-amber-600 dark:text-[#FBBF24] font-semibold">Verb</span>
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <AudioSpeedControl
            compact
            rate={profile.speechPlaybackRate || 1.0}
            onChangeRate={(rate) => onChangeSpeechRate?.(rate)}
          />

          <button
            type="button"
            onClick={() => startNeedsPracticeQuiz(quizDirection)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] hover:border-[#7C3AED] text-sm font-semibold text-[#1F1F1F] dark:text-[#E3E3E3] transition-colors"
          >
            <HelpCircle className="w-4 h-4 text-[#7C3AED] dark:text-[#C4B5FD]" />
            Practice Quiz ({needsPracticeWords.length})
          </button>

          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() => {
              setFlashcardIndex(0);
              setFlashcardFlipped(false);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] hover:border-[#2563EB] disabled:opacity-50 text-sm font-semibold text-[#1F1F1F] dark:text-[#E3E3E3] transition-colors"
          >
            <Layers className="w-4 h-4 text-[#2563EB] dark:text-[#7DD3FC]" />
            Practice Flashcards ({filtered.length})
          </button>

          <button
            type="button"
            onClick={() => {
              setNewLevel(levelFilter === 'All' ? userCefrLevel : levelFilter);
              setAddModalTab('bulk');
              setAddModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] hover:border-[#2563EB] text-sm font-semibold text-[#1F1F1F] dark:text-[#E3E3E3] transition-colors"
          >
            <ClipboardPaste className="w-4 h-4 text-[#2563EB] dark:text-[#7DD3FC]" />
            Paste List
          </button>

          <button
            type="button"
            onClick={() => {
              setNewLevel(levelFilter === 'All' ? userCefrLevel : levelFilter);
              setAddModalTab('single');
              setAddModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full brand-gradient text-white text-sm font-semibold shadow-sm hover:opacity-95 transition-opacity"
          >
            <Plus className="w-4 h-4" />
            Add Word
          </button>
        </div>
      </div>

      <SpeechStatusBanner />

      {/* Honest CEFR Vocabulary Mastery Progress Card */}
      <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-4 sm:p-5 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-xs font-bold uppercase tracking-wider text-[#1F1F1F] dark:text-[#E3E3E3]">
            {levelFilter === 'All' ? 'All Levels' : levelFilter} Mastery Progress
          </span>
          <span className="text-xs font-semibold tabular-nums text-[#1D4ED8] dark:text-[#7DD3FC]">
            {scopeLearnedCount} / {scopeWords.length} Words · {scopeMasteryPct}% completed
          </span>
        </div>
        <div className="h-2 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] overflow-hidden">
          <div
            className="h-full brand-gradient rounded-full transition-all duration-300"
            style={{ width: `${scopeMasteryPct}%` }}
          />
        </div>
      </div>

      {/* Filters & AI Lookup Toolbar */}
      <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-4 sm:p-5 space-y-3.5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors tabular-nums ${
                  levelFilter === lvl
                    ? 'bg-[#2563EB] text-white shadow-xs'
                    : 'bg-[#F1F3F4] dark:bg-[#282A2C] text-[#5F6368] dark:text-[#C4C7C5] hover:border-[#2563EB]/60'
                }`}
              >
                {lvl} · {levelCounts[lvl]}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { id: 'all' as const, label: 'All' },
              { id: 'favorites' as const, label: 'Favorites' },
              { id: 'learned' as const, label: 'Learned' },
              { id: 'practice' as const, label: 'Needs Practice' },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  statusFilter === st.id
                    ? 'bg-[#F59E0B] text-[#131314] shadow-xs'
                    : 'bg-[#F1F3F4] dark:bg-[#282A2C] text-[#5F6368] dark:text-[#C4C7C5] hover:text-[#1F1F1F] dark:hover:text-white'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                categoryFilter === cat
                  ? 'bg-[#2563EB]/15 text-[#1D4ED8] dark:text-[#7DD3FC] border border-[#2563EB]/50'
                  : 'bg-[#F1F3F4] dark:bg-[#131314] text-[#5F6368] dark:text-[#9AA0A6] border border-slate-200/70 dark:border-[#39393A] hover:text-[#1F1F1F] dark:hover:text-[#E3E3E3]'
              }`}
            >
              {cat}
            </button>
          ))}

          {isNonEnglish && pendingNativeCount > 0 && (
            <button
              type="button"
              disabled={localizingBatch}
              onClick={() => void localizeVisibleBatch(filtered)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full brand-gradient text-white text-xs font-semibold whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <Globe className="w-3 h-3" />
              {localizingBatch
                ? `Translating to ${nativeLang.name}...`
                : `Translate ${Math.min(12, pendingNativeCount)} to ${nativeLang.name}`}
            </button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#5F6368] dark:text-[#9AA0A6] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search German or English${isNonEnglish ? `, or ${nativeLang.name}` : ''}, e.g. 'breakfast' or 'Bahnhof'...`}
              className="w-full pl-11 pr-4 py-2.5 text-sm rounded-full border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#131314] text-[#1F1F1F] dark:text-white placeholder:text-[#5F6368] dark:placeholder:text-[#9AA0A6] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/35 focus:border-[#2563EB]"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {search.trim() && (
              <button
                type="button"
                disabled={aiLoading}
                onClick={() => void runAiVocabLookup(search.trim())}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full brand-gradient text-white text-xs font-semibold disabled:opacity-60"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {aiLoading ? 'Looking up...' : `EN ↔ DE Lookup "${search.trim()}"`}
              </button>
            )}
            <button
              type="button"
              disabled={aiLoading}
              onClick={() => void runAiVocabLookup()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-slate-200 dark:border-[#39393A] hover:border-[#2563EB] bg-[#F1F3F4] dark:bg-[#282A2C] text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3] disabled:opacity-60 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#D97706] dark:text-[#FCD34D]" />
              {aiLoading
                ? 'Generating...'
                : `Load More ${levelFilter === 'All' ? 'A1' : levelFilter} Words`}
            </button>
          </div>
        </div>

        {aiError && (
          <div className="p-3 rounded-2xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-200">
            {aiError}
          </div>
        )}
      </div>

      {/* Dynamic AI Lookup / Generated Cards Section */}
      {aiCards.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#1F1F1F] dark:text-white">
              AI Vocabulary Lookup Results ({aiCards.length})
            </h2>
            <button
              type="button"
              onClick={() => setAiCards([])}
              className="text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#2563EB] dark:hover:text-[#7DD3FC]"
            >
              Clear Results
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {aiCards.map((card) => {
              const isSaved =
                savedKeys.has(card.german) ||
                words.some((w) => w.german.toLowerCase() === card.german.toLowerCase());
              return (
                <div
                  key={`${card.level}-${card.german}`}
                  className="bg-white dark:bg-[#1E1F20] border border-[#2563EB]/45 rounded-3xl p-5 space-y-3 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-[#1D4ED8] dark:text-[#7DD3FC]">
                        {card.detectedDirection === 'en-to-de' ? 'EN → DE Lookup' : 'DE → EN Lookup'} · {card.level} · {card.category}
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {card.article && (
                          <span
                            className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${articleBadgeStyle(
                              card.article,
                              card.isVerb,
                            )}`}
                          >
                            {card.article}
                          </span>
                        )}
                        <span className={`text-lg font-bold ${articleTextColor(card.article, card.isVerb)}`}>
                          {card.german}
                        </span>
                      </div>
                      <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                        {card.ipa} {card.plural ? `· ${card.plural}` : ''}
                      </div>
                    </div>

                    <button
                      type="button"
                      aria-label={`Listen to ${card.german}`}
                      onClick={() => void speakText(`ai-w-${card.german}`, card.german)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-xs font-semibold text-[#1F1F1F] dark:text-white shrink-0"
                    >
                      <Volume2
                        className={`w-3.5 h-3.5 text-[#2563EB] dark:text-[#7DD3FC] ${
                          speakingKey === `ai-w-${card.german}` ? 'animate-pulse' : ''
                        }`}
                      />
                      Word
                    </button>
                  </div>

                  <div className="text-sm font-semibold text-[#1F1F1F] dark:text-white">
                    English: {card.english}
                    {isNonEnglish && card.nativeMeaning && (
                      <span className="block text-xs font-medium text-[#B45309] dark:text-[#FCD34D] mt-0.5">
                        {nativeLang.name}: {card.nativeMeaning}
                      </span>
                    )}
                  </div>

                  {card.exampleGerman && (
                    <div className="p-3 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200/70 dark:border-[#39393A] flex items-start justify-between gap-2">
                      <div className="space-y-0.5 text-xs">
                        <div className="font-semibold text-[#1F1F1F] dark:text-white">
                          &ldquo;{card.exampleGerman}&rdquo;
                        </div>
                        <div className="text-[#5F6368] dark:text-[#9AA0A6]">{card.exampleEnglish}</div>
                        {isNonEnglish && card.exampleNative && (
                          <div className="text-[#B45309] dark:text-[#FCD34D]">{card.exampleNative}</div>
                        )}
                      </div>
                      <button
                        type="button"
                        aria-label={`Listen to example sentence for ${card.german}`}
                        onClick={() => void speakText(`ai-ex-${card.german}`, card.exampleGerman)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-[11px] font-semibold text-[#1D4ED8] dark:text-[#7DD3FC] shrink-0"
                      >
                        <Volume2 className="w-3 h-3" />
                        Example
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={isSaved}
                    onClick={() => void handleSaveAiCard(card)}
                    className={`w-full py-2.5 rounded-full text-xs font-semibold transition-colors ${
                      isSaved
                        ? 'bg-emerald-50 dark:bg-[#6DD58C]/15 border border-emerald-300 dark:border-[#6DD58C]/40 text-emerald-700 dark:text-[#6DD58C]'
                        : 'brand-gradient text-white hover:opacity-95'
                    }`}
                  >
                    {isSaved ? 'Saved in Vocabs' : 'Save to Vocabs'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Curated & Saved Vocabulary List */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-10 text-center space-y-3 shadow-xs">
          <BookOpen className="w-8 h-8 text-[#2563EB] dark:text-[#7DD3FC] mx-auto" />
          <h3 className="text-base font-bold text-[#1F1F1F] dark:text-white">
            No saved {levelFilter !== 'All' ? `${levelFilter} ` : ''}word matches &ldquo;{search}&rdquo;
          </h3>
          <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] max-w-md mx-auto">
            Let AI generate an accurate German card for &ldquo;{search || levelFilter}&rdquo; with article, IPA, English &amp; {nativeLang.name} meanings, or add your own card.
          </p>
          <div className="flex items-center justify-center gap-2.5 flex-wrap pt-1">
            {search.trim() && (
              <button
                type="button"
                disabled={aiLoading}
                onClick={() => void runAiVocabLookup(search.trim())}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full brand-gradient text-white text-xs font-semibold"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Translate &amp; Look up &ldquo;{search.trim()}&rdquo;
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setLevelFilter('All');
                setStatusFilter('all');
                setSearch('');
              }}
              className="px-4 py-2 rounded-full border border-slate-200 dark:border-[#39393A] text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]"
            >
              Reset Filters
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((word) => (
            <div
              key={word.id}
              className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] hover:border-[#2563EB]/60 rounded-3xl p-5 space-y-3 shadow-xs transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap text-xs font-medium text-[#5F6368] dark:text-[#9AA0A6]">
                    <span className="px-2 py-0.5 rounded-full bg-[#2563EB]/12 dark:bg-[#2563EB]/20 text-[#1D4ED8] dark:text-[#7DD3FC] font-semibold">
                      {word.level}
                    </span>
                    {(word.article || word.isVerb) && (
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${articleBadgeStyle(
                          word.article,
                          word.isVerb,
                        )}`}
                      >
                        {word.isVerb ? 'Verb' : word.article}
                      </span>
                    )}
                    <span>{word.category}</span>
                    {word.ipa ? <span className="font-mono">· {word.ipa}</span> : null}
                  </div>
                  <div className={`text-lg font-bold ${articleTextColor(word.article, word.isVerb)}`}>
                    {word.german}
                  </div>
                  {word.plural && (
                    <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                      Forms / Plural: {word.plural}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={`Play word audio for ${word.german}`}
                    onClick={() => void speakText(`w-${word.id}`, word.german)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] hover:border-[#2563EB] text-xs font-semibold text-[#1F1F1F] dark:text-white"
                  >
                    <Volume2
                      className={`w-3.5 h-3.5 text-[#2563EB] dark:text-[#7DD3FC] ${
                        speakingKey === `w-${word.id}` ? 'animate-pulse' : ''
                      }`}
                    />
                    Word
                  </button>
                  <button
                    type="button"
                    aria-label={`Favorite ${word.german}`}
                    onClick={() => void onUpdateStatus(word.id, { isFavorite: !word.isFavorite })}
                    className="p-2 rounded-full text-[#5F6368] dark:text-[#9AA0A6] hover:text-amber-400 hover:bg-[#F1F3F4] dark:hover:bg-[#282A2C]"
                  >
                    <Star
                      className={`w-4 h-4 ${word.isFavorite ? 'fill-amber-400 text-amber-400' : ''}`}
                    />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${word.german}`}
                    onClick={() => void onDeleteWord(word.id)}
                    className="p-2 rounded-full text-[#5F6368] dark:text-[#9AA0A6] hover:text-red-500 hover:bg-[#F1F3F4] dark:hover:bg-[#282A2C]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="text-sm font-semibold text-[#1F1F1F] dark:text-white">
                English: {word.english}
                {isNonEnglish &&
                  word.nativeMeaning &&
                  word.nativeMeaning !== word.english && (
                    <span className="block text-xs font-medium text-[#B45309] dark:text-[#FCD34D] mt-0.5">
                      {nativeLang.name}: {word.nativeMeaning}
                    </span>
                  )}
              </div>

              {word.exampleGerman && (
                <div className="p-3 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200/70 dark:border-[#39393A] flex items-start justify-between gap-2.5">
                  <div className="space-y-0.5 text-xs">
                    <div className="font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]">
                      &ldquo;{word.exampleGerman}&rdquo;
                    </div>
                    {word.exampleEnglish && (
                      <div className="text-[#5F6368] dark:text-[#9AA0A6]">{word.exampleEnglish}</div>
                    )}
                    {isNonEnglish &&
                      word.exampleNative &&
                      word.exampleNative !== word.exampleEnglish && (
                        <div className="text-[#B45309] dark:text-[#FCD34D]">{word.exampleNative}</div>
                      )}
                  </div>
                  <button
                    type="button"
                    aria-label={`Play example sentence for ${word.german}`}
                    onClick={() => void speakText(`ex-${word.id}`, word.exampleGerman)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-[11px] font-semibold text-[#1D4ED8] dark:text-[#7DD3FC] shrink-0"
                  >
                    <Volume2
                      className={`w-3.5 h-3.5 ${
                        speakingKey === `ex-${word.id}` ? 'animate-pulse' : ''
                      }`}
                    />
                    Sentence
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2 flex-wrap pt-0.5">
                <button
                  type="button"
                  onClick={() =>
                    void onUpdateStatus(word.id, {
                      isLearned: !word.isLearned,
                      needsPractice: word.isLearned,
                    })
                  }
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                    word.isLearned
                      ? 'bg-emerald-50 dark:bg-[#6DD58C]/15 border border-emerald-300 dark:border-[#6DD58C]/40 text-emerald-700 dark:text-[#6DD58C]'
                      : 'bg-[#F1F3F4] dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-[#5F6368] dark:text-[#E3E3E3] hover:border-[#2563EB]'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {word.isLearned ? 'Mastered (Learned)' : 'Mark Learned'}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    void onUpdateStatus(word.id, {
                      needsPractice: !word.needsPractice,
                      isLearned: word.needsPractice ? word.isLearned : false,
                    })
                  }
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                    word.needsPractice
                      ? 'bg-[#7C3AED]/12 dark:bg-[#8B5CF6]/20 border border-[#7C3AED]/45 text-[#6D28D9] dark:text-[#C4B5FD]'
                      : 'bg-[#F1F3F4] dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-[#5F6368] dark:text-[#E3E3E3] hover:border-[#7C3AED]'
                  }`}
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  {word.needsPractice ? 'In Practice Queue' : 'Needs Practice'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Custom Word & Bulk Paste / ChatGPT Import Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Add or import vocabulary words"
        >
          <div className="w-full max-w-2xl bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4 text-[#1F1F1F] dark:text-[#E3E3E3] max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-[#7DD3FC]">
                  Vocabs Studio Import
                </div>
                <h3 className="text-lg font-bold text-[#1F1F1F] dark:text-white">
                  {addModalTab === 'single' ? 'Add Vocabulary Word' : 'Paste List / ChatGPT Quick Import'}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close add vocabulary modal"
                onClick={() => setAddModalOpen(false)}
                className="p-1.5 rounded-full text-[#5F6368] dark:text-[#9AA0A6] hover:bg-[#F1F3F4] dark:hover:bg-[#282A2C]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 2-Tab Switcher */}
            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A]">
              <button
                type="button"
                onClick={() => setAddModalTab('single')}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  addModalTab === 'single'
                    ? 'bg-[#2563EB] text-white shadow-xs'
                    : 'text-[#5F6368] dark:text-[#C4C7C5] hover:text-[#1F1F1F] dark:hover:text-white'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                Single Word
              </button>
              <button
                type="button"
                onClick={() => setAddModalTab('bulk')}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  addModalTab === 'bulk'
                    ? 'bg-[#2563EB] text-white shadow-xs'
                    : 'text-[#5F6368] dark:text-[#C4C7C5] hover:text-[#1F1F1F] dark:hover:text-white'
                }`}
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                Paste List / Import ({bulkPreview.filter((x) => x.selected).length})
              </button>
            </div>

            {addModalTab === 'single' ? (
              <form onSubmit={(e) => void handleSaveCustomWord(e)} className="space-y-4">
                {formError && (
                  <div className="p-3 rounded-2xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-200">
                    {formError}
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <label className="block text-xs font-semibold text-[#5F6368] dark:text-[#C4C7C5]">
                      German Word (or type English/foreign word to translate)
                    </label>
                    <button
                      type="button"
                      disabled={singleAutofilling}
                      onClick={() => void handleAutofillSingleWord()}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#2563EB]/12 dark:bg-[#2563EB]/25 border border-[#2563EB]/40 text-[11px] font-bold text-[#1D4ED8] dark:text-[#7DD3FC] hover:bg-[#2563EB]/20 disabled:opacity-60"
                    >
                      <Wand2 className="w-3 h-3" />
                      {singleAutofilling ? 'Auto-filling...' : 'Auto-fill with AI'}
                    </button>
                  </div>
                  <input
                    type="text"
                    value={newGerman}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNewGerman(val);
                      const detected = detectArticleFromGerman(val);
                      if (detected === 'der' || detected === 'die' || detected === 'das') {
                        setNewArticle(detected);
                      }
                    }}
                    placeholder="e.g. die Wohnung, die Zeitung, or 'umbrella'"
                    className="w-full rounded-xl border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#282A2C] px-3.5 py-2 text-sm text-[#1F1F1F] dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#5F6368] dark:text-[#C4C7C5] mb-1">
                      Article / Gender
                    </label>
                    <select
                      value={newArticle}
                      onChange={(e) => setNewArticle(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#282A2C] px-3 py-2 text-sm text-[#1F1F1F] dark:text-white"
                    >
                      <option value="der">der (Masculine)</option>
                      <option value="die">die (Feminine)</option>
                      <option value="das">das (Neuter)</option>
                      <option value="Verb">Verb</option>
                      <option value="Adj">Adjective / Expr</option>
                      <option value="none">None / Phrase</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#5F6368] dark:text-[#C4C7C5] mb-1">
                      CEFR Level
                    </label>
                    <select
                      value={newLevel}
                      onChange={(e) => setNewLevel(e.target.value as CefrVocabLevel)}
                      className="w-full rounded-xl border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#282A2C] px-3 py-2 text-sm text-[#1F1F1F] dark:text-white"
                    >
                      {CEFR_VOCAB_LEVELS.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#5F6368] dark:text-[#C4C7C5] mb-1">
                    Translation / English Meaning
                  </label>
                  <input
                    type="text"
                    value={newEnglish}
                    onChange={(e) => setNewEnglish(e.target.value)}
                    placeholder="e.g. The apartment / newspaper"
                    className="w-full rounded-xl border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#282A2C] px-3.5 py-2 text-sm text-[#1F1F1F] dark:text-white"
                  />
                </div>

                {isNonEnglish && (
                  <div>
                    <label className="block text-xs font-semibold text-[#5F6368] dark:text-[#C4C7C5] mb-1">
                      {nativeLang.name} Meaning (Optional)
                    </label>
                    <input
                      type="text"
                      value={newNative}
                      onChange={(e) => setNewNative(e.target.value)}
                      placeholder={`Meaning in ${nativeLang.name}`}
                      className="w-full rounded-xl border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#282A2C] px-3.5 py-2 text-sm text-[#1F1F1F] dark:text-white"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[#5F6368] dark:text-[#C4C7C5] mb-1">
                    German Example Sentence (Optional)
                  </label>
                  <input
                    type="text"
                    value={newExampleDe}
                    onChange={(e) => setNewExampleDe(e.target.value)}
                    placeholder="e.g. Ich lese am Morgen die Zeitung."
                    className="w-full rounded-xl border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#282A2C] px-3.5 py-2 text-sm text-[#1F1F1F] dark:text-white"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setAddModalOpen(false)}
                    className="px-4 py-2 rounded-full border border-slate-200 dark:border-[#39393A] text-xs font-semibold text-[#5F6368] dark:text-[#C4C7C5]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingSingle}
                    className="px-5 py-2 rounded-full brand-gradient text-white text-xs font-semibold disabled:opacity-60"
                  >
                    {savingSingle ? 'Saving...' : 'Save Word'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                  <span>
                    Paste lines from ChatGPT, notes, or flashcards (e.g. <code className="text-[#1D4ED8] dark:text-[#7DD3FC]">die Wohnung - apartment</code>, bullets, or plain words).
                  </span>
                  <select
                    aria-label="Default CEFR level for imported words"
                    value={newLevel}
                    onChange={(e) => {
                      const nextLvl = e.target.value as CefrVocabLevel;
                      setNewLevel(nextLvl);
                      setBulkPreview((prev) => prev.map((it) => ({ ...it, level: nextLvl })));
                    }}
                    className="rounded-full border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#282A2C] px-3 py-1 text-xs font-bold text-[#1F1F1F] dark:text-white shrink-0"
                  >
                    {CEFR_VOCAB_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        Default: {lvl}
                      </option>
                    ))}
                  </select>
                </div>

                <textarea
                  rows={5}
                  value={bulkRawText}
                  onChange={(e) => handleParseBulkInput(e.target.value)}
                  placeholder={`1. die Wohnung - the apartment\n2. das Fenster - the window\n- der Bahnhof: train station\n- einkaufen`}
                  className="w-full rounded-2xl border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#131314] p-3.5 text-xs sm:text-sm text-[#1F1F1F] dark:text-white placeholder:text-[#5F6368] dark:placeholder:text-[#9AA0A6] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/35"
                />

                {bulkError && (
                  <div className="p-3 rounded-2xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-200">
                    {bulkError}
                  </div>
                )}

                {bulkNotice && (
                  <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-700 text-xs text-emerald-800 dark:text-emerald-200">
                    {bulkNotice}
                  </div>
                )}

                {bulkPreview.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs font-bold text-[#1F1F1F] dark:text-white">
                        Parsed Preview ({bulkPreview.filter((x) => x.selected).length} selected of {bulkPreview.length})
                      </span>
                      <button
                        type="button"
                        disabled={bulkAutofilling}
                        onClick={() => void handleAutofillBulkMissing(false)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#2563EB]/12 dark:bg-[#2563EB]/25 border border-[#2563EB]/40 text-xs font-semibold text-[#1D4ED8] dark:text-[#7DD3FC] disabled:opacity-60"
                      >
                        <Wand2 className="w-3.5 h-3.5" />
                        {bulkAutofilling ? 'Enriching with AI...' : 'Auto-fill Missing Meanings & Examples'}
                      </button>
                    </div>

                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {bulkPreview.map((item) => (
                        <div
                          key={item.id}
                          className="p-3 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] space-y-2"
                        >
                          <div className="grid grid-cols-12 gap-2 items-center">
                            <div className="col-span-1 flex justify-center">
                              <input
                                type="checkbox"
                                checked={item.selected}
                                aria-label={`Include ${item.german}`}
                                onChange={(e) =>
                                  setBulkPreview((prev) =>
                                    prev.map((row) =>
                                      row.id === item.id ? { ...row, selected: e.target.checked } : row,
                                    ),
                                  )
                                }
                                className="w-4 h-4 accent-[#2563EB]"
                              />
                            </div>
                            <div className="col-span-3 sm:col-span-2">
                              <select
                                aria-label={`Article for ${item.german}`}
                                value={item.article || 'none'}
                                onChange={(e) =>
                                  setBulkPreview((prev) =>
                                    prev.map((row) =>
                                      row.id === item.id
                                        ? {
                                            ...row,
                                            article: e.target.value,
                                            isVerb: e.target.value === 'Verb',
                                          }
                                        : row,
                                    ),
                                  )
                                }
                                className="w-full rounded-lg border border-slate-200 dark:border-[#39393A] bg-white dark:bg-[#282A2C] px-2 py-1 text-xs font-semibold text-[#1F1F1F] dark:text-white"
                              >
                                <option value="der">der</option>
                                <option value="die">die</option>
                                <option value="das">das</option>
                                <option value="Verb">Verb</option>
                                <option value="Adj">Adj</option>
                                <option value="none">—</option>
                              </select>
                            </div>
                            <div className="col-span-8 sm:col-span-4">
                              <input
                                type="text"
                                aria-label={`German word ${item.german}`}
                                value={item.german}
                                onChange={(e) =>
                                  setBulkPreview((prev) =>
                                    prev.map((row) =>
                                      row.id === item.id ? { ...row, german: e.target.value } : row,
                                    ),
                                  )
                                }
                                className="w-full rounded-lg border border-slate-200 dark:border-[#39393A] bg-white dark:bg-[#282A2C] px-2.5 py-1 text-xs font-bold text-[#1F1F1F] dark:text-white"
                              />
                            </div>
                            <div className="col-span-11 sm:col-span-4">
                              <input
                                type="text"
                                aria-label={`Meaning for ${item.german}`}
                                value={item.english}
                                placeholder="Meaning..."
                                onChange={(e) =>
                                  setBulkPreview((prev) =>
                                    prev.map((row) =>
                                      row.id === item.id ? { ...row, english: e.target.value } : row,
                                    ),
                                  )
                                }
                                className="w-full rounded-lg border border-slate-200 dark:border-[#39393A] bg-white dark:bg-[#282A2C] px-2.5 py-1 text-xs text-[#1F1F1F] dark:text-white"
                              />
                            </div>
                            <div className="col-span-1 flex justify-end">
                              <button
                                type="button"
                                aria-label={`Remove ${item.german}`}
                                onClick={() =>
                                  setBulkPreview((prev) => prev.filter((row) => row.id !== item.id))
                                }
                                className="p-1 text-[#5F6368] hover:text-red-500"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          {item.exampleGerman && (
                            <div className="pl-8 text-[11px] text-[#5F6368] dark:text-[#9AA0A6] truncate">
                              Example: &ldquo;{item.exampleGerman}&rdquo;
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setAddModalOpen(false)}
                    className="px-4 py-2 rounded-full border border-slate-200 dark:border-[#39393A] text-xs font-semibold text-[#5F6368] dark:text-[#C4C7C5]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={bulkSaving || bulkPreview.filter((x) => x.selected).length === 0}
                    onClick={() => void handleSaveBulkWords()}
                    className="px-5 py-2 rounded-full brand-gradient text-white text-xs font-semibold disabled:opacity-50"
                  >
                    {bulkSaving
                      ? 'Saving Batch...'
                      : `Save ${bulkPreview.filter((x) => x.selected).length} Words to Vocabs`}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Flashcard Modal */}
      {activeFlashcard && flashcardIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Flashcard review"
        >
          <div className="w-full max-w-md bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-6 shadow-2xl space-y-5 text-[#1F1F1F] dark:text-[#E3E3E3]">
            <div className="flex items-center justify-between text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6]">
              <span className="tabular-nums">
                Card {flashcardIndex + 1} of {filtered.length} ·{' '}
                <span className="text-[#1D4ED8] dark:text-[#7DD3FC]">{activeFlashcard.level}</span>
              </span>
              <button
                type="button"
                onClick={() => setFlashcardIndex(null)}
                className="p-1.5 rounded-full hover:bg-[#F1F3F4] dark:hover:bg-[#282A2C] text-[#5F6368] dark:text-[#9AA0A6]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setFlashcardFlipped((f) => !f)}
              className="w-full min-h-44 rounded-3xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] hover:border-[#2563EB] p-6 flex flex-col items-center justify-center text-center space-y-2 transition-colors"
            >
              {!flashcardFlipped ? (
                <>
                  <span
                    className={`text-2xl font-bold ${articleTextColor(
                      activeFlashcard.article,
                      activeFlashcard.isVerb,
                    )}`}
                  >
                    {activeFlashcard.german}
                  </span>
                  {activeFlashcard.ipa && (
                    <span className="text-xs font-mono text-[#5F6368] dark:text-[#9AA0A6]">
                      {activeFlashcard.ipa}
                    </span>
                  )}
                  <span className="text-xs text-[#5F6368] dark:text-[#9AA0A6] pt-2">
                    Click card to reveal meaning
                  </span>
                </>
              ) : (
                <>
                  <span className="text-xl font-bold text-[#1F1F1F] dark:text-white">
                    {activeFlashcard.english}
                  </span>
                  {isNonEnglish && activeFlashcard.nativeMeaning && (
                    <span className="text-sm font-semibold text-[#B45309] dark:text-[#FCD34D]">
                      {activeFlashcard.nativeMeaning}
                    </span>
                  )}
                  {activeFlashcard.exampleGerman && (
                    <span className="text-xs text-[#5F6368] dark:text-[#C4C7C5] pt-2">
                      &ldquo;{activeFlashcard.exampleGerman}&rdquo;
                    </span>
                  )}
                </>
              )}
            </button>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() =>
                  void playGermanSpeech(activeFlashcard.german, profile.speechPlaybackRate)
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-xs font-semibold text-[#1F1F1F] dark:text-white"
              >
                <Volume2 className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#7DD3FC]" />
                Listen
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void onUpdateStatus(activeFlashcard.id, {
                      isLearned: true,
                      needsPractice: false,
                    });
                    if (flashcardIndex + 1 < filtered.length) {
                      setFlashcardIndex(flashcardIndex + 1);
                      setFlashcardFlipped(false);
                    } else {
                      setFlashcardIndex(null);
                    }
                  }}
                  className="px-4 py-2 rounded-full bg-[#1E8E3E] dark:bg-[#6DD58C] text-white dark:text-[#131314] text-xs font-semibold"
                >
                  Got It
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (flashcardIndex + 1 < filtered.length) {
                      setFlashcardIndex(flashcardIndex + 1);
                      setFlashcardFlipped(false);
                    } else {
                      setFlashcardIndex(null);
                    }
                  }}
                  className="px-4 py-2 rounded-full brand-gradient text-white text-xs font-semibold"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Needs Practice Multiple-Choice Quiz Modal */}
      {quizOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Needs Practice Vocabulary Quiz"
        >
          <div className="w-full max-w-lg bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl p-6 shadow-2xl space-y-5 text-[#1F1F1F] dark:text-[#E3E3E3] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#6D28D9] dark:text-[#C4B5FD]">
                  Needs Practice Quiz · Retention Check
                </div>
                <h3 className="text-lg font-bold text-[#1F1F1F] dark:text-white">
                  {quizQuestions.length === 0
                    ? 'Build Your Practice Queue'
                    : quizCompleted
                      ? 'Quiz Results'
                      : `Question ${quizIndex + 1} of ${quizQuestions.length}`}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close practice quiz"
                onClick={() => setQuizOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#F1F3F4] dark:hover:bg-[#282A2C] text-[#5F6368] dark:text-[#9AA0A6]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {quizQuestions.length === 0 ? (
              <div className="space-y-4 py-4 text-center">
                <HelpCircle className="w-10 h-10 text-[#7C3AED] dark:text-[#C4B5FD] mx-auto" />
                <div className="space-y-1.5">
                  <p className="text-sm font-bold text-[#1F1F1F] dark:text-white">
                    No words are currently marked &ldquo;Needs Practice&rdquo;
                  </p>
                  <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] max-w-sm mx-auto leading-relaxed">
                    Tap &ldquo;Needs Practice&rdquo; on any vocabulary card (or save an AI Lookup word) to add it to your retention quiz queue.
                  </p>
                </div>
                <div className="flex items-center justify-center gap-2 flex-wrap pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter('all');
                      setQuizOpen(false);
                    }}
                    className="px-4 py-2 rounded-full brand-gradient text-white text-xs font-semibold"
                  >
                    Browse All Words
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuizOpen(false)}
                    className="px-4 py-2 rounded-full border border-slate-200 dark:border-[#39393A] text-xs font-semibold text-[#5F6368] dark:text-[#C4C7C5]"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : quizCompleted ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl brand-gradient-soft border border-[#2563EB]/30 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl brand-gradient text-white flex items-center justify-center shrink-0">
                      <Trophy className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-[#5F6368] dark:text-[#C4C7C5]">
                        Retention Accuracy
                      </div>
                      <div className="text-2xl font-bold text-[#1F1F1F] dark:text-white tabular-nums">
                        {quizSummary.correctCount} / {quizSummary.total} ({quizSummary.accuracyPct}%)
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {quizResults.map((res, idx) => {
                    const q = quizQuestions[idx];
                    if (!q) return null;
                    return (
                      <div
                        key={`${q.id}-${idx}`}
                        className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200/70 dark:border-[#39393A] text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-[#1F1F1F] dark:text-white truncate">
                            {q.word.german}
                          </div>
                          <div className="text-[#5F6368] dark:text-[#9AA0A6] truncate">
                            {q.word.english}
                          </div>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 font-semibold shrink-0 ${
                            res.correct
                              ? 'text-emerald-600 dark:text-[#6DD58C]'
                              : 'text-amber-600 dark:text-[#FBBF24]'
                          }`}
                        >
                          {res.correct ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Correct
                            </>
                          ) : (
                            <>
                              <RotateCcw className="w-3.5 h-3.5" />
                              Review
                            </>
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {quizSummary.masteredWordIds.length > 0 && (
                  <button
                    type="button"
                    disabled={quizMasteredSaved}
                    onClick={() => {
                      quizSummary.masteredWordIds.forEach((wordId) => {
                        void onUpdateStatus(wordId, {
                          isLearned: true,
                          needsPractice: false,
                        });
                      });
                      setQuizMasteredSaved(true);
                    }}
                    className={`w-full py-2.5 px-4 rounded-full text-xs font-semibold transition-colors ${
                      quizMasteredSaved
                        ? 'bg-emerald-50 dark:bg-[#6DD58C]/15 border border-emerald-300 dark:border-[#6DD58C]/40 text-emerald-700 dark:text-[#6DD58C]'
                        : 'bg-[#1E8E3E] hover:bg-emerald-700 text-white'
                    }`}
                  >
                    {quizMasteredSaved
                      ? `Marked ${quizSummary.masteredWordIds.length} Words as Learned`
                      : `Mark ${quizSummary.masteredWordIds.length} Correct Word${
                          quizSummary.masteredWordIds.length === 1 ? '' : 's'
                        } as Learned`}
                  </button>
                )}

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => startNeedsPracticeQuiz(quizDirection)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-xs font-semibold text-[#1F1F1F] dark:text-white"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Retake Quiz
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuizOpen(false)}
                    className="px-5 py-2 rounded-full brand-gradient text-white text-xs font-semibold"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : activeQuizQuestion ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                  <div className="flex items-center gap-1.5 text-[#5F6368] dark:text-[#9AA0A6]">
                    <span className="font-semibold text-[#1D4ED8] dark:text-[#7DD3FC]">
                      {activeQuizQuestion.word.level}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{activeQuizQuestion.word.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums font-semibold">
                      Score {quizResults.filter((r) => r.correct).length}/{quizResults.length}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 bg-[#F1F3F4] dark:bg-[#282A2C] p-0.5 rounded-full">
                    {(
                      [
                        { id: 'mixed', label: 'Mixed' },
                        { id: 'de-to-en', label: 'DE → EN' },
                        { id: 'en-to-de', label: 'EN → DE' },
                      ] as const
                    ).map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => startNeedsPracticeQuiz(mode.id)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                          quizDirection === mode.id
                            ? 'bg-white dark:bg-[#1E1F20] text-[#1D4ED8] dark:text-[#7DD3FC] shadow-2xs'
                            : 'text-[#5F6368] dark:text-[#9AA0A6]'
                        }`}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="h-1.5 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] overflow-hidden">
                  <div
                    className="h-full brand-gradient rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.round(
                        ((quizIndex + (quizSelectedIdx !== null ? 1 : 0)) /
                          quizQuestions.length) *
                          100,
                      )}%`,
                    }}
                  />
                </div>

                <div className="p-4 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#5F6368] dark:text-[#9AA0A6]">
                      {activeQuizQuestion.direction === 'de-to-en'
                        ? 'Choose the matching meaning'
                        : 'Choose the matching German word'}
                    </span>
                    {activeQuizQuestion.direction === 'de-to-en' && (
                      <button
                        type="button"
                        onClick={() =>
                          void speakText(
                            `quiz-q-${activeQuizQuestion.id}`,
                            activeQuizQuestion.word.german,
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-[11px] font-semibold text-[#1D4ED8] dark:text-[#7DD3FC]"
                      >
                        <Volume2 className="w-3 h-3" />
                        Listen
                      </button>
                    )}
                  </div>

                  <div className="text-xl font-bold text-[#1F1F1F] dark:text-white">
                    {activeQuizQuestion.promptText}
                  </div>
                  {activeQuizQuestion.direction === 'de-to-en' &&
                    activeQuizQuestion.word.ipa && (
                      <div className="text-xs font-mono text-[#5F6368] dark:text-[#9AA0A6]">
                        {activeQuizQuestion.word.ipa}
                      </div>
                    )}
                  {activeQuizQuestion.subPrompt && (
                    <div className="text-xs font-medium text-[#6D28D9] dark:text-[#C4B5FD]">
                      {nativeLang.name}: {activeQuizQuestion.subPrompt}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  {activeQuizQuestion.options.map((opt, optIdx) => {
                    const answered = quizSelectedIdx !== null;
                    const isSelected = quizSelectedIdx === optIdx;
                    const isCorrect = optIdx === activeQuizQuestion.correctIndex;
                    const letter = String.fromCharCode(65 + optIdx);

                    let optionStyle =
                      'bg-white dark:bg-[#131314] border-slate-200 dark:border-[#39393A] hover:border-[#2563EB] text-[#1F1F1F] dark:text-white';
                    if (answered) {
                      if (isCorrect) {
                        optionStyle =
                          'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-900 dark:text-emerald-200';
                      } else if (isSelected) {
                        optionStyle =
                          'bg-red-50 dark:bg-red-950/40 border-red-500 text-red-900 dark:text-red-200';
                      } else {
                        optionStyle =
                          'bg-[#F1F3F4] dark:bg-[#131314] border-slate-200 dark:border-[#39393A] text-[#5F6368] dark:text-[#9AA0A6] opacity-70';
                      }
                    }

                    return (
                      <button
                        key={`${activeQuizQuestion.id}-${optIdx}`}
                        type="button"
                        disabled={answered}
                        onClick={() => {
                          setQuizSelectedIdx(optIdx);
                          setQuizResults((prev) => [
                            ...prev,
                            {
                              wordId: activeQuizQuestion.id,
                              correct: optIdx === activeQuizQuestion.correctIndex,
                            },
                          ]);
                        }}
                        className={`w-full text-left px-4 py-3 rounded-2xl border text-sm font-semibold flex items-center justify-between gap-3 transition-colors ${optionStyle}`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span className="w-6 h-6 rounded-full bg-slate-100 dark:bg-[#282A2C] text-xs font-bold flex items-center justify-center shrink-0">
                            {letter}
                          </span>
                          <span className="truncate">{opt}</span>
                        </span>
                        {answered && isCorrect && (
                          <span className="text-[11px] font-bold text-emerald-700 dark:text-[#6DD58C] shrink-0">
                            Correct
                          </span>
                        )}
                        {answered && isSelected && !isCorrect && (
                          <span className="text-[11px] font-bold text-red-600 dark:text-red-300 shrink-0">
                            Incorrect
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {quizSelectedIdx !== null && (
                  <div className="p-3.5 rounded-2xl bg-[#F1F3F4] dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-bold ${
                          quizSelectedIdx === activeQuizQuestion.correctIndex
                            ? 'text-emerald-700 dark:text-[#6DD58C]'
                            : 'text-red-600 dark:text-red-300'
                        }`}
                      >
                        {quizSelectedIdx === activeQuizQuestion.correctIndex
                          ? 'Correct! Great recall.'
                          : `Answer: ${activeQuizQuestion.correctAnswer}`}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          void speakText(
                            `quiz-ans-${activeQuizQuestion.id}`,
                            activeQuizQuestion.word.german,
                          )
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] dark:text-[#7DD3FC]"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        Audio
                      </button>
                    </div>
                    {activeQuizQuestion.word.exampleGerman && (
                      <p className="text-xs text-[#5F6368] dark:text-[#C4C7C5]">
                        &ldquo;{activeQuizQuestion.word.exampleGerman}&rdquo;
                      </p>
                    )}
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          if (quizIndex + 1 < quizQuestions.length) {
                            setQuizIndex((i) => i + 1);
                            setQuizSelectedIdx(null);
                          } else {
                            setQuizCompleted(true);
                          }
                        }}
                        className="px-5 py-2 rounded-full brand-gradient text-white text-xs font-semibold"
                      >
                        {quizIndex + 1 < quizQuestions.length ? 'Next Question →' : 'View Results'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
