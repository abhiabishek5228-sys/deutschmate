import type {
  CourseDayLesson,
  CourseLevelId,
  GermanLetterCard,
  GermanNumberCard,
} from '../lib/courseUtils.ts';
import {
  COURSE_TRACK_META,
  getEffectiveCourseDays,
  type CourseTimelineMonths,
} from '../lib/courseUtils.ts';

export const GERMAN_ALPHABET: GermanLetterCard[] = [
  { letter: 'A a', namePronunciation: 'ah', ipa: '[aː]', sampleWord: 'der Apfel', sampleEnglish: 'apple', sampleAudioText: 'A. Der Apfel.' },
  { letter: 'B b', namePronunciation: 'beh', ipa: '[beː]', sampleWord: 'das Brot', sampleEnglish: 'bread', sampleAudioText: 'B. Das Brot.' },
  { letter: 'C c', namePronunciation: 'tseh', ipa: '[t͡seː]', sampleWord: 'das Café', sampleEnglish: 'café', sampleAudioText: 'C. Das Café.' },
  { letter: 'D d', namePronunciation: 'deh', ipa: '[deː]', sampleWord: 'danke', sampleEnglish: 'thank you', sampleAudioText: 'D. Danke.' },
  { letter: 'E e', namePronunciation: 'eh', ipa: '[eː]', sampleWord: 'eins', sampleEnglish: 'one', sampleAudioText: 'E. Eins.' },
  { letter: 'F f', namePronunciation: 'eff', ipa: '[ɛf]', sampleWord: 'die Familie', sampleEnglish: 'family', sampleAudioText: 'F. Die Familie.' },
  { letter: 'G g', namePronunciation: 'geh', ipa: '[ɡeː]', sampleWord: 'guten Tag', sampleEnglish: 'good day', sampleAudioText: 'G. Guten Tag.' },
  { letter: 'H h', namePronunciation: 'hah', ipa: '[haː]', sampleWord: 'das Haus', sampleEnglish: 'house', sampleAudioText: 'H. Das Haus.' },
  { letter: 'I i', namePronunciation: 'ee', ipa: '[iː]', sampleWord: 'ich', sampleEnglish: 'I', sampleAudioText: 'I. Ich.' },
  { letter: 'J j', namePronunciation: 'yot', ipa: '[jɔt]', sampleWord: 'ja', sampleEnglish: 'yes', sampleAudioText: 'J. Ja.' },
  { letter: 'K k', namePronunciation: 'kah', ipa: '[kaː]', sampleWord: 'der Kaffee', sampleEnglish: 'coffee', sampleAudioText: 'K. Der Kaffee.' },
  { letter: 'L l', namePronunciation: 'ell', ipa: '[ɛl]', sampleWord: 'lernen', sampleEnglish: 'to learn', sampleAudioText: 'L. Lernen.' },
  { letter: 'M m', namePronunciation: 'emm', ipa: '[ɛm]', sampleWord: 'die Mutter', sampleEnglish: 'mother', sampleAudioText: 'M. Die Mutter.' },
  { letter: 'N n', namePronunciation: 'enn', ipa: '[ɛn]', sampleWord: 'der Name', sampleEnglish: 'name', sampleAudioText: 'N. Der Name.' },
  { letter: 'O o', namePronunciation: 'oh', ipa: '[oː]', sampleWord: 'der Oktober', sampleEnglish: 'October', sampleAudioText: 'O. Der Oktober.' },
  { letter: 'P p', namePronunciation: 'peh', ipa: '[peː]', sampleWord: 'das Papier', sampleEnglish: 'paper', sampleAudioText: 'P. Das Papier.' },
  { letter: 'Q q', namePronunciation: 'koo', ipa: '[kuː]', sampleWord: 'die Quelle', sampleEnglish: 'source', sampleAudioText: 'Q. Die Quelle.' },
  { letter: 'R r', namePronunciation: 'err', ipa: '[ɛʁ]', sampleWord: 'der Regen', sampleEnglish: 'rain', sampleAudioText: 'R. Der Regen.' },
  { letter: 'S s', namePronunciation: 'ess', ipa: '[ɛs]', sampleWord: 'die Sonne', sampleEnglish: 'sun', sampleAudioText: 'S. Die Sonne.' },
  { letter: 'T t', namePronunciation: 'teh', ipa: '[teː]', sampleWord: 'der Tee', sampleEnglish: 'tea', sampleAudioText: 'T. Der Tee.' },
  { letter: 'U u', namePronunciation: 'oo', ipa: '[uː]', sampleWord: 'die Uhr', sampleEnglish: 'clock / o’clock', sampleAudioText: 'U. Die Uhr.' },
  { letter: 'V v', namePronunciation: 'fow', ipa: '[faʊ̯]', sampleWord: 'der Vater', sampleEnglish: 'father', sampleAudioText: 'V. Der Vater.' },
  { letter: 'W w', namePronunciation: 'veh', ipa: '[veː]', sampleWord: 'das Wetter', sampleEnglish: 'weather', sampleAudioText: 'W. Das Wetter.' },
  { letter: 'X x', namePronunciation: 'iks', ipa: '[ɪks]', sampleWord: 'das Xylophon', sampleEnglish: 'xylophone', sampleAudioText: 'X. Das Xylophon.' },
  { letter: 'Y y', namePronunciation: 'üpsilon', ipa: '[ˈʏpsilɔn]', sampleWord: 'das Yoga', sampleEnglish: 'yoga', sampleAudioText: 'Y. Das Yoga.' },
  { letter: 'Z z', namePronunciation: 'tset', ipa: '[t͡sɛt]', sampleWord: 'die Zeit', sampleEnglish: 'time', sampleAudioText: 'Z. Die Zeit.' },
  { letter: 'Ä ä', namePronunciation: 'eh (Umlaut)', ipa: '[ɛː]', sampleWord: 'die Bäckerei', sampleEnglish: 'bakery', sampleAudioText: 'Ä. Die Bäckerei.', isSpecial: true },
  { letter: 'Ö ö', namePronunciation: 'rounded eh', ipa: '[øː]', sampleWord: 'schön', sampleEnglish: 'beautiful', sampleAudioText: 'Ö. Schön.', isSpecial: true },
  { letter: 'Ü ü', namePronunciation: 'rounded ee', ipa: '[yː]', sampleWord: 'das Frühstück', sampleEnglish: 'breakfast', sampleAudioText: 'Ü. Das Frühstück.', isSpecial: true },
  { letter: 'ß', namePronunciation: 'Eszett / sharp ss', ipa: '[s]', sampleWord: 'die Straße', sampleEnglish: 'street', sampleAudioText: 'Eszett. Die Straße.', isSpecial: true },
];

export const GERMAN_SOUND_CLUSTERS = [
  { cluster: 'ei', soundTip: 'Sounds like English "eye"', example: 'eins · mein · heiß', audio: 'Eins, mein, heiß' },
  { cluster: 'ie', soundTip: 'Long "ee" sound', example: 'die · wie · Liebe', audio: 'Die, wie, Liebe' },
  { cluster: 'eu / äu', soundTip: 'Sounds like "oy" in boy', example: 'heute · Häuser · Euro', audio: 'Heute, Häuser, Euro' },
  { cluster: 'sch', soundTip: 'Soft "sh" sound', example: 'Schule · schön · Tisch', audio: 'Schule, schön, Tisch' },
  { cluster: 'sp / st (start)', soundTip: 'Sounds like "shp" / "sht"', example: 'sprechen · Straße · Stunde', audio: 'Sprechen, Straße, Stunde' },
  { cluster: 'ch (ich vs. Buch)', soundTip: 'Soft breath after e/i, back-throat after a/o/u', example: 'ich · Milch · Nacht · Buch', audio: 'Ich, Milch, Nacht, Buch' },
];

export const GERMAN_NUMBERS_DAY_ONE: GermanNumberCard[] = [
  { numberLabel: '0', german: 'null', ipa: '[nʊl]', englishNote: 'zero', audioText: 'Null.' },
  { numberLabel: '1', german: 'eins', ipa: '[aɪ̯ns]', englishNote: 'one ("ein" before nouns)', audioText: 'Eins.' },
  { numberLabel: '2', german: 'zwei', ipa: '[t͡svaɪ̯]', englishNote: 'two (z = ts)', audioText: 'Zwei.' },
  { numberLabel: '3', german: 'drei', ipa: '[dʁaɪ̯]', englishNote: 'three (ei = eye)', audioText: 'Drei.' },
  { numberLabel: '4', german: 'vier', ipa: '[fiːɐ̯]', englishNote: 'four (v = f)', audioText: 'Vier.' },
  { numberLabel: '5', german: 'fünf', ipa: '[fʏnf]', englishNote: 'five (ü rounded)', audioText: 'Fünf.', highlight: true },
  { numberLabel: '6', german: 'sechs', ipa: '[zɛks]', englishNote: 'six (chs = ks)', audioText: 'Sechs.' },
  { numberLabel: '7', german: 'sieben', ipa: '[ˈziːbn̩]', englishNote: 'seven (ie = ee)', audioText: 'Sieben.' },
  { numberLabel: '8', german: 'acht', ipa: '[axt]', englishNote: 'eight (hard ch)', audioText: 'Acht.' },
  { numberLabel: '9', german: 'neun', ipa: '[nɔɪ̯n]', englishNote: 'nine (eu = oy)', audioText: 'Neun.' },
  { numberLabel: '10', german: 'zehn', ipa: '[t͡seːn]', englishNote: 'ten (silent h)', audioText: 'Zehn.' },
  { numberLabel: '11', german: 'elf', ipa: '[ɛlf]', englishNote: 'eleven', audioText: 'Elf.', highlight: true },
  { numberLabel: '12', german: 'zwölf', ipa: '[t͡svœlf]', englishNote: 'twelve (ö rounded)', audioText: 'Zwölf.', highlight: true },
  { numberLabel: '13', german: 'dreizehn', ipa: '[ˈdʁaɪ̯t͡seːn]', englishNote: 'thirteen (3+10)', audioText: 'Dreizehn.' },
  { numberLabel: '14', german: 'vierzehn', ipa: '[ˈfɪʁt͡seːn]', englishNote: 'fourteen (4+10)', audioText: 'Vierzehn.' },
  { numberLabel: '15', german: 'fünfzehn', ipa: '[ˈfʏnft͡seːn]', englishNote: 'fifteen (5+10)', audioText: 'Fünfzehn.' },
  { numberLabel: '16', german: 'sechzehn', ipa: '[ˈzɛçt͡seːn]', englishNote: 'sixteen (drop -s)', audioText: 'Sechzehn.', highlight: true },
  { numberLabel: '17', german: 'siebzehn', ipa: '[ˈziːpt͡seːn]', englishNote: 'seventeen (drop -en)', audioText: 'Siebzehn.', highlight: true },
  { numberLabel: '18', german: 'achtzehn', ipa: '[ˈaxt͡seːn]', englishNote: 'eighteen', audioText: 'Achtzehn.' },
  { numberLabel: '19', german: 'neunzehn', ipa: '[ˈnɔɪ̯nt͡seːn]', englishNote: 'nineteen', audioText: 'Neunzehn.' },
  { numberLabel: '20', german: 'zwanzig', ipa: '[ˈt͡svant͡sɪç]', englishNote: 'twenty (-ig = ich)', audioText: 'Zwanzig.', highlight: true },
];

export const GERMAN_TENS_AND_ORDINALS: {
  tens: GermanNumberCard[];
  compoundExamples: GermanNumberCard[];
  ordinals: GermanNumberCard[];
} = {
  tens: [
    { numberLabel: '20', german: 'zwanzig', ipa: '[ˈt͡svant͡sɪç]', englishNote: 'twenty', audioText: 'Zwanzig.' },
    { numberLabel: '30', german: 'dreißig', ipa: '[ˈdʁaɪ̯sɪç]', englishNote: 'thirty (uses ß, not z!)', audioText: 'Dreißig.', highlight: true },
    { numberLabel: '40', german: 'vierzig', ipa: '[ˈfɪʁt͡sɪç]', englishNote: 'forty', audioText: 'Vierzig.' },
    { numberLabel: '50', german: 'fünfzig', ipa: '[ˈfʏnft͡sɪç]', englishNote: 'fifty', audioText: 'Fünfzig.' },
    { numberLabel: '60', german: 'sechzig', ipa: '[ˈzɛçt͡sɪç]', englishNote: 'sixty (drops -s)', audioText: 'Sechzig.', highlight: true },
    { numberLabel: '70', german: 'siebzig', ipa: '[ˈziːpt͡sɪç]', englishNote: 'seventy (drops -en)', audioText: 'Siebzig.', highlight: true },
    { numberLabel: '80', german: 'achtzig', ipa: '[ˈaxt͡sɪç]', englishNote: 'eighty', audioText: 'Achtzig.' },
    { numberLabel: '90', german: 'neunzig', ipa: '[ˈnɔɪ̯nt͡sɪç]', englishNote: 'ninety', audioText: 'Neunzig.' },
    { numberLabel: '100', german: '(ein)hundert', ipa: '[ˈhʊndɐt]', englishNote: 'one hundred', audioText: 'Einhundert.' },
    { numberLabel: '1000', german: '(ein)tausend', ipa: '[ˈtaʊ̯zn̩t]', englishNote: 'one thousand', audioText: 'Eintausend.' },
  ],
  compoundExamples: [
    { numberLabel: '21', german: 'einundzwanzig', ipa: '[ˈaɪ̯nʔʊntˌt͡svant͡sɪç]', englishNote: '1 + und + 20 ("ein", no -s)', audioText: 'Einundzwanzig.', highlight: true },
    { numberLabel: '34', german: 'vierunddreißig', ipa: '[fiːɐ̯ʔʊntˈdʁaɪ̯sɪç]', englishNote: '4 + und + 30', audioText: 'Vierunddreißig.' },
    { numberLabel: '48', german: 'achtundvierzig', ipa: '[axtʔʊntˈfɪʁt͡sɪç]', englishNote: '8 + und + 40', audioText: 'Achtundvierzig.' },
    { numberLabel: '57', german: 'siebenundfünfzig', ipa: '[ˈziːbn̩ʔʊntˌfʏnft͡sɪç]', englishNote: '7 + und + 50 (keeps -en on 7)', audioText: 'Siebenundfünfzig.' },
    { numberLabel: '99', german: 'neunundneunzig', ipa: '[nɔɪ̯nʔʊntˈnɔɪ̯nt͡sɪç]', englishNote: '9 + und + 90', audioText: 'Neunundneunzig.' },
  ],
  ordinals: [
    { numberLabel: '1.', german: 'erste', ipa: '[ˈeːɐ̯stə]', englishNote: 'first (irregular)', audioText: 'Der erste.', highlight: true },
    { numberLabel: '2.', german: 'zweite', ipa: '[ˈt͡svaɪ̯tə]', englishNote: 'second', audioText: 'Der zweite.' },
    { numberLabel: '3.', german: 'dritte', ipa: '[ˈdʁɪtə]', englishNote: 'third (irregular)', audioText: 'Der dritte.', highlight: true },
    { numberLabel: '4.', german: 'vierte', ipa: '[ˈfiːɐ̯tə]', englishNote: 'fourth', audioText: 'Der vierte.' },
    { numberLabel: '5.', german: 'fünfte', ipa: '[ˈfʏnftə]', englishNote: 'fifth', audioText: 'Der fünfte.' },
    { numberLabel: '7.', german: 'siebte', ipa: '[ˈziːptə]', englishNote: 'seventh (irregular)', audioText: 'Der siebte.', highlight: true },
    { numberLabel: '8.', german: 'achte', ipa: '[ˈaxtə]', englishNote: 'eighth (single -t)', audioText: 'Der achte.', highlight: true },
    { numberLabel: '10.', german: 'zehnte', ipa: '[ˈt͡seːntə]', englishNote: 'tenth', audioText: 'Der zehnte.' },
  ],
};

interface DaySeedTemplate {
  title: string;
  moduleTag: string;
  goalEnglish: string;
  grammarTitle: string;
  grammarRule: string;
  grammarExampleGerman: string;
  grammarExampleEnglish: string;
  vocabulary: CourseDayLesson['vocabulary'];
  klaraPromptGerman: string;
  quiz: CourseDayLesson['quiz'];
}

const A1_CORE_DAYS: DaySeedTemplate[] = [
  {
    title: 'German Alphabet (A–Z, Ä, Ö, Ü, ß) & Numbers (0–20)',
    moduleTag: 'Letters, Numbers & Greetings',
    goalEnglish: 'Master all 26 letters + 4 special German characters (Ä, Ö, Ü, ß), count cleanly from 0 to 20 (Zahlen), and use natural everyday greetings.',
    grammarTitle: 'Alphabet, Umlauts, Noun Capitals & Numbers 0–20',
    grammarRule: 'Every German noun starts with a capital letter (der Kaffee, die Straße), and "ß" sounds like sharp "ss". For numbers 13–19, combine unit + zehn (dreizehn, vierzehn; note sechzehn drops -s and siebzehn drops -en).',
    grammarExampleGerman: 'Guten Morgen! Ich lerne das Alphabet und zähle von null bis zwanzig.',
    grammarExampleEnglish: 'Good morning! I am learning the alphabet and counting from zero to twenty.',
    vocabulary: [
      { german: 'Hallo', ipa: '/ˈhaloː/', english: 'Hello', sentenceGerman: 'Hallo! Wie geht es dir?', sentenceEnglish: 'Hello! How are you?' },
      { german: 'die Zahl', ipa: '/t͡saːl/', english: 'Number / Digit', sentenceGerman: 'Meine Lieblingszahl ist sieben.', sentenceEnglish: 'My favorite number is seven.' },
      { german: 'null bis zwanzig', ipa: '/nʊl bɪs ˈt͡svant͡sɪç/', english: 'Zero to twenty', sentenceGerman: 'Eins, zwei, drei — wir üben alle Zahlen bis zwanzig.', sentenceEnglish: 'One, two, three — we practice all numbers up to twenty.' },
      { german: 'die Straße', ipa: '/ˈʃtʁaːsə/', english: 'Street (ß = sharp ss)', sentenceGerman: 'Ich wohne in der Parkstraße zwölf.', sentenceEnglish: 'I live at Parkstraße 12.' },
    ],
    klaraPromptGerman: 'Hallo! Ich lerne heute das Alphabet und die Zahlen von null bis zwanzig.',
    quiz: {
      question: 'Which pair correctly shows the German letter "ß" rule AND the spelling for 16 & 17?',
      options: ['Straße · sechzehn · siebzehn', 'Strasse · sechszehn · siebenzehn', 'Straß · zwölfzehn · siebzehn'],
      correctIndex: 0,
      explanation: '"ß" follows long vowels (Straße), while 16 (sechzehn) drops the "-s" of sechs and 17 (siebzehn) shortens sieben.',
    },
  },
  {
    title: 'Numbers 21–100 & Introducing Yourself',
    moduleTag: 'Basics & Introductions',
    goalEnglish: 'Build numbers 21 to 100 and share your name, origin, and age naturally in German.',
    grammarTitle: 'Pronouns (ich, du, Sie) & 21–100 Word Order',
    grammarRule: 'ich + -e (ich komme), du + -st (du kommst), Sie (formal) + -en (Sie kommen). For 21–99, put the ones digit first: 21 = einundzwanzig ("one-and-twenty").',
    grammarExampleGerman: 'Ich komme aus Indien, bin fünfundzwanzig Jahre alt und wohne in Berlin.',
    grammarExampleEnglish: 'I come from India, am twenty-five years old, and live in Berlin.',
    vocabulary: [
      { german: 'heißen', ipa: '/ˈhaɪ̯sn̩/', english: 'To be called', sentenceGerman: 'Wie heißen Sie, bitte?', sentenceEnglish: 'What is your name, please?' },
      { german: 'wohnen', ipa: '/ˈvoːnən/', english: 'To live / reside', sentenceGerman: 'Wir wohnen in München.', sentenceEnglish: 'We live in Munich.' },
      { german: 'die Telefonnummer', ipa: '/teleˈfoːnˌnʊmɐ/', english: 'Phone number', sentenceGerman: 'Meine Nummer ist dreißig — vierzig — fünfzig.', sentenceEnglish: 'My number is thirty — forty — fifty.' },
      { german: 'danke', ipa: '/ˈdaŋkə/', english: 'Thank you', sentenceGerman: 'Mir geht es gut, danke!', sentenceEnglish: 'I am doing well, thank you!' },
    ],
    klaraPromptGerman: 'Hallo! Ich heiße Anjana und komme aus Indien.',
    quiz: {
      question: 'Complete: "Woher ___ du?"',
      options: ['komme', 'kommst', 'kommen'],
      correctIndex: 1,
      explanation: 'With "du", regular German verbs take the "-st" ending: du kommst.',
    },
  },
  {
    title: 'Nouns & Definite Articles (der, die, das)',
    moduleTag: 'Nouns & Gender',
    goalEnglish: 'Recognize masculine (der), feminine (die), neuter (das), and plural (die) nouns from day one.',
    grammarTitle: 'The 3 Grammatical Genders + Plural',
    grammarRule: 'Always memorize nouns with their article: der Tisch (m), die Lampe (f), das Buch (n). Plural always uses "die" in Nominativ.',
    grammarExampleGerman: 'Der Tisch ist groß, die Lampe ist neu, das Buch ist spannend.',
    grammarExampleEnglish: 'The table is big, the lamp is new, the book is exciting.',
    vocabulary: [
      { german: 'der Tisch', ipa: '/tɪʃ/', english: 'Table', sentenceGerman: 'Der Tisch steht im Wohnzimmer.', sentenceEnglish: 'The table is in the living room.' },
      { german: 'die Tasche', ipa: '/ˈtaʃə/', english: 'Bag / Pocket', sentenceGerman: 'Wo ist meine Tasche?', sentenceEnglish: 'Where is my bag?' },
      { german: 'das Buch', ipa: '/buːx/', english: 'Book', sentenceGerman: 'Das Buch kostet zehn Euro.', sentenceEnglish: 'The book costs ten euros.' },
      { german: 'das Wasser', ipa: '/ˈvasɐ/', english: 'Water', sentenceGerman: 'Ein Glas Wasser, bitte.', sentenceEnglish: 'A glass of water, please.' },
    ],
    klaraPromptGerman: 'Das Buch und der Kaffee liegen auf dem Tisch.',
    quiz: {
      question: 'Which article is always used for plural nouns in the Nominativ case?',
      options: ['der', 'das', 'die'],
      correctIndex: 2,
      explanation: 'Regardless of singular gender, all German plural nouns use "die" in Nominativ (e.g. die Tische, die Bücher).',
    },
  },
  {
    title: 'Nominativ Case & Core Verbs (sein & haben)',
    moduleTag: 'Grammar Foundation',
    goalEnglish: 'Use the Nominativ subject case with the two most important German verbs: sein (to be) and haben (to have).',
    grammarTitle: 'Nominativ Subject + sein / haben',
    grammarRule: 'Nominativ answers "Wer oder was?" (Who/what does the action). sein: ich bin, du bist, er/sie/es ist, wir sind. haben: ich habe, du hast, er/sie/es hat.',
    grammarExampleGerman: 'Ich bin müde, aber ich habe einen Kaffee.',
    grammarExampleEnglish: 'I am tired, but I have a coffee.',
    vocabulary: [
      { german: 'sein', ipa: '/zaɪ̯n/', english: 'To be', sentenceGerman: 'Heute ist ein guter Tag.', sentenceEnglish: 'Today is a good day.' },
      { german: 'haben', ipa: '/ˈhaːbn̩/', english: 'To have', sentenceGerman: 'Hast du heute Zeit?', sentenceEnglish: 'Do you have time today?' },
      { german: 'der Lehrer', ipa: '/ˈleːʁɐ/', english: 'Teacher (male)', sentenceGerman: 'Der Lehrer erklärt die Grammatik.', sentenceEnglish: 'The teacher explains the grammar.' },
      { german: 'die Schülerin', ipa: '/ˈʃyːləʁɪn/', english: 'Student (female)', sentenceGerman: 'Die Schülerin liest laut vor.', sentenceEnglish: 'The student reads aloud.' },
    ],
    klaraPromptGerman: 'Ich bin neu in Berlin und habe viele Fragen.',
    quiz: {
      question: 'Choose the correct Nominativ form of "sein": "Er ___ sehr freundlich."',
      options: ['bist', 'ist', 'sind'],
      correctIndex: 1,
      explanation: 'For er/sie/es, "sein" conjugates to "ist".',
    },
  },
  {
    title: 'Indefinite & Negative Articles (ein, eine, kein)',
    moduleTag: 'Nouns & Gender',
    goalEnglish: 'Say "a / an" and "not a / no" correctly in Nominativ sentences.',
    grammarTitle: 'ein / eine vs. kein / keine',
    grammarRule: 'Use "ein" for der & das nouns, "eine" for die nouns. Negate nouns with "kein/keine" (never "nicht ein").',
    grammarExampleGerman: 'Das ist kein Tee, das ist ein Kaffee.',
    grammarExampleEnglish: 'That is not tea, that is a coffee.',
    vocabulary: [
      { german: 'ein Apfel', ipa: '/ˈapfl̩/', english: 'An apple', sentenceGerman: 'Hier ist ein frischer Apfel.', sentenceEnglish: 'Here is a fresh apple.' },
      { german: 'eine Banane', ipa: '/baˈnaːnə/', english: 'A banana', sentenceGerman: 'Das ist eine gelbe Banane.', sentenceEnglish: 'That is a yellow banana.' },
      { german: 'kein Problem', ipa: '/kaɪ̯n pʁoˈbleːm/', english: 'No problem', sentenceGerman: 'Kein Problem, ich helfe dir gern!', sentenceEnglish: 'No problem, I am happy to help you!' },
      { german: 'die Antwort', ipa: '/ˈantvɔʁt/', english: 'Answer', sentenceGerman: 'Das ist eine gute Antwort.', sentenceEnglish: 'That is a good answer.' },
    ],
    klaraPromptGerman: 'Kein Problem! Ist das ein Tee oder ein Kaffee?',
    quiz: {
      question: 'How do you negate a noun in German: "Ich habe ___ Auto."?',
      options: ['nicht', 'kein', 'keine'],
      correctIndex: 1,
      explanation: '"das Auto" is neuter singular, so "not a car" is "kein Auto".',
    },
  },
  {
    title: 'Family (Familie) & Possessives (mein / dein)',
    moduleTag: 'Familie',
    goalEnglish: 'Talk about parents, siblings, and family using mein/meine and dein/deine.',
    grammarTitle: 'Possessive Determiners (mein / dein)',
    grammarRule: 'mein/dein follow the ein-pattern: mein Vater (m), mein Kind (n), meine Mutter (f), meine Eltern (pl).',
    grammarExampleGerman: 'Meine Schwester wohnt in Köln und mein Bruder studiert in Bonn.',
    grammarExampleEnglish: 'My sister lives in Cologne and my brother studies in Bonn.',
    vocabulary: [
      { german: 'die Mutter', ipa: '/ˈmʊtɐ/', english: 'Mother', sentenceGerman: 'Meine Mutter kocht wunderbar.', sentenceEnglish: 'My mother cooks wonderfully.' },
      { german: 'der Vater', ipa: '/ˈfaːtɐ/', english: 'Father', sentenceGerman: 'Mein Vater arbeitet als Ingenieur.', sentenceEnglish: 'My father works as an engineer.' },
      { german: 'die Schwester', ipa: '/ˈʃvɛstɐ/', english: 'Sister', sentenceGerman: 'Meine Schwester spricht drei Sprachen.', sentenceEnglish: 'My sister speaks three languages.' },
      { german: 'der Bruder', ipa: '/ˈbʁuːdɐ/', english: 'Brother', sentenceGerman: 'Hast du einen Bruder?', sentenceEnglish: 'Do you have a brother?' },
    ],
    klaraPromptGerman: 'Hast du Geschwister? Meine Familie wohnt in Hamburg.',
    quiz: {
      question: 'Complete: "___ Eltern kommen aus Kerala."',
      options: ['Mein', 'Meine', 'Meinen'],
      correctIndex: 1,
      explanation: 'Plural nouns in Nominativ always take the "-e" ending: meine Eltern.',
    },
  },
  {
    title: 'Time, Days of the Week & Clock (Zeit & Uhrzeit)',
    moduleTag: 'Zeit & Uhrzeit',
    goalEnglish: 'Ask and tell the time, days of the week, and daily schedule accurately.',
    grammarTitle: 'Prepositions am / um / im for Time',
    grammarRule: 'Use "um" for exact clock times (um acht Uhr), "am" for days & parts of day (am Montag, am Morgen), and "im" for months/seasons (im Mai).',
    grammarExampleGerman: 'Am Montag beginnt mein Kurs um neun Uhr.',
    grammarExampleEnglish: 'On Monday my course starts at nine o’clock.',
    vocabulary: [
      { german: 'die Zeit', ipa: '/t͡saɪ̯t/', english: 'Time', sentenceGerman: 'Wie spät ist es? Ich habe wenig Zeit.', sentenceEnglish: 'What time is it? I have little time.' },
      { german: 'der Montag', ipa: '/ˈmoːntaːk/', english: 'Monday', sentenceGerman: 'Am Montag gehe ich einkaufen.', sentenceEnglish: 'On Monday I go shopping.' },
      { german: 'die Woche', ipa: '/ˈvɔxə/', english: 'Week', sentenceGerman: 'Nächste Woche habe ich Urlaub.', sentenceEnglish: 'Next week I have vacation.' },
      { german: 'die Stunde', ipa: '/ˈʃtʊndə/', english: 'Hour / Lesson', sentenceGerman: 'Der Deutschkurs dauert zwei Stunden.', sentenceEnglish: 'The German class lasts two hours.' },
    ],
    klaraPromptGerman: 'Wie spät ist es jetzt und wann treffen wir uns?',
    quiz: {
      question: 'Choose the right preposition: "Der Zug fährt ___ 14:30 Uhr ab."',
      options: ['am', 'im', 'um'],
      correctIndex: 2,
      explanation: 'Always use "um" before clock times: um 14:30 Uhr.',
    },
  },
  {
    title: 'Weather & Seasons (Wetter & Jahreszeiten)',
    moduleTag: 'Wetter',
    goalEnglish: 'Describe sunny, rainy, cold, or warm weather and the four seasons.',
    grammarTitle: 'Impersonal "es" with Weather Verbs',
    grammarRule: 'Weather often uses subject "es": Es regnet (It rains), Es schneit (It snows), Es ist sonnig / kalt / warm.',
    grammarExampleGerman: 'Heute scheint die Sonne, aber morgen regnet es.',
    grammarExampleEnglish: 'Today the sun is shining, but tomorrow it will rain.',
    vocabulary: [
      { german: 'das Wetter', ipa: '/ˈvɛtɐ/', english: 'Weather', sentenceGerman: 'Wie ist das Wetter heute in Berlin?', sentenceEnglish: 'How is the weather today in Berlin?' },
      { german: 'die Sonne', ipa: '/ˈzɔnə/', english: 'Sun', sentenceGerman: 'Im Sommer scheint die Sonne lange.', sentenceEnglish: 'In summer the sun shines for a long time.' },
      { german: 'der Regen', ipa: '/ˈʁeːɡn̩/', english: 'Rain', sentenceGerman: 'Bei Regen nehme ich einen Regenschirm.', sentenceEnglish: 'In the rain I take an umbrella.' },
      { german: 'der Schnee', ipa: '/ʃneː/', english: 'Snow', sentenceGerman: 'Im Winter fällt oft Schnee.', sentenceEnglish: 'In winter snow often falls.' },
    ],
    klaraPromptGerman: 'Wie ist das Wetter bei dir heute? Hier regnet es!',
    quiz: {
      question: 'Which sentence correctly translates "It is snowing today"?',
      options: ['Es ist Schnee.', 'Heute schneit es.', 'Der Schnee regnet.'],
      correctIndex: 1,
      explanation: 'With "Heute" in slot 1, the weather verb "schneit" takes slot 2 followed by "es".',
    },
  },
  {
    title: 'Everyday Verbs & W-Fragen (Who, What, Where)',
    moduleTag: 'Grammar Foundation',
    goalEnglish: 'Ask clear questions using wer, was, wo, woher, wohin, wann, warum, and wie.',
    grammarTitle: 'W-Questions & Yes/No Questions',
    grammarRule: 'W-Frage: [W-Word] + [Verb Pos 2] + [Subject]. Yes/No Frage: [Verb Pos 1] + [Subject].',
    grammarExampleGerman: 'Wann trinkst du Kaffee? — Trinkst du gern Kaffee?',
    grammarExampleEnglish: 'When do you drink coffee? — Do you like drinking coffee?',
    vocabulary: [
      { german: 'fragen', ipa: '/ˈfʁaːɡn̩/', english: 'To ask', sentenceGerman: 'Darf ich Sie etwas fragen?', sentenceEnglish: 'May I ask you something?' },
      { german: 'verstehen', ipa: '/fɛɐ̯ˈʃteːən/', english: 'To understand', sentenceGerman: 'Entschuldigung, ich verstehe das nicht.', sentenceEnglish: 'Excuse me, I do not understand that.' },
      { german: 'lernen', ipa: '/ˈlɛʁnən/', english: 'To learn', sentenceGerman: 'Wir lernen jeden Tag zwanzig Minuten.', sentenceEnglish: 'We learn twenty minutes every day.' },
      { german: 'sprechen', ipa: '/ˈʃpʁɛçn̩/', english: 'To speak', sentenceGerman: 'Sprechen Sie bitte etwas langsamer.', sentenceEnglish: 'Please speak a little more slowly.' },
    ],
    klaraPromptGerman: 'Woher kommst du und was lernst du gern?',
    quiz: {
      question: 'Which W-word asks "Where from / origin"?',
      options: ['Wohin', 'Woher', 'Warum'],
      correctIndex: 1,
      explanation: 'Woher = where from; Wo = where (location); Wohin = where to.',
    },
  },
  {
    title: 'Food & Ordering at a Café (Essen & Trinken)',
    moduleTag: 'Essen & Trinken',
    goalEnglish: 'Order meals, drinks, and snacks politely using "Ich möchte" and "Ich hätte gern".',
    grammarTitle: 'Polite Requests + Akkusativ Masculine Intro',
    grammarRule: '"der Kaffee" changes to "einen Kaffee" or "den Kaffee" after verbs like haben, möchten, bestellen.',
    grammarExampleGerman: 'Ich hätte gern einen Kaffee und ein Stück Kuchen.',
    grammarExampleEnglish: 'I would like a coffee and a piece of cake.',
    vocabulary: [
      { german: 'der Tee', ipa: '/teː/', english: 'Tea', sentenceGerman: 'Trinkst du lieber Tee oder Kaffee?', sentenceEnglish: 'Do you prefer drinking tea or coffee?' },
      { german: 'der Käse', ipa: '/ˈkɛːzə/', english: 'Cheese', sentenceGerman: 'Ich esse gern Brot mit Käse.', sentenceEnglish: 'I like eating bread with cheese.' },
      { german: 'die Suppe', ipa: '/ˈzʊpə/', english: 'Soup', sentenceGerman: 'Die Tomatensuppe ist sehr lecker.', sentenceEnglish: 'The tomato soup is very tasty.' },
      { german: 'zahlen', ipa: '/ˈt͡saːlən/', english: 'To pay', sentenceGerman: 'Wir möchten bitte getrennt zahlen.', sentenceEnglish: 'We would like to pay separately, please.' },
    ],
    klaraPromptGerman: 'Hallo! Ich möchte heute einen Tee und ein Brötchen bestellen.',
    quiz: {
      question: 'Which article form fits: "Ich bestelle ___ (der) Salat."?',
      options: ['der', 'den', 'dem'],
      correctIndex: 1,
      explanation: 'Salat is masculine direct object (Akkusativ), so "der" becomes "den".',
    },
  },
  {
    title: 'Akkusativ Case Mastery (den, einen, keinen)',
    moduleTag: '4 Cases',
    goalEnglish: 'Use Akkusativ reliably with direct object verbs (kaufen, brauchen, suchen, lesen) and für/ohne.',
    grammarTitle: 'Akkusativ Rule & Prepositions',
    grammarRule: 'Only masculine changes: der -> den, ein -> einen, kein -> keinen. Prepositions "für" (for) and "ohne" (without) always trigger Akkusativ.',
    grammarExampleGerman: 'Ich suche meinen Schlüssel für den Deutschkurs.',
    grammarExampleEnglish: 'I am looking for my key for the German course.',
    vocabulary: [
      { german: 'der Schlüssel', ipa: '/ˈʃlʏsl̩/', english: 'Key', sentenceGerman: 'Hast du den Schlüssel gesehen?', sentenceEnglish: 'Have you seen the key?' },
      { german: 'brauchen', ipa: '/ˈbʁaʊ̯xn̩/', english: 'To need', sentenceGerman: 'Ich brauche einen neuen Stift.', sentenceEnglish: 'I need a new pen.' },
      { german: 'der Stift', ipa: '/ʃtɪft/', english: 'Pen', sentenceGerman: 'Der Stift liegt ohne Kappe da.', sentenceEnglish: 'The pen is lying there without a cap.' },
      { german: 'kaufen', ipa: '/ˈkaʊ̯fn̩/', english: 'To buy', sentenceGerman: 'Wir kaufen heute frisches Obst.', sentenceEnglish: 'Today we are buying fresh fruit.' },
    ],
    klaraPromptGerman: 'Ich brauche einen Stift für meinen Kurs.',
    quiz: {
      question: 'Choose the right Akkusativ form: "Sie trinkt Kaffee ohne ___ (der) Zucker."',
      options: ['der', 'den', 'dem'],
      correctIndex: 1,
      explanation: '"ohne" always requires Akkusativ; masculine "der Zucker" becomes "den Zucker".',
    },
  },
  {
    title: 'Dativ Case Basics (dem, der, den + n)',
    moduleTag: '4 Cases',
    goalEnglish: 'Use Dativ for indirect recipients and with Dativ prepositions (mit, bei, zu, nach, von, aus).',
    grammarTitle: 'Dativ Changes All Genders',
    grammarRule: 'der/das -> dem, die -> der, Plural -> den + noun-n. Always use Dativ after: mit, nach, aus, zu, von, bei.',
    grammarExampleGerman: 'Ich fahre mit dem Zug nach Hamburg und helfe meiner Freundin.',
    grammarExampleEnglish: 'I travel by train to Hamburg and help my friend.',
    vocabulary: [
      { german: 'der Freund', ipa: '/fʁɔɪ̯nt/', english: 'Friend (male)', sentenceGerman: 'Ich treffe mich mit meinem Freund.', sentenceEnglish: 'I am meeting with my friend.' },
      { german: 'die Freundin', ipa: '/ˈfʁɔɪ̯ndɪn/', english: 'Friend (female)', sentenceGerman: 'Ich schenke der Freundin Blumen.', sentenceEnglish: 'I give flowers to my friend.' },
      { german: 'helfen', ipa: '/ˈhɛlfn̩/', english: 'To help (+Dativ)', sentenceGerman: 'Kannst du dem Mann helfen?', sentenceEnglish: 'Can you help the man?' },
      { german: 'danken', ipa: '/ˈdaŋkn̩/', english: 'To thank (+Dativ)', sentenceGerman: 'Ich danke Ihnen herzlich!', sentenceEnglish: 'I thank you warmly!' },
    ],
    klaraPromptGerman: 'Ich fahre heute mit dem Bus in die Stadt.',
    quiz: {
      question: 'Complete with Dativ: "Ich fahre mit ___ (die) U-Bahn zur Arbeit."',
      options: ['die', 'der', 'dem'],
      correctIndex: 1,
      explanation: 'Feminine "die U-Bahn" shifts to "der U-Bahn" after the Dativ preposition "mit".',
    },
  },
  {
    title: 'Genitiv Overview & Possession (All 4 Cases)',
    moduleTag: '4 Cases',
    goalEnglish: 'Recognize the 4th German case (Genitiv) for ownership and common A1–A2 signs.',
    grammarTitle: 'Nominativ · Akkusativ · Dativ · Genitiv',
    grammarRule: 'Genitiv shows possession ("whose?"): des Mannes / des Kindes (masculine/neuter add -s/-es), der Frau / der Freunde. With names, add -s: Annas Buch.',
    grammarExampleGerman: 'Das ist das Fahrrad meines Bruders. Wegen des Regens bleiben wir hier.',
    grammarExampleEnglish: 'That is my brother’s bicycle. Because of the rain we are staying here.',
    vocabulary: [
      { german: 'das Fahrrad', ipa: '/ˈfaːɐ̯ʁaːt/', english: 'Bicycle', sentenceGerman: 'Das Fahrrad des Nachbarn ist blau.', sentenceEnglish: 'The neighbor’s bicycle is blue.' },
      { german: 'der Nachbar', ipa: '/ˈnaxbaːɐ̯/', english: 'Neighbor', sentenceGerman: 'Unser Nachbar kommt aus München.', sentenceEnglish: 'Our neighbor comes from Munich.' },
      { german: 'wegen', ipa: '/ˈveːɡn̩/', english: 'Because of (+Genitiv)', sentenceGerman: 'Wegen des Wetters nehmen wir ein Taxi.', sentenceEnglish: 'Because of the weather we take a taxi.' },
      { german: 'der Anfang', ipa: '/ˈanfaŋ/', english: 'Beginning', sentenceGerman: 'Am Anfang der Woche lernen wir Grammatik.', sentenceEnglish: 'At the beginning of the week we study grammar.' },
    ],
    klaraPromptGerman: 'Kennst du das Café am Ende der Straße?',
    quiz: {
      question: 'How do you write "Anna’s book" in German (no apostrophe before -s)?',
      options: ['Anna’s Buch', 'Annas Buch', 'Annan Buch'],
      correctIndex: 1,
      explanation: 'German personal names form Genitiv by adding -s directly without an apostrophe: Annas Buch.',
    },
  },
];

const A1_THEMATIC_DAYS: Array<[string, string, string, string, string, string]> = [
  ['Shopping at the Supermarket (Im Supermarkt)', 'Essen & Trinken', 'Plural endings & prices with Euro/Cent', 'Wie viel kosten die Tomaten? Sie kosten zwei Euro.', 'How much do the tomatoes cost? They cost two euros.', 'die Tomate · das Obst'],
  ['Daily Routine & Separable Verbs (Mein Alltag)', 'Daily Life', 'Separable prefixes (aufstehen, einkaufen, fernsehen)', 'Ich stehe jeden Morgen um sieben Uhr auf.', 'I get up at seven o’clock every morning.', 'aufstehen · einkaufen'],
  ['Modal Verbs: können, wollen, müssen', 'Grammar', 'Modal verb in position 2 + infinitive at the end', 'Kannst du morgen um zehn Uhr kommen?', 'Can you come tomorrow at ten o’clock?', 'können · müssen'],
  ['Modal Verbs: dürfen, sollen, möchten', 'Grammar', 'Asking permission & polite wishes', 'Darf ich hier ein Foto machen?', 'May I take a photo here?', 'dürfen · möchten'],
  ['My Apartment & Furniture (Meine Wohnung)', 'Nouns (der/die/das)', 'Rooms & furniture with indefinite articles', 'Die Wohnung hat eine Küche und zwei Zimmer.', 'The apartment has a kitchen and two rooms.', 'die Küche · das Zimmer'],
  ['Asking for Directions in the City', 'Reisen & Orte', 'Imperative polite forms & street landmarks', 'Gehen Sie geradeaus und dann links!', 'Go straight ahead and then left!', 'links · rechts · geradeaus'],
  ['Public Transport: Train, Bus & Tickets', 'Reisen & Orte', 'Verbs fahren, abfahren, ankommen, umsteigen', 'Der Zug nach Köln fährt auf Gleis vier ab.', 'The train to Cologne departs on platform four.', 'der Zug · das Gleis'],
  ['Hobbies & Free Time (Hobbys & Freizeit)', 'Everyday Phrases', 'Adverb "gern" to express likes', 'Am Wochenende spiele ich gern Fußball.', 'On the weekend I like playing football.', 'lesen · schwimmen · kochen'],
  ['Work & Professions (Berufe)', 'Work & Study', 'Masculine/feminine job endings (-in)', 'Meine Tante arbeitet als Ärztin im Krankenhaus.', 'My aunt works as a doctor in the hospital.', 'der Arzt · die Ärztin'],
  ['Colors & Adjectives (Farben & Adjektive)', 'Adjectives', 'Predicate adjectives (unchanged after sein)', 'Der Mantel ist blau und sehr warm.', 'The coat is blue and very warm.', 'groß · klein · neu'],
  ['Clothes & Shopping (Kleidung)', 'Daily Life', 'Demonstratives: dieser / diese / dieses', 'Diese Jacke passt perfekt und gefällt mir.', 'This jacket fits perfectly and pleases me.', 'die Jacke · die Schuhe'],
  ['Body Parts & At the Doctor (Gesundheit)', 'Health', 'Expressing pain with "tut weh" & "haben"', 'Mein Kopf tut weh und ich habe Fieber.', 'My head hurts and I have a fever.', 'der Kopf · der Bauch'],
  ['Booking a Hotel Room (Im Hotel)', 'Reisen & Orte', 'Polite requests with "haben" & check-in', 'Ich habe ein Einzelzimmer mit Frühstück gebucht.', 'I booked a single room with breakfast.', 'das Zimmer · buchen'],
  ['Making Phone Calls & Appointments', 'Everyday Phrases', 'Polite openings & confirming dates', 'Können wir den Termin auf Freitag verschieben?', 'Can we move the appointment to Friday?', 'der Termin · anrufen'],
  ['Prepositions of Location (in, an, auf + Dativ)', 'Grammar', 'Static location ("wo?") uses Dativ', 'Das Handy liegt auf dem Tisch.', 'The mobile phone is lying on the table.', 'auf · in · neben'],
  ['Prepositions of Direction (in, nach, zu)', 'Grammar', 'Countries vs. places (nach Berlin, zur Post)', 'Ich fliege im Juli nach Deutschland.', 'I am flying to Germany in July.', 'nach · zu · in'],
  ['Invitations & Celebrations (Einladungen)', 'Everyday Phrases', 'Accepting and declining invitations politely', 'Vielen Dank für die Einladung! Ich komme gern.', 'Thank you very much for the invitation! I’d love to come.', 'die Party · einladen'],
  ['Writing Short Emails (Formell vs. Informell)', 'Goethe A1 Prep', 'Comma rule & lowercase start after salutation', 'Sehr geehrte Frau Klein, vielen Dank für Ihre E-Mail.', 'Dear Ms. Klein, thank you very much for your email.', 'der Brief · unterschreiben'],
  ['Filling Official Forms (Formular ausfüllen)', 'Goethe A1 Prep', 'Vorname, Nachname, Geburtsdatum, Staatsangehörigkeit', 'Bitte tragen Sie Ihren Geburtsort ein.', 'Please enter your place of birth.', 'der Vorname · die Adresse'],
  ['Past Tense Intro: war & hatte (Präteritum)', 'Grammar', 'Simple past of sein and haben', 'Gestern war das Wetter leider sehr kalt.', 'Yesterday the weather was unfortunately very cold.', 'war · hatte'],
  ['Perfekt Past Tense Basics (haben + ge-...-t)', 'Grammar', 'Regular past participles with haben', 'Ich habe gestern Deutsch gelernt und gekocht.', 'Yesterday I learned German and cooked.', 'gelernt · gekauft'],
  ['Perfekt with sein (Movement Verbs)', 'Grammar', 'gegangen, gefahren, geflogen with sein', 'Wir sind am Sonntag nach München gefahren.', 'On Sunday we traveled to Munich.', 'gefahren · geflogen'],
  ['Negation Review: nicht vs. kein', 'Grammar', 'When to place nicht vs. kein/keine', 'Ich trinke heute keinen Wein und arbeite nicht lange.', 'Today I am not drinking wine and not working long.', 'nicht · kein'],
  ['Imperative: Giving Friendly Tips', 'Grammar', 'du, ihr, and Sie command forms', 'Trinken Sie viel Wasser und schlafen Sie gut!', 'Drink plenty of water and sleep well!', 'komm · lest · sprechen Sie'],
  ['Compound Nouns & Gender Trick', 'Nouns (der/die/das)', 'Last word determines der/die/das gender', 'das Haus + die Tür = die Haustür.', 'house + door = the front door.', 'der Bahnhof · das Frühstück'],
  ['Describing Your Hometown & Country', 'Reisen & Orte', 'Combining adjectives, weather & landmarks', 'Meine Heimatstadt ist bekannt für das gute Essen.', 'My hometown is famous for its good food.', 'die Stadt · der Fluss'],
  ['Restaurants & Dietary Preferences', 'Essen & Trinken', 'Allergies, vegetarian options & tipping', 'Haben Sie auch ein vegetarisches Gericht?', 'Do you also have a vegetarian dish?', 'die Speisekarte · lecker'],
  ['Media, Phone & Internet Basics', 'Daily Life', 'Digital vocabulary & sending messages', 'Hast du das WLAN-Passwort für das Café?', 'Do you have the Wi-Fi password for the café?', 'das Handy · schreiben'],
  ['Nature, Park & Weekend Trips', 'Wetter', 'Outdoor activities & seasons review', 'Im Herbst gehen wir gern im Park spazieren.', 'In autumn we like taking walks in the park.', 'der Baum · der Park'],
  ['Goethe A1 Hören & Lesen Strategy', 'Goethe A1 Prep', 'Spotting keywords, times, prices & traps', 'Achtung auf Gleis acht: Der Zug kommt fünf Minuten später.', 'Attention platform eight: train arrives 5 mins later.', 'die Durchsage · verstehen'],
  ['Goethe A1 Sprechen Simulation (Teil 1–3)', 'Goethe A1 Prep', 'Self-intro, spelling & asking with cards', 'Könnten Sie das Wort bitte buchstabieren?', 'Could you please spell that word?', 'buchstabieren · fragen'],
  ['Day 45 · A1 Complete Review & Exam Readiness', 'Goethe A1 Finale', 'Full A1 synthesis across 4 cases & everyday speech', 'Herzlichen Glückwunsch! Sie sind bereit für Start Deutsch 1.', 'Congratulations! You are ready for Start Deutsch 1.', 'bestehen · feiern'],
];

interface RichTopicSeed {
  title: string;
  moduleTag: string;
  grammarRule: string;
  exDe: string;
  exEn: string;
  vocab1: [string, string, string];
  vocab2: [string, string, string];
  wrongOptions: [string, string];
  explanation: string;
}

const A2_TOPICS_RICH: RichTopicSeed[] = [
  {
    title: 'Perfekt Mastery: Irregular Verbs (gesehen, gesprochen)',
    moduleTag: 'Perfekt Past',
    grammarRule: 'Strong/irregular past participles end in "-en" and often shift the stem vowel (sehen -> gesehen, sprechen -> gesprochen, trinken -> getrunken).',
    exDe: 'Ich habe gestern mit meiner Kollegin über das Projekt gesprochen.',
    exEn: 'Yesterday I spoke with my colleague about the project.',
    vocab1: ['gesprochen', '/ɡəˈʃpʁɔxn̩/', 'Spoken (sprechen)'],
    vocab2: ['gesehen', '/ɡəˈzeːən/', 'Seen (sehen)'],
    wrongOptions: [
      'Ich habe gestern mit meiner Kollegin gesprecht.',
      'Ich bin gestern über das Projekt gesprochen.',
    ],
    explanation: '"sprechen" takes auxiliary "haben" and irregular participle "gesprochen" (not gesprecht).',
  },
  {
    title: 'Perfekt with Separable & -ieren Verbs',
    moduleTag: 'Perfekt Past',
    grammarRule: 'Separable verbs put "-ge-" between prefix and stem (aufgeräumt, eingekauft). Verbs ending in "-ieren" never add "ge-" (reserviert, studiert).',
    exDe: 'Wir haben das Hotelzimmer schon gestern telefonisch reserviert.',
    exEn: 'We already reserved the hotel room by phone yesterday.',
    vocab1: ['reservieren', '/ʁezɛʁˈviːʁən/', 'To reserve (Partizip: reserviert)'],
    vocab2: ['einkaufen', '/ˈaɪ̯nkaʊ̯fn̩/', 'To shop (Partizip: eingekauft)'],
    wrongOptions: [
      'Wir haben das Zimmer schon gestern gereserviert.',
      'Wir haben gestern eingekaufen im Supermarkt.',
    ],
    explanation: 'Verbs ending in "-ieren" (like reservieren) never take the "ge-" prefix in Perfekt.',
  },
  {
    title: 'Reflexive Verbs (sich freuen, sich beeilen)',
    moduleTag: 'Grammar',
    grammarRule: 'Reflexive pronouns match the subject: ich -> mich/mir, du -> dich/dir, er/sie/wir/Sie -> sich.',
    exDe: 'Ich freue mich sehr auf unseren Ausflug am Wochenende.',
    exEn: 'I am really looking forward to our trip on the weekend.',
    vocab1: ['sich freuen auf', '/fʁɔɪ̯ən/', 'To look forward to (+Akk)'],
    vocab2: ['sich beeilen', '/bəˈʔaɪ̯lən/', 'To hurry up'],
    wrongOptions: [
      'Ich freue sich sehr auf unseren Ausflug.',
      'Du freust mich sehr auf das Wochenende.',
    ],
    explanation: 'First-person singular "ich" always pairs with "mich" in Akkusativ reflexive verbs: ich freue mich.',
  },
  {
    title: 'Subordinate Clauses with "weil" & "da" (Because)',
    moduleTag: 'Connectors',
    grammarRule: 'Subordinating conjunctions like "weil" send the conjugated verb straight to the end of the subordinate clause.',
    exDe: 'Ich lerne intensiv Deutsch, weil ich in Hamburg arbeiten möchte.',
    exEn: 'I am studying German intensively because I want to work in Hamburg.',
    vocab1: ['weil', '/vaɪ̯l/', 'Because (verb at end)'],
    vocab2: ['intensiv', '/ɪntɛnˈziːf/', 'Intensive / intensively'],
    wrongOptions: [
      'Ich lerne Deutsch, weil ich möchte in Hamburg arbeiten.',
      'Ich lerne Deutsch, weil in Hamburg ich arbeite.',
    ],
    explanation: 'After "weil", the conjugated modal verb "möchte" moves to the very end: "...arbeiten möchte".',
  },
  {
    title: 'Subordinate Clauses with "dass" & "ob"',
    moduleTag: 'Connectors',
    grammarRule: 'Use "dass" (that) for facts/thoughts and "ob" (whether/if) for indirect yes/no questions; both send the verb to the end.',
    exDe: 'Ich hoffe, dass der ICE heute pünktlich in Frankfurt ankommt.',
    exEn: 'I hope that the ICE arrives in Frankfurt on time today.',
    vocab1: ['hoffen', '/ˈhɔfn̩/', 'To hope'],
    vocab2: ['pünktlich', '/ˈpʏŋktlɪç/', 'Punctual / on time'],
    wrongOptions: [
      'Ich hoffe, dass der ICE ankommt heute pünktlich.',
      'Ich weiß nicht, wenn der Zug abfährt.',
    ],
    explanation: '"dass" kicks the conjugated verb "ankommt" to final position, and indirect yes/no uses "ob" (not wenn).',
  },
  {
    title: 'Conditionals & Time: "wenn" vs. "als"',
    moduleTag: 'Connectors',
    grammarRule: 'Use "wenn" for repeated/present/future conditions, and "als" strictly for a single completed event in the past.',
    exDe: 'Als ich zehn Jahre alt war, besuchte ich zum ersten Mal Berlin.',
    exEn: 'When I was ten years old, I visited Berlin for the first time.',
    vocab1: ['als', '/als/', 'When (single past event)'],
    vocab2: ['wenn', '/vɛn/', 'If / whenever'],
    wrongOptions: [
      'Wenn ich zehn Jahre alt war, besuchte ich Berlin.',
      'Als es morgen regnet, bleiben wir zu Hause.',
    ],
    explanation: 'A one-time state in the past ("when I was ten") requires "als", whereas future/general conditions take "wenn".',
  },
  {
    title: 'Comparatives & Superlatives (schneller, am besten)',
    moduleTag: 'Adjectives',
    grammarRule: 'Form comparatives with "-er + als" (besser als, schneller als) and equality with "so ... wie". Many short vowels take umlaut (alt -> älter).',
    exDe: 'Der Schnellzug fährt deutlich schneller als der Regionalbus.',
    exEn: 'The express train travels noticeably faster than the regional bus.',
    vocab1: ['besser als', '/ˈbɛsɐ als/', 'Better than (irregular gut)'],
    vocab2: ['am liebsten', '/am ˈliːpstn̩/', 'Best / favorite (gern)'],
    wrongOptions: [
      'Der Schnellzug fährt schneller wie der Bus.',
      'Dieses Hotel ist mehr gut als das andere.',
    ],
    explanation: 'Standard German comparisons use "als" (never "wie" or "mehr gut") after "-er" forms.',
  },
  {
    title: 'Adjective Endings after Definite Articles (der/die/das)',
    moduleTag: 'Adjectives',
    grammarRule: 'After der/die/das, adjectives take either "-e" (Nominativ sg. & Akk. f/n) or "-en" (masculine Akk., all Dativ/Genitiv, all Plural).',
    exDe: 'Ich trage im Herbst am liebsten den warmen blauen Mantel.',
    exEn: 'In autumn I most like wearing the warm blue coat.',
    vocab1: ['der Mantel', '/ˈmantl̩/', 'Coat'],
    vocab2: ['bequem', '/bəˈkveːm/', 'Comfortable'],
    wrongOptions: [
      'Ich trage heute der warme blaue Mantel.',
      'Ich trage heute den warmee blau Mantel.',
    ],
    explanation: 'After masculine Akkusativ "den", all preceding adjectives take "-en": den warmen blauen Mantel.',
  },
  {
    title: 'Präteritum of Modal Verbs (musste, konnte, wollte)',
    moduleTag: 'Past Tense',
    grammarRule: 'In spoken and written German, modal verbs prefer Präteritum (ich musste, du konntest, wir wollten) — drop the umlaut on müssen/können/dürfen.',
    exDe: 'Gestern musste ich leider zwei Stunden länger im Büro bleiben.',
    exEn: 'Yesterday I unfortunately had to stay two hours longer at the office.',
    vocab1: ['musste', '/ˈmʊstə/', 'Had to (Präteritum müssen)'],
    vocab2: ['konnte', '/ˈkɔntə/', 'Could (Präteritum können)'],
    wrongOptions: [
      'Gestern müßte ich im Büro bleiben.',
      'Gestern habe ich im Büro bleiben gemusst.',
    ],
    explanation: 'Simple past of müssen has no umlaut: "ich musste".',
  },
  {
    title: 'Wechselpräpositionen (Wo? Dativ vs. Wohin? Akkusativ)',
    moduleTag: '4 Cases',
    grammarRule: 'Nine prepositions (in, an, auf, unter, über, vor, hinter, neben, zwischen) take Akkusativ for movement/direction (wohin?) and Dativ for static position (wo?).',
    exDe: 'Ich stelle die Tasse auf den Tisch. Jetzt steht sie auf dem Tisch.',
    exEn: 'I put the cup onto the table. Now it is standing on the table.',
    vocab1: ['stellen / stehen', '/ˈʃtɛlən/', 'To place upright / to stand'],
    vocab2: ['legen / liegen', '/ˈleːɡn̩/', 'To lay flat / to lie'],
    wrongOptions: [
      'Ich stelle die Tasse auf dem Tisch.',
      'Die Tasse steht jetzt auf den Tisch.',
    ],
    explanation: 'Movement toward a target ("stellen wohin?") uses Akkusativ ("auf den Tisch"); resting location ("stehen wo?") uses Dativ ("auf dem Tisch").',
  },
  {
    title: 'Polite Konjunktiv II (könnte, hätte, würde)',
    moduleTag: 'Politeness',
    grammarRule: 'Use würde + Infinitiv, könnte, or hätte to soften requests, give advice, or imagine polite scenarios.',
    exDe: 'Könnten Sie mir bitte den Weg zum Hauptbahnhof erklären?',
    exEn: 'Could you please explain the way to the main station to me?',
    vocab1: ['könnten Sie', '/ˈkœntn̩ ziː/', 'Could you (polite)'],
    vocab2: ['hätte gern', '/ˈhɛtə ɡɛʁn/', 'Would like to have'],
    wrongOptions: [
      'Kannst Sie mir den Weg erklären?',
      'Können Sie mir bitte erklärst?',
    ],
    explanation: 'Polite formal Konjunktiv II pairs "Könnten Sie" with the infinitive at the end.',
  },
  {
    title: 'Relative Clauses (Nominativ & Akkusativ)',
    moduleTag: 'Syntax',
    grammarRule: 'Relative pronouns match the noun’s gender/number, while their case comes from their role inside the relative clause.',
    exDe: 'Das ist der Kollege, den ich dir gestern vorgestellt habe.',
    exEn: 'That is the colleague whom I introduced to you yesterday.',
    vocab1: ['vorstellen', '/ˈfoːɐ̯ʃtɛlən/', 'To introduce'],
    vocab2: ['die Abteilung', '/apˈtaɪ̯lʊŋ/', 'Department'],
    wrongOptions: [
      'Das ist der Kollege, der ich dir gestern vorgestellt habe.',
      'Das ist der Kollege, wer ich vorgestellt habe.',
    ],
    explanation: '"der Kollege" is masculine, and inside the clause he is the direct object ("I introduced him") -> Akkusativ "den".',
  },
  {
    title: 'Housing Search & Renting a Flat (Wohnungssuche)',
    moduleTag: 'Daily Life',
    grammarRule: 'Distinguish Kaltmiete (base rent) from Warmmiete (rent with utilities) and Nebenkosten (operating fees).',
    exDe: 'Die Warmmiete beträgt achthundert Euro inklusive Heizung.',
    exEn: 'The warm rent amounts to eight hundred euros including heating.',
    vocab1: ['die Warmmiete', '/ˈvaʁmˌmiːtə/', 'Rent including utilities'],
    vocab2: ['besichtigen', '/bəˈzɪçtɪɡn̩/', 'To view / inspect a flat'],
    wrongOptions: [
      'Die Warmmiete sind achthundert Euro.',
      'Wir wollen die Wohnung besichtigt.',
    ],
    explanation: 'Singular "die Warmmiete" takes singular verb "beträgt" or "ist".',
  },
  {
    title: 'Health, Pharmacy & Medical Appointments',
    moduleTag: 'Health',
    grammarRule: 'Explain symptoms clearly ("Mir ist schwindelig", "Ich habe Halsschmerzen") and follow dosage instructions.',
    exDe: 'Nehmen Sie diese Tabletten zweimal täglich nach dem Essen ein.',
    exEn: 'Take these tablets twice daily after eating.',
    vocab1: ['das Rezept', '/ʁeˈt͡sɛpt/', 'Prescription / recipe'],
    vocab2: ['die Apotheke', '/apoˈteːkə/', 'Pharmacy'],
    wrongOptions: [
      'Nehmen Sie diese Tabletten zweimal nach das Essen.',
      'Sie müssen die Tabletten einnimmt.',
    ],
    explanation: '"nach" always governs Dativ: "nach dem Essen".',
  },
  {
    title: 'Goethe & telc A2 Writing & Speaking Finale',
    moduleTag: 'Exam Prep',
    grammarRule: 'Combine Perfekt, weil/dass/wenn clauses, and polite Konjunktiv II questions to reach top A2 scores.',
    exDe: 'Vielen Dank für deine Einladung! Wenn ich Zeit habe, komme ich sehr gern.',
    exEn: 'Thank you very much for your invitation! If I have time, I will gladly come.',
    vocab1: ['die Einladung', '/ˈaɪ̯nlaːdʊŋ/', 'Invitation'],
    vocab2: ['sich bedanken für', '/bəˈdaŋkn̩/', 'To say thank you for'],
    wrongOptions: [
      'Wenn ich habe Zeit, komme ich gern.',
      'Vielen Dank wegen deine Einladung.',
    ],
    explanation: 'After "wenn", verb "habe" goes to the end of the clause, pushing main verb "komme" right after the comma.',
  },
];

const UPPER_LEVEL_TOPICS: Record<'B1' | 'B2' | 'C1' | 'C2', RichTopicSeed[]> = {
  B1: [
    {
      title: 'Expressing Opinions & Arguments (Meinung äußern)',
      moduleTag: 'Discourse',
      grammarRule: 'Use structured openers like "Meiner Ansicht nach..." or "Ich bin davon überzeugt, dass..." (verb in Position 2 after prepositional openers).',
      exDe: 'Meiner Ansicht nach sollte man den öffentlichen Nahverkehr stärker fördern.',
      exEn: 'In my view, public local transit should be promoted more strongly.',
      vocab1: ['meiner Ansicht nach', '/ˈmaɪ̯nɐ ˈanzɪçt naːx/', 'In my opinion'],
      vocab2: ['fördern', '/ˈfœʁdɐn/', 'To promote / support'],
      wrongOptions: [
        'Meiner Ansicht nach man sollte Nahverkehr fördern.',
        'Ich bin überzeugt, dass man fördert sollte.',
      ],
      explanation: '"Meiner Ansicht nach" occupies Position 1, so conjugated "sollte" must follow in Position 2.',
    },
    {
      title: 'Passive Voice (Vorgangspassiv: wird gemacht)',
      moduleTag: 'Grammar',
      grammarRule: 'Present passive = conjugated "werden" + Partizip II at the end. Agent ("by whom") uses "von + Dativ".',
      exDe: 'Das neue Projekt wird nächste Woche von unserem Team präsentiert.',
      exEn: 'The new project will be presented by our team next week.',
      vocab1: ['präsentieren', '/pʁɛzɛnˈtiːʁən/', 'To present'],
      vocab2: ['entwickeln', '/ɛntˈvɪkl̩n/', 'To develop'],
      wrongOptions: [
        'Das Projekt wird von unserem Team präsentieren.',
        'Das Projekt ist nächste Woche von uns präsentiert werden.',
      ],
      explanation: 'Vorgangspassiv requires "werden" + Partizip II ("präsentiert"), and "von" takes Dativ ("unserem Team").',
    },
    {
      title: 'Relative Clauses with Prepositions (mit der / über den)',
      moduleTag: 'Syntax',
      grammarRule: 'Place the preposition directly before the relative pronoun; the preposition determines the pronoun’s case.',
      exDe: 'Die Kollegin, mit der ich eng zusammenarbeite, kommt aus Wien.',
      exEn: 'The colleague with whom I work closely comes from Vienna.',
      vocab1: ['zusammenarbeiten', '/t͡suˈzamənˌʔaʁbaɪ̯tn̩/', 'To collaborate'],
      vocab2: ['zuverlässig', '/ˈt͡suːfɛɐ̯ˌlɛsɪç/', 'Reliable'],
      wrongOptions: [
        'Die Kollegin, mit die ich arbeite, kommt aus Wien.',
        'Die Kollegin, mit wem ich arbeite, kommt aus Wien.',
      ],
      explanation: 'Preposition "mit" demands Dativ; feminine singular relative pronoun in Dativ is "der".',
    },
    {
      title: 'Final Infinitive Clauses (um ... zu & damit)',
      moduleTag: 'Syntax',
      grammarRule: 'Same subject -> "um ... zu + Infinitiv". Different subjects -> "damit + conjugated verb at end".',
      exDe: 'Ich übe jeden Tag aktiv Deutsch, um die B1-Prüfung sicher zu bestehen.',
      exEn: 'I actively practice German every day in order to pass the B1 exam confidently.',
      vocab1: ['bestehen', '/bəˈʃteːən/', 'To pass (an exam)'],
      vocab2: ['das Ziel', '/t͡siːl/', 'Goal / aim'],
      wrongOptions: [
        'Ich übe täglich, für die B1-Prüfung bestehen.',
        'Ich übe täglich, um bestehen die Prüfung.',
      ],
      explanation: 'Purpose infinitives take "um" + object + "zu + infinitive" ("um ... zu bestehen").',
    },
    {
      title: 'Past Narrative: Präteritum & Plusquamperfekt (nachdem)',
      moduleTag: 'Narrative',
      grammarRule: 'After "nachdem", use Plusquamperfekt (hatte/war + Partizip II) for the earlier action before Präteritum in the main clause.',
      exDe: 'Nachdem wir in Ruhe gefrühstückt hatten, gingen wir durch die Altstadt.',
      exEn: 'After we had eaten breakfast in peace, we walked through the old town.',
      vocab1: ['nachdem', '/naːxˈdeːm/', 'After (sequence of past tenses)'],
      vocab2: ['die Altstadt', '/ˈaltʃtat/', 'Historic old town'],
      wrongOptions: [
        'Nachdem wir frühstückten, wir gingen in die Stadt.',
        'Nachdem wir haben gefrühstückt, gingen wir raus.',
      ],
      explanation: 'With a Präteritum main clause ("gingen"), "nachdem" pairs with Plusquamperfekt ("gefrühstückt hatten").',
    },
    {
      title: 'Two-Part Connectors (obwohl vs. trotzdem)',
      moduleTag: 'Connectors',
      grammarRule: '"obwohl" introduces a subordinate clause (verb at end); "trotzdem" starts a main clause (verb in Position 2).',
      exDe: 'Obwohl es stark regnete, machten wir am Nachmittag eine Radtour.',
      exEn: 'Although it was raining heavily, we went on a bike tour in the afternoon.',
      vocab1: ['obwohl', '/ɔpˈvoːl/', 'Although (subordinate)'],
      vocab2: ['trotzdem', '/ˈtʁɔt͡sdeːm/', 'Nevertheless (main clause)'],
      wrongOptions: [
        'Obwohl es regnete stark, wir machten eine Radtour.',
        'Es regnete stark, obwohl gingen wir spazieren.',
      ],
      explanation: '"Obwohl es stark regnete" acts as Position 1, so the main clause immediately starts with verb "machten".',
    },
  ],
  B2: [
    {
      title: 'Double Connectors (je ... desto / sowohl ... als auch)',
      moduleTag: 'Connectors',
      grammarRule: '"je" uses subordinate word order (verb last), while "desto/umso" puts the comparative adjective + verb immediately at the front.',
      exDe: 'Je häufiger man frei spricht, desto sicherer wird man im Beruf.',
      exEn: 'The more frequently one speaks freely, the more confident one becomes at work.',
      vocab1: ['je ... desto', '/jeː ... ˈdɛsto/', 'The more ... the more'],
      vocab2: ['sowohl ... als auch', '/zoˈvoːl ... als aʊ̯x/', 'Both ... and'],
      wrongOptions: [
        'Je häufiger spricht man, desto man wird sicherer.',
        'Je mehr man übt, desto sicherer man wird.',
      ],
      explanation: '"Je"-clause places verb at the end ("spricht"); "desto"-clause places comparative + conjugated verb ("desto sicherer wird man").',
    },
    {
      title: 'Workplace & Academic Presentations',
      moduleTag: 'Career B2',
      grammarRule: 'Signpost presentations cleanly: "Zunächst möchte ich auf ... eingehen", "Zusammenfassend lässt sich sagen".',
      exDe: 'Im Folgenden möchte ich auf drei wesentliche Aspekte des Wandels eingehen.',
      exEn: 'In the following, I would like to address three essential aspects of the change.',
      vocab1: ['eingehen auf (+Akk)', '/ˈaɪ̯nɡeːən/', 'To address / go into'],
      vocab2: ['wesentlich', '/ˈveːzn̩tlɪç/', 'Essential / fundamental'],
      wrongOptions: [
        'Im Folgenden möchte ich über drei Aspekte eingehen.',
        'Ich gehe auf drei wesentliche Aspekte ein möchte.',
      ],
      explanation: 'The fixed prepositional verb is "eingehen auf + Akkusativ".',
    },
    {
      title: 'Nominalization & Formal Style (Nominalstil)',
      moduleTag: 'Style',
      grammarRule: 'Turn verbs into capitalized nouns with prepositions like nach, bei, während, trotz, or infolge (+Genitiv/Dativ).',
      exDe: 'Nach erfolgreichem Abschluss des Kurses erhalten Sie ein offizielles Zertifikat.',
      exEn: 'Upon successful completion of the course, you receive an official certificate.',
      vocab1: ['der Abschluss', '/ˈapʃlʊs/', 'Completion / graduation'],
      vocab2: ['die Voraussetzung', '/foˈʁaʊ̯szɛt͡sʊŋ/', 'Prerequisite'],
      wrongOptions: [
        'Nach erfolgreiches Abschluss des Kurses erhalten Sie es.',
        'Nach dem Abschluss der Kurs bekommen Sie ein Zertifikat.',
      ],
      explanation: '"nach" takes Dativ ("erfolgreichem Abschluss"), followed by Genitiv ("des Kurses").',
    },
    {
      title: 'Konjunktiv II Past (hätte gemacht, wäre gewesen)',
      moduleTag: 'Grammar',
      grammarRule: 'Express unreal past regrets or hypotheses with hätte/wäre + Partizip II (plus modal double infinitive when needed).',
      exDe: 'An deiner Stelle hätte ich dieses vielseitige Angebot sofort angenommen.',
      exEn: 'In your place, I would have accepted this versatile offer immediately.',
      vocab1: ['annehmen', '/ˈanneːmən/', 'To accept / assume'],
      vocab2: ['bedauern', '/bəˈdaʊ̯ɐn/', 'To regret'],
      wrongOptions: [
        'An deiner Stelle würde ich das Angebot angenommen.',
        'An deiner Stelle hätte ich das Angebot annehmen.',
      ],
      explanation: 'Unreal past uses "hätte" + Partizip II ("hätte ... angenommen"), not "würde + Partizip II".',
    },
    {
      title: 'Nuanced Debate & Counterarguments',
      moduleTag: 'Discourse',
      grammarRule: 'Balance arguments with einerseits ... andererseits, dennoch, or wenngleich.',
      exDe: 'Einerseits bietet Homeoffice Flexibilität, andererseits erschwert es spontanen Austausch.',
      exEn: 'On one hand remote work offers flexibility; on the other hand it complicates spontaneous exchange.',
      vocab1: ['einerseits ... andererseits', '/ˈaɪ̯nɐzaɪ̯ts/', 'On one hand ... on the other'],
      vocab2: ['der Austausch', '/ˈaʊ̯staʊ̯ʃ/', 'Exchange / dialogue'],
      wrongOptions: [
        'Einerseits Homeoffice bietet Flexibilität, andererseits es ist schwer.',
        'Andererseits bietet es Flexibilität, einerseits Risiko.',
      ],
      explanation: 'Both "einerseits" and "andererseits" trigger subject-verb inversion when placed at the start of main clauses.',
    },
  ],
  C1: [
    {
      title: 'Scientific & Policy Discourse (TestDaF Focus)',
      moduleTag: 'Academic',
      grammarRule: 'Combine precise noun compounds, Zustandspassiv/Passiversatz (lässt sich + Infinitiv), and academic collocations.',
      exDe: 'Die Wechselwirkung zwischen Klimaschutz und Innovation ist empirisch belegt.',
      exEn: 'The interplay between climate protection and innovation is empirically documented.',
      vocab1: ['die Wechselwirkung', '/ˈvɛksl̩ˌvɪʁkʊŋ/', 'Interaction / interplay'],
      vocab2: ['empirisch belegt', '/ɛmˈpiːʁɪʃ bəˈleːkt/', 'Empirically proven'],
      wrongOptions: [
        'Die Wechselwirkung zwischen Klimaschutz und Innovation sind belegt.',
        'Die empirische Belegung zwischen Klimaschutz belegt ist.',
      ],
      explanation: 'Singular head noun "die Wechselwirkung" agrees with singular verb "ist ... belegt".',
    },
    {
      title: 'Extended Participial Attributes (Partizipialattribute)',
      moduleTag: 'Syntax',
      grammarRule: 'Pack relative clauses concisely between the article and noun using Partizip I (-end = active) or Partizip II (= passive/completed).',
      exDe: 'Die vom Ausschuss vorgeschlagenen Reformen treten im kommenden Quartal in Kraft.',
      exEn: 'The reforms proposed by the committee take effect in the coming quarter.',
      vocab1: ['in Kraft treten', '/ɪn kʁaft ˈtʁeːtn̩/', 'To take effect / come into force'],
      vocab2: ['unabdingbar', '/ʊnʔapˈdɪŋbaːɐ̯/', 'Indispensable'],
      wrongOptions: [
        'Die vom Ausschuss vorschlagenden Reformen wurden schon beschlossen.',
        'Die von Ausschuss vorgeschlagene Reformen treten in Kraft.',
      ],
      explanation: 'Completed passive action uses Partizip II ("vorgeschlagenen") with plural "-en" ending.',
    },
    {
      title: 'Modal Particles (doch, halt, eben, eigentlich)',
      moduleTag: 'Nuance',
      grammarRule: 'Unstressed modal particles carry speaker attitude in the middle field (Mittefeld) after pronouns and before focus elements.',
      exDe: 'Das ist doch genau der Gedanke, den wir vorhin ausführlich erörtert haben!',
      exEn: 'That is after all the exact thought we discussed in detail earlier!',
      vocab1: ['erörtern', '/ɛɐ̯ˈʔœʁtɐn/', 'To discuss thoroughly / debate'],
      vocab2: ['allerdings', '/alɐˈdɪŋs/', 'However / admittedly'],
      wrongOptions: [
        'Doch das ist genau der Gedanke wir haben erörtert.',
        'Das doch ist genau der Punkt vorhin.',
      ],
      explanation: 'Modal particle "doch" follows the conjugated verb in the middle field rather than starting a declarative clause.',
    },
    {
      title: 'Konjunktiv I Reported Speech (sei, habe, könne)',
      moduleTag: 'Journalism',
      grammarRule: 'Use Konjunktiv I (es sei, sie habe, man müsse) to attribute statements objectively without adopting them; fall back to Konjunktiv II when identical to Indikativ.',
      exDe: 'Die Sprecherin betonte, der Entwurf sei noch nicht abschließend beraten.',
      exEn: 'The spokesperson emphasized that the draft had not yet been conclusively deliberated.',
      vocab1: ['abschließend', '/ˈapʃliːsn̩t/', 'Conclusively / finally'],
      vocab2: ['der Entwurf', '/ɛntˈvʊʁf/', 'Draft / blueprint'],
      wrongOptions: [
        'Die Sprecherin betonte, der Entwurf wäre nicht beraten ist.',
        'Die Sprecherin betonte, dass der Entwurf sei fertig.',
      ],
      explanation: 'In V2 indirect speech, omit "dass" and keep Konjunktiv I "sei" in second position.',
    },
  ],
  C2: [
    {
      title: 'Diplomatic Tact & Idiomatic Precision',
      moduleTag: 'Mastery',
      grammarRule: 'Deploy nuanced idioms, nominal-verb phrases (Funktionsverbgefüge), and register-appropriate tone seamlessly.',
      exDe: 'Diese heikle Verhandlung erfordert ein Höchstmaß an Fingerspitzengefühl.',
      exEn: 'This delicate negotiation demands the highest degree of diplomatic tact.',
      vocab1: ['das Fingerspitzengefühl', '/ˈfɪŋɐʃpɪt͡sn̩ɡəˌfyːl/', 'Tact / intuitive finesse'],
      vocab2: ['heikel', '/ˈhaɪ̯kl̩/', 'Delicate / sensitive'],
      wrongOptions: [
        'Diese Verhandlung fordert ein Fingerspitzengefühl zu machen.',
        'Mit viel Fingerspitzengefühl diese Verhandlung erfordert.',
      ],
      explanation: '"Fingerspitzengefühl" pairs naturally with "erfordern" and "ein Höchstmaß an".',
    },
    {
      title: 'Elevated Connectors (nichtsdestotrotz, ungeachtet dessen)',
      moduleTag: 'Rhetoric',
      grammarRule: 'Academic and legal prose uses prepositional connectors with Genitiv like "ungeachtet + Genitiv" and elevated adverbs.',
      exDe: 'Ungeachtet erheblicher Bedenken ließ sich ein tragfähiger Kompromiss erzielen.',
      exEn: 'Regardless of considerable reservations, a viable compromise could be achieved.',
      vocab1: ['tragfähig', '/ˈtʁaːkfɛːɪç/', 'Viable / sustainable'],
      vocab2: ['ungeachtet (+Gen)', '/ˈʊnɡəʔaxtət/', 'Regardless / notwithstanding'],
      wrongOptions: [
        'Ungeachtet erheblichen Bedenken, ein Kompromiss ließ sich erzielen.',
        'Nichtsdestotrotz dem Problem wurde gelöst.',
      ],
      explanation: '"Ungeachtet" governs Genitiv ("erheblicher Bedenken") and occupies Position 1 before verb "ließ".',
    },
    {
      title: 'Literary Register & Metaphorical Fluency',
      moduleTag: 'Culture',
      grammarRule: 'Distinguish elevated poetic/literary style (Präteritum narrative, Genitiv attributes, figurative compounds) from colloquial speech.',
      exDe: 'Der Roman fängt den widersprüchlichen Zeitgeist jener Epoche eindringlich ein.',
      exEn: 'The novel vividly captures the contradictory zeitgeist of that era.',
      vocab1: ['eindringlich', '/ˈaɪ̯ndʁɪŋlɪç/', 'Vividly / insistently'],
      vocab2: ['widersprüchlich', '/ˈviːdɐʃpʁʏçlɪç/', 'Contradictory'],
      wrongOptions: [
        'Der Roman fängt ein den Zeitgeist von jene Epoche.',
        'Jener Epoche Zeitgeist eindringlich der Roman fängt.',
      ],
      explanation: 'Separable verb "einfangen" puts prefix "ein" at the end while "jener Epoche" forms a Genitiv attribute.',
    },
    {
      title: 'Executive Critique & Essay Synthesis',
      moduleTag: 'Exam C2',
      grammarRule: 'Synthesize multi-clause arguments clearly using participial constructions, Konjunktiv, and precise Genitiv prepositions.',
      exDe: 'Unter Berücksichtigung sämtlicher Gesichtspunkte erweist sich die These als stichhaltig.',
      exEn: 'Taking all viewpoints into account, the thesis proves sound and compelling.',
      vocab1: ['stichhaltig', '/ˈʃtɪçhaltɪç/', 'Sound / valid (argument)'],
      vocab2: ['sich erweisen als', '/ɛɐ̯ˈvaɪ̯zn̩/', 'To prove to be'],
      wrongOptions: [
        'Unter Berücksichtigung alle Gesichtspunkte erweist die These stichhaltig.',
        'Die These beweist sich als stichhaltig nach Berücksichtigung.',
      ],
      explanation: '"sich erweisen als" is reflexive and pairs with the Genitiv plural phrase "sämtlicher Gesichtspunkte".',
    },
  ],
};

function buildDayFromTopic(
  level: CourseLevelId,
  dayNumber: number,
  topic: DaySeedTemplate,
): CourseDayLesson {
  return {
    day: dayNumber,
    level,
    week: Math.ceil(dayNumber / 7),
    title: topic.title,
    moduleTag: topic.moduleTag,
    estimatedMinutes: dayNumber === 1 ? 18 : 15,
    goalEnglish: topic.goalEnglish,
    grammarTitle: topic.grammarTitle,
    grammarRule: topic.grammarRule,
    grammarExampleGerman: topic.grammarExampleGerman,
    grammarExampleEnglish: topic.grammarExampleEnglish,
    vocabulary: topic.vocabulary,
    includesAlphabetBoard: level === 'A1' && dayNumber === 1,
    includesNumbersBoard: level === 'A1' && dayNumber === 1,
    klaraPromptGerman: topic.klaraPromptGerman,
    quiz: topic.quiz,
  };
}

function buildGeneratedCourse(
  level: CourseLevelId,
  timelineMonths: CourseTimelineMonths = 2,
): CourseDayLesson[] {
  const totalDays = getEffectiveCourseDays(level, timelineMonths);

  if (level === 'A1') {
    const days: CourseDayLesson[] = [];
    for (let d = 1; d <= totalDays; d++) {
      if (d <= A1_CORE_DAYS.length) {
        days.push(buildDayFromTopic('A1', d, A1_CORE_DAYS[d - 1]));
      } else {
        const theme = A1_THEMATIC_DAYS[(d - A1_CORE_DAYS.length - 1) % A1_THEMATIC_DAYS.length];
        const [title, moduleTag, grammarRule, exDe, exEn, vocabPair] = theme;
        const [w1, w2 = 'Deutsch'] = vocabPair.split('·').map((s) => s.trim());
        days.push({
          day: d,
          level: 'A1',
          week: Math.ceil(d / 7),
          title,
          moduleTag,
          estimatedMinutes: 15,
          goalEnglish: `Build active A1 confidence in ${moduleTag.toLowerCase()} with spoken sentence rhythm and practical vocabulary.`,
          grammarTitle: title,
          grammarRule,
          grammarExampleGerman: exDe,
          grammarExampleEnglish: exEn,
          vocabulary: [
            {
              german: w1,
              ipa: '/ˈdɔɪ̯tʃ/',
              english: `Key focus term (${moduleTag})`,
              sentenceGerman: exDe,
              sentenceEnglish: exEn,
            },
            {
              german: w2,
              ipa: '/ˈvɔʁtʃat͡s/',
              english: 'Companion A1 expression',
              sentenceGerman: `Ich übe heute „${w2}“ im Kontext.`,
              sentenceEnglish: `Today I practice "${w2}" in context.`,
            },
          ],
          klaraPromptGerman: exDe,
          quiz: {
            question: `Which German sentence accurately applies today's "${title}" pattern?`,
            options: [exDe, 'Ich heute lernen nicht Wort.', 'Gestern du geht morgen.'],
            correctIndex: 0,
            explanation: grammarRule,
          },
        });
      }
    }
    return days;
  }

  const seedPool = level === 'A2' ? A2_TOPICS_RICH : UPPER_LEVEL_TOPICS[level];
  const days: CourseDayLesson[] = [];
  for (let d = 1; d <= totalDays; d++) {
    const idx =
      level === 'A2'
        ? Math.min(
            seedPool.length - 1,
            Math.floor(((d - 1) / totalDays) * seedPool.length),
          )
        : (d - 1) % seedPool.length;
    const topic = seedPool[idx];
    const isRepeat =
      level === 'A2'
        ? d > 1 && idx === Math.floor(((d - 2) / totalDays) * seedPool.length)
        : Math.floor((d - 1) / seedPool.length) > 0;
    const cycleLabel =
      level === 'A2'
        ? isRepeat
          ? `${topic.title} — Applied Dialogue`
          : topic.title
        : isRepeat
          ? `${topic.title} · Unit ${Math.floor((d - 1) / seedPool.length) + 1}`
          : topic.title;

    // Rotate correct answer position deterministically per day
    const correctIndex = d % 3;
    const options =
      correctIndex === 0
        ? [topic.exDe, topic.wrongOptions[0], topic.wrongOptions[1]]
        : correctIndex === 1
          ? [topic.wrongOptions[0], topic.exDe, topic.wrongOptions[1]]
          : [topic.wrongOptions[0], topic.wrongOptions[1], topic.exDe];

    days.push({
      day: d,
      level,
      week: Math.ceil(d / 7),
      title: cycleLabel,
      moduleTag: topic.moduleTag,
      estimatedMinutes: level === 'A2' ? 18 : 20,
      goalEnglish: `Master ${level} ${topic.moduleTag.toLowerCase()} through "${topic.title}".`,
      grammarTitle: cycleLabel,
      grammarRule: topic.grammarRule,
      grammarExampleGerman: topic.exDe,
      grammarExampleEnglish: topic.exEn,
      vocabulary: [
        {
          german: topic.vocab1[0],
          ipa: topic.vocab1[1],
          english: topic.vocab1[2],
          sentenceGerman: topic.exDe,
          sentenceEnglish: topic.exEn,
        },
        {
          german: topic.vocab2[0],
          ipa: topic.vocab2[1],
          english: topic.vocab2[2],
          sentenceGerman: `Im ${level}-Kurs trainieren wir „${topic.vocab2[0]}“ gezielt im Satz.`,
          sentenceEnglish: `In the ${level} course we practice "${topic.vocab2[0]}" in full sentences.`,
        },
      ],
      klaraPromptGerman: topic.exDe,
      quiz: {
        question: `Choose the grammatically accurate ${level} sentence for "${topic.moduleTag}":`,
        options,
        correctIndex,
        explanation: topic.explanation,
      },
    });
  }
  return days;
}

const CACHE: Record<string, CourseDayLesson[]> = {};

export function getCourseCurriculum(
  level: CourseLevelId,
  timelineMonths: CourseTimelineMonths = 2,
): CourseDayLesson[] {
  const days = getEffectiveCourseDays(level, timelineMonths);
  const key = `${level}-${days}`;
  if (!CACHE[key]) {
    CACHE[key] = buildGeneratedCourse(level, timelineMonths);
  }
  return CACHE[key];
}
