export type WordMatchStatus = 'matched' | 'close' | 'missing' | 'extra';

export interface WordPronunciationMatch {
  word: string;
  heardWord?: string;
  status: WordMatchStatus;
  score: number;
}

export interface PronunciationComparisonSummary {
  recognizedText: string;
  referenceText: string;
  wordMatchScore: number;
  completenessScore: number;
  words: WordPronunciationMatch[];
  hasSpeech: boolean;
}

export function tokenizeGermanWords(input: string): string[] {
  return input
    .toLowerCase()
    .replace(/[.,!?;:„“"()[\]{}—–-]/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter(Boolean);
}

export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = prev[j];
      if (a[i - 1] === b[j - 1]) {
        prev[j] = diag;
      } else {
        prev[j] = Math.min(prev[j - 1], prev[j], diag) + 1;
      }
      diag = temp;
    }
  }
  return prev[b.length];
}

export function compareGermanPronunciation(
  referenceText: string,
  recognizedText: string,
): PronunciationComparisonSummary {
  const refTokens = tokenizeGermanWords(referenceText);
  const hypTokens = tokenizeGermanWords(recognizedText);

  if (refTokens.length === 0 || hypTokens.length === 0) {
    return {
      recognizedText: recognizedText.trim(),
      referenceText: referenceText.trim(),
      wordMatchScore: 0,
      completenessScore: 0,
      words: refTokens.map((w) => ({
        word: w,
        status: 'missing',
        score: 0,
      })),
      hasSpeech: hypTokens.length > 0,
    };
  }

  const usedHyp = new Set<number>();
  const wordMatches: WordPronunciationMatch[] = [];
  let matchedCount = 0;
  let scoreSum = 0;

  for (let i = 0; i < refTokens.length; i++) {
    const ref = refTokens[i];
    let bestIdx = -1;
    let bestScore = -1;

    for (let j = 0; j < hypTokens.length; j++) {
      if (usedHyp.has(j)) continue;
      const hyp = hypTokens[j];
      if (ref === hyp) {
        bestIdx = j;
        bestScore = 100;
        break;
      }
      const dist = levenshteinDistance(ref, hyp);
      const maxLen = Math.max(ref.length, hyp.length);
      const sim = Math.round(((maxLen - dist) / maxLen) * 100);
      if (sim > bestScore) {
        bestScore = sim;
        bestIdx = j;
      }
    }

    if (bestIdx !== -1 && bestScore >= 60) {
      usedHyp.add(bestIdx);
      const status: WordMatchStatus = bestScore === 100 ? 'matched' : 'close';
      if (bestScore >= 75) matchedCount++;
      scoreSum += bestScore;
      wordMatches.push({
        word: ref,
        heardWord: hypTokens[bestIdx],
        status,
        score: bestScore,
      });
    } else {
      wordMatches.push({
        word: ref,
        status: 'missing',
        score: 0,
      });
    }
  }

  for (let j = 0; j < hypTokens.length; j++) {
    if (!usedHyp.has(j)) {
      wordMatches.push({
        word: hypTokens[j],
        heardWord: hypTokens[j],
        status: 'extra',
        score: 0,
      });
    }
  }

  const wordMatchScore = Math.round(scoreSum / refTokens.length);
  const completenessScore = Math.round((matchedCount / refTokens.length) * 100);

  return {
    recognizedText: recognizedText.trim(),
    referenceText: referenceText.trim(),
    wordMatchScore,
    completenessScore,
    words: wordMatches,
    hasSpeech: true,
  };
}

export const WAVEFORM_BAR_COUNT = 28;

export function createIdleWaveform(barCount: number = WAVEFORM_BAR_COUNT): number[] {
  return Array.from({ length: Math.max(1, barCount) }, () => 0.12);
}

export function computeWaveformBarsFromBytes(
  frequencyBytes: ArrayLike<number>,
  barCount: number = WAVEFORM_BAR_COUNT,
): number[] {
  const safeCount = Math.max(1, barCount);
  if (!frequencyBytes || frequencyBytes.length === 0) {
    return createIdleWaveform(safeCount);
  }
  // Focus on lower ~65% of FFT spectrum where human vocal fundamentals & formants reside
  const usableBins = Math.max(safeCount, Math.floor(frequencyBytes.length * 0.65));
  const step = Math.max(1, Math.floor(usableBins / safeCount));
  const bars: number[] = [];

  for (let i = 0; i < safeCount; i += 1) {
    const start = i * step;
    const end = Math.min(frequencyBytes.length, start + step);
    let sum = 0;
    let count = 0;
    for (let j = start; j < end; j += 1) {
      sum += frequencyBytes[j] ?? 0;
      count += 1;
    }
    const avg01 = count > 0 ? sum / count / 255 : 0;
    // Slight speech-boost curve so normal speaking volume reads clearly
    const boosted = Math.min(1, Math.max(0.12, Math.pow(avg01, 0.72) * 1.15));
    bars.push(Number(boosted.toFixed(3)));
  }

  return bars;
}

export function pushRollingWaveformSample(
  prevBars: number[],
  level01: number,
  barCount: number = WAVEFORM_BAR_COUNT,
): number[] {
  const base = prevBars.length === barCount ? prevBars : createIdleWaveform(barCount);
  const clamped = Number(Math.min(1, Math.max(0.12, level01)).toFixed(3));
  return [...base.slice(1), clamped];
}

export interface WebSpeechAssessmentOutput {
  recognized: boolean;
  status: 'Matched' | 'Partial' | 'NoMatch';
  assessmentEngine: 'web-speech-de-DE';
  prosodySupported: boolean;
  recognizedText: string;
  referenceText: string;
  wordMatchScore: number;
  completenessScore: number;
  words: WordPronunciationMatch[];
  englishFeedback: string;
  nativeFeedback: string;
  focusSounds: string[];
  privacyNotice: string;
}

export function buildWebSpeechAssessment(params: {
  referenceText: string;
  recognizedText: string;
  nativeLanguageName?: string;
}): WebSpeechAssessmentOutput {
  const comparison = compareGermanPronunciation(params.referenceText, params.recognizedText);
  const status: 'Matched' | 'Partial' | 'NoMatch' = !comparison.hasSpeech
    ? 'NoMatch'
    : comparison.wordMatchScore >= 85 && comparison.completenessScore >= 80
      ? 'Matched'
      : 'Partial';

  const missedOrClose = comparison.words
    .filter((w) => w.status === 'missing' || w.status === 'close')
    .map((w) =>
      w.status === 'close' && w.heardWord
        ? `Check "${w.word}" (recognized as "${w.heardWord}")`
        : `Articulate "${w.word}" clearly`,
    );

  let englishFeedback: string;
  if (!comparison.hasSpeech) {
    englishFeedback =
      'No German speech was captured by the Web Speech API. Speak closer to your microphone and try Record Answer again.';
  } else if (status === 'Matched') {
    englishFeedback = `Strong match! Your spoken German matched ${comparison.wordMatchScore}% of "${comparison.referenceText}".`;
  } else {
    englishFeedback = `Recognized "${comparison.recognizedText}" (${comparison.wordMatchScore}% word match). Replay the model audio and focus on any missed words below.`;
  }

  const nativeLabel = params.nativeLanguageName?.trim();
  const nativeFeedback =
    nativeLabel && nativeLabel.toLowerCase() !== 'english'
      ? `${nativeLabel} session note: ${englishFeedback}`
      : englishFeedback;

  const focusSounds =
    missedOrClose.length > 0
      ? missedOrClose.slice(0, 4)
      : comparison.hasSpeech
        ? ['Great clarity! Try matching natural German rhythm and sentence stress next.']
        : ['Check browser microphone permission and speak at a steady pace.'];

  return {
    recognized: comparison.hasSpeech,
    status,
    assessmentEngine: 'web-speech-de-DE',
    prosodySupported: false,
    recognizedText: comparison.recognizedText,
    referenceText: comparison.referenceText,
    wordMatchScore: comparison.wordMatchScore,
    completenessScore: comparison.completenessScore,
    words: comparison.words,
    englishFeedback,
    nativeFeedback,
    focusSounds,
    privacyNotice:
      'Live speech recognition ran through your browser Web Speech API; audio waveform stayed in browser memory only.',
  };
}

