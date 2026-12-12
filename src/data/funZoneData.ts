import type { CourseLevelId } from '../lib/courseUtils';
import type { PictureHintSceneId } from '../lib/examUtils';

export interface ArticleChallengeItem {
  id: string;
  level: CourseLevelId;
  noun: string;
  article: 'der' | 'die' | 'das';
  plural: string;
  english: string;
  explanation: string;
}

export interface WordMatchItem {
  id: string;
  level: CourseLevelId;
  german: string;
  english: string;
  ipa: string;
  explanation: string;
}

export interface WordScrambleItem {
  id: string;
  level: CourseLevelId;
  word: string;
  displayWithArticle: string;
  english: string;
  hint: string;
  explanation: string;
}

export interface PictureQuizItem {
  id: string;
  level: CourseLevelId;
  scene: PictureHintSceneId;
  question: string;
  options: string[];
  correctIndex: number;
  englishCue: string;
  explanation: string;
}

export interface SentenceBuilderItem {
  id: string;
  level: CourseLevelId;
  tokens: string[];
  english: string;
  grammarTag: string;
  explanation: string;
}

export interface ListeningChallengeItem {
  id: string;
  level: CourseLevelId;
  audioGerman: string;
  question: string;
  options: string[];
  correctIndex: number;
  englishMeaning: string;
  explanation: string;
}

export interface SpeedChallengeItem {
  id: string;
  level: CourseLevelId;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface MemoryCardPair {
  id: string;
  level: CourseLevelId;
  german: string;
  english: string;
  note: string;
}

export interface MusicLyricLine {
  german: string;
  english: string;
}

export interface MusicZoneTrack {
  id: string;
  level: CourseLevelId;
  title: string;
  subtitle: string;
  styleLabel: string;
  tempoBpm: number;
  lyrics: MusicLyricLine[];
  gapPromptGerman: string;
  gapOptions: string[];
  gapCorrectIndex: number;
  gapExplanation: string;
}

export interface ShortVideoFrame {
  speaker: string;
  german: string;
  english: string;
  mood: string;
}

export interface ShortVideoClip {
  id: string;
  level: CourseLevelId;
  title: string;
  setting: string;
  scene: PictureHintSceneId;
  frames: ShortVideoFrame[];
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface DailyActivityDef {
  id: string;
  level: CourseLevelId;
  title: string;
  category: string;
  estimatedMinutes: number;
  promptGerman: string;
  promptEnglish: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const ARTICLE_CHALLENGE_POOL: ArticleChallengeItem[] = [
  { id: 'art_a1_1', level: 'A1', noun: 'Tisch', article: 'der', plural: 'die Tische', english: 'table', explanation: 'Many single-syllable furniture objects like "der Tisch" and "der Stuhl" are masculine.' },
  { id: 'art_a1_2', level: 'A1', noun: 'Lampe', article: 'die', plural: 'die Lampen', english: 'lamp', explanation: 'Nouns ending in -e like "die Lampe" and "die Tasche" are usually feminine.' },
  { id: 'art_a1_3', level: 'A1', noun: 'Buch', article: 'das', plural: 'die Bücher', english: 'book', explanation: '"das Buch" is neuter (note the plural "die Bücher" with umlaut + -er).' },
  { id: 'art_a1_4', level: 'A1', noun: 'Frühstück', article: 'das', plural: 'die Frühstücke', english: 'breakfast', explanation: 'Compound nouns take the article of the last word ("das Stück" -> "das Frühstück").' },
  { id: 'art_a1_5', level: 'A1', noun: 'Bahnhof', article: 'der', plural: 'die Bahnhöfe', english: 'train station', explanation: 'Takes the gender of the final component "der Hof" -> "der Bahnhof".' },
  { id: 'art_a1_6', level: 'A1', noun: 'Sonne', article: 'die', plural: 'die Sonnen', english: 'sun', explanation: '"die Sonne" ends in -e and is feminine in German.' },
  { id: 'art_a2_1', level: 'A2', noun: 'Zeitung', article: 'die', plural: 'die Zeitungen', english: 'newspaper', explanation: 'Every noun ending in "-ung" (Zeitung, Wohnung, Übung) is ALWAYS feminine ("die").' },
  { id: 'art_a2_2', level: 'A2', noun: 'Flughafen', article: 'der', plural: 'die Flughäfen', english: 'airport', explanation: 'Follows "der Hafen" -> masculine "der Flughafen".' },
  { id: 'art_a2_3', level: 'A2', noun: 'Mädchen', article: 'das', plural: 'die Mädchen', english: 'girl', explanation: 'Every noun ending in diminutive "-chen" or "-lein" is ALWAYS neuter ("das").' },
  { id: 'art_b1_1', level: 'B1', noun: 'Entscheidung', article: 'die', plural: 'die Entscheidungen', english: 'decision', explanation: 'Suffix "-ung" guarantees feminine gender: "die Entscheidung".' },
  { id: 'art_b1_2', level: 'B1', noun: 'Gesundheit', article: 'die', plural: 'ohne Plural', english: 'health', explanation: 'Nouns ending in "-heit" or "-keit" are ALWAYS feminine ("die").' },
  { id: 'art_b2_1', level: 'B2', noun: 'Gleichgewicht', article: 'das', plural: 'die Gleichgewichte', english: 'balance', explanation: 'Follows "das Gewicht" (often Ge- collective nouns are neuter).' },
  { id: 'art_b2_2', level: 'B2', noun: 'Zusammenhang', article: 'der', plural: 'die Zusammenhänge', english: 'context', explanation: 'Follows masculine "der Hang" -> "der Zusammenhang".' },
  { id: 'art_c1_1', level: 'C1', noun: 'Ereignis', article: 'das', plural: 'die Ereignisse', english: 'event', explanation: 'Most nouns ending in "-nis" like "das Ereignis" or "das Ergebnis" are neuter.' },
  { id: 'art_c2_1', level: 'C2', noun: 'Fingerspitzengefühl', article: 'das', plural: 'ohne Plural', english: 'diplomatic tact', explanation: 'Final noun "das Gefühl" governs the entire compound -> "das Fingerspitzengefühl".' },
];

export const WORD_MATCH_POOL: WordMatchItem[] = [
  { id: 'wm_1', level: 'A1', german: 'der Schlüssel', english: 'Key', ipa: '/ˈʃlʏsl̩/', explanation: 'Masculine noun; plural is also "die Schlüssel".' },
  { id: 'wm_2', level: 'A1', german: 'die Rechnung', english: 'Bill / Invoice', ipa: '/ˈʁɛçnʊŋ/', explanation: 'In cafés, say "Die Rechnung, bitte!" to ask for the check.' },
  { id: 'wm_3', level: 'A1', german: 'der Regenschirm', english: 'Umbrella', ipa: '/ˈʁeːɡn̩ˌʃɪʁm/', explanation: 'Compound of "der Regen" (rain) + "der Schirm" (screen/shield).' },
  { id: 'wm_4', level: 'A1', german: 'bestellen', english: 'To order', ipa: '/bəˈʃtɛlən/', explanation: 'Regular verb: "Ich möchte einen Kaffee bestellen."' },
  { id: 'wm_5', level: 'A1', german: 'die Wohnung', english: 'Apartment', ipa: '/ˈvoːnʊŋ/', explanation: 'Feminine noun ending in -ung; plural "die Wohnungen".' },
  { id: 'wm_6', level: 'A2', german: 'umsteigen', english: 'To transfer (trains)', ipa: '/ˈʊmˌʃtaɪ̯ɡn̩/', explanation: 'Separable verb: "Wir steigen in Frankfurt um."' },
  { id: 'wm_7', level: 'A2', german: 'der Termin', english: 'Appointment', ipa: '/tɛʁˈmiːn/', explanation: 'Use "einen Termin vereinbaren" to book an appointment.' },
  { id: 'wm_8', level: 'A2', german: 'die Einladung', english: 'Invitation', ipa: '/ˈaɪ̯nˌlaːdʊŋ/', explanation: 'Always feminine because of the -ung ending.' },
  { id: 'wm_9', level: 'B1', german: 'unterstützen', english: 'To support', ipa: '/ʊntɐˈʃtʏt͡sn̩/', explanation: 'Inseparable prefix "unter-": Partizip II is "unterstützt".' },
  { id: 'wm_10', level: 'B1', german: 'die Bewerbung', english: 'Job application', ipa: '/bəˈvɛʁbʊŋ/', explanation: 'Common in B1 work contexts: "eine Bewerbung schreiben".' },
  { id: 'wm_11', level: 'B2', german: 'nachhaltig', english: 'Sustainable', ipa: '/ˈnaːxhaltɪç/', explanation: 'Key B2 adjective for ecology and business strategies.' },
  { id: 'wm_12', level: 'B2', german: 'die Voraussetzung', english: 'Prerequisite', ipa: '/foˈʁaʊ̯sˌzɛt͡sʊŋ/', explanation: 'Requirement needed before starting a program or job.' },
  { id: 'wm_13', level: 'C1', german: 'unabdingbar', english: 'Indispensable', ipa: '/ʊnʔapˈdɪŋbaːɐ̯/', explanation: 'High-register C1 synonym for "unverzichtbar" (essential).' },
  { id: 'wm_14', level: 'C2', german: 'der Paradigmenwechsel', english: 'Paradigm shift', ipa: '/paʁaˈdɪɡmənˌvɛksl̩/', explanation: 'Academic C2 compound noun meaning fundamental shift.' },
];

export const WORD_SCRAMBLE_POOL: WordScrambleItem[] = [
  { id: 'ws_1', level: 'A1', word: 'KAFFEE', displayWithArticle: 'der Kaffee', english: 'coffee', hint: 'Morning hot drink ordered at a café', explanation: '"der Kaffee" is stressed on the first syllable: /ˈkafe/.' },
  { id: 'ws_2', level: 'A1', word: 'WASSER', displayWithArticle: 'das Wasser', english: 'water', hint: 'Still oder mit Kohlensäure', explanation: '"das Wasser" is neuter and takes "kein Wasser" when negated.' },
  { id: 'ws_3', level: 'A1', word: 'SONNE', displayWithArticle: 'die Sonne', english: 'sun', hint: 'Shines brightly in summer', explanation: '"Die Sonne scheint" = The sun is shining.' },
  { id: 'ws_4', level: 'A1', word: 'BRUDER', displayWithArticle: 'der Bruder', english: 'brother', hint: 'Male sibling in the family', explanation: 'Plural adds an umlaut: "die Brüder".' },
  { id: 'ws_5', level: 'A2', word: 'URLAUB', displayWithArticle: 'der Urlaub', english: 'vacation / holiday', hint: 'Time off work for traveling', explanation: '"Im Urlaub fahren wir ans Meer."' },
  { id: 'ws_6', level: 'B1', word: 'MEINUNG', displayWithArticle: 'die Meinung', english: 'opinion', hint: 'Used in "Meiner ___ nach..."', explanation: 'Key B1 phrase: "Meiner Meinung nach..." (In my opinion...).' },
  { id: 'ws_7', level: 'B2', word: 'LOESUNG', displayWithArticle: 'die Lösung', english: 'solution', hint: 'Answer to a problem (oe for ö)', explanation: '"Eine nachhaltige Lösung finden" = Find a sustainable solution.' },
  { id: 'ws_8', level: 'C1', word: 'BEWEIS', displayWithArticle: 'der Beweis', english: 'proof / evidence', hint: 'Academic support for a claim', explanation: '"Einen klaren Beweis liefern" = Provide clear proof.' },
  { id: 'ws_9', level: 'C2', word: 'NUANCE', displayWithArticle: 'die Nuance', english: 'subtle shade / nuance', hint: 'Fine distinction in meaning', explanation: 'Plural: "die Nuancen".' },
];

export const PICTURE_QUIZ_POOL: PictureQuizItem[] = [
  {
    id: 'pq_1',
    level: 'A1',
    scene: 'cafe_order',
    question: 'Welche Situation zeigt dieses Bild?',
    options: ['Im Café bestellen', 'Am Flughafen einchecken', 'Im Unterricht sitzen'],
    correctIndex: 0,
    englishCue: 'Which situation does this scene depict?',
    explanation: 'You see coffee cups and table service: "Im Café bestellen" (Ordering at the café).',
  },
  {
    id: 'pq_2',
    level: 'A1',
    scene: 'train_platform',
    question: 'Wo befinden sich die Reisenden hier?',
    options: ['Im Supermarkt', 'Am Bahnsteig / Bahnhof', 'In der Arztpraxis'],
    correctIndex: 1,
    englishCue: 'Where are the travelers located?',
    explanation: 'The platform clock and tracks indicate "Am Bahnsteig / Bahnhof" (At the train station).',
  },
  {
    id: 'pq_3',
    level: 'A1',
    scene: 'weather_forecast',
    question: 'Welcher Satz passt zum Wetterbild?',
    options: ['Es schneit stark bei minus fünf Grad.', 'Heute scheint die Sonne freundlich.', 'Der Zug hat Verspätung.'],
    correctIndex: 1,
    englishCue: 'Which sentence fits this weather scene?',
    explanation: 'The sun icon shows clear weather: "Heute scheint die Sonne freundlich."',
  },
  {
    id: 'pq_4',
    level: 'A2',
    scene: 'supermarket_prices',
    question: 'Was macht man an diesem Ort hauptsächlich?',
    options: ['Obst und Lebensmittel einkaufen', 'Ein Hotelzimmer buchen', 'Einen Brief aufgeben'],
    correctIndex: 0,
    englishCue: 'What do people mainly do here?',
    explanation: 'The produce stands & price tags show grocery shopping ("Obst und Lebensmittel einkaufen").',
  },
  {
    id: 'pq_5',
    level: 'B1',
    scene: 'office_meeting',
    question: 'Welche Beschreibung passt am besten?',
    options: ['Eine Teambesprechung im Büro', 'Ein Urlaub am Strand', 'Ein Konzert im Park'],
    correctIndex: 0,
    englishCue: 'Which description fits best?',
    explanation: 'Laptop, presentation, and colleagues around a table represent "Eine Teambesprechung im Büro".',
  },
  {
    id: 'pq_6',
    level: 'B2',
    scene: 'city_cycling',
    question: 'Welches umweltfreundliche Thema wird dargestellt?',
    options: ['Nachhaltige Mobilität in der Stadt', 'Flugverkehr am Terminal', 'Stationäre Medizin'],
    correctIndex: 0,
    englishCue: 'Which eco-friendly topic is illustrated?',
    explanation: 'Urban bike lanes illustrate "Nachhaltige Mobilität in der Stadt" (sustainable urban mobility).',
  },
  {
    id: 'pq_7',
    level: 'C1',
    scene: 'university_lecture',
    question: 'Welcher akademische Kontext ist zu sehen?',
    options: ['Eine Vorlesung an der Universität', 'Ein Einkauf auf dem Wochenmarkt', 'Eine Zimmerreservierung'],
    correctIndex: 0,
    englishCue: 'Which academic context is visible?',
    explanation: 'Lecture hall seating and chalkboard represent "Eine Vorlesung an der Universität".',
  },
];

export const SENTENCE_BUILDER_POOL: SentenceBuilderItem[] = [
  {
    id: 'sb_1',
    level: 'A1',
    tokens: ['Ich', 'trinke', 'morgens', 'gern', 'Kaffee.'],
    english: 'I like drinking coffee in the morning.',
    grammarTag: 'V2 Main Clause',
    explanation: 'The conjugated verb "trinke" always takes position 2 after subject "Ich".',
  },
  {
    id: 'sb_2',
    level: 'A1',
    tokens: ['Heute', 'gehe', 'ich', 'ins', 'Kino.'],
    english: 'Today I am going to the cinema.',
    grammarTag: 'Time-First Inversion (V2)',
    explanation: 'When "Heute" is in slot 1, the verb "gehe" remains in slot 2 and "ich" moves to slot 3.',
  },
  {
    id: 'sb_3',
    level: 'A2',
    tokens: ['Ich', 'bleibe', 'zu', 'Hause,', 'weil', 'es', 'regnet.'],
    english: 'I am staying home because it is raining.',
    grammarTag: 'Subordinate Clause (weil)',
    explanation: '"weil" sends the conjugated verb ("regnet") to the very end of the clause.',
  },
  {
    id: 'sb_4',
    level: 'B1',
    tokens: ['Obwohl', 'ich', 'müde', 'bin,', 'lerne', 'ich', 'Deutsch.'],
    english: 'Although I am tired, I am studying German.',
    grammarTag: 'Obwohl + Verb-Verb Rule',
    explanation: '"Obwohl" ends with "bin", and the main clause immediately starts with the conjugated verb "lerne".',
  },
  {
    id: 'sb_5',
    level: 'B2',
    tokens: ['Je', 'mehr', 'man', 'übt,', 'desto', 'sicherer', 'spricht', 'man.'],
    english: 'The more one practices, the more confidently one speaks.',
    grammarTag: 'je ... desto Comparison',
    explanation: '"je" uses verb-final order ("übt"), while "desto" places the comparative adjective then verb ("spricht").',
  },
  {
    id: 'sb_6',
    level: 'C1',
    tokens: ['Trotz', 'des', 'starken', 'Regens', 'fand', 'das', 'Fest', 'statt.'],
    english: 'Despite the heavy rain, the festival took place.',
    grammarTag: 'Genitiv Preposition + Separable Verb',
    explanation: '"Trotz" governs Genitiv ("des starken Regens"), and "stattfinden" separates to "... fand ... statt."',
  },
];

export const LISTENING_CHALLENGE_POOL: ListeningChallengeItem[] = [
  {
    id: 'lc_1',
    level: 'A1',
    audioGerman: 'Guten Morgen! Ich hätte gern zwei Brötchen und einen Orangensaft, bitte.',
    question: 'Was möchte der Gast bestellen?',
    options: ['Zwei Brötchen und Orangensaft', 'Einen Kuchen und Tee', 'Eine Suppe und Wasser'],
    correctIndex: 0,
    englishMeaning: 'Good morning! I would like two rolls and an orange juice, please.',
    explanation: 'Notice "zwei Brötchen" (two bread rolls) and "einen Orangensaft".',
  },
  {
    id: 'lc_2',
    level: 'A1',
    audioGerman: 'Der Deutschkurs beginnt heute pünktlich um neun Uhr dreißig in Raum zwölf.',
    question: 'Wann und wo beginnt der Kurs?',
    options: ['Um 09:00 Uhr in Raum 20', 'Um 09:30 Uhr in Raum 12', 'Um 10:30 Uhr in Raum 2'],
    correctIndex: 1,
    englishMeaning: 'The German course starts today punctually at 9:30 in room 12.',
    explanation: '"neun Uhr dreißig" = 09:30, and "zwölf" = 12.',
  },
  {
    id: 'lc_3',
    level: 'A2',
    audioGerman: 'Achtung am Gleis vier: Der Zug nach Hamburg fährt heute zehn Minuten später ab.',
    question: 'Wie ist die aktuelle Situation am Bahnhof?',
    options: ['Der Zug fällt aus.', 'Der Zug hat zehn Minuten Verspätung.', 'Der Zug fährt zehn Minuten früher.'],
    correctIndex: 1,
    englishMeaning: 'Attention on platform 4: The train to Hamburg departs 10 minutes later today.',
    explanation: '"zehn Minuten später" means a 10-minute delay ("Verspätung").',
  },
  {
    id: 'lc_4',
    level: 'B1',
    audioGerman: 'Wenn ich mehr Freizeit hätte, würde ich jeden Tag ein deutsches Buch lesen.',
    question: 'Warum liest die Person nicht jeden Tag ein Buch?',
    options: ['Sie hat nicht genug Freizeit.', 'Sie mag keine Bücher.', 'Die Bibliothek ist geschlossen.'],
    correctIndex: 0,
    englishMeaning: 'If I had more free time, I would read a German book every day.',
    explanation: 'Konjunktiv II ("hätte ... würde lesen") expresses an unreal wish due to lack of free time.',
  },
  {
    id: 'lc_5',
    level: 'B2',
    audioGerman: 'Im modernen Arbeitsleben gewinnt flexibles Arbeiten aus dem Homeoffice zunehmend an Bedeutung.',
    question: 'Worauf legt das moderne Arbeitsleben laut der Aussage Wert?',
    options: ['Auf starre Bürozeiten', 'Auf flexibles Arbeiten und Homeoffice', 'Auf längere Arbeitswege'],
    correctIndex: 1,
    englishMeaning: 'In modern work life, flexible working from home is gaining importance.',
    explanation: '"zunehmend an Bedeutung gewinnen" = increasingly gaining importance.',
  },
  {
    id: 'lc_6',
    level: 'C1',
    audioGerman: 'Ungeachtet der anfänglichen Skepsis erwies sich die neue Methode als äußerst wirksam.',
    question: 'Wie bewertet die Sprecherin die neue Methode?',
    options: ['Sie war völlig wirkungslos.', 'Sie war sehr effektiv trotz Skepsis.', 'Sie wurde abgebrochen.'],
    correctIndex: 1,
    englishMeaning: 'Regardless of initial skepticism, the new method proved extremely effective.',
    explanation: '"ungeachtet" (+ Genitiv) means "regardless of", and "äußerst wirksam" = extremely effective.',
  },
];

export const SPEED_CHALLENGE_POOL: SpeedChallengeItem[] = [
  { id: 'sp_1', level: 'A1', prompt: 'What does "die Entschuldigung" mean?', options: ['Excuse me / Apology', 'Congratulations', 'Goodbye'], correctIndex: 0, explanation: 'Use "Entschuldigung!" politely to get attention or apologize.' },
  { id: 'sp_2', level: 'A1', prompt: 'Pick the plural of "das Haus":', options: ['die Häuser', 'die Hausen', 'die Hauses'], correctIndex: 0, explanation: '"das Haus" shifts to "die Häuser" (a -> ä + -er).' },
  { id: 'sp_3', level: 'A1', prompt: 'Which preposition pairs with weekdays (Montag)?', options: ['am Montag', 'um Montag', 'im Montag'], correctIndex: 0, explanation: 'Days of the week always use "am" (am Montag, am Freitag).' },
  { id: 'sp_4', level: 'A2', prompt: 'Past participle (Perfekt) of "trinken":', options: ['getrunken', 'getrinkt', 'trank'], correctIndex: 0, explanation: '"trinken" is a strong verb: "Ich habe Wasser getrunken."' },
  { id: 'sp_5', level: 'A2', prompt: 'Preposition "mit" ALWAYS requires:', options: ['Dativ', 'Akkusativ', 'Genitiv'], correctIndex: 0, explanation: 'aus, bei, mit, nach, seit, von, zu always govern Dativ!' },
  { id: 'sp_6', level: 'B1', prompt: 'Polite Konjunktiv II of "können" (Sie):', options: ['Könnten Sie mir helfen?', 'Konnten Sie mir helfen?', 'Können Sie halfen?'], correctIndex: 0, explanation: '"Könnten Sie...?" adds an umlaut for polite requests.' },
  { id: 'sp_7', level: 'B2', prompt: 'Meaning of "eine Herausforderung":', options: ['A challenge', 'A holiday', 'An invoice'], correctIndex: 0, explanation: '"herausfordern" = to challenge -> "die Herausforderung".' },
  { id: 'sp_8', level: 'C1', prompt: 'Which connector takes Genitiv?', options: ['aufgrund', 'obwohl', 'deshalb'], correctIndex: 0, explanation: '"aufgrund" (due to) + Genitiv: "aufgrund des Wetters".' },
];

export const MEMORY_CARDS_POOL: MemoryCardPair[] = [
  { id: 'mem_1', level: 'A1', german: 'der Apfel', english: 'the apple', note: 'pl: die Äpfel' },
  { id: 'mem_2', level: 'A1', german: 'das Brot', english: 'the bread', note: 'pl: die Brote' },
  { id: 'mem_3', level: 'A1', german: 'die Zeit', english: 'the time', note: 'pl: die Zeiten' },
  { id: 'mem_4', level: 'A1', german: 'der Zug', english: 'the train', note: 'pl: die Züge' },
  { id: 'mem_5', level: 'A1', german: 'die Familie', english: 'the family', note: 'pl: die Familien' },
  { id: 'mem_6', level: 'A1', german: 'schnell', english: 'fast / quick', note: 'adj.' },
  { id: 'mem_7', level: 'A2', german: 'die Fahrkarte', english: 'transit ticket', note: 'pl: die Fahrkarten' },
  { id: 'mem_8', level: 'A2', german: 'gesund', english: 'healthy', note: 'die Gesundheit' },
  { id: 'mem_9', level: 'B1', german: 'vereinbaren', english: 'to arrange', note: 'einen Termin ~' },
  { id: 'mem_10', level: 'B2', german: 'die Verantwortung', english: 'responsibility', note: 'übernehmen' },
  { id: 'mem_11', level: 'C1', german: 'gewährleisten', english: 'to guarantee', note: 'Qualität ~' },
  { id: 'mem_12', level: 'C2', german: 'der Zeitgeist', english: 'spirit of the times', note: 'cultural term' },
];

export const MUSIC_ZONE_TRACKS: MusicZoneTrack[] = [
  {
    id: 'music_a1_morgen',
    level: 'A1',
    title: 'Guten Morgen in Berlin',
    subtitle: 'Upbeat café & morning routine chant',
    styleLabel: 'Acoustic Morning Pop',
    tempoBpm: 96,
    lyrics: [
      { german: 'Guten Morgen, die Sonne scheint so hell,', english: 'Good morning, the sun shines so bright,' },
      { german: 'Ich trinke meinen Kaffee und lerne schnell.', english: 'I drink my coffee and learn fast.' },
      { german: 'Ein frisches Brot, ein Lächeln dazu,', english: 'Fresh bread, a smile to go with it,' },
      { german: 'Deutsch zu sprechen macht Spaß im Nu!', english: 'Speaking German is fun in no time!' },
    ],
    gapPromptGerman: 'Ich trinke meinen ___ und lerne schnell.',
    gapOptions: ['Kaffee', 'Bahnhof', 'Regenschirm'],
    gapCorrectIndex: 0,
    gapExplanation: '"Ich trinke meinen Kaffee" — masculine Akkusativ turns "der Kaffee" into "meinen Kaffee".',
  },
  {
    id: 'music_a2_reise',
    level: 'A2',
    title: 'Mit dem Zug durch Deutschland',
    subtitle: 'Travel rhythm with separable verbs & Perfekt',
    styleLabel: 'Indie Travel Groove',
    tempoBpm: 108,
    lyrics: [
      { german: 'Ich kaufe eine Fahrkarte nach Wien,', english: 'I buy a ticket to Vienna,' },
      { german: 'Der Zug fährt ab, die Wolken ziehen.', english: 'The train departs, the clouds drift.' },
      { german: 'In München steige ich pünktlich um,', english: 'In Munich I transfer on time,' },
      { german: 'Wir reisen froh durchs Land herum!', english: 'We travel happily around the country!' },
    ],
    gapPromptGerman: 'In München ___ ich pünktlich um.',
    gapOptions: ['steige', 'trinke', 'schreibe'],
    gapCorrectIndex: 0,
    gapExplanation: '"umsteigen" means to transfer trains/buses and splits into "steige ... um".',
  },
  {
    id: 'music_b1_traeume',
    level: 'B1',
    title: 'Neue Wege, Neue Welt',
    subtitle: 'Subordinate clauses (weil / wenn) & Konjunktiv II',
    styleLabel: 'Melodic Synth Rhythm',
    tempoBpm: 100,
    lyrics: [
      { german: 'Wenn man neue Sprachen spricht,', english: 'When one speaks new languages,' },
      { german: 'sieht man die Welt in neuem Licht.', english: 'one sees the world in a new light.' },
      { german: 'Obwohl der Weg manchmal steinig ist,', english: 'Although the path is sometimes rocky,' },
      { german: 'wächst dein Mut zu jeder Frist.', english: 'your courage grows at every step.' },
    ],
    gapPromptGerman: '___ der Weg manchmal steinig ist, wächst dein Mut.',
    gapOptions: ['Obwohl', 'Weil', 'Deshalb'],
    gapCorrectIndex: 0,
    gapExplanation: '"Obwohl" expresses contrast ("Although the path is rocky...").',
  },
  {
    id: 'music_b2_zukunft',
    level: 'B2',
    title: 'Gleichgewicht & Zukunft',
    subtitle: 'Work-life balance & abstract nouns',
    styleLabel: 'Modern Chill Beat',
    tempoBpm: 92,
    lyrics: [
      { german: 'Verantwortung tragen, doch Ruhe bewahren,', english: 'Carry responsibility, yet stay calm,' },
      { german: 'im Wandel der Zeit neue Kräfte erfahren.', english: 'discover new strength in changing times.' },
      { german: 'Mit Fingerspitzengefühl und klarem Blick,', english: 'With tact and a clear view,' },
      { german: 'gestalten wir gemeinsam unser Glück.', english: 'together we shape our happiness.' },
    ],
    gapPromptGerman: 'Im Wandel der Zeit neue ___ erfahren.',
    gapOptions: ['Kräfte', 'Kassen', 'Gleise'],
    gapCorrectIndex: 0,
    gapExplanation: '"Kräfte" (plural of die Kraft) means strengths/energies.',
  },
];

export const SHORT_VIDEO_CLIPS: ShortVideoClip[] = [
  {
    id: 'vid_a1_cafe',
    level: 'A1',
    title: 'Morgens im Café am Markt',
    setting: 'Café Berlin · 08:30 Uhr',
    scene: 'cafe_order',
    frames: [
      { speaker: 'Kellnerin', german: 'Guten Morgen! Was möchten Sie heute trinken?', english: 'Good morning! What would you like to drink today?', mood: 'Welcoming' },
      { speaker: 'Gast', german: 'Ich hätte gern einen Kaffee mit Milch, bitte.', english: 'I would like a coffee with milk, please.', mood: 'Polite' },
      { speaker: 'Kellnerin', german: 'Gern! Möchten Sie auch ein Käsebrötchen?', english: 'Gladly! Would you also like a cheese roll?', mood: 'Helpful' },
      { speaker: 'Gast', german: 'Ja, das klingt super. Vielen Dank!', english: 'Yes, that sounds great. Thank you very much!', mood: 'Happy' },
    ],
    question: 'Was bestellt der Gast zu seinem Kaffee?',
    options: ['Ein Käsebrötchen', 'Einen Apfelkuchen', 'Eine Tomatensuppe'],
    correctIndex: 0,
    explanation: 'The guest says "Ja, das klingt super" when offered "ein Käsebrötchen".',
  },
  {
    id: 'vid_a2_bahnhof',
    level: 'A2',
    title: 'Gleiswechsel am Hauptbahnhof',
    setting: 'München Hbf · Gleis 7',
    scene: 'train_platform',
    frames: [
      { speaker: 'Reisende', german: 'Entschuldigung, fährt der ICE nach Köln auf Gleis vier?', english: 'Excuse me, does the ICE to Cologne leave from platform 4?', mood: 'Curious' },
      { speaker: 'Schaffner', german: 'Heute gibt es eine Änderung: Er fährt von Gleis sieben.', english: 'Today there is a change: it departs from platform 7.', mood: 'Informative' },
      { speaker: 'Reisende', german: 'Oh, danke! Hat der Zug auch Verspätung?', english: 'Oh, thanks! Is the train also delayed?', mood: 'Alert' },
      { speaker: 'Schaffner', german: 'Nur fünf Minuten. Gute Reise!', english: 'Only five minutes. Have a good trip!', mood: 'Friendly' },
    ],
    question: 'Von welchem Gleis fährt der ICE heute ab?',
    options: ['Von Gleis vier', 'Von Gleis sieben', 'Er fällt heute aus'],
    correctIndex: 1,
    explanation: 'The conductor announces a platform change to "Gleis sieben" with a 5-minute delay.',
  },
  {
    id: 'vid_b1_arzt',
    level: 'B1',
    title: 'Termin in der Arztpraxis',
    setting: 'Praxis Dr. Weber',
    scene: 'clinic_calendar',
    frames: [
      { speaker: 'Patient', german: 'Guten Tag, ich habe meinen Termin am Donnerstag um zehn Uhr.', english: 'Hello, I have my appointment on Thursday at 10 o’clock.', mood: 'Calm' },
      { speaker: 'Empfang', german: 'Willkommen! Haben Sie Ihre Krankenkassenkarte dabei?', english: 'Welcome! Do you have your health insurance card with you?', mood: 'Professional' },
      { speaker: 'Patient', german: 'Ja, hier ist sie. Muss ich lange warten?', english: 'Yes, here it is. Do I have to wait long?', mood: 'Polite' },
      { speaker: 'Empfang', german: 'Etwa zehn Minuten. Nehmen Sie bitte im Wartezimmer Platz.', english: 'About ten minutes. Please take a seat in the waiting room.', mood: 'Reassuring' },
    ],
    question: 'Was muss der Patient am Empfang vorzeigen?',
    options: ['Seine Krankenkassenkarte', 'Seinen Führerschein', 'Eine Fahrkarte'],
    correctIndex: 0,
    explanation: 'At German clinics, patients show their "Krankenkassenkarte" (health insurance card).',
  },
  {
    id: 'vid_b2_meeting',
    level: 'B2',
    title: 'Projektplanung im Team',
    setting: 'Büro Frankfurt · Konferenzraum',
    scene: 'office_meeting',
    frames: [
      { speaker: 'Projektleiterin', german: 'Lassen Sie uns die wichtigsten Voraussetzungen für den Start prüfen.', english: 'Let us check the most important prerequisites for the launch.', mood: 'Focused' },
      { speaker: 'Kollege', german: 'Die Zeitplanung steht, allerdings brauchen wir noch ein besseres Gleichgewicht.', english: 'The schedule is set; however, we still need a better balance.', mood: 'Analytical' },
      { speaker: 'Projektleiterin', german: 'Einverstanden. Welche Lösung schlagen Sie konkret vor?', english: 'Agreed. What concrete solution do you propose?', mood: 'Constructive' },
      { speaker: 'Kollege', german: 'Wir verteilen die Aufgaben auf zwei Wochen statt auf drei Tage.', english: 'We distribute the tasks across two weeks instead of three days.', mood: 'Solved' },
    ],
    question: 'Wie möchte das Team die Aufgaben besser verteilen?',
    options: ['Auf zwei Wochen statt drei Tage', 'Alles an einem Abend erledigen', 'Das Projekt verschieben'],
    correctIndex: 0,
    explanation: 'The colleague proposes spreading tasks across two weeks ("auf zwei Wochen") instead of 3 days.',
  },
];

export const DAILY_ACTIVITIES_LIST: DailyActivityDef[] = [
  {
    id: 'act_greeting_echo',
    level: 'A1',
    title: 'Polite Morning Greeting',
    category: 'Speaking & Etiquette',
    estimatedMinutes: 1,
    promptGerman: 'Wie begrüßt man eine Lehrerin oder Chefin höflich am Vormittag?',
    promptEnglish: 'How do you politely greet a teacher or boss in the morning?',
    options: ['Guten Morgen, Frau Müller!', 'Hallo du!', 'Gute Nacht!'],
    correctIndex: 0,
    explanation: 'In formal German ("Sie"), pair "Guten Morgen" with Herr/Frau + surname.',
  },
  {
    id: 'act_article_check',
    level: 'A1',
    title: 'Quick Article Check',
    category: 'Grammar Reflex',
    estimatedMinutes: 1,
    promptGerman: 'Welcher Artikel gehört zu „Wohnung“?',
    promptEnglish: 'Which article belongs to "Wohnung" (apartment)?',
    options: ['der Wohnung', 'die Wohnung', 'das Wohnung'],
    correctIndex: 1,
    explanation: 'Every German noun ending in "-ung" is feminine ("die Wohnung").',
  },
  {
    id: 'act_umlaut_spotter',
    level: 'A2',
    title: 'Umlaut Meaning Shift',
    category: 'Pronunciation & Vocabulary',
    estimatedMinutes: 1,
    promptGerman: 'Welches Wort ist der richtige Plural von „der Apfel“?',
    promptEnglish: 'Which word is the correct plural of "der Apfel" (apple)?',
    options: ['die Apfels', 'die Äpfel', 'die Apfeln'],
    correctIndex: 1,
    explanation: 'Umlaut changes "a" to "ä" in plural: "der Apfel" -> "die Äpfel".',
  },
  {
    id: 'act_modal_word_order',
    level: 'B1',
    title: 'Modal Verb Bracket',
    category: 'Sentence Structure',
    estimatedMinutes: 2,
    promptGerman: 'Wählen Sie den korrekten Satz:',
    promptEnglish: 'Choose the grammatically correct sentence:',
    options: [
      'Ich möchte heute Deutsch lernen.',
      'Ich möchte lernen heute Deutsch.',
      'Heute ich möchte Deutsch lernen.',
    ],
    correctIndex: 0,
    explanation: 'Conjugated modal "möchte" stands in position 2, and infinitive "lernen" closes the sentence.',
  },
  {
    id: 'act_proverb_wisdom',
    level: 'B2',
    title: 'Sprichwort Understanding',
    category: 'Cultural Idiom',
    estimatedMinutes: 2,
    promptGerman: 'Was bedeutet „Übung macht den Meister“?',
    promptEnglish: 'What does "Übung macht den Meister" mean?',
    options: [
      'Practice makes perfect.',
      'Time flies when traveling.',
      'Silence is better than words.',
    ],
    correctIndex: 0,
    explanation: 'Steady daily practice builds mastery ("den Meister").',
  },
];

const LEVEL_RANK: Record<CourseLevelId, number> = {
  A1: 1,
  A2: 2,
  B1: 3,
  B2: 4,
  C1: 5,
  C2: 6,
};

export function selectForLevel<T extends { level: CourseLevelId }>(
  items: T[],
  level: CourseLevelId,
  minCount: number = 4,
): T[] {
  const exact = items.filter((item) => item.level === level);
  if (exact.length >= minCount) return exact;
  const targetRank = LEVEL_RANK[level];
  const near = [...items].sort((a, b) => {
    const da = Math.abs(LEVEL_RANK[a.level] - targetRank);
    const db = Math.abs(LEVEL_RANK[b.level] - targetRank);
    return da - db;
  });
  return near.slice(0, Math.max(minCount, exact.length));
}
