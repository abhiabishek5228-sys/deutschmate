import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  askAfrinCatBot,
  askGrammarTutor,
  askStudyAssistant,
  assessGermanPronunciation,
  assessWritingExam,
  autofillBulkVocabularyWords,
  continueCafeRoleplay,
  generateGermanSpeech,
  getDailyGermanProverb,
  localizeLearningSnippet,
  localizeVocabularyBatch,
  lookupDynamicVocabulary,
  streamKlaraRoleplayTurn,
  transcribeUserSpeech,
  translateGerman,
} from './src/server/geminiService.ts';
import { getCuratedDailyProverb } from './src/lib/proverbUtils.ts';
import { validateTranslationInput } from './src/lib/validation.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function readCliArg(flag: string): string | undefined {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === flag && args[i + 1]) {
      return args[i + 1];
    }
    if (arg.startsWith(`${flag}=`)) {
      return arg.slice(flag.length + 1);
    }
  }
  return undefined;
}

const app = express();
const PORT = Number(readCliArg('--port') || process.env.PORT || 3000);
const HOST = readCliArg('--host') || '0.0.0.0';

app.use(express.json({ limit: '6mb' }));

function extractHttpStatus(err: unknown): {
  status: number;
  message: string;
  retryable: boolean;
  retryAfterSeconds?: number;
} {
  const e = err as {
    status?: number;
    statusCode?: number;
    message?: string;
    retryable?: boolean;
    retryAfterSeconds?: number;
  };
  const status = e?.status || e?.statusCode || 500;
  const message = e?.message || 'Unexpected server error.';
  const retryable = Boolean(
    e?.retryable || status === 503 || status === 429 || status === 502 || status === 504,
  );
  return {
    status,
    message,
    retryable,
    retryAfterSeconds: e?.retryAfterSeconds ?? (retryable ? 3 : undefined),
  };
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    azureSpeechConfigured: Boolean(
      process.env.AZURE_SPEECH_KEY?.trim() && process.env.AZURE_SPEECH_REGION?.trim(),
    ),
  });
});

app.get('/api/proverb/daily', async (req: Request, res: Response) => {
  const dateParam = typeof req.query.date === 'string' ? req.query.date : '';
  const dateKey = /^\d{4}-\d{2}-\d{2}$/.test(dateParam.trim())
    ? dateParam.trim()
    : new Date().toISOString().slice(0, 10);
  try {
    const result = await getDailyGermanProverb(dateKey);
    res.json(result);
  } catch (err) {
    const { status, message } = extractHttpStatus(err);
    const isFallbackable =
      !process.env.GEMINI_API_KEY?.trim() ||
      status === 429 ||
      status === 500 ||
      status === 502 ||
      status === 503 ||
      status === 504;
    if (isFallbackable) {
      res.json({
        ...getCuratedDailyProverb(dateKey),
        source: 'curated',
        fallbackReason: message,
      });
      return;
    }
    res.status(status).json({ error: message });
  }
});

app.post('/api/translate', async (req: Request, res: Response) => {
  try {
    const {
      germanText = '',
      targetLanguageCode = 'en',
      targetLanguageName = 'English',
      includeTransliteration = false,
      direction = 'auto',
    } = req.body ?? {};

    const validationError = validateTranslationInput(String(germanText));
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }

    const normalizedDirection =
      direction === 'en-to-de' || direction === 'de-to-en' ? direction : 'auto';

    const result = await translateGerman({
      germanText: String(germanText),
      targetLanguageCode: String(targetLanguageCode),
      targetLanguageName: String(targetLanguageName),
      includeTransliteration: Boolean(includeTransliteration),
      direction: normalizedDirection,
    });

    res.json(result);
  } catch (err) {
    const { status, message, retryable, retryAfterSeconds } = extractHttpStatus(err);
    res.status(status).json({ error: message, retryable, retryAfterSeconds });
  }
});

app.post('/api/exam/writing-assess', async (req: Request, res: Response) => {
  try {
    const {
      taskTitle = 'Goethe Schreiben',
      taskPrompt = '',
      checklist = [],
      maxScore = 15,
      germanText = '',
      imageBase64 = '',
      imageMimeType = 'image/jpeg',
      nativeLanguageCode = 'en',
      nativeLanguageName = 'English',
    } = req.body ?? {};

    if (!String(germanText).trim() && !String(imageBase64).trim()) {
      res.status(400).json({
        error: 'Please write a German response or upload a handwritten photo before submitting.',
      });
      return;
    }

    const result = await assessWritingExam({
      taskTitle: String(taskTitle),
      taskPrompt: String(taskPrompt),
      checklist: Array.isArray(checklist) ? checklist.map((c) => String(c)) : [],
      maxScore: Number(maxScore) || 15,
      germanText: String(germanText),
      imageBase64: imageBase64 ? String(imageBase64) : undefined,
      imageMimeType: String(imageMimeType || 'image/jpeg'),
      nativeLanguageCode: String(nativeLanguageCode),
      nativeLanguageName: String(nativeLanguageName),
    });

    res.json(result);
  } catch (err) {
    const { status, message, retryable, retryAfterSeconds } = extractHttpStatus(err);
    res.status(status).json({ error: message, retryable, retryAfterSeconds });
  }
});

app.post('/api/vocabulary/autofill', async (req: Request, res: Response) => {
  try {
    const {
      items = [],
      nativeLanguageCode = 'en',
      nativeLanguageName = 'English',
    } = req.body ?? {};

    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Provide at least one vocabulary word to auto-fill.' });
      return;
    }

    const validLevels = new Set(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
    const normalizedItems = items.slice(0, 12).map((it: Record<string, unknown>) => {
      const rawLevel = String(it?.level || 'A1').toUpperCase();
      return {
        word: String(it?.word || ''),
        englishHint: String(it?.englishHint || ''),
        level: (validLevels.has(rawLevel) ? rawLevel : 'A1') as 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2',
      };
    });

    const result = await autofillBulkVocabularyWords({
      items: normalizedItems,
      nativeLanguageCode: String(nativeLanguageCode),
      nativeLanguageName: String(nativeLanguageName),
    });

    res.json(result);
  } catch (err) {
    const { status, message, retryable, retryAfterSeconds } = extractHttpStatus(err);
    res.status(status).json({ error: message, retryable, retryAfterSeconds });
  }
});

app.post('/api/localize-learning', async (req: Request, res: Response) => {
  try {
    const {
      germanWord,
      englishMeaning,
      exampleGerman,
      exampleEnglish,
      tipTitleEnglish,
      tipBodyEnglish,
      targetLanguageCode = 'en',
      targetLanguageName = 'English',
    } = req.body ?? {};

    if (!germanWord || !englishMeaning) {
      res.status(400).json({ error: 'Missing required word metadata.' });
      return;
    }

    const result = await localizeLearningSnippet({
      germanWord: String(germanWord),
      englishMeaning: String(englishMeaning),
      exampleGerman: String(exampleGerman || ''),
      exampleEnglish: String(exampleEnglish || ''),
      tipTitleEnglish: String(tipTitleEnglish || ''),
      tipBodyEnglish: String(tipBodyEnglish || ''),
      targetLanguageCode: String(targetLanguageCode),
      targetLanguageName: String(targetLanguageName),
    });

    res.json(result);
  } catch (err) {
    const { status, message } = extractHttpStatus(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/vocabulary/lookup', async (req: Request, res: Response) => {
  try {
    const {
      query = '',
      level = 'A1',
      count = 4,
      excludeGermanWords = [],
      nativeLanguageCode = 'en',
      nativeLanguageName = 'English',
    } = req.body ?? {};

    const normalizedLevel = (['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].includes(String(level).toUpperCase())
      ? String(level).toUpperCase()
      : 'A1') as 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

    const result = await lookupDynamicVocabulary({
      query: String(query || ''),
      level: normalizedLevel,
      count: Number(count) || 4,
      excludeGermanWords: Array.isArray(excludeGermanWords)
        ? excludeGermanWords.map((w) => String(w))
        : [],
      nativeLanguageCode: String(nativeLanguageCode),
      nativeLanguageName: String(nativeLanguageName),
    });

    res.json(result);
  } catch (err) {
    const { status, message } = extractHttpStatus(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/vocabulary/localize', async (req: Request, res: Response) => {
  try {
    const {
      items = [],
      targetLanguageCode = 'en',
      targetLanguageName = 'English',
    } = req.body ?? {};

    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Vocabulary items array is required.' });
      return;
    }

    const result = await localizeVocabularyBatch({
      items: items.map((it: Record<string, unknown>) => ({
        id: String(it.id || ''),
        german: String(it.german || ''),
        english: String(it.english || ''),
        exampleGerman: String(it.exampleGerman || ''),
        exampleEnglish: String(it.exampleEnglish || ''),
      })),
      targetLanguageCode: String(targetLanguageCode),
      targetLanguageName: String(targetLanguageName),
    });

    res.json(result);
  } catch (err) {
    const { status, message } = extractHttpStatus(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/speech/transcribe', async (req: Request, res: Response) => {
  try {
    const { audioBase64 = '', mimeType = 'audio/wav', languageHint = 'German' } = req.body ?? {};
    if (!String(audioBase64).trim()) {
      res.status(400).json({ error: 'Recorded audio is required for transcription.' });
      return;
    }

    const result = await transcribeUserSpeech({
      audioBase64: String(audioBase64),
      mimeType: String(mimeType),
      languageHint: String(languageHint),
    });

    res.json(result);
  } catch (err) {
    const { status, message } = extractHttpStatus(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/tutor/ask', async (req: Request, res: Response) => {
  try {
    const {
      question = '',
      topic = 'Akkusativ & Dativ',
      level = 'A1',
      nativeLanguageCode = 'en',
      nativeLanguageName = 'English',
    } = req.body ?? {};

    if (!String(question).trim()) {
      res.status(400).json({ error: 'Please enter a German grammar question.' });
      return;
    }

    const result = await askGrammarTutor({
      question: String(question),
      topic: String(topic),
      level: String(level),
      nativeLanguageCode: String(nativeLanguageCode),
      nativeLanguageName: String(nativeLanguageName),
    });

    res.json(result);
  } catch (err) {
    const { status, message } = extractHttpStatus(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/assistant/ask', async (req: Request, res: Response) => {
  try {
    const {
      question = '',
      topic = '',
      level = 'A1',
      languageMode = 'english',
      nativeLanguageCode = 'en',
      nativeLanguageName = 'English',
      history = [],
    } = req.body ?? {};

    if (!String(question).trim()) {
      res.status(400).json({ error: 'Please enter a German question.' });
      return;
    }

    const normalizedMode = (
      ['english', 'german', 'malayalam', 'native'].includes(String(languageMode))
        ? String(languageMode)
        : 'english'
    ) as 'english' | 'german' | 'malayalam' | 'native';

    const result = await askStudyAssistant({
      question: String(question),
      topic: topic ? String(topic) : undefined,
      level: String(level),
      languageMode: normalizedMode,
      nativeLanguageCode: String(nativeLanguageCode),
      nativeLanguageName: String(nativeLanguageName),
      history: Array.isArray(history)
        ? history.slice(-6).map((m: Record<string, unknown>) => ({
            role: m?.role === 'assistant' ? ('assistant' as const) : ('user' as const),
            text: String(m?.text || ''),
          }))
        : [],
    });

    res.json(result);
  } catch (err) {
    const { status, message } = extractHttpStatus(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/friends/afrin', async (req: Request, res: Response) => {
  try {
    const {
      prompt = '',
      channelId = 'all',
      cefrLevel = 'A1',
      nativeLanguageCode = 'en',
      nativeLanguageName = 'English',
    } = req.body ?? {};

    const result = await askAfrinCatBot({
      prompt: String(prompt),
      channelId: String(channelId),
      cefrLevel: String(cefrLevel),
      nativeLanguageCode: String(nativeLanguageCode),
      nativeLanguageName: String(nativeLanguageName),
    });

    res.json(result);
  } catch (err) {
    const { status, message } = extractHttpStatus(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/conversation/turn', async (req: Request, res: Response) => {
  try {
    const {
      history = [],
      userMessage = '',
      level = 'A1',
      scenario = 'Im Café bestellen',
      nativeLanguageCode = 'en',
      nativeLanguageName = 'English',
    } = req.body ?? {};

    if (!String(userMessage).trim()) {
      res.status(400).json({ error: 'Please enter your German reply.' });
      return;
    }

    const result = await continueCafeRoleplay({
      history: Array.isArray(history) ? history : [],
      userMessage: String(userMessage),
      level: String(level),
      scenario: String(scenario),
      nativeLanguageCode: String(nativeLanguageCode),
      nativeLanguageName: String(nativeLanguageName),
    });

    res.json(result);
  } catch (err) {
    const { status, message } = extractHttpStatus(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/conversation/stream', async (req: Request, res: Response) => {
  const {
    history = [],
    userMessage = '',
    level = 'A1',
    scenario = 'Im Café bestellen',
    nativeLanguageCode = 'en',
    nativeLanguageName = 'English',
  } = req.body ?? {};

  if (!String(userMessage).trim()) {
    res.status(400).json({ error: 'Please enter your German reply.' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();
  res.write(': stream-open\n\n');

  const abortController = new AbortController();
  res.on('close', () => {
    if (!res.writableEnded) {
      abortController.abort();
    }
  });

  const sendEvent = (event: string, data: unknown) => {
    if (res.writableEnded || abortController.signal.aborted) return;
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  try {
    await streamKlaraRoleplayTurn(
      {
        history: Array.isArray(history) ? history : [],
        userMessage: String(userMessage),
        level: String(level),
        scenario: String(scenario),
        nativeLanguageCode: String(nativeLanguageCode),
        nativeLanguageName: String(nativeLanguageName),
      },
      {
        onDeDelta: (germanText) => sendEvent('de_delta', { germanText }),
        onDeSentence: (sentence, index) => sendEvent('de_sentence', { sentence, index }),
        onComplete: (result) => sendEvent('done', result),
      },
      abortController.signal,
    );
  } catch (err) {
    if (!abortController.signal.aborted) {
      const { message } = extractHttpStatus(err);
      sendEvent('error', { error: message });
    }
  } finally {
    if (!res.writableEnded) {
      res.end();
    }
  }
});

app.post('/api/tts', async (req: Request, res: Response) => {
  try {
    const { text = '', rate = 1.0 } = req.body ?? {};
    const result = await generateGermanSpeech({
      text: String(text),
      rate: Number(rate),
    });
    res.json(result);
  } catch (err) {
    const { status, message } = extractHttpStatus(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/pronunciation/assess', async (req: Request, res: Response) => {
  try {
    const {
      audioBase64 = '',
      mimeType = 'audio/wav',
      referenceText = '',
      nativeLanguageCode = 'en',
      nativeLanguageName = 'English',
    } = req.body ?? {};

    if (!String(audioBase64).trim() || !String(referenceText).trim()) {
      res.status(400).json({
        error: 'Both recorded audio and a reference German phrase are required.',
      });
      return;
    }

    const result = await assessGermanPronunciation({
      audioBase64: String(audioBase64),
      mimeType: String(mimeType),
      referenceText: String(referenceText),
      nativeLanguageCode: String(nativeLanguageCode),
      nativeLanguageName: String(nativeLanguageName),
    });

    res.json(result);
  } catch (err) {
    const { status, message } = extractHttpStatus(err);
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const httpServer = http.createServer(app);

  if (!isProd) {
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vitePromise = import('vite').then(({ createServer: createViteServer }) =>
      createViteServer({
        server: {
          middlewareMode: true,
          hmr: hmrDisabled ? false : { server: httpServer },
          ...(hmrDisabled ? { ws: false } : {}),
        },
        appType: 'spa',
      }),
    );

    vitePromise.catch((err) => {
      console.error('Failed to initialize Vite dev middleware:', err);
      process.exit(1);
    });

    app.use((req: Request, res: Response, next: NextFunction) => {
      vitePromise
        .then((vite) => {
          vite.middlewares(req, res, next);
        })
        .catch(next);
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  httpServer.listen(PORT, HOST, () => {
    console.log(`DeutschMate server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
