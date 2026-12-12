import { formatProverbDateKey, isValidProverbDateKey } from './proverbUtils';

export interface DailyWordItem {
  id: string;
  dateKey: string;
  german: string;
  article: 'der' | 'die' | 'das';
  genderLabel: 'Masculine Noun' | 'Feminine Noun' | 'Neuter Noun';
  plural: string;
  ipa: string;
  english: string;
  cefrLevel: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  exampleGerman: string;
  exampleEnglish: string;
  tipTitleEnglish: string;
  tipBodyEnglish: string;
}

export const DAILY_WORD_BANK: Array<Omit<DailyWordItem, 'dateKey'>> = [
  {
    id: 'wotd_fruehstueck',
    german: 'das Frühstück',
    article: 'das',
    genderLabel: 'Neuter Noun',
    plural: 'die Frühstücke',
    ipa: '/das ˈfʁyːʃtʏk/',
    english: 'Breakfast',
    cefrLevel: 'A1',
    exampleGerman: 'Ich esse heute ein gesundes Frühstück mit Kaffee und Brot.',
    exampleEnglish: 'Today I am eating a healthy breakfast with coffee and bread.',
    tipTitleEnglish: 'Gender Clue: Compound Nouns',
    tipBodyEnglish:
      'In German, compound nouns always take the article of the last word ("das Stück" -> "das Frühstück").',
  },
  {
    id: 'wotd_alltag',
    german: 'der Alltag',
    article: 'der',
    genderLabel: 'Masculine Noun',
    plural: 'die Alltage',
    ipa: '/deːɐ̯ ˈalˌtaːk/',
    english: 'Everyday life',
    cefrLevel: 'A2',
    exampleGerman: 'Im Alltag spreche ich morgens schon zwanzig Minuten Deutsch.',
    exampleEnglish: 'In everyday life I already speak German for twenty minutes in the morning.',
    tipTitleEnglish: 'Masculine Time Compound',
    tipBodyEnglish:
      'Since "der Tag" (the day) is masculine, compounds ending in "-tag" such as "der Alltag" and "der Montag" stay masculine.',
  },
  {
    id: 'wotd_entschuldigung',
    german: 'die Entschuldigung',
    article: 'die',
    genderLabel: 'Feminine Noun',
    plural: 'die Entschuldigungen',
    ipa: '/diː ɛntˈʃʊldɪɡʊŋ/',
    english: 'Excuse me / Apology',
    cefrLevel: 'A1',
    exampleGerman: 'Entschuldigung, fährt dieser Bus direkt zum Hauptbahnhof?',
    exampleEnglish: 'Excuse me, does this bus go directly to the main train station?',
    tipTitleEnglish: 'Feminine Suffix: -ung',
    tipBodyEnglish:
      'Nouns ending in "-ung" are consistently feminine ("die") and form their plural with "-en".',
  },
  {
    id: 'wotd_bahnhof',
    german: 'der Bahnhof',
    article: 'der',
    genderLabel: 'Masculine Noun',
    plural: 'die Bahnhöfe',
    ipa: '/deːɐ̯ ˈbaːnˌhoːf/',
    english: 'Train station',
    cefrLevel: 'A1',
    exampleGerman: 'Unser Zug nach München fährt heute vom Hauptbahnhof ab.',
    exampleEnglish: 'Our train to Munich departs from the central station today.',
    tipTitleEnglish: 'Umlaut in Plurals',
    tipBodyEnglish:
      'Because "der Hof" takes an Umlaut in the plural ("die Höfe"), "der Bahnhof" becomes "die Bahnhöfe".',
  },
  {
    id: 'wotd_gelegenheit',
    german: 'die Gelegenheit',
    article: 'die',
    genderLabel: 'Feminine Noun',
    plural: 'die Gelegenheiten',
    ipa: '/diː ɡəˈleːɡn̩haɪ̯t/',
    english: 'Opportunity / Occasion',
    cefrLevel: 'B1',
    exampleGerman: 'Ich nutze jede Gelegenheit, um neue deutsche Wörter zu üben.',
    exampleEnglish: 'I use every opportunity to practice new German words.',
    tipTitleEnglish: 'Feminine Suffixes: -heit & -keit',
    tipBodyEnglish:
      'All German nouns ending in "-heit" or "-keit" are feminine ("die") and always add "-en" in the plural.',
  },
  {
    id: 'wotd_gedaechtnis',
    german: 'das Gedächtnis',
    article: 'das',
    genderLabel: 'Neuter Noun',
    plural: 'die Gedächtnisse',
    ipa: '/das ɡəˈdɛçtnɪs/',
    english: 'Memory / Recall',
    cefrLevel: 'B2',
    exampleGerman: 'Regelmäßiges Wiederholen stärkt das Gedächtnis für Artikel.',
    exampleEnglish: 'Regular repetition strengthens memory for articles.',
    tipTitleEnglish: 'Doubled Consonant in -nis Plurals',
    tipBodyEnglish:
      'Nouns ending in "-nis" double the "s" before "-e" in the plural: "das Gedächtnis" -> "die Gedächtnisse".',
  },
  {
    id: 'wotd_regenschirm',
    german: 'der Regenschirm',
    article: 'der',
    genderLabel: 'Masculine Noun',
    plural: 'die Regenschirme',
    ipa: '/deːɐ̯ ˈʁeːɡn̩ˌʃɪʁm/',
    english: 'Umbrella',
    cefrLevel: 'A1',
    exampleGerman: 'Nimm lieber einen Regenschirm mit, am Nachmittag regnet es.',
    exampleEnglish: 'Better take an umbrella along, it will rain in the afternoon.',
    tipTitleEnglish: 'Compound Literal Meaning',
    tipBodyEnglish:
      '"der Regen" (rain) + "der Schirm" (screen/shield) literally means a rain shield!',
  },
  {
    id: 'wotd_ueberraschung',
    german: 'die Überraschung',
    article: 'die',
    genderLabel: 'Feminine Noun',
    plural: 'die Überraschungen',
    ipa: '/diː yːbɐˈʁaʃʊŋ/',
    english: 'Surprise',
    cefrLevel: 'A2',
    exampleGerman: 'Die Geburtstagsparty im Garten war eine tolle Überraschung.',
    exampleEnglish: 'The birthday party in the garden was a wonderful surprise.',
    tipTitleEnglish: 'Inseparable Prefix über-',
    tipBodyEnglish:
      'When "über-" carries a figurative meaning (to surprise), stress falls on the root "-rasch-" rather than the prefix.',
  },
  {
    id: 'wotd_gleichgewicht',
    german: 'das Gleichgewicht',
    article: 'das',
    genderLabel: 'Neuter Noun',
    plural: 'die Gleichgewichte',
    ipa: '/das ˈɡlaɪ̯çɡəˌvɪçt/',
    english: 'Balance / Equilibrium',
    cefrLevel: 'B2',
    exampleGerman: 'Ein gesundes Gleichgewicht zwischen Arbeit und Ruhe tut gut.',
    exampleEnglish: 'A healthy balance between work and rest feels good.',
    tipTitleEnglish: 'Prefix Ge- Often Signals Neuter',
    tipBodyEnglish:
      'Because "das Gewicht" (weight) is neuter, "das Gleichgewicht" (equal weight) keeps "das".',
  },
  {
    id: 'wotd_zusammenhang',
    german: 'der Zusammenhang',
    article: 'der',
    genderLabel: 'Masculine Noun',
    plural: 'die Zusammenhänge',
    ipa: '/deːɐ̯ t͡suˈzamənˌhaŋ/',
    english: 'Context / Connection',
    cefrLevel: 'B2',
    exampleGerman: 'Im richtigen Zusammenhang versteht man Redewendungen sofort.',
    exampleEnglish: 'In the right context, one understands idioms immediately.',
    tipTitleEnglish: 'Stem Vowel Change in Plurals',
    tipBodyEnglish:
      'Watch the "a" turn to "ä" in the plural: "der Zusammenhang" -> "die Zusammenhänge".',
  },
  {
    id: 'wotd_erfahrung',
    german: 'die Erfahrung',
    article: 'die',
    genderLabel: 'Feminine Noun',
    plural: 'die Erfahrungen',
    ipa: '/diː ɛɐ̯ˈfaːʁʊŋ/',
    english: 'Experience',
    cefrLevel: 'B1',
    exampleGerman: 'Das Praktikum in Hamburg war eine unvergessliche Erfahrung.',
    exampleEnglish: 'The internship in Hamburg was an unforgettable experience.',
    tipTitleEnglish: 'Uncountable vs. Countable Meaning',
    tipBodyEnglish:
      'Use singular "Erfahrung" for work experience overall, and plural "Erfahrungen" for individual life experiences.',
  },
  {
    id: 'wotd_abenteuer',
    german: 'das Abenteuer',
    article: 'das',
    genderLabel: 'Neuter Noun',
    plural: 'die Abenteuer',
    ipa: '/das ˈaːbn̩ˌtɔɪ̯ɐ/',
    english: 'Adventure',
    cefrLevel: 'A2',
    exampleGerman: 'Eine Reise mit dem Nachtzug durch die Alpen ist ein Abenteuer.',
    exampleEnglish: 'A trip on the night train through the Alps is an adventure.',
    tipTitleEnglish: 'Unchanged Plural on -er Neuters',
    tipBodyEnglish:
      'Many neuter nouns ending in "-er" keep the exact same spelling in singular and plural: "das Abenteuer" / "die Abenteuer".',
  },
  {
    id: 'wotd_augenblick',
    german: 'der Augenblick',
    article: 'der',
    genderLabel: 'Masculine Noun',
    plural: 'die Augenblicke',
    ipa: '/deːɐ̯ ˈaʊ̯ɡn̩ˌblɪk/',
    english: 'Moment / Instant',
    cefrLevel: 'B1',
    exampleGerman: 'Einen Augenblick bitte, ich schaue kurz im Kalender nach.',
    exampleEnglish: 'One moment please, I will check the calendar briefly.',
    tipTitleEnglish: 'Polite Spoken Phrase',
    tipBodyEnglish:
      '"Einen Augenblick, bitte!" uses the Akkusativ case ("der" -> "einen") as a polite short request.',
  },
  {
    id: 'wotd_gelassenheit',
    german: 'die Gelassenheit',
    article: 'die',
    genderLabel: 'Feminine Noun',
    plural: 'ohne Plural',
    ipa: '/diː ɡəˈlasn̩haɪ̯t/',
    english: 'Calmness / Composure',
    cefrLevel: 'C1',
    exampleGerman: 'Mit Ruhe und Gelassenheit meistert man jede mündliche Prüfung.',
    exampleEnglish: 'With calm and composure, one masters any oral exam.',
    tipTitleEnglish: 'Abstract Quality Noun',
    tipBodyEnglish:
      'From "gelassen" (calm/serene) + "-heit", describing steady poise under exam or daily pressure.',
  },
];

export function getWordOfTheDayForDate(
  dateKey: string = formatProverbDateKey(),
  offset = 0,
): DailyWordItem {
  const normalizedKey = isValidProverbDateKey(dateKey) ? dateKey.trim() : formatProverbDateKey();
  const parts = normalizedKey.split('-').map((n) => Number(n));
  const daySeed =
    parts.length === 3 && parts.every((n) => Number.isFinite(n))
      ? Math.floor(Date.UTC(parts[0], parts[1] - 1, parts[2]) / 86400000)
      : 0;

  const bankLen = DAILY_WORD_BANK.length;
  const safeOffset = Number.isFinite(offset) ? Math.trunc(offset) : 0;
  const index = (((daySeed + safeOffset) % bankLen) + bankLen) % bankLen;
  const entry = DAILY_WORD_BANK[index];

  return {
    ...entry,
    dateKey: normalizedKey,
  };
}
