import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  KlaraIncrementalStreamTracker,
  parseKlaraTaggedOutput,
} from '../lib/klaraStreamUtils.ts';
import { compareGermanPronunciation } from '../lib/pronunciationUtils.ts';
import { buildOfflineAfrinReply } from '../lib/friendsZoneUtils.ts';
import { clampStr, BLUEPRINT_LIMITS } from '../lib/validation.ts';

let cachedKey: string | undefined;
let aiClient: GoogleGenAI | null = null;
let ttsClient: GoogleGenAI | null = null;

function getClients(): { ai: GoogleGenAI; ttsAi: GoogleGenAI } {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error(
      'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets.',
    ) as Error & { status?: number };
    err.status = 503;
    throw err;
  }

  if (!aiClient || !ttsClient || cachedKey !== apiKey) {
    cachedKey = apiKey;
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    ttsClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }

  return { ai: aiClient, ttsAi: ttsClient };
}

type GeminiNormalizedError = Error & {
  status?: number;
  retryable?: boolean;
  retryAfterSeconds?: number;
};

function normalizeGeminiError(err: unknown): GeminiNormalizedError {
  const rawMsg = err instanceof Error ? err.message : String(err);
  let status = (err as { status?: number })?.status;
  let cleanMessage = rawMsg;

  try {
    const parsed = JSON.parse(rawMsg) as { error?: { code?: number; message?: string } };
    if (parsed?.error) {
      status = parsed.error.code || status;
      cleanMessage = parsed.error.message || cleanMessage;
    }
  } catch {
    // Keep raw message if not JSON
  }

  const resolvedStatus =
    status || (/429|RESOURCE_EXHAUSTED/i.test(rawMsg) ? 429 : /503|UNAVAILABLE/i.test(rawMsg) ? 503 : 500);
  const retryable =
    resolvedStatus === 503 ||
    resolvedStatus === 429 ||
    resolvedStatus === 502 ||
    resolvedStatus === 504 ||
    /503|429|UNAVAILABLE|high demand|RESOURCE_EXHAUSTED|temporar|overloaded/i.test(cleanMessage);

  const friendlyMessage = retryable
    ? 'AI translation service is temporarily busy due to high demand. Please retry in a few seconds.'
    : cleanMessage;

  const out = new Error(friendlyMessage) as GeminiNormalizedError;
  out.status = resolvedStatus;
  out.retryable = retryable;
  if (retryable) {
    out.retryAfterSeconds = resolvedStatus === 429 ? 4 : 3;
  }
  return out;
}

function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  const status = (err as { status?: number })?.status;
  return (
    status === 503 ||
    status === 429 ||
    status === 502 ||
    status === 504 ||
    /503|429|UNAVAILABLE|high demand|RESOURCE_EXHAUSTED|overloaded|ECONNRESET|ETIMEDOUT/i.test(msg)
  );
}

async function generateJsonWithFallback(params: {
  contents: string;
  systemInstruction: string;
  responseSchema: Record<string, unknown>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
}): Promise<Record<string, any>> {
  const { ai } = getClients();
  const attempts: Array<{ model: string; useThinking: boolean; baseDelayMs: number }> = [
    { model: 'gemini-4-hydrogen', useThinking: true, baseDelayMs: 0 },
    { model: 'gemini-3.1-flash-lite', useThinking: false, baseDelayMs: 380 },
    { model: 'gemini-4-hydrogen', useThinking: false, baseDelayMs: 850 },
    { model: 'gemini-3.1-flash-lite', useThinking: false, baseDelayMs: 1450 },
  ];

  let lastError: unknown;
  for (const attempt of attempts) {
    if (attempt.baseDelayMs > 0) {
      const jitter = Math.floor(Math.random() * 220);
      await new Promise((r) => setTimeout(r, attempt.baseDelayMs + jitter));
    }
    try {
      const response = await ai.models.generateContent({
        model: attempt.model,
        contents: params.contents,
        config: {
          systemInstruction: params.systemInstruction,
          ...(attempt.useThinking
            ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : {}),
          responseMimeType: 'application/json',
          responseSchema: params.responseSchema,
        },
      });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return JSON.parse((response.text ?? '{}').trim()) as Record<string, any>;
    } catch (err) {
      lastError = err;
      if (!isTransientError(err)) {
        throw normalizeGeminiError(err);
      }
    }
  }

  throw normalizeGeminiError(lastError);
}

export type TranslationDirection = 'auto' | 'en-to-de' | 'de-to-en';

export interface TranslateGermanParams {
  germanText: string;
  targetLanguageCode: string;
  targetLanguageName: string;
  includeTransliteration?: boolean;
  direction?: TranslationDirection;
}

export interface TranslateGermanResult {
  inputText: string;
  detectedDirection: 'en-to-de' | 'de-to-en';
  sourceGerman: string;
  germanTranslation: string;
  phonetic: string;
  english: string;
  englishGrammarNote: string;
  nativeLanguageCode: string;
  nativeLanguageName: string;
  nativeTranslation: string;
  nativeTransliteration: string;
  nativeCulturalNote: string;
  exampleGerman: string;
  exampleEnglish: string;
  exampleNative: string;
}

function heuristicLooksEnglish(text: string): boolean {
  if (/[äöüßÄÖÜ]/.test(text)) return false;
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z\s']/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const enHints = new Set([
    'the',
    'a',
    'an',
    'i',
    'you',
    'we',
    'they',
    'is',
    'are',
    'am',
    'was',
    'were',
    'would',
    'like',
    'want',
    'need',
    'where',
    'when',
    'what',
    'how',
    'why',
    'good',
    'morning',
    'evening',
    'night',
    'hello',
    'please',
    'thank',
    'thanks',
    'coffee',
    'breakfast',
    'train',
    'station',
    'my',
    'your',
    'this',
    'that',
    'with',
    'for',
    'from',
    'to',
    'can',
    'could',
    'have',
    'has',
  ]);
  const deHints = new Set([
    'der',
    'die',
    'das',
    'ein',
    'eine',
    'einen',
    'ich',
    'du',
    'wir',
    'ihr',
    'sie',
    'ist',
    'sind',
    'bin',
    'und',
    'oder',
    'nicht',
    'mit',
    'für',
    'von',
    'zu',
    'wo',
    'wie',
    'was',
    'wann',
    'warum',
    'guten',
    'morgen',
    'danke',
    'bitte',
    'gern',
    'hätte',
    'möchte',
    'bahnhof',
    'kaffee',
  ]);
  let enScore = 0;
  let deScore = 0;
  for (const t of tokens) {
    if (enHints.has(t)) enScore++;
    if (deHints.has(t)) deScore++;
  }
  return enScore > deScore;
}

export async function translateGerman(
  params: TranslateGermanParams,
): Promise<TranslateGermanResult> {
  getClients();
  const inputText = clampStr(params.germanText, BLUEPRINT_LIMITS.maxGermanSourceLen);
  const targetCode = clampStr(params.targetLanguageCode || 'en', 16) || 'en';
  const targetName = clampStr(params.targetLanguageName || 'English', 64) || 'English';
  const isEnglishOnly = targetCode.toLowerCase() === 'en';
  const requestedDirection: TranslationDirection = params.direction ?? 'auto';

  const directionInstruction =
    requestedDirection === 'en-to-de'
      ? `The user explicitly selected ENGLISH -> GERMAN translation. Translate the English input into natural, accurate standard German (Hochdeutsch, with der/die/das article if noun), keep English meaning aligned in "english", and ALSO translate accurately into ${targetName} (${targetCode}). Set detectedDirection to "en-to-de".`
      : requestedDirection === 'de-to-en'
        ? `The user explicitly selected GERMAN -> ENGLISH translation. Keep the corrected/canonical German phrase in "germanTranslation", translate it accurately into English in "english", and ALSO translate accurately into ${targetName} (${targetCode}). Set detectedDirection to "de-to-en".`
        : `First detect whether "${inputText}" is English or German:
- If English: set detectedDirection to "en-to-de", put the accurate standard German translation (with der/die/das article for nouns) in "germanTranslation", keep the natural English meaning in "english", and provide the accurate ${targetName} (${targetCode}) translation in "nativeTranslation".
- If German: set detectedDirection to "de-to-en", put the canonical German text in "germanTranslation", translate it into natural English in "english", and translate it into ${targetName} (${targetCode}) in "nativeTranslation".`;

  const prompt = [
    `Analyze and perform bilingual + native-language translation for this learner input:`,
    `Input text: "${inputText}"`,
    directionInstruction,
    `Reference language: English (always required).`,
    `Learner native language: ${targetName} (${targetCode}).`,
    isEnglishOnly
      ? `Since the learner's native language is English, set nativeTranslation equal to english, nativeCulturalNote to a helpful English learner usage tip, exampleNative equal to exampleEnglish, and nativeTransliteration to "".`
      : `Provide accurate natural translations in BOTH English AND ${targetName} (${targetCode}) for both the main phrase and a practical CEFR A1-B1 German example sentence. ${
          params.includeTransliteration
            ? `Include a Latin-script pronunciation transliteration in nativeTransliteration for the ${targetName} meaning.`
            : `Set nativeTransliteration to "" unless helpful.`
        }`,
    `Always include a phonetic pronunciation guide for the GERMAN output/phrase (e.g. "/das ˈfʁyːʃtʏk/ · FROO-shtook") and a concise English grammar note (article gender, case, verb position, or polite register).`,
  ].join('\n');

  const parsed = await generateJsonWithFallback({
    contents: prompt,
    systemInstruction:
      'You are DeutschMate, a precise bidirectional German-English linguistics and native-language translation engine. Never confuse translation directions. Output clean JSON only.',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        detectedDirection: { type: Type.STRING },
        germanTranslation: { type: Type.STRING },
        phonetic: { type: Type.STRING },
        english: { type: Type.STRING },
        englishGrammarNote: { type: Type.STRING },
        nativeTranslation: { type: Type.STRING },
        nativeTransliteration: { type: Type.STRING },
        nativeCulturalNote: { type: Type.STRING },
        exampleGerman: { type: Type.STRING },
        exampleEnglish: { type: Type.STRING },
        exampleNative: { type: Type.STRING },
      },
      required: [
        'detectedDirection',
        'germanTranslation',
        'phonetic',
        'english',
        'englishGrammarNote',
        'nativeTranslation',
        'nativeTransliteration',
        'nativeCulturalNote',
        'exampleGerman',
        'exampleEnglish',
        'exampleNative',
      ],
    },
  });

  const detectedDirection: 'en-to-de' | 'de-to-en' =
    requestedDirection === 'en-to-de' || requestedDirection === 'de-to-en'
      ? requestedDirection
      : String(parsed.detectedDirection || '').toLowerCase() === 'en-to-de' ||
          heuristicLooksEnglish(inputText)
        ? 'en-to-de'
        : 'de-to-en';

  const sourceGerman = clampStr(
    parsed.germanTranslation || inputText,
    BLUEPRINT_LIMITS.maxGermanSourceLen,
  );
  const englishOut = clampStr(
    parsed.english || (detectedDirection === 'en-to-de' ? inputText : ''),
    800,
  );

  return {
    inputText,
    detectedDirection,
    sourceGerman,
    germanTranslation: sourceGerman,
    phonetic: clampStr(parsed.phonetic || '', 240),
    english: englishOut,
    englishGrammarNote: clampStr(parsed.englishGrammarNote || '', 800),
    nativeLanguageCode: targetCode,
    nativeLanguageName: targetName,
    nativeTranslation: clampStr(
      isEnglishOnly ? englishOut : parsed.nativeTranslation || englishOut,
      800,
    ),
    nativeTransliteration: clampStr(parsed.nativeTransliteration || '', 800),
    nativeCulturalNote: clampStr(parsed.nativeCulturalNote || '', 800),
    exampleGerman: clampStr(parsed.exampleGerman || '', 600),
    exampleEnglish: clampStr(parsed.exampleEnglish || '', 600),
    exampleNative: clampStr(
      isEnglishOnly ? parsed.exampleEnglish : parsed.exampleNative || parsed.exampleEnglish,
      600,
    ),
  };
}

export interface LocalizeLearningParams {
  germanWord: string;
  englishMeaning: string;
  exampleGerman: string;
  exampleEnglish: string;
  tipTitleEnglish: string;
  tipBodyEnglish: string;
  targetLanguageCode: string;
  targetLanguageName: string;
}

export interface LocalizeLearningResult {
  nativeWordMeaning: string;
  nativeExampleMeaning: string;
  nativeTipTitle: string;
  nativeTipBody: string;
  nativeLanguageCode: string;
  nativeLanguageName: string;
}

export async function localizeLearningSnippet(
  params: LocalizeLearningParams,
): Promise<LocalizeLearningResult> {
  if (params.targetLanguageCode.toLowerCase() === 'en') {
    return {
      nativeWordMeaning: params.englishMeaning,
      nativeExampleMeaning: params.exampleEnglish,
      nativeTipTitle: params.tipTitleEnglish,
      nativeTipBody: params.tipBodyEnglish,
      nativeLanguageCode: 'en',
      nativeLanguageName: 'English',
    };
  }

  const { ai } = getClients();
  const prompt = [
    `Adapt this German learning dashboard card for a speaker of ${params.targetLanguageName} (${params.targetLanguageCode}).`,
    `German word: ${params.germanWord} (English: ${params.englishMeaning})`,
    `Example German: ${params.exampleGerman} (English: ${params.exampleEnglish})`,
    `Tip title (English): ${params.tipTitleEnglish}`,
    `Tip body (English): ${params.tipBodyEnglish}`,
    `Translate the meanings and tip clearly and naturally into ${params.targetLanguageName}. Keep any German words inside quotes unchanged.`,
  ].join('\n');

  const parsed = await generateJsonWithFallback({
    contents: prompt,
    systemInstruction:
      'You localize German educational cards cleanly into the learner native language. Output JSON only.',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        nativeWordMeaning: { type: Type.STRING },
        nativeExampleMeaning: { type: Type.STRING },
        nativeTipTitle: { type: Type.STRING },
        nativeTipBody: { type: Type.STRING },
      },
      required: [
        'nativeWordMeaning',
        'nativeExampleMeaning',
        'nativeTipTitle',
        'nativeTipBody',
      ],
    },
  });
  return {
    nativeWordMeaning: clampStr(parsed.nativeWordMeaning || params.englishMeaning, 300),
    nativeExampleMeaning: clampStr(parsed.nativeExampleMeaning || params.exampleEnglish, 400),
    nativeTipTitle: clampStr(parsed.nativeTipTitle || params.tipTitleEnglish, 160),
    nativeTipBody: clampStr(parsed.nativeTipBody || params.tipBodyEnglish, 500),
    nativeLanguageCode: params.targetLanguageCode,
    nativeLanguageName: params.targetLanguageName,
  };
}

export interface AskTutorParams {
  question: string;
  topic: string;
  level: string;
  nativeLanguageCode: string;
  nativeLanguageName: string;
}

export interface AskTutorResult {
  answerEnglish: string;
  answerNative: string;
  germanExample: string;
  germanExampleIpa: string;
  germanExampleEnglish: string;
  followUpSuggestions: string[];
}

export async function askGrammarTutor(params: AskTutorParams): Promise<AskTutorResult> {
  const isEnglish = params.nativeLanguageCode.toLowerCase() === 'en';
  const prompt = [
    `You are Hannah, a warm, encouraging, and crystal-clear German grammar tutor speaking to a ${params.level} learner.`,
    `Active grammar topic: ${params.topic}`,
    `Learner question: ${clampStr(params.question, 600)}`,
    `Respond in friendly conversational tutoring style:`,
    `- answerEnglish: concise, memorable English explanation with a concrete pattern or mnemonic.`,
    `- answerNative: parallel natural explanation in ${params.nativeLanguageName} (${params.nativeLanguageCode})${isEnglish ? ' (same as answerEnglish)' : ''}.`,
    `- germanExample: 1 practical German sentence demonstrating the rule.`,
    `- germanExampleIpa: concise IPA pronunciation for germanExample.`,
    `- germanExampleEnglish: natural English translation of germanExample.`,
    `- followUpSuggestions: 2 short follow-up questions the learner might ask next.`,
  ].join('\n');

  const parsed = await generateJsonWithFallback({
    contents: prompt,
    systemInstruction:
      'You are Hannah, the DeutschMate German grammar tutor. Speak warmly, clearly, and concisely for CEFR A1-C2 learners. Output JSON only.',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        answerEnglish: { type: Type.STRING },
        answerNative: { type: Type.STRING },
        germanExample: { type: Type.STRING },
        germanExampleIpa: { type: Type.STRING },
        germanExampleEnglish: { type: Type.STRING },
        followUpSuggestions: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
      required: [
        'answerEnglish',
        'answerNative',
        'germanExample',
        'germanExampleIpa',
        'germanExampleEnglish',
        'followUpSuggestions',
      ],
    },
  });
  return {
    answerEnglish: clampStr(parsed.answerEnglish || '', 1200),
    answerNative: clampStr(
      isEnglish ? parsed.answerEnglish : parsed.answerNative || parsed.answerEnglish,
      1200,
    ),
    germanExample: clampStr(parsed.germanExample || '', 400),
    germanExampleIpa: clampStr(parsed.germanExampleIpa || '', 240),
    germanExampleEnglish: clampStr(parsed.germanExampleEnglish || '', 400),
    followUpSuggestions: Array.isArray(parsed.followUpSuggestions)
      ? parsed.followUpSuggestions.slice(0, 3).map((s: unknown) => clampStr(String(s), 120))
      : [],
  };
}

export interface CafeTurnMessage {
  role: 'user' | 'assistant';
  german: string;
}

export interface CafeRoleplayParams {
  history: CafeTurnMessage[];
  userMessage: string;
  level: string;
  scenario?: string;
  nativeLanguageCode: string;
  nativeLanguageName: string;
}

export interface CafeRoleplayResult {
  replyGerman: string;
  replyIpa: string;
  replyEnglish: string;
  replyNative: string;
  coachingTitle: string;
  coachingTip: string;
  coachingNativeTip: string;
  suggestedReplies: Array<{ german: string; english: string }>;
}

type FastKlaraAttempt = {
  model: 'gemini-3.1-flash-lite' | 'gemini-4-hydrogen';
  thinkingConfig?: { thinkingLevel: ThinkingLevel };
};

const KLARA_FAST_ATTEMPTS: FastKlaraAttempt[] = [
  { model: 'gemini-3.1-flash-lite' },
  { model: 'gemini-4-hydrogen' },
  { model: 'gemini-3.1-flash-lite', thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL } },
];

function shouldFallbackKlaraModel(err: unknown): boolean {
  if (isTransientError(err)) return true;
  const msg = err instanceof Error ? err.message : String(err);
  const status = (err as { status?: number })?.status;
  return (
    status === 404 ||
    status === 400 ||
    /NOT_FOUND|not found|unsupported|thinkingBudget|INVALID_ARGUMENT/i.test(msg)
  );
}

function normalizeCafeRoleplayResult(
  parsed: Partial<CafeRoleplayResult>,
  isEnglish: boolean,
): CafeRoleplayResult {
  const replyEnglish = clampStr(String(parsed.replyEnglish || ''), 500);
  const coachingTip = clampStr(String(parsed.coachingTip || ''), 400);
  return {
    replyGerman: clampStr(String(parsed.replyGerman || ''), 500),
    replyIpa: clampStr(String(parsed.replyIpa || ''), 300),
    replyEnglish,
    replyNative: clampStr(
      isEnglish ? replyEnglish : String(parsed.replyNative || replyEnglish),
      500,
    ),
    coachingTitle: clampStr(String(parsed.coachingTitle || 'Gut gemacht!'), 80),
    coachingTip,
    coachingNativeTip: clampStr(
      isEnglish ? coachingTip : String(parsed.coachingNativeTip || coachingTip),
      400,
    ),
    suggestedReplies: Array.isArray(parsed.suggestedReplies)
      ? parsed.suggestedReplies.slice(0, 3).map((item: unknown) => {
          if (typeof item === 'string') {
            return { german: clampStr(item, 120), english: '' };
          }
          const obj = item as { german?: unknown; english?: unknown };
          return {
            german: clampStr(String(obj?.german || ''), 140),
            english: clampStr(String(obj?.english || ''), 140),
          };
        })
      : [],
  };
}

function buildKlaraPrompt(params: CafeRoleplayParams): {
  prompt: string;
  isEnglish: boolean;
} {
  const isEnglish = params.nativeLanguageCode.toLowerCase() === 'en';
  const scenarioLabel = clampStr(
    params.scenario || 'Im Café bestellen (Ordering at Café Berlin)',
    120,
  );
  const transcript = params.history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'Learner' : 'Klara'}: ${m.german}`)
    .join('\n');

  const prompt = [
    `Scenario: ${scenarioLabel}. You are Klara, a warm, lively native German partner at CEFR ${params.level}.`,
    `Recent turns:\n${transcript || '(Start)'}`,
    `Learner said: "${clampStr(params.userMessage, 400)}"`,
    `Reply warmly in natural spoken German (1-2 concise sentences; always German in replyGerman even if learner spoke English).`,
    `Also provide replyIpa, replyEnglish, ${isEnglish ? 'replyNative (same as replyEnglish)' : `replyNative in ${params.nativeLanguageName} (${params.nativeLanguageCode})`}, coachingTitle, 1-sentence coachingTip, ${isEnglish ? 'coachingNativeTip (same as coachingTip)' : `coachingNativeTip in ${params.nativeLanguageName}`}, and 2 short suggestedReplies.`,
  ].join('\n');

  return { prompt, isEnglish };
}

export async function streamKlaraRoleplayTurn(
  params: CafeRoleplayParams,
  callbacks: {
    onDeDelta?: (germanText: string) => void;
    onDeSentence?: (sentence: string, index: number) => void;
    onComplete?: (result: CafeRoleplayResult) => void;
  },
  abortSignal?: AbortSignal,
): Promise<CafeRoleplayResult> {
  const { ai } = getClients();
  const isEnglish = params.nativeLanguageCode.toLowerCase() === 'en';
  const scenarioLabel = clampStr(
    params.scenario || 'Im Café bestellen (Ordering at Café Berlin)',
    120,
  );
  const transcript = params.history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'Learner' : 'Klara'}: ${m.german}`)
    .join('\n');

  const streamPrompt = [
    `Scenario: ${scenarioLabel}. Level: ${params.level}.`,
    `History:\n${transcript || '(Start)'}`,
    `Learner: "${clampStr(params.userMessage, 400)}"`,
    `Native language: ${params.nativeLanguageName} (${params.nativeLanguageCode}).`,
    `Respond IMMEDIATELY using these exact single-line prefixes in exact order (no markdown, no extra text):`,
    `DE: <Klara's 1-2 engaging spoken German sentences ONLY — reply in German even if learner used English>`,
    `IPA: <IPA for DE>`,
    `EN: <Natural English translation of DE>`,
    `NATIVE: <${isEnglish ? 'Exact copy of EN' : `Natural ${params.nativeLanguageName} translation of DE`}>`,
    `COACH_TITLE: <Short encouraging header e.g. Sehr gut!>`,
    `COACH_TIP: <1 concise encouraging English tip about the learner's German>`,
    `COACH_NATIVE: <${isEnglish ? 'Exact copy of COACH_TIP' : `Same tip in ${params.nativeLanguageName}`}>`,
    `SUGGESTIONS: <German reply 1> || <English 1> ;; <German reply 2> || <English 2>`,
  ].join('\n');

  let lastErr: unknown;
  for (let i = 0; i < KLARA_FAST_ATTEMPTS.length; i += 1) {
    if (abortSignal?.aborted) {
      throw new Error('Request aborted');
    }
    const attempt = KLARA_FAST_ATTEMPTS[i];
    const tracker = new KlaraIncrementalStreamTracker();
    let sentenceIndex = 0;
    let emittedAnyChunk = false;

    try {
      const stream = await ai.models.generateContentStream({
        model: attempt.model,
        contents: streamPrompt,
        config: {
          systemInstruction:
            'You are Klara, a fast, warm native German conversation partner. Follow the exact prefixed line order starting with DE: so speech starts instantaneously.',
          ...(attempt.thinkingConfig ? { thinkingConfig: attempt.thinkingConfig } : {}),
        },
      });

      for await (const chunk of stream) {
        if (abortSignal?.aborted) {
          throw new Error('Request aborted');
        }
        const chunkText = chunk.text ?? '';
        if (!chunkText) continue;
        emittedAnyChunk = true;
        const progress = tracker.feed(chunkText);
        if (progress.deTextChanged) {
          callbacks.onDeDelta?.(progress.deText);
        }
        for (const s of progress.newSentences) {
          callbacks.onDeSentence?.(s, sentenceIndex);
          sentenceIndex += 1;
        }
      }

      const trailing = tracker.flushRemaining();
      for (const s of trailing) {
        callbacks.onDeSentence?.(s, sentenceIndex);
        sentenceIndex += 1;
      }

      const parsed = parseKlaraTaggedOutput(tracker.getRawText(), {
        isEnglishNative: isEnglish,
      });
      const result = normalizeCafeRoleplayResult(parsed, isEnglish);
      if (!result.replyGerman) {
        throw new Error('Empty German reply from model');
      }
      callbacks.onComplete?.(result);
      return result;
    } catch (err) {
      lastErr = err;
      if (abortSignal?.aborted) {
        throw err;
      }
      if (!emittedAnyChunk && i < KLARA_FAST_ATTEMPTS.length - 1 && shouldFallbackKlaraModel(err)) {
        continue;
      }
      throw normalizeGeminiError(err);
    }
  }

  throw normalizeGeminiError(lastErr);
}

export async function continueCafeRoleplay(
  params: CafeRoleplayParams,
): Promise<CafeRoleplayResult> {
  const { ai } = getClients();
  const { prompt, isEnglish } = buildKlaraPrompt(params);
  const schema = {
    type: Type.OBJECT,
    properties: {
      replyGerman: { type: Type.STRING },
      replyIpa: { type: Type.STRING },
      replyEnglish: { type: Type.STRING },
      replyNative: { type: Type.STRING },
      coachingTitle: { type: Type.STRING },
      coachingTip: { type: Type.STRING },
      coachingNativeTip: { type: Type.STRING },
      suggestedReplies: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            german: { type: Type.STRING },
            english: { type: Type.STRING },
          },
          required: ['german', 'english'],
        },
      },
    },
    required: [
      'replyGerman',
      'replyIpa',
      'replyEnglish',
      'replyNative',
      'coachingTitle',
      'coachingTip',
      'coachingNativeTip',
      'suggestedReplies',
    ],
  };

  let lastErr: unknown;
  for (let i = 0; i < KLARA_FAST_ATTEMPTS.length; i += 1) {
    const attempt = KLARA_FAST_ATTEMPTS[i];
    try {
      const resp = await ai.models.generateContent({
        model: attempt.model,
        contents: prompt,
        config: {
          systemInstruction:
            'You are Klara, a fast, warm native German AI conversation partner. Always reply in idiomatic spoken German even if the learner greets or asks in English. Output JSON only.',
          ...(attempt.thinkingConfig ? { thinkingConfig: attempt.thinkingConfig } : {}),
          responseMimeType: 'application/json',
          responseSchema: schema,
        },
      });
      const parsed = JSON.parse((resp.text ?? '{}').trim()) as Partial<CafeRoleplayResult>;
      return normalizeCafeRoleplayResult(parsed, isEnglish);
    } catch (err) {
      lastErr = err;
      if (i < KLARA_FAST_ATTEMPTS.length - 1 && shouldFallbackKlaraModel(err)) {
        continue;
      }
      throw normalizeGeminiError(err);
    }
  }

  throw normalizeGeminiError(lastErr);
}

export interface DynamicVocabParams {
  query?: string;
  level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  count?: number;
  excludeGermanWords?: string[];
  nativeLanguageCode: string;
  nativeLanguageName: string;
}

export interface DynamicVocabCard {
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
  level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  isVerb: boolean;
  detectedDirection?: 'en-to-de' | 'de-to-en';
}

export async function lookupDynamicVocabulary(
  params: DynamicVocabParams,
): Promise<{ words: DynamicVocabCard[] }> {
  const isEnglish = params.nativeLanguageCode.toLowerCase() === 'en';
  const count = Math.min(8, Math.max(1, params.count ?? 4));
  const excludeList = (params.excludeGermanWords ?? []).slice(0, 40).join(', ');
  const cleanQuery = clampStr(params.query || '', 120);
  const queryLooksEnglish = cleanQuery ? heuristicLooksEnglish(cleanQuery) : false;

  const prompt = cleanQuery
    ? [
        `The German learner searched for: "${cleanQuery}" (detected query language hint: ${queryLooksEnglish ? 'English -> find exact German word(s)' : 'German or bilingual -> provide canonical German headword + English & native meanings'}).`,
        `Preferred CEFR context: ${params.level}.`,
        `Learner native language: ${params.nativeLanguageName} (${params.nativeLanguageCode}).`,
        `Return ${Math.min(4, count)} accurate German vocabulary entries matching or closely related to "${cleanQuery}".`,
        `If the search query is in English (for example "breakfast", "apple", "train station"), you MUST return the exact German translation headword in "german" (e.g. "das Frühstück", "der Apfel", "der Bahnhof"), clearly keep the English meaning in "english", AND give the ${params.nativeLanguageName} translation in "nativeMeaning".`,
        `For nouns, ALWAYS include the definite article ("der", "die", or "das") inside "german" and set "article" to "der", "die", or "das", plus plural form in "plural" (e.g. "die Züge").`,
        `For verbs, set "article" to "Verb", "isVerb" to true, and "plural" to present/past stem forms (e.g. "fährt · fuhr"). For adjectives/connectors, set "article" to "Adj" or "Expr" and "isVerb" to false.`,
        `Include IPA pronunciation in "ipa", concise English meaning in "english", ${isEnglish ? 'same English meaning in "nativeMeaning"' : `natural ${params.nativeLanguageName} meaning in "nativeMeaning"`}, and a natural CEFR ${params.level} example sentence in German, English, and ${params.nativeLanguageName}.`,
      ].join('\n')
    : [
        `Generate ${count} high-utility German vocabulary words strictly at CEFR level ${params.level} (Goethe/telc aligned).`,
        excludeList ? `Avoid repeating these words already shown: ${excludeList}.` : '',
        `Include a balanced mix of nouns (with der/die/das), verbs, and everyday/academic expressions appropriate for ${params.level}.`,
        `Learner native language: ${params.nativeLanguageName} (${params.nativeLanguageCode}).`,
        `For nouns, include the definite article in "german" (e.g. "die Verantwortung") and set "article" to "der", "die", or "das", plus plural form.`,
        `For verbs, set "article" to "Verb", "isVerb" to true, and "plural" to key forms.`,
        `Include IPA, English meaning, ${isEnglish ? 'English in nativeMeaning' : `${params.nativeLanguageName} meaning in nativeMeaning`}, and natural German + English + ${params.nativeLanguageName} example sentences.`,
      ]
        .filter(Boolean)
        .join('\n');

  const parsed = await generateJsonWithFallback({
    contents: prompt,
    systemInstruction:
      'You are the DeutschMate German lexicographer. Handle both English-to-German and German-to-English vocabulary queries accurately. Output JSON only.',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        words: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              german: { type: Type.STRING },
              article: { type: Type.STRING },
              plural: { type: Type.STRING },
              ipa: { type: Type.STRING },
              english: { type: Type.STRING },
              nativeMeaning: { type: Type.STRING },
              exampleGerman: { type: Type.STRING },
              exampleEnglish: { type: Type.STRING },
              exampleNative: { type: Type.STRING },
              category: { type: Type.STRING },
              level: { type: Type.STRING },
              isVerb: { type: Type.BOOLEAN },
            },
            required: [
              'german',
              'article',
              'plural',
              'ipa',
              'english',
              'nativeMeaning',
              'exampleGerman',
              'exampleEnglish',
              'exampleNative',
              'category',
              'level',
              'isVerb',
            ],
          },
        },
      },
      required: ['words'],
    },
  });

  const validLevels = new Set(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
  const rawWords = Array.isArray(parsed.words) ? parsed.words : [];
  const words: DynamicVocabCard[] = rawWords
    .map((w: Record<string, unknown>) => {
      const lvlRaw = String(w.level || params.level).toUpperCase().trim();
      const level = (validLevels.has(lvlRaw) ? lvlRaw : params.level) as DynamicVocabCard['level'];
      const english = clampStr(String(w.english || ''), 240);
      const exampleEnglish = clampStr(String(w.exampleEnglish || ''), 360);
      return {
        german: clampStr(String(w.german || ''), 160),
        article: clampStr(String(w.article || ''), 16),
        plural: clampStr(String(w.plural || ''), 120),
        ipa: clampStr(String(w.ipa || ''), 160),
        english,
        nativeMeaning: clampStr(
          isEnglish ? english : String(w.nativeMeaning || english),
          260,
        ),
        exampleGerman: clampStr(String(w.exampleGerman || ''), 360),
        exampleEnglish,
        exampleNative: clampStr(
          isEnglish ? exampleEnglish : String(w.exampleNative || exampleEnglish),
          360,
        ),
        category: clampStr(String(w.category || 'Vocabulary'), 64) || 'Vocabulary',
        level,
        isVerb: Boolean(w.isVerb) || String(w.article || '') === 'Verb',
        detectedDirection: (queryLooksEnglish ? 'en-to-de' : 'de-to-en') as 'en-to-de' | 'de-to-en',
      };
    })
    .filter((w) => w.german && w.english);

  return { words };
}

export interface AutofillVocabInput {
  word: string;
  englishHint?: string;
  level?: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
}

export interface AutofillVocabResultItem {
  inputWord: string;
  german: string;
  article: string;
  ipa: string;
  english: string;
  nativeMeaning: string;
  exampleGerman: string;
  exampleEnglish: string;
  exampleNative: string;
  category: string;
  level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  isVerb: boolean;
}

export async function autofillBulkVocabularyWords(params: {
  items: AutofillVocabInput[];
  nativeLanguageCode: string;
  nativeLanguageName: string;
}): Promise<{ items: AutofillVocabResultItem[] }> {
  const cleanItems = params.items
    .map((item) => ({
      word: clampStr(item.word, 160),
      englishHint: clampStr(item.englishHint || '', 200),
      level: item.level || 'A1',
    }))
    .filter((item) => item.word.length > 0)
    .slice(0, 12);

  if (cleanItems.length === 0) {
    return { items: [] };
  }

  const isEnglish = params.nativeLanguageCode.toLowerCase() === 'en';
  const prompt = [
    `Enrich these German / foreign learner vocabulary entries accurately.`,
    `If an entry is already English or another language, translate it cleanly into standard German (with article der/die/das for nouns) and provide the English meaning.`,
    `For each entry preserve "inputWord" exactly and return:`,
    `- inputWord: exact string from input`,
    `- german: accurate German form (include der/die/das for nouns, lowercase for verbs/adjectives)`,
    `- article: "der" | "die" | "das" | "Verb" | "Adj" | ""`,
    `- ipa: standard IPA pronunciation`,
    `- english: concise English meaning`,
    `- nativeMeaning: natural meaning in ${params.nativeLanguageName} (${params.nativeLanguageCode})${isEnglish ? ' (same as english)' : ''}`,
    `- exampleGerman: short natural German example sentence`,
    `- exampleEnglish: English translation of exampleGerman`,
    `- exampleNative: ${params.nativeLanguageName} translation of exampleGerman${isEnglish ? ' (same as exampleEnglish)' : ''}`,
    `- category: short 1-2 word topic tag (e.g. Daily Life, Travel, Work)`,
    `- level: CEFR level (A1, A2, B1, B2, C1, or C2)`,
    `- isVerb: boolean`,
    `Entries:`,
    JSON.stringify(cleanItems),
  ].join('\n');

  const parsed = await generateJsonWithFallback({
    contents: prompt,
    systemInstruction:
      'You are DeutschMate bilingual German lexicographer. Return accurate CEFR German entries with articles, IPA, meanings, and natural examples. Output JSON only.',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        items: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              inputWord: { type: Type.STRING },
              german: { type: Type.STRING },
              article: { type: Type.STRING },
              ipa: { type: Type.STRING },
              english: { type: Type.STRING },
              nativeMeaning: { type: Type.STRING },
              exampleGerman: { type: Type.STRING },
              exampleEnglish: { type: Type.STRING },
              exampleNative: { type: Type.STRING },
              category: { type: Type.STRING },
              level: { type: Type.STRING },
              isVerb: { type: Type.BOOLEAN },
            },
            required: [
              'inputWord',
              'german',
              'article',
              'ipa',
              'english',
              'nativeMeaning',
              'exampleGerman',
              'exampleEnglish',
              'exampleNative',
              'category',
              'level',
              'isVerb',
            ],
          },
        },
      },
      required: ['items'],
    },
  });

  const validLevels = new Set(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
  const rows = Array.isArray(parsed.items) ? parsed.items : [];
  const items: AutofillVocabResultItem[] = rows
    .map((row: Record<string, unknown>) => {
      const lvl = String(row.level || 'A1').toUpperCase().trim();
      const level = (validLevels.has(lvl) ? lvl : 'A1') as AutofillVocabResultItem['level'];
      const english = clampStr(String(row.english || ''), 240);
      const exampleEnglish = clampStr(String(row.exampleEnglish || ''), 360);
      return {
        inputWord: clampStr(String(row.inputWord || ''), 160),
        german: clampStr(String(row.german || ''), 160),
        article: clampStr(String(row.article || ''), 16),
        ipa: clampStr(String(row.ipa || ''), 160),
        english,
        nativeMeaning: clampStr(
          isEnglish ? english : String(row.nativeMeaning || english),
          260,
        ),
        exampleGerman: clampStr(String(row.exampleGerman || ''), 360),
        exampleEnglish,
        exampleNative: clampStr(
          isEnglish ? exampleEnglish : String(row.exampleNative || exampleEnglish),
          360,
        ),
        category: clampStr(String(row.category || 'Vocabulary'), 64) || 'Vocabulary',
        level,
        isVerb: Boolean(row.isVerb) || String(row.article || '') === 'Verb',
      };
    })
    .filter((it) => it.german && it.english);

  return { items };
}

export interface VocabLocalizeInputItem {
  id: string;
  german: string;
  english: string;
  exampleGerman: string;
  exampleEnglish: string;
}

export interface VocabLocalizeOutputItem {
  id: string;
  nativeMeaning: string;
  exampleNative: string;
}

export async function localizeVocabularyBatch(params: {
  items: VocabLocalizeInputItem[];
  targetLanguageCode: string;
  targetLanguageName: string;
}): Promise<{ items: VocabLocalizeOutputItem[] }> {
  const cleanItems = params.items.slice(0, 16);
  if (cleanItems.length === 0 || params.targetLanguageCode.toLowerCase() === 'en') {
    return {
      items: cleanItems.map((it) => ({
        id: it.id,
        nativeMeaning: it.english,
        exampleNative: it.exampleEnglish,
      })),
    };
  }

  const prompt = [
    `Translate these German vocabulary meanings and example sentences cleanly into natural ${params.targetLanguageName} (${params.targetLanguageCode}).`,
    `Preserve each item's exact "id". Keep translations concise and natural for a German learner:`,
    JSON.stringify(
      cleanItems.map((it) => ({
        id: it.id,
        german: clampStr(it.german, 120),
        english: clampStr(it.english, 160),
        exampleEnglish: clampStr(it.exampleEnglish, 260),
      })),
    ),
  ].join('\n');

  const parsed = await generateJsonWithFallback({
    contents: prompt,
    systemInstruction:
      'You are DeutschMate bilingual lexicographer. Translate word meanings and example sentences accurately into the requested native language. Output JSON only.',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        items: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              nativeMeaning: { type: Type.STRING },
              exampleNative: { type: Type.STRING },
            },
            required: ['id', 'nativeMeaning', 'exampleNative'],
          },
        },
      },
      required: ['items'],
    },
  });

  const rawList = Array.isArray(parsed.items) ? parsed.items : [];
  const byId = new Map<string, VocabLocalizeOutputItem>();
  for (const row of rawList) {
    const obj = row as { id?: unknown; nativeMeaning?: unknown; exampleNative?: unknown };
    const id = clampStr(String(obj?.id || ''), 80);
    if (id) {
      byId.set(id, {
        id,
        nativeMeaning: clampStr(String(obj?.nativeMeaning || ''), 240),
        exampleNative: clampStr(String(obj?.exampleNative || ''), 360),
      });
    }
  }

  return {
    items: cleanItems.map((src) => {
      const translated = byId.get(src.id);
      return {
        id: src.id,
        nativeMeaning: translated?.nativeMeaning || src.english,
        exampleNative: translated?.exampleNative || src.exampleEnglish,
      };
    }),
  };
}

export async function transcribeUserSpeech(params: {
  audioBase64: string;
  mimeType: string;
  languageHint?: string;
}): Promise<{ transcript: string; hasSpeech: boolean }> {
  const { ttsAi } = getClients();
  const attempts: Array<{ model: string; delayMs: number }> = [
    { model: 'gemini-3.5-transcribe', delayMs: 0 },
    { model: 'gemini-3.5-transcribe', delayMs: 350 },
    { model: 'gemini-3.1-flash-lite', delayMs: 250 },
  ];

  let raw = '';
  let lastErr: unknown;
  for (const attempt of attempts) {
    if (attempt.delayMs > 0) {
      await new Promise((r) => setTimeout(r, attempt.delayMs));
    }
    try {
      const resp = await ttsAi.models.generateContent({
        model: attempt.model,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: params.mimeType || 'audio/wav',
                data: params.audioBase64,
              },
            },
            {
              text: `Transcribe verbatim the speech in this audio${
                params.languageHint ? ` (primary language hint: ${params.languageHint})` : ''
              }. If there is only silence or noise with no recognizable speech, reply with exactly: [NO_SPEECH]`,
            },
          ],
        },
      });
      raw = (resp.text ?? '').trim();
      lastErr = null;
      break;
    } catch (err) {
      lastErr = err;
      if (!isTransientError(err)) {
        throw normalizeGeminiError(err);
      }
    }
  }

  if (lastErr) {
    throw normalizeGeminiError(lastErr);
  }

  if (!raw || raw === '[NO_SPEECH]' || /\[NO_SPEECH\]/i.test(raw)) {
    return { transcript: '', hasSpeech: false };
  }

  const cleaned = raw.replace(/^["'“„]+|["'”]+$/g, '').trim();
  return {
    transcript: clampStr(cleaned, 500),
    hasSpeech: Boolean(cleaned),
  };
}

export async function generateGermanSpeech(params: {
  text: string;
  rate?: number;
}): Promise<{ mimeType: string; audioBase64: string }> {
  const { ttsAi } = getClients();
  const cleanText = clampStr(params.text, 500);
  if (!cleanText) {
    const err = new Error('Text is required for speech synthesis.') as Error & {
      status?: number;
    };
    err.status = 400;
    throw err;
  }

  const paceStyle =
    typeof params.rate === 'number' && params.rate <= 0.82
      ? 'Speak clearly, slowly, and articulately in standard High German (Hochdeutsch) for a beginner learner.'
      : typeof params.rate === 'number' && params.rate >= 1.08
        ? 'Speak briskly, naturally, and crisply at fluent conversational speed in standard High German (Hochdeutsch).'
        : 'Speak naturally and clearly in standard High German (Hochdeutsch).';

  const ttsAttempts: Array<{ model: string; delayMs: number }> = [
    { model: 'gemini-3.8-flash-lite-tts', delayMs: 0 },
    { model: 'gemini-3.8-flash-tts', delayMs: 250 },
  ];

  let lastErr: unknown;
  for (const attempt of ttsAttempts) {
    if (attempt.delayMs > 0) {
      await new Promise((r) => setTimeout(r, attempt.delayMs));
    }
    try {
      const response = await ttsAi.models.generateContent({
        model: attempt.model,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: cleanText,
                speechMetadata: {
                  style: paceStyle,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        return {
          mimeType: 'audio/wav',
          audioBase64: base64Audio,
        };
      }
    } catch (err) {
      lastErr = err;
      if (!isTransientError(err)) {
        throw normalizeGeminiError(err);
      }
    }
  }

  if (lastErr) {
    throw normalizeGeminiError(lastErr);
  }
  throw new Error('TTS model returned no audio data.');
}

export interface AssessPronunciationParams {
  audioBase64: string;
  mimeType: string;
  referenceText: string;
  nativeLanguageCode: string;
  nativeLanguageName: string;
}

export interface PronunciationAssessmentResponse {
  recognized: boolean;
  status: 'Matched' | 'Partial' | 'NoMatch';
  assessmentEngine: 'azure-speech-de-DE' | 'gemini-transcribe-word-alignment';
  prosodySupported: boolean;
  recognizedText: string;
  referenceText: string;
  wordMatchScore: number;
  completenessScore: number;
  pronunciationScore?: number;
  fluencyScore?: number;
  words: ReturnType<typeof compareGermanPronunciation>['words'];
  englishFeedback: string;
  nativeFeedback: string;
  focusSounds: string[];
  privacyNotice: string;
}

async function tryAzurePronunciationAssessment(
  params: AssessPronunciationParams,
): Promise<PronunciationAssessmentResponse | null> {
  const key = process.env.AZURE_SPEECH_KEY?.trim();
  const region = process.env.AZURE_SPEECH_REGION?.trim();
  if (!key || !region || params.mimeType !== 'audio/wav') {
    return null;
  }

  const pronConfig = Buffer.from(
    JSON.stringify({
      ReferenceText: params.referenceText,
      GradingSystem: 'HundredMark',
      Granularity: 'Word',
      Dimension: 'Comprehensive',
      EnableMiscue: true,
    }),
  ).toString('base64');

  const url = `https://${region}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=de-DE`;
  const audioBuffer = Buffer.from(params.audioBase64, 'base64');

  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'Ocp-Apim-Subscription-Key': key,
      'Content-Type': 'audio/wav; codecs=audio/pcm; samplerate=16000',
      'Pronunciation-Assessment': pronConfig,
      Accept: 'application/json',
    },
    body: audioBuffer,
  });

  if (!resp.ok) {
    return null;
  }

  const data = (await resp.json()) as {
    RecognitionStatus?: string;
    DisplayText?: string;
    NBest?: Array<{
      Display?: string;
      PronunciationAssessment?: {
        AccuracyScore?: number;
        FluencyScore?: number;
        CompletenessScore?: number;
        PronScore?: number;
      };
    }>;
  };

  const nbest = data.NBest?.[0];
  const recognizedText = (nbest?.Display || data.DisplayText || '').trim();
  const comparison = compareGermanPronunciation(params.referenceText, recognizedText);

  if (data.RecognitionStatus !== 'Success' || !comparison.hasSpeech) {
    return null;
  }

  const pa = nbest?.PronunciationAssessment;
  const wordMatchScore = Math.round(pa?.AccuracyScore ?? comparison.wordMatchScore);
  const completenessScore = Math.round(
    pa?.CompletenessScore ?? comparison.completenessScore,
  );
  const coaching = await generatePronunciationCoaching({
    referenceText: params.referenceText,
    recognizedText,
    wordMatchScore,
    completenessScore,
    nativeLanguageCode: params.nativeLanguageCode,
    nativeLanguageName: params.nativeLanguageName,
  });

  return {
    recognized: true,
    status: wordMatchScore >= 80 ? 'Matched' : 'Partial',
    assessmentEngine: 'azure-speech-de-DE',
    prosodySupported: false,
    recognizedText,
    referenceText: params.referenceText,
    wordMatchScore,
    completenessScore,
    pronunciationScore: pa?.PronScore ? Math.round(pa.PronScore) : undefined,
    fluencyScore: pa?.FluencyScore ? Math.round(pa.FluencyScore) : undefined,
    words: comparison.words,
    englishFeedback: coaching.englishFeedback,
    nativeFeedback: coaching.nativeFeedback,
    focusSounds: coaching.focusSounds,
    privacyNotice: 'Voice audio was processed ephemerally and discarded immediately.',
  };
}

export interface AssessWritingExamParams {
  taskTitle: string;
  taskPrompt: string;
  checklist: string[];
  maxScore: number;
  germanText?: string;
  imageBase64?: string;
  imageMimeType?: string;
  nativeLanguageCode: string;
  nativeLanguageName: string;
}

export interface WritingAssessmentResult {
  score: number;
  maxScore: number;
  passed: boolean;
  transcribedText: string;
  englishFeedback: string;
  nativeFeedback: string;
  corrections: string[];
}

export async function assessWritingExam(
  params: AssessWritingExamParams,
): Promise<WritingAssessmentResult> {
  const { ai } = getClients();
  const maxScore = Math.max(5, Math.min(30, Number(params.maxScore) || 15));
  const cleanText = clampStr(params.germanText || '', 2500);
  const isEnglish = params.nativeLanguageCode.toLowerCase() === 'en';
  const checklistText = (params.checklist || []).join(' | ');

  const instructionText = [
    `Grade this Goethe-Zertifikat / telc German Schreiben submission cleanly.`,
    `Task: ${params.taskTitle}`,
    `Prompt: ${params.taskPrompt}`,
    `Required checklist points: ${checklistText}`,
    `Maximum points: ${maxScore} (pass mark is 60%, i.e. ${Math.ceil(maxScore * 0.6)} points).`,
    cleanText ? `Typed learner German response:\n"${cleanText}"` : 'No typed text provided; read the handwritten German submission from the attached image.',
    `Return JSON with:`,
    `- score: integer from 0 to ${maxScore}`,
    `- transcribedText: exact German text read from the image (or typed text if no image)`,
    `- englishFeedback: encouraging English evaluation covering task fulfillment, salutation/comma grammar, and capitalization.`,
    `- nativeFeedback: same feedback naturally translated into ${params.nativeLanguageName} (${params.nativeLanguageCode})${isEnglish ? ' (same as englishFeedback)' : ''}.`,
    `- corrections: array of 1 to 3 concrete German sentence corrections or improvements.`,
  ].join('\n');

  const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];
  if (params.imageBase64) {
    parts.push({
      inlineData: {
        mimeType: params.imageMimeType || 'image/jpeg',
        data: params.imageBase64,
      },
    });
  }
  parts.push({ text: instructionText });

  const resp = await ai.models.generateContent({
    model: 'gemini-3.1-flash-lite',
    contents: { parts },
    config: {
      systemInstruction:
        'You are a Goethe-Zertifikat / telc German Writing (Schreiben) examiner. Evaluate typed or handwritten German fairly and output clean JSON only.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.INTEGER },
          transcribedText: { type: Type.STRING },
          englishFeedback: { type: Type.STRING },
          nativeFeedback: { type: Type.STRING },
          corrections: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: [
          'score',
          'transcribedText',
          'englishFeedback',
          'nativeFeedback',
          'corrections',
        ],
      },
    },
  });

  const parsed = JSON.parse((resp.text ?? '{}').trim()) as {
    score?: number;
    transcribedText?: string;
    englishFeedback?: string;
    nativeFeedback?: string;
    corrections?: unknown[];
  };

  const score = Math.max(0, Math.min(maxScore, Math.round(Number(parsed.score ?? 0))));
  const englishFeedback = clampStr(
    parsed.englishFeedback || 'Submission reviewed against Goethe Schreiben criteria.',
    800,
  );
  return {
    score,
    maxScore,
    passed: score >= Math.ceil(maxScore * 0.6),
    transcribedText: clampStr(parsed.transcribedText || cleanText, 2000),
    englishFeedback,
    nativeFeedback: clampStr(
      isEnglish ? englishFeedback : parsed.nativeFeedback || englishFeedback,
      800,
    ),
    corrections: Array.isArray(parsed.corrections)
      ? parsed.corrections.slice(0, 4).map((c) => clampStr(String(c), 240))
      : [],
  };
}


async function generatePronunciationCoaching(params: {
  referenceText: string;
  recognizedText: string;
  wordMatchScore: number;
  completenessScore: number;
  nativeLanguageCode: string;
  nativeLanguageName: string;
}): Promise<{
  englishFeedback: string;
  nativeFeedback: string;
  focusSounds: string[];
}> {
  const { ai } = getClients();
  const isEnglish = params.nativeLanguageCode.toLowerCase() === 'en';
  const prompt = [
    `Target German phrase: "${params.referenceText}"`,
    `Recognized spoken German: "${params.recognizedText}"`,
    `Measured word-match accuracy: ${params.wordMatchScore}%, completeness: ${params.completenessScore}%.`,
    `Explain specifically what matched well and which German words or sounds (e.g., umlauts ü/ö/ä, ch, r, z, st/sp) need clearer articulation.`,
    `Write englishFeedback in concise English, nativeFeedback in ${params.nativeLanguageName} (${params.nativeLanguageCode})${isEnglish ? ' (same as englishFeedback)' : ''}, and 2-3 short focusSounds tips.`,
    `Do NOT invent phoneme-level or prosody scores.`,
  ].join('\n');

  const parsed = await generateJsonWithFallback({
    contents: prompt,
    systemInstruction:
      'You are a German pronunciation coach giving honest, grounded feedback from recognized speech vs target text. Output JSON only.',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        englishFeedback: { type: Type.STRING },
        nativeFeedback: { type: Type.STRING },
        focusSounds: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
      required: ['englishFeedback', 'nativeFeedback', 'focusSounds'],
    },
  });
  return {
    englishFeedback: clampStr(parsed.englishFeedback || '', 600),
    nativeFeedback: clampStr(
      isEnglish ? parsed.englishFeedback : parsed.nativeFeedback || parsed.englishFeedback,
      600,
    ),
    focusSounds: Array.isArray(parsed.focusSounds)
      ? parsed.focusSounds.slice(0, 3).map((s: unknown) => clampStr(String(s), 120))
      : [],
  };
}

export async function assessGermanPronunciation(
  params: AssessPronunciationParams,
): Promise<PronunciationAssessmentResponse> {
  const azureResult = await tryAzurePronunciationAssessment(params);
  if (azureResult) {
    return azureResult;
  }

  const { ttsAi } = getClients();
  const referenceText = clampStr(params.referenceText, 400);

  const transcribeAttempts: Array<{ model: string; delayMs: number }> = [
    { model: 'gemini-3.5-transcribe', delayMs: 0 },
    { model: 'gemini-3.5-transcribe', delayMs: 400 },
    { model: 'gemini-3.1-flash-lite', delayMs: 250 },
  ];

  let transcribeRespText = '';
  let lastTranscribeErr: unknown;
  for (const attempt of transcribeAttempts) {
    if (attempt.delayMs > 0) {
      await new Promise((r) => setTimeout(r, attempt.delayMs));
    }
    try {
      const transcribeResp = await ttsAi.models.generateContent({
        model: attempt.model,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: params.mimeType || 'audio/wav',
                data: params.audioBase64,
              },
            },
            {
              text: 'Transcribe verbatim only the German speech actually spoken in this audio. Do not correct mistakes or guess words from context. If there is only silence, background noise, or no recognizable speech, respond with exactly: [NO_SPEECH]',
            },
          ],
        },
      });
      transcribeRespText = transcribeResp.text ?? '';
      lastTranscribeErr = null;
      break;
    } catch (err) {
      lastTranscribeErr = err;
      if (!isTransientError(err)) {
        throw normalizeGeminiError(err);
      }
    }
  }

  if (lastTranscribeErr) {
    throw normalizeGeminiError(lastTranscribeErr);
  }

  const rawTranscript = transcribeRespText.trim();
  const cleanedTranscript =
    rawTranscript === '[NO_SPEECH]' || /\[NO_SPEECH\]/i.test(rawTranscript)
      ? ''
      : rawTranscript.replace(/^["'“„]+|["'”]+$/g, '').trim();

  const comparison = compareGermanPronunciation(referenceText, cleanedTranscript);

  if (!comparison.hasSpeech) {
    const noSpeechMsg =
      'No German speech was detected in this recording. Please hold your microphone closer, speak clearly, and record again.';
    let nativeNoSpeech = noSpeechMsg;
    if (params.nativeLanguageCode.toLowerCase() !== 'en') {
      try {
        const localized = await localizeLearningSnippet({
          germanWord: referenceText,
          englishMeaning: noSpeechMsg,
          exampleGerman: referenceText,
          exampleEnglish: noSpeechMsg,
          tipTitleEnglish: 'No speech detected',
          tipBodyEnglish: noSpeechMsg,
          targetLanguageCode: params.nativeLanguageCode,
          targetLanguageName: params.nativeLanguageName,
        });
        nativeNoSpeech = localized.nativeTipBody;
      } catch {
        nativeNoSpeech = noSpeechMsg;
      }
    }

    return {
      recognized: false,
      status: 'NoMatch',
      assessmentEngine: 'gemini-transcribe-word-alignment',
      prosodySupported: false,
      recognizedText: '',
      referenceText,
      wordMatchScore: 0,
      completenessScore: 0,
      words: comparison.words,
      englishFeedback: noSpeechMsg,
      nativeFeedback: nativeNoSpeech,
      focusSounds: ['Check microphone input level and speak the full German phrase clearly.'],
      privacyNotice: 'Voice audio was processed ephemerally and discarded immediately.',
    };
  }

  const coaching = await generatePronunciationCoaching({
    referenceText,
    recognizedText: comparison.recognizedText,
    wordMatchScore: comparison.wordMatchScore,
    completenessScore: comparison.completenessScore,
    nativeLanguageCode: params.nativeLanguageCode,
    nativeLanguageName: params.nativeLanguageName,
  });

  return {
    recognized: true,
    status: comparison.wordMatchScore >= 80 ? 'Matched' : 'Partial',
    assessmentEngine: 'gemini-transcribe-word-alignment',
    prosodySupported: false,
    recognizedText: comparison.recognizedText,
    referenceText,
    wordMatchScore: comparison.wordMatchScore,
    completenessScore: comparison.completenessScore,
    words: comparison.words,
    englishFeedback: coaching.englishFeedback,
    nativeFeedback: coaching.nativeFeedback,
    focusSounds: coaching.focusSounds,
    privacyNotice: 'Voice audio was processed ephemerally and discarded immediately.',
  };
}

export interface DailyGermanProverbResponse {
  dateKey: string;
  german: string;
  english: string;
  literalEnglish: string;
  meaningNote: string;
  source: 'gemini';
}

const dailyProverbCache = new Map<string, DailyGermanProverbResponse>();

export async function getDailyGermanProverb(
  dateKey: string,
): Promise<DailyGermanProverbResponse> {
  const normalizedDate = /^\d{4}-\d{2}-\d{2}$/.test(dateKey.trim())
    ? dateKey.trim()
    : new Date().toISOString().slice(0, 10);

  const cached = dailyProverbCache.get(normalizedDate);
  if (cached) {
    return cached;
  }

  const parsed = await generateJsonWithFallback({
    contents: [
      `Calendar date seed: ${normalizedDate}.`,
      `Select one authentic, well-known German proverb (Sprichwort) suitable for German learners.`,
      `Vary the choice naturally across different dates using the date seed.`,
      `Return:`,
      `- german: the exact German proverb`,
      `- english: the natural English translation / equivalent`,
      `- literalEnglish: concise literal word-for-word English meaning`,
      `- meaningNote: one clear sentence explaining when German speakers use this proverb`,
    ].join('\n'),
    systemInstruction:
      'You are a native German language & culture curator. Provide an authentic German proverb (Sprichwort) with its accurate English translation and brief usage note. Output JSON only.',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        german: { type: Type.STRING },
        english: { type: Type.STRING },
        literalEnglish: { type: Type.STRING },
        meaningNote: { type: Type.STRING },
      },
      required: ['german', 'english', 'literalEnglish', 'meaningNote'],
    },
  });

  const german = clampStr(String(parsed.german || ''), 280);
  const english = clampStr(String(parsed.english || ''), 280);
  if (!german || !english) {
    const err = new Error('Could not generate daily German proverb.') as Error & {
      status?: number;
    };
    err.status = 502;
    throw err;
  }

  const result: DailyGermanProverbResponse = {
    dateKey: normalizedDate,
    german,
    english,
    literalEnglish: clampStr(String(parsed.literalEnglish || ''), 280),
    meaningNote: clampStr(String(parsed.meaningNote || ''), 360),
    source: 'gemini',
  };

  if (dailyProverbCache.size > 31) {
    const oldestKey = dailyProverbCache.keys().next().value;
    if (oldestKey) {
      dailyProverbCache.delete(oldestKey);
    }
  }
  dailyProverbCache.set(normalizedDate, result);
  return result;
}

export type StudyAssistantLanguageMode = 'english' | 'german' | 'malayalam' | 'native';

export interface AskStudyAssistantParams {
  question: string;
  topic?: string;
  level?: string;
  languageMode?: StudyAssistantLanguageMode;
  nativeLanguageCode?: string;
  nativeLanguageName?: string;
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
}

export interface AskStudyAssistantResult {
  explanation: string;
  germanExample: string;
  quickTip: string;
  engineLabel: string;
}

function buildFallbackStudyAssistantReply(params: AskStudyAssistantParams): AskStudyAssistantResult {
  const q = params.question.toLowerCase();
  const mode = params.languageMode || 'english';
  const isMl = mode === 'malayalam' || (mode === 'native' && params.nativeLanguageCode?.toLowerCase() === 'ml');
  const isDe = mode === 'german';

  if (q.includes('akkusativ') || q.includes('dativ') || q.includes('den') || q.includes('dem') || q.includes('case')) {
    if (isMl) {
      return {
        explanation:
          'Akkusativ എന്നാൽ Direct Object (ആരെ / എന്തിനെ). Dativ എന്നാൽ Indirect Object (ആർക്ക് / എവിടെ). Akkusativ-ൽ masculine "der" മാത്രം "den" ആയി മാറും. Dativ-ൽ "der/das" രണ്ടും "dem" ആയും "die" എന്നത് "der" ആയും മാറും.',
        germanExample: 'Ich gebe dem Freund (Dativ) den Schlüssel (Akkusativ).',
        quickTip: 'ഓർക്കുക: mit, nach, bei, seit, von, zu എന്നിവയ്ക്ക് ശേഷം എപ്പോഴും Dativ ആണ്!',
        engineLabel: 'DeutschMate Built-in Tutor',
      };
    }
    if (isDe) {
      return {
        explanation:
          'Der Akkusativ markiert das direkte Objekt (Wen oder was?): Nur Maskulin ändert sich (der → den, ein → einen). Der Dativ markiert den Empfänger oder einen festen Ort (Wem?): Maskulin/Neutrum werden zu "dem", Feminin zu "der", Plural zu "den + n".',
        germanExample: 'Ich gebe dem Lehrer (Dativ) den Stift (Akkusativ).',
        quickTip: 'Nach "aus, bei, mit, nach, seit, von, zu" steht immer der Dativ.',
        engineLabel: 'DeutschMate Built-in Tutor',
      };
    }
    return {
      explanation:
        'Akkusativ is the direct object (whom/what is acted on) where ONLY masculine changes: der → den (ein → einen). Dativ is the receiver or static location where der/das → dem, die → der, and plural → den (+n).',
      germanExample: 'Ich gebe dem Lehrer (Dativ) den Stift (Akkusativ). (I give the pen to the teacher.)',
      quickTip: 'Prepositions "aus, bei, mit, nach, seit, von, zu" ALWAYS require Dativ.',
      engineLabel: 'DeutschMate Built-in Tutor',
    };
  }

  if (q.includes('der') || q.includes('die') || q.includes('das') || q.includes('gender') || q.includes('article')) {
    if (isMl) {
      return {
        explanation:
          'ജർമ്മൻ നാമങ്ങൾക്ക് മൂന്ന് ലിംഗങ്ങളുണ്ട്: der (പുല്ലിംഗം), die (സ്ത്രീലിംഗം), das (നപുംസകലിംഗം). -ung, -heit, -keit, -schaft, -tion അവസാനിക്കുന്ന വാക്കുകൾ സാധാരണയായി "die" ആണ്; -chen, -lein അവസാനിക്കുന്നവ എപ്പോഴും "das" ആണ്.',
        germanExample: 'die Zeitung (-ung), das Mädchen (-chen), der Montag (day)',
        quickTip: 'ഓരോ പുതിയ നാമവും അതിന്റെ article (der/die/das) സഹിതം പഠിക്കുക.',
        engineLabel: 'DeutschMate Built-in Tutor',
      };
    }
    if (isDe) {
      return {
        explanation:
          'Nomen haben drei Artikel: der, die, das. Endungen helfen sehr: -ung, -heit, -keit, -schaft, -tion sind fast immer "die"; -chen und -lein sind immer "das"; Tage, Monate und Berufe auf -er/-or sind oft "der".',
        germanExample: 'die Übung, das Frühstück, der Kaffee',
        quickTip: 'Lerne jedes Nomen direkt zusammen mit seinem Artikel!',
        engineLabel: 'DeutschMate Built-in Tutor',
      };
    }
    return {
      explanation:
        'German nouns are der (masculine), die (feminine), or das (neuter). Useful ending patterns: -ung, -heit, -keit, -schaft, -tion, -tät → die; -chen, -lein, -ment, -um → das; days/months/seasons and -ling/-or/-ismus → der.',
      germanExample: 'die Hoffnung (-ung), das Dokument (-ment), der Optimismus (-ismus)',
      quickTip: 'Always memorize nouns as "article + noun" (e.g., "der Tisch", not just "Tisch").',
      engineLabel: 'DeutschMate Built-in Tutor',
    };
  }

  if (q.includes('weil') || q.includes('dass') || q.includes('word order') || q.includes('verb') || q.includes('nebensatz')) {
    if (isMl) {
      return {
        explanation:
          '"weil" (കാരണം), "dass" (എന്ന്), "wenn" തുടങ്ങിയ Nebensatz വാക്കുകൾ വരുമ്പോൾ conjugated verb വാക്യത്തിന്റെ ഏറ്റവും അവസാനത്തിലേക്ക് പോകും.',
        germanExample: 'Ich lerne Deutsch, weil ich in Berlin arbeiten möchte.',
        quickTip: 'Main clause-ൽ verb 2-ാം സ്ഥാനത്ത്, എന്നാൽ weil/dass വന്നാൽ verb അവസാനം!',
        engineLabel: 'DeutschMate Built-in Tutor',
      };
    }
    return {
      explanation:
        'In German main clauses the conjugated verb stands in Position 2 (V2). Subordinating conjunctions like "weil" (because), "dass" (that), "wenn", and "obwohl" send the conjugated verb to the very end of the clause.',
      germanExample: 'Ich bleibe zu Hause, weil es heute regnet. (I stay home because it is raining today.)',
      quickTip: 'Remember: "denn" keeps Position 2 order, whereas "weil" kicks the verb to the end.',
      engineLabel: 'DeutschMate Built-in Tutor',
    };
  }

  if (q.includes('perfekt') || q.includes('haben') || q.includes('sein') || q.includes('past')) {
    if (isMl) {
      return {
        explanation:
          'സംസാരഭാഷയിൽ ഭൂതകാലം പറയാൻ Perfekt ഉപയോഗിക്കുന്നു: haben/sein + Partizip II. ഒരു സ്ഥലത്തുനിന്ന് മറ്റൊരിടത്തേക്ക് നീങ്ങുകയോ (gehen, fahren) അവസ്ഥ മാറുകയോ ചെയ്താൽ "sein" ഉപയോഗിക്കും; ബാക്കിയുള്ളവയ്ക്ക് "haben".',
        germanExample: 'Ich habe einen Kaffee getrunken. / Ich bin nach München gefahren.',
        quickTip: 'Movement A → B = sein; മറ്റു മിക്ക ക്രിയകളും = haben.',
        engineLabel: 'DeutschMate Built-in Tutor',
      };
    }
    return {
      explanation:
        'Spoken German uses Perfekt for the past: haben or sein in Position 2 + Partizip II at the end. Use "sein" for A-to-B movement (gehen, fahren, fliegen) or change of state (aufwachen, bleiben); use "haben" for most other verbs.',
      germanExample: 'Ich habe ein Buch gelesen. / Wir sind nach Berlin gefahren.',
      quickTip: 'Movement or state change = sein; transitive actions = haben.',
      engineLabel: 'DeutschMate Built-in Tutor',
    };
  }

  if (isMl) {
    return {
      explanation:
        'ജർമ്മൻ വ്യാകരണത്തിൽ പ്രധാനപ്പെട്ട രണ്ട് നിയമങ്ങൾ: സാധാരണ വാക്യങ്ങളിൽ ക്രിയ (verb) രണ്ടാം സ്ഥാനത്താണ്, കൂടാതെ ഓരോ നാമത്തിനും der/die/das എന്നീ ലിംഗങ്ങളുണ്ട്. Akkusativ, Dativ, weil/dass അല്ലെങ്കിൽ Perfekt എന്നിവയെക്കുറിച്ച് ചോദിക്കാം.',
      germanExample: 'Heute lerne ich mit Freude Deutsch.',
      quickTip: 'ഒരു ജർമ്മൻ വാക്യം ടൈപ്പ് ചെയ്താൽ ഞാൻ അത് ലളിതമായി വിശദീകരിക്കാം!',
      engineLabel: 'DeutschMate Built-in Tutor',
    };
  }
  if (isDe) {
    return {
      explanation:
        'Gute Frage! Im deutschen Hauptsatz steht das konjugierte Verb auf Position 2, und Artikel (der/die/das) richten sich nach dem Fall. Frag mich gern nach Fällen, Zeitformen oder einem bestimmten Satz!',
      germanExample: 'Übung macht den Meister!',
      quickTip: 'Schreibe einfach deinen Satz, dann korrigiere ich ihn Schritt für Schritt.',
      engineLabel: 'DeutschMate Built-in Tutor',
    };
  }

  return {
    explanation:
      'Great German question! Two core rules unlock most sentences: (1) keep the conjugated verb in Position 2 in main clauses (and at the end after "weil/dass"), and (2) learn every noun with its der/die/das article. Ask me to check any sentence or explain cases, tenses, or exam phrases!',
    germanExample: 'Heute lerne ich konzentriert für meine Deutschprüfung.',
    quickTip: 'Paste any German sentence you want checked or translated step by step.',
    engineLabel: 'DeutschMate Built-in Tutor',
  };
}

export async function askStudyAssistant(
  params: AskStudyAssistantParams,
): Promise<AskStudyAssistantResult> {
  const question = clampStr(params.question || '', 800);
  const level = clampStr(params.level || 'A1', 16) || 'A1';
  const mode: StudyAssistantLanguageMode = params.languageMode || 'english';
  const nativeCode = clampStr(params.nativeLanguageCode || 'en', 16) || 'en';
  const nativeName = clampStr(params.nativeLanguageName || 'English', 64) || 'English';

  const langDirective =
    mode === 'german'
      ? 'clear, learner-friendly standard German (Deutsch) appropriate for their CEFR level'
      : mode === 'malayalam'
        ? 'clear, simple Malayalam (മലയാളം script, adding helpful phonetic tips for German words)'
        : mode === 'native' && nativeCode.toLowerCase() !== 'en'
          ? `clear, simple ${nativeName} (${nativeCode})`
          : 'clear, friendly English with practical German examples';

  const historyLines = (params.history ?? [])
    .slice(-6)
    .map((m) => `${m.role === 'assistant' ? 'Assistant' : 'Student'}: ${clampStr(m.text, 300)}`)
    .join('\n');

  const prompt = [
    `You are DeutschMate AI Study Assistant helping a CEFR ${level} German student.`,
    params.topic ? `Topic context: ${clampStr(params.topic, 140)}.` : '',
    historyLines ? `Recent conversation:\n${historyLines}` : '',
    `Student question: "${question}"`,
    `Write the response in ${langDirective}.`,
    `Return JSON with:`,
    `- explanation: clear, step-by-step answer (2-5 concise sentences, zero jargon).`,
    `- germanExample: 1 practical German sentence demonstrating the rule (with brief English/native gloss).`,
    `- quickTip: 1 memorable shortcut or rule of thumb.`,
  ]
    .filter(Boolean)
    .join('\n');

  if (process.env.GEMINI_API_KEY?.trim()) {
    try {
      const parsed = await generateJsonWithFallback({
        contents: prompt,
        systemInstruction:
          'You are DeutschMate AI Study Assistant, a patient multilingual German tutor (English, Deutsch, Malayalam, and learner native languages). Output JSON only.',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            explanation: { type: Type.STRING },
            germanExample: { type: Type.STRING },
            quickTip: { type: Type.STRING },
          },
          required: ['explanation', 'germanExample', 'quickTip'],
        },
      });
      const explanation = clampStr(String(parsed.explanation || ''), 1600);
      if (explanation) {
        return {
          explanation,
          germanExample: clampStr(String(parsed.germanExample || ''), 450),
          quickTip: clampStr(String(parsed.quickTip || ''), 360),
          engineLabel: 'DeutschMate AI (Gemini)',
        };
      }
    } catch (err) {
      console.warn('Study Assistant Gemini call fell back:', err instanceof Error ? err.message : err);
    }
  }

  const serverOpenAiKey = process.env.OPENAI_API_KEY?.trim();
  if (serverOpenAiKey) {
    try {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${serverOpenAiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          temperature: 0.35,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content:
                'You are DeutschMate AI Study Assistant. Output JSON with keys: "explanation", "germanExample", "quickTip".',
            },
            { role: 'user', content: prompt },
          ],
        }),
      });
      if (resp.ok) {
        const data = (await resp.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const rawText = data.choices?.[0]?.message?.content?.trim() || '';
        const parsed = JSON.parse(rawText) as {
          explanation?: string;
          germanExample?: string;
          quickTip?: string;
        };
        if (parsed.explanation) {
          return {
            explanation: clampStr(parsed.explanation, 1600),
            germanExample: clampStr(parsed.germanExample || '', 450),
            quickTip: clampStr(parsed.quickTip || '', 360),
            engineLabel: 'DeutschMate AI',
          };
        }
      }
    } catch (err) {
      console.warn('Study Assistant server OpenAI fallback failed:', err instanceof Error ? err.message : err);
    }
  }

  return buildFallbackStudyAssistantReply({
    ...params,
    question,
    level,
    languageMode: mode,
    nativeLanguageCode: nativeCode,
    nativeLanguageName: nativeName,
  });
}

export interface AskAfrinCatBotParams {
  prompt: string;
  channelId?: string;
  cefrLevel?: string;
  nativeLanguageCode?: string;
  nativeLanguageName?: string;
}

export interface AskAfrinCatBotResult {
  reply: string;
  engineLabel: string;
}

export async function askAfrinCatBot(
  params: AskAfrinCatBotParams,
): Promise<AskAfrinCatBotResult> {
  const cleanPrompt = clampStr(params.prompt || '', 420);
  const cefrLevel = clampStr(params.cefrLevel || 'A1', 16) || 'A1';
  const channelId = clampStr(params.channelId || 'all', 24) || 'all';
  const nativeName = clampStr(params.nativeLanguageName || 'English', 64) || 'English';

  if (!cleanPrompt) {
    return {
      reply: buildOfflineAfrinReply('', cefrLevel),
      engineLabel: 'Afrin Cat Bot',
    };
  }

  const aiPrompt = [
    `You are Afrin, a friendly, clever cat bot mascot inside DeutschMate's Friends Zone group chat.`,
    `Channel: ${channelId}. Learner CEFR level: ${cefrLevel}. Native language hint: ${nativeName}.`,
    `A student invoked "/afrin ${cleanPrompt}".`,
    `Reply directly into the group chat as Afrin:`,
    `- Start warmly with "Miau! 🐾" (keep the playful cat-mentor charm subtle and helpful).`,
    `- Keep the reply concise (2 to 4 crisp sentences, <= 450 characters total) so it reads nicely in group chat.`,
    `- Answer their German question accurately with 1 clear German example.`,
    `- Never ask for API keys or external links.`,
  ].join('\n');

  if (process.env.GEMINI_API_KEY?.trim()) {
    try {
      const parsed = await generateJsonWithFallback({
        contents: aiPrompt,
        systemInstruction:
          'You are Afrin, the DeutschMate Friends Zone study cat bot. Give warm, concise, accurate German study help in <= 450 characters. Output JSON only.',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: { type: Type.STRING },
          },
          required: ['reply'],
        },
      });
      const reply = clampStr(String(parsed.reply || ''), 480);
      if (reply) {
        return {
          reply: /miau|🐾/i.test(reply) ? reply : `Miau! 🐾 ${reply}`,
          engineLabel: 'Afrin (Gemini AI)',
        };
      }
    } catch (err) {
      console.warn('Afrin Gemini call fell back:', err instanceof Error ? err.message : err);
    }
  }

  const serverOpenAiKey = process.env.OPENAI_API_KEY?.trim();
  if (serverOpenAiKey) {
    try {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${serverOpenAiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          temperature: 0.4,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content:
                'You are Afrin, a friendly cat bot helping students learn German in Friends Zone. Output JSON with key "reply" (<= 450 characters, starting with "Miau! 🐾").',
            },
            { role: 'user', content: aiPrompt },
          ],
        }),
      });
      if (resp.ok) {
        const data = (await resp.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const rawText = data.choices?.[0]?.message?.content?.trim() || '';
        const parsed = JSON.parse(rawText) as { reply?: string };
        if (parsed.reply) {
          const clean = clampStr(parsed.reply, 480);
          return {
            reply: /miau|🐾/i.test(clean) ? clean : `Miau! 🐾 ${clean}`,
            engineLabel: 'Afrin AI',
          };
        }
      }
    } catch (err) {
      console.warn('Afrin OpenAI fallback failed:', err instanceof Error ? err.message : err);
    }
  }

  return {
    reply: clampStr(buildOfflineAfrinReply(cleanPrompt, cefrLevel), 480),
    engineLabel: 'Afrin Cat Bot',
  };
}


