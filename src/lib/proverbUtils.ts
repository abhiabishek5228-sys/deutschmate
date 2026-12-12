export interface DailyProverb {
  dateKey: string;
  german: string;
  english: string;
  literalEnglish?: string;
  meaningNote?: string;
  source: 'gemini' | 'curated';
}

export const DAILY_PROVERB_STORAGE_KEY = 'deutschmate_daily_proverb_v1';

export const CURATED_GERMAN_PROVERBS: Array<{
  german: string;
  english: string;
  literalEnglish: string;
  meaningNote: string;
}> = [
  {
    german: 'Übung macht den Meister.',
    english: 'Practice makes perfect.',
    literalEnglish: 'Practice makes the master.',
    meaningNote: 'Used to encourage steady daily repetition when learning a skill or language.',
  },
  {
    german: 'Aller Anfang ist schwer.',
    english: 'Every beginning is hard.',
    literalEnglish: 'All beginning is heavy.',
    meaningNote: 'Reassures learners that early steps feel challenging before momentum builds.',
  },
  {
    german: 'Morgenstund hat Gold im Mund.',
    english: 'The early bird catches the worm.',
    literalEnglish: 'Morning hour has gold in its mouth.',
    meaningNote: 'Celebrates starting study or work early in the morning with fresh focus.',
  },
  {
    german: 'Wer A sagt, muss auch B sagen.',
    english: 'In for a penny, in for a pound.',
    literalEnglish: 'Whoever says A must also say B.',
    meaningNote: 'Means following through on a commitment once you have started.',
  },
  {
    german: 'Der Appetit kommt beim Essen.',
    english: 'Appetite grows with what it feeds on.',
    literalEnglish: 'The appetite comes while eating.',
    meaningNote: 'Enthusiasm often grows naturally once you begin practicing.',
  },
  {
    german: 'Es ist noch kein Meister vom Himmel gefallen.',
    english: 'No one is born a master.',
    literalEnglish: 'No master has ever fallen from the sky yet.',
    meaningNote: 'Reminds learners that expertise always comes through patient effort.',
  },
  {
    german: 'Viele Wege führen nach Rom.',
    english: 'All roads lead to Rome.',
    literalEnglish: 'Many paths lead to Rome.',
    meaningNote: 'There is more than one valid method to reach your German fluency goal.',
  },
  {
    german: 'Ohne Fleiß kein Preis.',
    english: 'No pain, no gain.',
    literalEnglish: 'Without diligence, no prize.',
    meaningNote: 'Highlights that consistent diligence brings rewarding results.',
  },
  {
    german: 'Eile mit Weile.',
    english: 'More haste, less speed.',
    literalEnglish: 'Hurry with a while (patience).',
    meaningNote: 'Advises working calmly and carefully rather than rushing mistakes.',
  },
  {
    german: 'Man lernt nie aus.',
    english: 'You live and learn.',
    literalEnglish: 'One never finishes learning.',
    meaningNote: 'Even advanced speakers discover new idioms and nuances every day.',
  },
  {
    german: 'Steter Tropfen höhlt den Stein.',
    english: 'Constant dripping wears away the stone.',
    literalEnglish: 'A steady drop hollows the stone.',
    meaningNote: 'Small daily habits compound into major long-term progress.',
  },
  {
    german: 'Reden ist Silber, Schweigen ist Gold.',
    english: 'Speech is silver, silence is golden.',
    literalEnglish: 'Speaking is silver, being silent is gold.',
    meaningNote: 'Listening thoughtfully can be even wiser than speaking immediately.',
  },
  {
    german: 'Wer rastet, der rostet.',
    english: 'If you rest, you rust.',
    literalEnglish: 'Whoever rests, rusts.',
    meaningNote: 'Keeping your German active every day keeps vocabulary sharp.',
  },
  {
    german: 'Aufgeschoben ist nicht aufgehoben.',
    english: 'Delayed is not forgotten.',
    literalEnglish: 'Postponed is not canceled.',
    meaningNote: 'If you miss one session, you can always pick right back up.',
  },
];

export function formatProverbDateKey(date: Date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function isValidProverbDateKey(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value.trim());
}

export function getCuratedDailyProverb(dateKey: string = formatProverbDateKey()): DailyProverb {
  const normalizedKey = isValidProverbDateKey(dateKey) ? dateKey.trim() : formatProverbDateKey();
  const parts = normalizedKey.split('-').map((n) => Number(n));
  const daySeed =
    parts.length === 3 && parts.every((n) => Number.isFinite(n))
      ? Math.floor(Date.UTC(parts[0], parts[1] - 1, parts[2]) / 86400000)
      : 0;
  const index = Math.abs(daySeed) % CURATED_GERMAN_PROVERBS.length;
  const chosen = CURATED_GERMAN_PROVERBS[index];
  return {
    dateKey: normalizedKey,
    german: chosen.german,
    english: chosen.english,
    literalEnglish: chosen.literalEnglish,
    meaningNote: chosen.meaningNote,
    source: 'curated',
  };
}

export function readCachedDailyProverb(
  dateKey: string = formatProverbDateKey(),
): DailyProverb | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(DAILY_PROVERB_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DailyProverb>;
    if (
      parsed &&
      parsed.dateKey === dateKey &&
      typeof parsed.german === 'string' &&
      parsed.german.trim() &&
      typeof parsed.english === 'string' &&
      parsed.english.trim()
    ) {
      return {
        dateKey: parsed.dateKey,
        german: parsed.german.trim(),
        english: parsed.english.trim(),
        literalEnglish: parsed.literalEnglish?.trim() || undefined,
        meaningNote: parsed.meaningNote?.trim() || undefined,
        source: parsed.source === 'gemini' ? 'gemini' : 'curated',
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function writeCachedDailyProverb(proverb: DailyProverb): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(DAILY_PROVERB_STORAGE_KEY, JSON.stringify(proverb));
  } catch {
    // Ignore storage quota errors
  }
}
