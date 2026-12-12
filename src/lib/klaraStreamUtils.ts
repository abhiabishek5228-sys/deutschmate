export interface KlaraParsedSuggestedReply {
  german: string;
  english: string;
}

export interface KlaraParsedTurn {
  replyGerman: string;
  replyIpa: string;
  replyEnglish: string;
  replyNative: string;
  coachingTitle: string;
  coachingTip: string;
  coachingNativeTip: string;
  suggestedReplies: KlaraParsedSuggestedReply[];
}

const TAG_REGEX =
  /^(DE|IPA|EN|NATIVE|COACH_TITLE|COACH_TIP|COACH_NATIVE|SUGGESTIONS)\s*:\s*(.*)$/i;

export function parseKlaraTaggedOutput(
  raw: string,
  options?: { isEnglishNative?: boolean },
): KlaraParsedTurn {
  const sections: Record<string, string> = {};
  let activeKey: string | null = null;

  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const match = line.match(TAG_REGEX);
    if (match) {
      activeKey = match[1].toUpperCase();
      sections[activeKey] = (sections[activeKey] ? `${sections[activeKey]} ` : '') + match[2].trim();
    } else if (activeKey) {
      sections[activeKey] = `${sections[activeKey]} ${line}`.trim();
    } else {
      // Fallback if model emitted German text before printing DE:
      sections.DE = (sections.DE ? `${sections.DE} ` : '') + line;
      activeKey = 'DE';
    }
  }

  const replyGerman = (sections.DE || '').trim();
  const replyEnglish = (sections.EN || '').trim();
  const replyNative = options?.isEnglishNative
    ? replyEnglish
    : (sections.NATIVE || replyEnglish).trim();
  const coachingTip = (sections.COACH_TIP || '').trim();
  const coachingNativeTip = options?.isEnglishNative
    ? coachingTip
    : (sections.COACH_NATIVE || coachingTip).trim();

  const rawSuggestions = (sections.SUGGESTIONS || '').trim();
  const suggestedReplies: KlaraParsedSuggestedReply[] = rawSuggestions
    ? rawSuggestions
        .split(';;')
        .map((chunk) => chunk.trim())
        .filter(Boolean)
        .slice(0, 3)
        .map((chunk) => {
          const [germanPart, englishPart] = chunk.split('||').map((s) => s.trim());
          return {
            german: germanPart || '',
            english: englishPart || '',
          };
        })
        .filter((item) => item.german.length > 0)
    : [];

  return {
    replyGerman,
    replyIpa: (sections.IPA || '').trim(),
    replyEnglish,
    replyNative,
    coachingTitle: (sections.COACH_TITLE || 'Gut gemacht!').trim(),
    coachingTip,
    coachingNativeTip,
    suggestedReplies,
  };
}

const NEXT_SECTION_MARKER = /\r?\n\s*(?:IPA|EN|NATIVE|COACH_TITLE|COACH_TIP|COACH_NATIVE|SUGGESTIONS)\s*:/i;

/**
 * Extracts completed German sentences incrementally from the `DE:` section
 * as chunks stream in, without waiting for the full LLM response.
 */
export class KlaraIncrementalStreamTracker {
  private buffer = '';
  private emittedSentenceCount = 0;
  private lastEmittedDeText = '';
  private deFinished = false;

  private extractDeSection(): { text: string; finished: boolean } {
    const trimmedStart = this.buffer.replace(/^\s+/, '');
    const startWithoutTag = trimmedStart.replace(/^DE\s*:\s*/i, '');
    const nextMatch = startWithoutTag.match(NEXT_SECTION_MARKER);
    if (nextMatch && typeof nextMatch.index === 'number') {
      return {
        text: startWithoutTag.slice(0, nextMatch.index).trim(),
        finished: true,
      };
    }
    return {
      text: startWithoutTag.replace(/\s+/g, ' ').trimStart(),
      finished: false,
    };
  }

  private splitSentences(text: string, includeTrailingPartial: boolean): string[] {
    const sentences: string[] = [];
    // Match punctuation followed by whitespace or end-of-section
    const regex = /[^.!?]+[.!?]+(?=\s|$)/g;
    let lastEnd = 0;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(text)) !== null) {
      const sentence = match[0].trim();
      if (sentence.length > 0) {
        sentences.push(sentence);
      }
      lastEnd = regex.lastIndex;
    }

    if (includeTrailingPartial) {
      const remainder = text.slice(lastEnd).trim();
      if (remainder.length > 0) {
        sentences.push(remainder);
      }
    }

    return sentences;
  }

  feed(chunk: string): {
    deTextChanged: boolean;
    deText: string;
    newSentences: string[];
  } {
    if (!chunk) {
      return { deTextChanged: false, deText: this.lastEmittedDeText, newSentences: [] };
    }
    this.buffer += chunk;

    const { text: currentDe, finished } = this.extractDeSection();
    this.deFinished = finished;

    // Wait until at least DE: tag prefix is resolved or a few chars exist
    const cleanDisplayDe = currentDe.trim();
    const deTextChanged =
      cleanDisplayDe.length > 0 && cleanDisplayDe !== this.lastEmittedDeText;
    if (deTextChanged) {
      this.lastEmittedDeText = cleanDisplayDe;
    }

    // If DE section just transitioned to finished (e.g. \nIPA: arrived), flush final sentence too!
    const allComplete = this.splitSentences(currentDe, finished);
    const newSentences = allComplete.slice(this.emittedSentenceCount);
    this.emittedSentenceCount = allComplete.length;

    return {
      deTextChanged,
      deText: this.lastEmittedDeText,
      newSentences,
    };
  }

  flushRemaining(): string[] {
    const { text: currentDe } = this.extractDeSection();
    this.deFinished = true;
    const all = this.splitSentences(currentDe, true);
    const remaining = all.slice(this.emittedSentenceCount);
    this.emittedSentenceCount = all.length;
    return remaining;
  }

  getRawText(): string {
    return this.buffer;
  }

  isDeSectionFinished(): boolean {
    return this.deFinished;
  }
}
