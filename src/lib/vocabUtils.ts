import type { CefrVocabLevel, VocabularyWord } from './firestoreService.ts';

export const CEFR_VOCAB_LEVELS: readonly CefrVocabLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export type VocabStatusFilter = 'all' | 'favorites' | 'learned' | 'practice';

export function extractVocabCategories(words: VocabularyWord[]): string[] {
  const seen = new Set<string>();
  for (const w of words) {
    if (w.category && w.category.trim()) {
      seen.add(w.category.trim());
    }
  }
  return ['All Categories', ...Array.from(seen).sort((a, b) => a.localeCompare(b))];
}

export function filterVocabularyWords(
  words: VocabularyWord[],
  levelFilter: 'All' | CefrVocabLevel,
  statusFilter: VocabStatusFilter,
  query: string,
  categoryFilter = 'All Categories',
): VocabularyWord[] {
  const q = query.trim().toLowerCase();
  return words.filter((w) => {
    if (levelFilter !== 'All' && w.level !== levelFilter) return false;
    if (categoryFilter && categoryFilter !== 'All Categories' && w.category !== categoryFilter) {
      return false;
    }
    if (statusFilter === 'favorites' && !w.isFavorite) return false;
    if (statusFilter === 'learned' && !w.isLearned) return false;
    if (statusFilter === 'practice' && !w.needsPractice) return false;
    if (!q) return true;
    return (
      w.german.toLowerCase().includes(q) ||
      w.english.toLowerCase().includes(q) ||
      w.nativeMeaning.toLowerCase().includes(q) ||
      w.category.toLowerCase().includes(q) ||
      (w.exampleGerman || '').toLowerCase().includes(q)
    );
  });
}

export function countVocabularyByLevel(
  words: VocabularyWord[],
): Record<'All' | CefrVocabLevel, number> {
  const counts: Record<'All' | CefrVocabLevel, number> = {
    All: words.length,
    A1: 0,
    A2: 0,
    B1: 0,
    B2: 0,
    C1: 0,
    C2: 0,
  };
  for (const w of words) {
    if (w.level in counts) {
      counts[w.level] += 1;
    }
  }
  return counts;
}

export function detectArticleFromGerman(rawGerman: string, explicitArticle?: string): string {
  if (explicitArticle && explicitArticle.trim()) return explicitArticle.trim();
  const lowered = rawGerman.trim().toLowerCase();
  if (lowered.startsWith('der ')) return 'der';
  if (lowered.startsWith('die ')) return 'die';
  if (lowered.startsWith('das ')) return 'das';
  return '';
}

export function mergeMissingSeedVocabulary(
  existing: VocabularyWord[],
  seedWords: Array<Omit<VocabularyWord, 'uid' | 'updatedAtMs'>>,
  uid: string,
): VocabularyWord[] {
  const existingKeys = new Set(existing.map((w) => w.german.trim().toLowerCase()));
  const now = Date.now();
  const additions: VocabularyWord[] = [];
  for (const seed of seedWords) {
    if (!existingKeys.has(seed.german.trim().toLowerCase())) {
      additions.push({
        ...seed,
        uid,
        updatedAtMs: now,
      });
    }
  }
  return [...existing, ...additions];
}

export type VocabQuizDirection = 'de-to-en' | 'en-to-de' | 'mixed';

export interface VocabQuizQuestion {
  id: string;
  word: VocabularyWord;
  direction: 'de-to-en' | 'en-to-de';
  promptText: string;
  subPrompt?: string;
  options: string[];
  correctAnswer: string;
  correctIndex: number;
}

export interface VocabQuizSummary {
  total: number;
  correctCount: number;
  accuracyPct: number;
  masteredWordIds: string[];
  missedWordIds: string[];
}

const FALLBACK_ENGLISH_DISTRACTORS = [
  'Window',
  'Journey',
  'Morning',
  'Breakfast',
  'Library',
  'Schedule',
];

const FALLBACK_GERMAN_DISTRACTORS = [
  'das Fenster',
  'die Reise',
  'der Morgen',
  'das Frühstück',
  'die Bibliothek',
  'der Termin',
];

function createSeededRng(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function generatePracticeQuizQuestions(
  words: VocabularyWord[],
  options?: {
    maxQuestions?: number;
    direction?: VocabQuizDirection;
    seed?: number;
    useNativeMeaning?: boolean;
  },
): VocabQuizQuestion[] {
  const practiceWords = words.filter((w) => w.needsPractice);
  if (practiceWords.length === 0) return [];

  const maxQuestions = Math.max(1, options?.maxQuestions ?? 10);
  const directionMode: VocabQuizDirection = options?.direction ?? 'mixed';
  const rng = createSeededRng(options?.seed ?? 1337);
  const useNative = Boolean(options?.useNativeMeaning);

  const selectedTargets = shuffleWithRng(practiceWords, rng).slice(0, maxQuestions);

  return selectedTargets.map((target, idx) => {
    const dir: 'de-to-en' | 'en-to-de' =
      directionMode === 'mixed'
        ? idx % 2 === 0
          ? 'de-to-en'
          : 'en-to-de'
        : directionMode;

    const targetMeaning =
      useNative && target.nativeMeaning && target.nativeMeaning !== target.english
        ? `${target.english} (${target.nativeMeaning})`
        : target.english;

    const correctAnswer = dir === 'de-to-en' ? targetMeaning : target.german;
    const promptText = dir === 'de-to-en' ? target.german : target.english;
    const subPrompt =
      dir === 'en-to-de' && useNative && target.nativeMeaning && target.nativeMeaning !== target.english
        ? target.nativeMeaning
        : undefined;

    const sameLevelPool = words.filter((w) => w.id !== target.id && w.level === target.level);
    const otherPool = words.filter((w) => w.id !== target.id && w.level !== target.level);
    const candidateWords = [
      ...shuffleWithRng(sameLevelPool, rng),
      ...shuffleWithRng(otherPool, rng),
    ];

    const seen = new Set<string>([correctAnswer.trim().toLowerCase()]);
    const distractors: string[] = [];

    for (const cand of candidateWords) {
      if (distractors.length >= 3) break;
      const label =
        dir === 'de-to-en'
          ? useNative && cand.nativeMeaning && cand.nativeMeaning !== cand.english
            ? `${cand.english} (${cand.nativeMeaning})`
            : cand.english
          : cand.german;
      const key = label.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      distractors.push(label);
    }

    const fallbackList =
      dir === 'de-to-en' ? FALLBACK_ENGLISH_DISTRACTORS : FALLBACK_GERMAN_DISTRACTORS;
    for (const fb of fallbackList) {
      if (distractors.length >= 3) break;
      const key = fb.trim().toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        distractors.push(fb);
      }
    }

    const combinedOptions = shuffleWithRng([correctAnswer, ...distractors.slice(0, 3)], rng);
    const correctIndex = combinedOptions.indexOf(correctAnswer);

    return {
      id: target.id,
      word: target,
      direction: dir,
      promptText,
      subPrompt,
      options: combinedOptions,
      correctAnswer,
      correctIndex,
    };
  });
}

export function computeVocabQuizSummary(
  results: Array<{ wordId: string; correct: boolean }>,
): VocabQuizSummary {
  if (results.length === 0) {
    return {
      total: 0,
      correctCount: 0,
      accuracyPct: 0,
      masteredWordIds: [],
      missedWordIds: [],
    };
  }
  const masteredWordIds: string[] = [];
  const missedWordIds: string[] = [];
  for (const r of results) {
    if (r.correct) {
      if (!masteredWordIds.includes(r.wordId)) masteredWordIds.push(r.wordId);
    } else if (!missedWordIds.includes(r.wordId)) {
      missedWordIds.push(r.wordId);
    }
  }
  const correctCount = results.filter((r) => r.correct).length;
  return {
    total: results.length,
    correctCount,
    accuracyPct: Math.round((correctCount / results.length) * 100),
    masteredWordIds,
    missedWordIds,
  };
}

export interface ParsedBulkVocabCandidate {
  id: string;
  german: string;
  article: string;
  isVerb: boolean;
  english: string;
  nativeMeaning: string;
  exampleGerman: string;
  level: CefrVocabLevel;
  needsLookup: boolean;
}

function stripLeadingListMarker(line: string): string {
  return line
    .replace(/^\s*(?:[-*•–—]+|\d+[.)\]])\s*/, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .trim();
}

export function parseBulkVocabularyLines(
  rawText: string,
  defaultLevel: CefrVocabLevel = 'A1',
): ParsedBulkVocabCandidate[] {
  const lines = rawText
    .split(/\r?\n/)
    .map(stripLeadingListMarker)
    .filter((line) => line.length > 0 && !line.startsWith('#'));

  const seenGerman = new Set<string>();
  const results: ParsedBulkVocabCandidate[] = [];

  for (let idx = 0; idx < lines.length; idx += 1) {
    const line = lines[idx];
    let germanPart = '';
    let meaningPart = '';

    // 1. Check explicit separators: tab, " - ", " — ", " – ", " : ", " = "
    const sepMatch = line.match(/^(.+?)(?:\t|\s+[—–-]\s+|\s*[:=]\s+|:\s+)(.+)$/);
    if (sepMatch) {
      germanPart = sepMatch[1].trim();
      meaningPart = sepMatch[2].trim();
    } else {
      // 2. Check trailing parenthetical meaning: "der Bahnhof (train station)"
      const parenMatch = line.match(/^(.+?)\s*\(([^)]{2,80})\)\s*$/);
      if (parenMatch) {
        germanPart = parenMatch[1].trim();
        meaningPart = parenMatch[2].trim();
      } else {
        germanPart = line.trim();
      }
    }

    if (!germanPart) continue;

    // Strip inline IPA like "/ˈvoːnʊŋ/" if copied from ChatGPT
    germanPart = germanPart.replace(/\/[^/]{1,40}\//g, '').trim();
    meaningPart = meaningPart.replace(/^\s*[-—–:]\s*/, '').trim();

    if (!germanPart) continue;

    const dedupKey = germanPart.toLowerCase();
    if (seenGerman.has(dedupKey)) continue;
    seenGerman.add(dedupKey);

    const detectedArticle = detectArticleFromGerman(germanPart);
    const looksVerb =
      !detectedArticle &&
      /^(?:sich\s+)?[a-zäöüß]+(?:en|ern|eln)$/i.test(germanPart.split(/\s+/)[0] || '');

    results.push({
      id: `bulk-${idx}-${dedupKey.replace(/[^a-z0-9]/g, '').slice(0, 12) || idx}`,
      german: germanPart,
      article: detectedArticle || (looksVerb ? 'Verb' : ''),
      isVerb: looksVerb,
      english: meaningPart,
      nativeMeaning: '',
      exampleGerman: '',
      level: defaultLevel,
      needsLookup: meaningPart.length === 0,
    });

    if (results.length >= 40) break;
  }

  return results;
}


