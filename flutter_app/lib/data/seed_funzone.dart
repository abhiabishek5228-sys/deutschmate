import '../models/course_models.dart';
import '../models/exam_models.dart';

class ArticleChallengeItem {
  final String id;
  final CourseLevelId level;
  final String noun;
  final String article; // 'der' | 'die' | 'das'
  final String plural;
  final String english;
  final String explanation;

  const ArticleChallengeItem({
    required this.id,
    required this.level,
    required this.noun,
    required this.article,
    required this.plural,
    required this.english,
    required this.explanation,
  });
}

class WordMatchItem {
  final String id;
  final CourseLevelId level;
  final String german;
  final String english;
  final String ipa;
  final String explanation;

  const WordMatchItem({
    required this.id,
    required this.level,
    required this.german,
    required this.english,
    required this.ipa,
    required this.explanation,
  });
}

class WordScrambleItem {
  final String id;
  final CourseLevelId level;
  final String word;
  final String displayWithArticle;
  final String english;
  final String hint;
  final String explanation;

  const WordScrambleItem({
    required this.id,
    required this.level,
    required this.word,
    required this.displayWithArticle,
    required this.english,
    required this.hint,
    required this.explanation,
  });
}

class PictureQuizItem {
  final String id;
  final CourseLevelId level;
  final PictureHintSceneId scene;
  final String question;
  final List<String> options;
  final int correctIndex;
  final String englishCue;
  final String explanation;

  const PictureQuizItem({
    required this.id,
    required this.level,
    required this.scene,
    required this.question,
    required this.options,
    required this.correctIndex,
    required this.englishCue,
    required this.explanation,
  });
}

class SentenceBuilderItem {
  final String id;
  final CourseLevelId level;
  final List<String> tokens;
  final String english;
  final String grammarTag;
  final String explanation;

  const SentenceBuilderItem({
    required this.id,
    required this.level,
    required this.tokens,
    required this.english,
    required this.grammarTag,
    required this.explanation,
  });
}

class ListeningChallengeItem {
  final String id;
  final CourseLevelId level;
  final String audioGerman;
  final String question;
  final List<String> options;
  final int correctIndex;
  final String englishMeaning;
  final String explanation;

  const ListeningChallengeItem({
    required this.id,
    required this.level,
    required this.audioGerman,
    required this.question,
    required this.options,
    required this.correctIndex,
    required this.englishMeaning,
    required this.explanation,
  });
}

class SpeedChallengeItem {
  final String id;
  final CourseLevelId level;
  final String prompt;
  final List<String> options;
  final int correctIndex;
  final String explanation;

  const SpeedChallengeItem({
    required this.id,
    required this.level,
    required this.prompt,
    required this.options,
    required this.correctIndex,
    required this.explanation,
  });
}

class MemoryCardPair {
  final String id;
  final CourseLevelId level;
  final String german;
  final String english;
  final String note;

  const MemoryCardPair({
    required this.id,
    required this.level,
    required this.german,
    required this.english,
    required this.note,
  });
}

class MusicLyricLine {
  final String german;
  final String english;

  const MusicLyricLine({
    required this.german,
    required this.english,
  });
}

class MusicZoneTrack {
  final String id;
  final CourseLevelId level;
  final String title;
  final String subtitle;
  final String styleLabel;
  final int tempoBpm;
  final List<MusicLyricLine> lyrics;
  final String gapPromptGerman;
  final List<String> gapOptions;
  final int gapCorrectIndex;
  final String gapExplanation;

  const MusicZoneTrack({
    required this.id,
    required this.level,
    required this.title,
    required this.subtitle,
    required this.styleLabel,
    required this.tempoBpm,
    required this.lyrics,
    required this.gapPromptGerman,
    required this.gapOptions,
    required this.gapCorrectIndex,
    required this.gapExplanation,
  });
}

class ShortVideoFrame {
  final String speaker;
  final String german;
  final String english;
  final String mood;

  const ShortVideoFrame({
    required this.speaker,
    required this.german,
    required this.english,
    required this.mood,
  });
}

class ShortVideoClip {
  final String id;
  final CourseLevelId level;
  final String title;
  final String setting;
  final PictureHintSceneId scene;
  final List<ShortVideoFrame> frames;
  final String question;
  final List<String> options;
  final int correctIndex;
  final String explanation;

  const ShortVideoClip({
    required this.id,
    required this.level,
    required this.title,
    required this.setting,
    required this.scene,
    required this.frames,
    required this.question,
    required this.options,
    required this.correctIndex,
    required this.explanation,
  });
}

class DailyActivityDef {
  final String id;
  final CourseLevelId level;
  final String title;
  final String category;
  final int estimatedMinutes;
  final String promptGerman;
  final String promptEnglish;
  final List<String> options;
  final int correctIndex;
  final String explanation;

  const DailyActivityDef({
    required this.id,
    required this.level,
    required this.title,
    required this.category,
    required this.estimatedMinutes,
    required this.promptGerman,
    required this.promptEnglish,
    required this.options,
    required this.correctIndex,
    required this.explanation,
  });
}

const List<ArticleChallengeItem> articleChallengePool = [
  ArticleChallengeItem(
    id: 'art_a1_1',
    level: CourseLevelId.a1,
    noun: 'Tisch',
    article: 'der',
    plural: 'die Tische',
    english: 'table',
    explanation: 'Many single-syllable furniture objects like "der Tisch" and "der Stuhl" are masculine.',
  ),
  ArticleChallengeItem(
    id: 'art_a1_2',
    level: CourseLevelId.a1,
    noun: 'Lampe',
    article: 'die',
    plural: 'die Lampen',
    english: 'lamp',
    explanation: 'Nouns ending in -e like "die Lampe" and "die Tasche" are usually feminine.',
  ),
  ArticleChallengeItem(
    id: 'art_a1_3',
    level: CourseLevelId.a1,
    noun: 'Buch',
    article: 'das',
    plural: 'die Bücher',
    english: 'book',
    explanation: '"das Buch" is neuter (note the plural "die Bücher" with umlaut + -er).',
  ),
  ArticleChallengeItem(
    id: 'art_a1_4',
    level: CourseLevelId.a1,
    noun: 'Frühstück',
    article: 'das',
    plural: 'die Frühstücke',
    english: 'breakfast',
    explanation: 'Compound nouns take the article of the last word ("das Stück" -> "das Frühstück").',
  ),
  ArticleChallengeItem(
    id: 'art_a1_5',
    level: CourseLevelId.a1,
    noun: 'Bahnhof',
    article: 'der',
    plural: 'die Bahnhöfe',
    english: 'train station',
    explanation: 'Takes the gender of the final component "der Hof" -> "der Bahnhof".',
  ),
  ArticleChallengeItem(
    id: 'art_a1_6',
    level: CourseLevelId.a1,
    noun: 'Sonne',
    article: 'die',
    plural: 'die Sonnen',
    english: 'sun',
    explanation: '"die Sonne" ends in -e and is feminine in German.',
  ),
  ArticleChallengeItem(
    id: 'art_a2_1',
    level: CourseLevelId.a2,
    noun: 'Zeitung',
    article: 'die',
    plural: 'die Zeitungen',
    english: 'newspaper',
    explanation: 'Every noun ending in "-ung" (Zeitung, Wohnung, Übung) is ALWAYS feminine ("die").',
  ),
  ArticleChallengeItem(
    id: 'art_a2_2',
    level: CourseLevelId.a2,
    noun: 'Flughafen',
    article: 'der',
    plural: 'die Flughäfen',
    english: 'airport',
    explanation: 'Follows "der Hafen" -> masculine "der Flughafen".',
  ),
  ArticleChallengeItem(
    id: 'art_a2_3',
    level: CourseLevelId.a2,
    noun: 'Mädchen',
    article: 'das',
    plural: 'die Mädchen',
    english: 'girl',
    explanation: 'Every noun ending in diminutive "-chen" or "-lein" is ALWAYS neuter ("das").',
  ),
  ArticleChallengeItem(
    id: 'art_b1_1',
    level: CourseLevelId.b1,
    noun: 'Entscheidung',
    article: 'die',
    plural: 'die Entscheidungen',
    english: 'decision',
    explanation: 'Suffix "-ung" guarantees feminine gender: "die Entscheidung".',
  ),
  ArticleChallengeItem(
    id: 'art_b1_2',
    level: CourseLevelId.b1,
    noun: 'Gesundheit',
    article: 'die',
    plural: 'ohne Plural',
    english: 'health',
    explanation: 'Nouns ending in "-heit" or "-keit" are ALWAYS feminine ("die").',
  ),
  ArticleChallengeItem(
    id: 'art_b2_1',
    level: CourseLevelId.b2,
    noun: 'Gleichgewicht',
    article: 'das',
    plural: 'die Gleichgewichte',
    english: 'balance',
    explanation: 'Follows "das Gewicht" (often Ge- collective nouns are neuter).',
  ),
  ArticleChallengeItem(
    id: 'art_b2_2',
    level: CourseLevelId.b2,
    noun: 'Zusammenhang',
    article: 'der',
    plural: 'die Zusammenhänge',
    english: 'context',
    explanation: 'Follows masculine "der Hang" -> "der Zusammenhang".',
  ),
  ArticleChallengeItem(
    id: 'art_c1_1',
    level: CourseLevelId.c1,
    noun: 'Ereignis',
    article: 'das',
    plural: 'die Ereignisse',
    english: 'event',
    explanation: 'Most nouns ending in "-nis" like "das Ereignis" or "das Ergebnis" are neuter.',
  ),
  ArticleChallengeItem(
    id: 'art_c2_1',
    level: CourseLevelId.c2,
    noun: 'Fingerspitzengefühl',
    article: 'das',
    plural: 'ohne Plural',
    english: 'diplomatic tact',
    explanation: 'Final noun "das Gefühl" governs the entire compound -> "das Fingerspitzengefühl".',
  ),
];

const List<WordMatchItem> wordMatchPool = [
  WordMatchItem(
    id: 'wm_1',
    level: CourseLevelId.a1,
    german: 'der Schlüssel',
    english: 'Key',
    ipa: '/ˈʃlʏsl̩/',
    explanation: 'Masculine noun; plural is also "die Schlüssel".',
  ),
  WordMatchItem(
    id: 'wm_2',
    level: CourseLevelId.a1,
    german: 'die Rechnung',
    english: 'Bill / Invoice',
    ipa: '/ˈʁɛçnʊŋ/',
    explanation: 'In cafés, say "Die Rechnung, bitte!" to ask for the check.',
  ),
  WordMatchItem(
    id: 'wm_3',
    level: CourseLevelId.a1,
    german: 'der Regenschirm',
    english: 'Umbrella',
    ipa: '/ˈʁeːɡn̩ˌʃɪʁm/',
    explanation: 'Compound of "der Regen" (rain) + "der Schirm" (screen/shield).',
  ),
  WordMatchItem(
    id: 'wm_4',
    level: CourseLevelId.a1,
    german: 'bestellen',
    english: 'To order',
    ipa: '/bəˈʃtɛlən/',
    explanation: 'Regular verb: "Ich möchte einen Kaffee bestellen."',
  ),
  WordMatchItem(
    id: 'wm_5',
    level: CourseLevelId.a1,
    german: 'die Wohnung',
    english: 'Apartment',
    ipa: '/ˈvoːnʊŋ/',
    explanation: 'Feminine noun ending in -ung; plural "die Wohnungen".',
  ),
  WordMatchItem(
    id: 'wm_6',
    level: CourseLevelId.a2,
    german: 'umsteigen',
    english: 'To transfer (trains)',
    ipa: '/ˈʊmˌʃtaɪ̯ɡn̩/',
    explanation: 'Separable verb: "Wir steigen in Frankfurt um."',
  ),
  WordMatchItem(
    id: 'wm_7',
    level: CourseLevelId.a2,
    german: 'der Termin',
    english: 'Appointment',
    ipa: '/tɛʁˈmiːn/',
    explanation: 'Use "einen Termin vereinbaren" to book an appointment.',
  ),
  WordMatchItem(
    id: 'wm_8',
    level: CourseLevelId.a2,
    german: 'die Einladung',
    english: 'Invitation',
    ipa: '/ˈaɪ̯nˌlaːdʊŋ/',
    explanation: 'Always feminine because of the -ung ending.',
  ),
  WordMatchItem(
    id: 'wm_9',
    level: CourseLevelId.b1,
    german: 'unterstützen',
    english: 'To support',
    ipa: '/ʊntɐˈʃtʏt͡sn̩/',
    explanation: 'Inseparable prefix "unter-": Partizip II is "unterstützt".',
  ),
  WordMatchItem(
    id: 'wm_10',
    level: CourseLevelId.b1,
    german: 'die Bewerbung',
    english: 'Job application',
    ipa: '/bəˈvɛʁbʊŋ/',
    explanation: 'Common in B1 work contexts: "eine Bewerbung schreiben".',
  ),
  WordMatchItem(
    id: 'wm_11',
    level: CourseLevelId.b2,
    german: 'nachhaltig',
    english: 'Sustainable',
    ipa: '/ˈnaːxhaltɪç/',
    explanation: 'Key B2 adjective for ecology and business strategies.',
  ),
  WordMatchItem(
    id: 'wm_12',
    level: CourseLevelId.b2,
    german: 'die Voraussetzung',
    english: 'Prerequisite',
    ipa: '/foˈʁaʊ̯sˌzɛt͡sʊŋ/',
    explanation: 'Requirement needed before starting a program or job.',
  ),
  WordMatchItem(
    id: 'wm_13',
    level: CourseLevelId.c1,
    german: 'unabdingbar',
    english: 'Indispensable',
    ipa: '/ʊnʔapˈdɪŋbaːɐ̯/',
    explanation: 'High-register C1 synonym for "unverzichtbar" (essential).',
  ),
  WordMatchItem(
    id: 'wm_14',
    level: CourseLevelId.c2,
    german: 'der Paradigmenwechsel',
    english: 'Paradigm shift',
    ipa: '/paʁaˈdɪɡmənˌvɛksl̩/',
    explanation: 'Academic C2 compound noun meaning fundamental shift.',
  ),
];

const List<WordScrambleItem> wordScramblePool = [
  WordScrambleItem(
    id: 'ws_1',
    level: CourseLevelId.a1,
    word: 'KAFFEE',
    displayWithArticle: 'der Kaffee',
    english: 'coffee',
    hint: 'Morning hot drink ordered at a café',
    explanation: '"der Kaffee" is stressed on the first syllable: /ˈkafe/.',
  ),
  WordScrambleItem(
    id: 'ws_2',
    level: CourseLevelId.a1,
    word: 'WASSER',
    displayWithArticle: 'das Wasser',
    english: 'water',
    hint: 'Still oder mit Kohlensäure',
    explanation: '"das Wasser" is neuter and takes "kein Wasser" when negated.',
  ),
  WordScrambleItem(
    id: 'ws_3',
    level: CourseLevelId.a1,
    word: 'SONNE',
    displayWithArticle: 'die Sonne',
    english: 'sun',
    hint: 'Shines brightly in summer',
    explanation: '"Die Sonne scheint" = The sun is shining.',
  ),
  WordScrambleItem(
    id: 'ws_4',
    level: CourseLevelId.a1,
    word: 'BRUDER',
    displayWithArticle: 'der Bruder',
    english: 'brother',
    hint: 'Male sibling in the family',
    explanation: 'Plural adds an umlaut: "die Brüder".',
  ),
  WordScrambleItem(
    id: 'ws_5',
    level: CourseLevelId.a2,
    word: 'URLAUB',
    displayWithArticle: 'der Urlaub',
    english: 'vacation / holiday',
    hint: 'Time off work for traveling',
    explanation: '"Im Urlaub fahren wir ans Meer."',
  ),
  WordScrambleItem(
    id: 'ws_6',
    level: CourseLevelId.b1,
    word: 'MEINUNG',
    displayWithArticle: 'die Meinung',
    english: 'opinion',
    hint: 'Used in "Meiner ___ nach..."',
    explanation: 'Key B1 phrase: "Meiner Meinung nach..." (In my opinion...).',
  ),
  WordScrambleItem(
    id: 'ws_7',
    level: CourseLevelId.b2,
    word: 'LOESUNG',
    displayWithArticle: 'die Lösung',
    english: 'solution',
    hint: 'Answer to a problem (oe for ö)',
    explanation: '"Eine nachhaltige Lösung finden" = Find a sustainable solution.',
  ),
  WordScrambleItem(
    id: 'ws_8',
    level: CourseLevelId.c1,
    word: 'BEWEIS',
    displayWithArticle: 'der Beweis',
    english: 'proof / evidence',
    hint: 'Academic support for a claim',
    explanation: '"Einen klaren Beweis liefern" = Provide clear proof.',
  ),
  WordScrambleItem(
    id: 'ws_9',
    level: CourseLevelId.c2,
    word: 'NUANCE',
    displayWithArticle: 'die Nuance',
    english: 'subtle shade / nuance',
    hint: 'Fine distinction in meaning',
    explanation: 'Plural: "die Nuancen".',
  ),
];

const List<PictureQuizItem> pictureQuizPool = [
  PictureQuizItem(
    id: 'pq_1',
    level: CourseLevelId.a1,
    scene: PictureHintSceneId.cafeOrder,
    question: 'Welche Situation zeigt dieses Bild?',
    options: ['Im Café bestellen', 'Am Flughafen einchecken', 'Im Unterricht sitzen'],
    correctIndex: 0,
    englishCue: 'Which situation does this scene depict?',
    explanation: 'You see coffee cups and table service: "Im Café bestellen" (Ordering at the café).',
  ),
  PictureQuizItem(
    id: 'pq_2',
    level: CourseLevelId.a1,
    scene: PictureHintSceneId.trainPlatform,
    question: 'Wo befinden sich die Reisenden hier?',
    options: ['Im Supermarkt', 'Am Bahnsteig / Bahnhof', 'In der Arztpraxis'],
    correctIndex: 1,
    englishCue: 'Where are the travelers located?',
    explanation: 'The platform tracks and train icon indicate "Am Bahnsteig / Bahnhof" (At the train station).',
  ),
  PictureQuizItem(
    id: 'pq_3',
    level: CourseLevelId.a1,
    scene: PictureHintSceneId.weatherForecast,
    question: 'Welcher Satz passt zum Wetterbild?',
    options: ['Es schneit stark bei minus fünf Grad.', 'Heute wechselt sich Sonne mit Regen ab.', 'Der Zug hat Verspätung.'],
    correctIndex: 1,
    englishCue: 'Which sentence fits this weather scene?',
    explanation: 'The sun and raincloud show mixed weather: "Heute wechselt sich Sonne mit Regen ab."',
  ),
  PictureQuizItem(
    id: 'pq_4',
    level: CourseLevelId.a2,
    scene: PictureHintSceneId.supermarketPrices,
    question: 'Was macht man an diesem Ort hauptsächlich?',
    options: ['Obst und Lebensmittel einkaufen', 'Ein Hotelzimmer buchen', 'Einen Brief aufgeben'],
    correctIndex: 0,
    englishCue: 'What do people mainly do here?',
    explanation: 'The shopping basket & price tags show grocery shopping ("Obst und Lebensmittel einkaufen").',
  ),
  PictureQuizItem(
    id: 'pq_5',
    level: CourseLevelId.b1,
    scene: PictureHintSceneId.officeMeeting,
    question: 'Welche Beschreibung passt am besten?',
    options: ['Eine Teambesprechung im Büro', 'Ein Urlaub am Strand', 'Ein Konzert im Park'],
    correctIndex: 0,
    englishCue: 'Which description fits best?',
    explanation: 'Presentation chart and team seats represent "Eine Teambesprechung im Büro".',
  ),
  PictureQuizItem(
    id: 'pq_6',
    level: CourseLevelId.b2,
    scene: PictureHintSceneId.cityCycling,
    question: 'Welches umweltfreundliche Thema wird dargestellt?',
    options: ['Nachhaltige Mobilität in der Stadt', 'Flugverkehr am Terminal', 'Stationäre Medizin'],
    correctIndex: 0,
    englishCue: 'Which eco-friendly topic is illustrated?',
    explanation: 'Urban bicycles illustrate "Nachhaltige Mobilität in der Stadt" (sustainable urban mobility).',
  ),
  PictureQuizItem(
    id: 'pq_7',
    level: CourseLevelId.c1,
    scene: PictureHintSceneId.universityLecture,
    question: 'Welcher akademische Kontext ist zu sehen?',
    options: ['Eine Vorlesung an der Universität', 'Ein Einkauf auf dem Wochenmarkt', 'Eine Zimmerreservierung'],
    correctIndex: 0,
    englishCue: 'Which academic context is visible?',
    explanation: 'Lecture hall podium and open book represent "Eine Vorlesung an der Universität".',
  ),
];

const List<SentenceBuilderItem> sentenceBuilderPool = [
  SentenceBuilderItem(
    id: 'sb_1',
    level: CourseLevelId.a1,
    tokens: ['Ich', 'trinke', 'morgens', 'gern', 'Kaffee.'],
    english: 'I like drinking coffee in the morning.',
    grammarTag: 'V2 Main Clause',
    explanation: 'The conjugated verb "trinke" always takes position 2 after subject "Ich".',
  ),
  SentenceBuilderItem(
    id: 'sb_2',
    level: CourseLevelId.a1,
    tokens: ['Heute', 'gehe', 'ich', 'ins', 'Kino.'],
    english: 'Today I am going to the cinema.',
    grammarTag: 'Time-First Inversion (V2)',
    explanation: 'When "Heute" is in slot 1, the verb "gehe" remains in slot 2 and "ich" moves to slot 3.',
  ),
  SentenceBuilderItem(
    id: 'sb_3',
    level: CourseLevelId.a2,
    tokens: ['Ich', 'bleibe', 'zu', 'Hause,', 'weil', 'es', 'regnet.'],
    english: 'I am staying home because it is raining.',
    grammarTag: 'Subordinate Clause (weil)',
    explanation: '"weil" sends the conjugated verb ("regnet") to the very end of the clause.',
  ),
  SentenceBuilderItem(
    id: 'sb_4',
    level: CourseLevelId.b1,
    tokens: ['Obwohl', 'ich', 'müde', 'bin,', 'lerne', 'ich', 'Deutsch.'],
    english: 'Although I am tired, I am studying German.',
    grammarTag: 'Obwohl + Verb-Verb Rule',
    explanation: '"Obwohl" ends with "bin", and the main clause immediately starts with the conjugated verb "lerne".',
  ),
  SentenceBuilderItem(
    id: 'sb_5',
    level: CourseLevelId.b2,
    tokens: ['Je', 'mehr', 'man', 'übt,', 'desto', 'sicherer', 'spricht', 'man.'],
    english: 'The more one practices, the more confidently one speaks.',
    grammarTag: 'je ... desto Comparison',
    explanation: '"je" uses verb-final order ("übt"), while "desto" places the comparative adjective then verb ("spricht").',
  ),
  SentenceBuilderItem(
    id: 'sb_6',
    level: CourseLevelId.c1,
    tokens: ['Trotz', 'des', 'starken', 'Regens', 'fand', 'das', 'Fest', 'statt.'],
    english: 'Despite the heavy rain, the festival took place.',
    grammarTag: 'Genitiv Preposition + Separable Verb',
    explanation: '"Trotz" governs Genitiv ("des starken Regens"), and "stattfinden" separates to "... fand ... statt."',
  ),
];

const List<ListeningChallengeItem> listeningChallengePool = [
  ListeningChallengeItem(
    id: 'lc_1',
    level: CourseLevelId.a1,
    audioGerman: 'Guten Morgen! Ich hätte gern zwei Brötchen und einen Orangensaft, bitte.',
    question: 'Was möchte der Gast bestellen?',
    options: ['Zwei Brötchen und Orangensaft', 'Einen Kuchen und Tee', 'Eine Suppe und Wasser'],
    correctIndex: 0,
    englishMeaning: 'Good morning! I would like two rolls and an orange juice, please.',
    explanation: 'Notice "zwei Brötchen" (two bread rolls) and "einen Orangensaft".',
  ),
  ListeningChallengeItem(
    id: 'lc_2',
    level: CourseLevelId.a1,
    audioGerman: 'Der Deutschkurs beginnt heute pünktlich um neun Uhr dreißig in Raum zwölf.',
    question: 'Wann und wo beginnt der Kurs?',
    options: ['Um 09:00 Uhr in Raum 20', 'Um 09:30 Uhr in Raum 12', 'Um 10:30 Uhr in Raum 2'],
    correctIndex: 1,
    englishMeaning: 'The German course starts today punctually at 9:30 in room 12.',
    explanation: '"neun Uhr dreißig" = 09:30, and "zwölf" = 12.',
  ),
  ListeningChallengeItem(
    id: 'lc_3',
    level: CourseLevelId.a2,
    audioGerman: 'Achtung am Gleis vier: Der Zug nach Hamburg fährt heute zehn Minuten später ab.',
    question: 'Wie ist die aktuelle Situation am Bahnhof?',
    options: ['Der Zug fällt aus.', 'Der Zug hat zehn Minuten Verspätung.', 'Der Zug fährt zehn Minuten früher.'],
    correctIndex: 1,
    englishMeaning: 'Attention on platform 4: The train to Hamburg departs 10 minutes later today.',
    explanation: '"zehn Minuten später" means a 10-minute delay ("Verspätung").',
  ),
  ListeningChallengeItem(
    id: 'lc_4',
    level: CourseLevelId.b1,
    audioGerman: 'Wenn ich mehr Freizeit hätte, würde ich jeden Tag ein deutsches Buch lesen.',
    question: 'Warum liest die Person nicht jeden Tag ein Buch?',
    options: ['Sie hat nicht genug Freizeit.', 'Sie mag keine Bücher.', 'Die Bibliothek ist geschlossen.'],
    correctIndex: 0,
    englishMeaning: 'If I had more free time, I would read a German book every day.',
    explanation: 'Konjunktiv II ("hätte ... würde lesen") expresses an unreal wish due to lack of free time.',
  ),
  ListeningChallengeItem(
    id: 'lc_5',
    level: CourseLevelId.b2,
    audioGerman: 'Im modernen Arbeitsleben gewinnt flexibles Arbeiten aus dem Homeoffice zunehmend an Bedeutung.',
    question: 'Worauf legt das moderne Arbeitsleben laut der Aussage Wert?',
    options: ['Auf starre Bürozeiten', 'Auf flexibles Arbeiten und Homeoffice', 'Auf längere Arbeitswege'],
    correctIndex: 1,
    englishMeaning: 'In modern work life, flexible working from home is gaining importance.',
    explanation: '"zunehmend an Bedeutung gewinnen" = increasingly gaining importance.',
  ),
  ListeningChallengeItem(
    id: 'lc_6',
    level: CourseLevelId.c1,
    audioGerman: 'Ungeachtet der anfänglichen Skepsis erwies sich die neue Methode als äußerst wirksam.',
    question: 'Wie bewertet die Sprecherin die neue Methode?',
    options: ['Sie war völlig wirkungslos.', 'Sie war sehr effektiv trotz Skepsis.', 'Sie wurde abgebrochen.'],
    correctIndex: 1,
    englishMeaning: 'Regardless of initial skepticism, the new method proved extremely effective.',
    explanation: '"ungeachtet" (+ Genitiv) means "regardless of", and "äußerst wirksam" = extremely effective.',
  ),
];

const List<SpeedChallengeItem> speedChallengePool = [
  SpeedChallengeItem(
    id: 'sp_1',
    level: CourseLevelId.a1,
    prompt: 'What does "die Entschuldigung" mean?',
    options: ['Excuse me / Apology', 'Congratulations', 'Goodbye'],
    correctIndex: 0,
    explanation: 'Use "Entschuldigung!" politely to get attention or apologize.',
  ),
  SpeedChallengeItem(
    id: 'sp_2',
    level: CourseLevelId.a1,
    prompt: 'Pick the plural of "das Haus":',
    options: ['die Häuser', 'die Hausen', 'die Hauses'],
    correctIndex: 0,
    explanation: '"das Haus" shifts to "die Häuser" (a -> ä + -er).',
  ),
  SpeedChallengeItem(
    id: 'sp_3',
    level: CourseLevelId.a1,
    prompt: 'Which preposition pairs with weekdays (Montag)?',
    options: ['am Montag', 'um Montag', 'im Montag'],
    correctIndex: 0,
    explanation: 'Days of the week always use "am" (am Montag, am Freitag).',
  ),
  SpeedChallengeItem(
    id: 'sp_4',
    level: CourseLevelId.a2,
    prompt: 'Past participle (Perfekt) of "trinken":',
    options: ['getrunken', 'getrinkt', 'trank'],
    correctIndex: 0,
    explanation: '"trinken" is a strong verb: "Ich habe Wasser getrunken."',
  ),
  SpeedChallengeItem(
    id: 'sp_5',
    level: CourseLevelId.a2,
    prompt: 'Preposition "mit" ALWAYS requires:',
    options: ['Dativ', 'Akkusativ', 'Genitiv'],
    correctIndex: 0,
    explanation: 'aus, bei, mit, nach, seit, von, zu always govern Dativ!',
  ),
  SpeedChallengeItem(
    id: 'sp_6',
    level: CourseLevelId.b1,
    prompt: 'Polite Konjunktiv II of "können" (Sie):',
    options: ['Könnten Sie mir helfen?', 'Konnten Sie mir helfen?', 'Können Sie halfen?'],
    correctIndex: 0,
    explanation: '"Könnten Sie...?" adds an umlaut for polite requests.',
  ),
  SpeedChallengeItem(
    id: 'sp_7',
    level: CourseLevelId.b2,
    prompt: 'Meaning of "eine Herausforderung":',
    options: ['A challenge', 'A holiday', 'An invoice'],
    correctIndex: 0,
    explanation: '"herausfordern" = to challenge -> "die Herausforderung".',
  ),
  SpeedChallengeItem(
    id: 'sp_8',
    level: CourseLevelId.c1,
    prompt: 'Which connector takes Genitiv?',
    options: ['aufgrund', 'obwohl', 'deshalb'],
    correctIndex: 0,
    explanation: '"aufgrund" (due to) + Genitiv: "aufgrund des Wetters".',
  ),
];

const List<MemoryCardPair> memoryCardsPool = [
  MemoryCardPair(id: 'mem_1', level: CourseLevelId.a1, german: 'der Apfel', english: 'the apple', note: 'pl: die Äpfel'),
  MemoryCardPair(id: 'mem_2', level: CourseLevelId.a1, german: 'das Brot', english: 'the bread', note: 'pl: die Brote'),
  MemoryCardPair(id: 'mem_3', level: CourseLevelId.a1, german: 'die Zeit', english: 'the time', note: 'pl: die Zeiten'),
  MemoryCardPair(id: 'mem_4', level: CourseLevelId.a1, german: 'der Zug', english: 'the train', note: 'pl: die Züge'),
  MemoryCardPair(id: 'mem_5', level: CourseLevelId.a1, german: 'die Familie', english: 'the family', note: 'pl: die Familien'),
  MemoryCardPair(id: 'mem_6', level: CourseLevelId.a1, german: 'schnell', english: 'fast / quick', note: 'adj.'),
  MemoryCardPair(id: 'mem_7', level: CourseLevelId.a2, german: 'die Fahrkarte', english: 'transit ticket', note: 'pl: die Fahrkarten'),
  MemoryCardPair(id: 'mem_8', level: CourseLevelId.a2, german: 'gesund', english: 'healthy', note: 'die Gesundheit'),
  MemoryCardPair(id: 'mem_9', level: CourseLevelId.b1, german: 'vereinbaren', english: 'to arrange', note: 'einen Termin ~'),
  MemoryCardPair(id: 'mem_10', level: CourseLevelId.b2, german: 'die Verantwortung', english: 'responsibility', note: 'übernehmen'),
  MemoryCardPair(id: 'mem_11', level: CourseLevelId.c1, german: 'gewährleisten', english: 'to guarantee', note: 'Qualität ~'),
  MemoryCardPair(id: 'mem_12', level: CourseLevelId.c2, german: 'der Zeitgeist', english: 'spirit of the times', note: 'cultural term'),
];

const List<MusicZoneTrack> musicZoneTracks = [
  MusicZoneTrack(
    id: 'music_a1_morgen',
    level: CourseLevelId.a1,
    title: 'Guten Morgen in Berlin',
    subtitle: 'Upbeat café & morning routine chant',
    styleLabel: 'Acoustic Morning Pop',
    tempoBpm: 96,
    lyrics: [
      MusicLyricLine(german: 'Guten Morgen, die Sonne scheint so hell,', english: 'Good morning, the sun shines so bright,'),
      MusicLyricLine(german: 'Ich trinke meinen Kaffee und lerne schnell.', english: 'I drink my coffee and learn fast.'),
      MusicLyricLine(german: 'Ein frisches Brot, ein Lächeln dazu,', english: 'Fresh bread, a smile to go with it,'),
      MusicLyricLine(german: 'Deutsch zu sprechen macht Spaß im Nu!', english: 'Speaking German is fun in no time!'),
    ],
    gapPromptGerman: 'Ich trinke meinen ___ und lerne schnell.',
    gapOptions: ['Kaffee', 'Bahnhof', 'Regenschirm'],
    gapCorrectIndex: 0,
    gapExplanation: '"Ich trinke meinen Kaffee" — masculine Akkusativ turns "der Kaffee" into "meinen Kaffee".',
  ),
  MusicZoneTrack(
    id: 'music_a2_reise',
    level: CourseLevelId.a2,
    title: 'Mit dem Zug durch Deutschland',
    subtitle: 'Travel rhythm with separable verbs & Perfekt',
    styleLabel: 'Indie Travel Groove',
    tempoBpm: 108,
    lyrics: [
      MusicLyricLine(german: 'Ich kaufe eine Fahrkarte nach Wien,', english: 'I buy a ticket to Vienna,'),
      MusicLyricLine(german: 'Der Zug fährt ab, die Wolken ziehen.', english: 'The train departs, the clouds drift.'),
      MusicLyricLine(german: 'In München steige ich pünktlich um,', english: 'In Munich I transfer on time,'),
      MusicLyricLine(german: 'Wir reisen froh durchs Land herum!', english: 'We travel happily around the country!'),
    ],
    gapPromptGerman: 'In München ___ ich pünktlich um.',
    gapOptions: ['steige', 'trinke', 'schreibe'],
    gapCorrectIndex: 0,
    gapExplanation: '"umsteigen" means to transfer trains/buses and splits into "steige ... um".',
  ),
  MusicZoneTrack(
    id: 'music_b1_traeume',
    level: CourseLevelId.b1,
    title: 'Neue Wege, Neue Welt',
    subtitle: 'Subordinate clauses (weil / wenn) & Konjunktiv II',
    styleLabel: 'Melodic Synth Rhythm',
    tempoBpm: 100,
    lyrics: [
      MusicLyricLine(german: 'Wenn man neue Sprachen spricht,', english: 'When one speaks new languages,'),
      MusicLyricLine(german: 'sieht man die Welt in neuem Licht.', english: 'one sees the world in a new light.'),
      MusicLyricLine(german: 'Obwohl der Weg manchmal steinig ist,', english: 'Although the path is sometimes rocky,'),
      MusicLyricLine(german: 'wächst dein Mut zu jeder Frist.', english: 'your courage grows at every step.'),
    ],
    gapPromptGerman: '___ der Weg manchmal steinig ist, wächst dein Mut.',
    gapOptions: ['Obwohl', 'Weil', 'Deshalb'],
    gapCorrectIndex: 0,
    gapExplanation: '"Obwohl" expresses contrast ("Although the path is rocky...").',
  ),
  MusicZoneTrack(
    id: 'music_b2_zukunft',
    level: CourseLevelId.b2,
    title: 'Gleichgewicht & Zukunft',
    subtitle: 'Work-life balance & abstract nouns',
    styleLabel: 'Modern Chill Beat',
    tempoBpm: 92,
    lyrics: [
      MusicLyricLine(german: 'Verantwortung tragen, doch Ruhe bewahren,', english: 'Carry responsibility, yet stay calm,'),
      MusicLyricLine(german: 'im Wandel der Zeit neue Kräfte erfahren.', english: 'discover new strength in changing times.'),
      MusicLyricLine(german: 'Mit Fingerspitzengefühl und klarem Blick,', english: 'With tact and a clear view,'),
      MusicLyricLine(german: 'gestalten wir gemeinsam unser Glück.', english: 'together we shape our happiness.'),
    ],
    gapPromptGerman: 'Im Wandel der Zeit neue ___ erfahren.',
    gapOptions: ['Kräfte', 'Kassen', 'Gleise'],
    gapCorrectIndex: 0,
    gapExplanation: '"Kräfte" (plural of die Kraft) means strengths/energies.',
  ),
];

const List<ShortVideoClip> shortVideoClips = [
  ShortVideoClip(
    id: 'vid_a1_cafe',
    level: CourseLevelId.a1,
    title: 'Morgens im Café am Markt',
    setting: 'Café Berlin · 08:30 Uhr',
    scene: PictureHintSceneId.cafeOrder,
    frames: [
      ShortVideoFrame(speaker: 'Kellnerin', german: 'Guten Morgen! Was möchten Sie heute trinken?', english: 'Good morning! What would you like to drink today?', mood: 'Welcoming'),
      ShortVideoFrame(speaker: 'Gast', german: 'Ich hätte gern einen Kaffee mit Milch, bitte.', english: 'I would like a coffee with milk, please.', mood: 'Polite'),
      ShortVideoFrame(speaker: 'Kellnerin', german: 'Gern! Möchten Sie auch ein Käsebrötchen?', english: 'Gladly! Would you also like a cheese roll?', mood: 'Helpful'),
      ShortVideoFrame(speaker: 'Gast', german: 'Ja, das klingt super. Vielen Dank!', english: 'Yes, that sounds great. Thank you very much!', mood: 'Happy'),
    ],
    question: 'Was bestellt der Gast zu seinem Kaffee?',
    options: ['Ein Käsebrötchen', 'Einen Apfelkuchen', 'Eine Tomatensuppe'],
    correctIndex: 0,
    explanation: 'The guest says "Ja, das klingt super" when offered "ein Käsebrötchen".',
  ),
  ShortVideoClip(
    id: 'vid_a2_bahnhof',
    level: CourseLevelId.a2,
    title: 'Gleiswechsel am Hauptbahnhof',
    setting: 'München Hbf · Gleis 7',
    scene: PictureHintSceneId.trainPlatform,
    frames: [
      ShortVideoFrame(speaker: 'Reisende', german: 'Entschuldigung, fährt der ICE nach Köln auf Gleis vier?', english: 'Excuse me, does the ICE to Cologne leave from platform 4?', mood: 'Curious'),
      ShortVideoFrame(speaker: 'Schaffner', german: 'Heute gibt es eine Änderung: Er fährt von Gleis sieben.', english: 'Today there is a change: it departs from platform 7.', mood: 'Informative'),
      ShortVideoFrame(speaker: 'Reisende', german: 'Oh, danke! Hat der Zug auch Verspätung?', english: 'Oh, thanks! Is the train also delayed?', mood: 'Alert'),
      ShortVideoFrame(speaker: 'Schaffner', german: 'Nur fünf Minuten. Gute Reise!', english: 'Only five minutes. Have a good trip!', mood: 'Friendly'),
    ],
    question: 'Von welchem Gleis fährt der ICE heute ab?',
    options: ['Von Gleis vier', 'Von Gleis sieben', 'Er fällt heute aus'],
    correctIndex: 1,
    explanation: 'The conductor announces a platform change to "Gleis sieben" with a 5-minute delay.',
  ),
  ShortVideoClip(
    id: 'vid_b1_arzt',
    level: CourseLevelId.b1,
    title: 'Termin in der Arztpraxis',
    setting: 'Praxis Dr. Weber',
    scene: PictureHintSceneId.clinicCalendar,
    frames: [
      ShortVideoFrame(speaker: 'Patient', german: 'Guten Tag, ich habe meinen Termin am Donnerstag um zehn Uhr.', english: 'Hello, I have my appointment on Thursday at 10 o’clock.', mood: 'Calm'),
      ShortVideoFrame(speaker: 'Empfang', german: 'Willkommen! Haben Sie Ihre Krankenkassenkarte dabei?', english: 'Welcome! Do you have your health insurance card with you?', mood: 'Professional'),
      ShortVideoFrame(speaker: 'Patient', german: 'Ja, hier ist sie. Muss ich lange warten?', english: 'Yes, here it is. Do I have to wait long?', mood: 'Polite'),
      ShortVideoFrame(speaker: 'Empfang', german: 'Etwa zehn Minuten. Nehmen Sie bitte im Wartezimmer Platz.', english: 'About ten minutes. Please take a seat in the waiting room.', mood: 'Reassuring'),
    ],
    question: 'Was muss der Patient am Empfang vorzeigen?',
    options: ['Seine Krankenkassenkarte', 'Seinen Führerschein', 'Eine Fahrkarte'],
    correctIndex: 0,
    explanation: 'At German clinics, patients show their "Krankenkassenkarte" (health insurance card).',
  ),
  ShortVideoClip(
    id: 'vid_b2_meeting',
    level: CourseLevelId.b2,
    title: 'Projektplanung im Team',
    setting: 'Büro Frankfurt · Konferenzraum',
    scene: PictureHintSceneId.officeMeeting,
    frames: [
      ShortVideoFrame(speaker: 'Projektleiterin', german: 'Lassen Sie uns die wichtigsten Voraussetzungen für den Start prüfen.', english: 'Let us check the most important prerequisites for the launch.', mood: 'Focused'),
      ShortVideoFrame(speaker: 'Kollege', german: 'Die Zeitplanung steht, allerdings brauchen wir noch ein besseres Gleichgewicht.', english: 'The schedule is set; however, we still need a better balance.', mood: 'Analytical'),
      ShortVideoFrame(speaker: 'Projektleiterin', german: 'Einverstanden. Welche Lösung schlagen Sie konkret vor?', english: 'Agreed. What concrete solution do you propose?', mood: 'Constructive'),
      ShortVideoFrame(speaker: 'Kollege', german: 'Wir verteilen die Aufgaben auf zwei Wochen statt auf drei Tage.', english: 'We distribute the tasks across two weeks instead of three days.', mood: 'Solved'),
    ],
    question: 'Wie möchte das Team die Aufgaben besser verteilen?',
    options: ['Auf zwei Wochen statt drei Tage', 'Alles an einem Abend erledigen', 'Das Projekt verschieben'],
    correctIndex: 0,
    explanation: 'The colleague proposes spreading tasks across two weeks ("auf zwei Wochen") instead of 3 days.',
  ),
];

const List<DailyActivityDef> dailyActivitiesList = [
  DailyActivityDef(
    id: 'act_greeting_echo',
    level: CourseLevelId.a1,
    title: 'Polite Morning Greeting',
    category: 'Speaking & Etiquette',
    estimatedMinutes: 1,
    promptGerman: 'Wie begrüßt man eine Lehrerin oder Chefin höflich am Vormittag?',
    promptEnglish: 'How do you politely greet a teacher or boss in the morning?',
    options: ['Guten Morgen, Frau Müller!', 'Hallo du!', 'Gute Nacht!'],
    correctIndex: 0,
    explanation: 'In formal German ("Sie"), pair "Guten Morgen" with Herr/Frau + surname.',
  ),
  DailyActivityDef(
    id: 'act_article_check',
    level: CourseLevelId.a1,
    title: 'Quick Article Check',
    category: 'Grammar Reflex',
    estimatedMinutes: 1,
    promptGerman: 'Welcher Artikel gehört zu „Wohnung“?',
    promptEnglish: 'Which article belongs to "Wohnung" (apartment)?',
    options: ['der Wohnung', 'die Wohnung', 'das Wohnung'],
    correctIndex: 1,
    explanation: 'Every German noun ending in "-ung" is feminine ("die Wohnung").',
  ),
  DailyActivityDef(
    id: 'act_umlaut_spotter',
    level: CourseLevelId.a2,
    title: 'Umlaut Meaning Shift',
    category: 'Pronunciation & Vocabulary',
    estimatedMinutes: 1,
    promptGerman: 'Welches Wort ist der richtige Plural von „der Apfel“?',
    promptEnglish: 'Which word is the correct plural of "der Apfel" (apple)?',
    options: ['die Apfels', 'die Äpfel', 'die Apfeln'],
    correctIndex: 1,
    explanation: 'Umlaut changes "a" to "ä" in plural: "der Apfel" -> "die Äpfel".',
  ),
  DailyActivityDef(
    id: 'act_modal_word_order',
    level: CourseLevelId.b1,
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
  ),
  DailyActivityDef(
    id: 'act_proverb_wisdom',
    level: CourseLevelId.b2,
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
  ),
];

List<T> selectFunZoneForLevel<T>(
  List<T> items,
  CourseLevelId Function(T) levelOf,
  CourseLevelId level, {
  int minCount = 4,
}) {
  final exact = items.where((item) => levelOf(item) == level).toList();
  if (exact.length >= minCount) return exact;
  final targetRank = level.index;
  final near = List<T>.from(items)
    ..sort((a, b) {
      final da = (levelOf(a).index - targetRank).abs();
      final db = (levelOf(b).index - targetRank).abs();
      return da.compareTo(db);
    });
  final takeCount = exact.length > minCount ? exact.length : minCount;
  return near.take(takeCount.clamp(0, near.length)).toList();
}
