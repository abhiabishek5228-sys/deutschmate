import '../models/course_models.dart';

const int oneDayMs = 24 * 60 * 60 * 1000;

const Map<CourseLevelId, CourseTrackMeta> courseTrackMeta = {
  CourseLevelId.a1: CourseTrackMeta(
    level: CourseLevelId.a1,
    label: 'A1 Beginner · 45 Days',
    subtitle: 'Alphabet (A–Z, Ä, Ö, Ü, ß), numbers (0–20), articles, 4 cases & everyday survival.',
    totalDays: 45,
    examAlignment: 'Goethe-Zertifikat A1 · Start Deutsch 1',
  ),
  CourseLevelId.a2: CourseTrackMeta(
    level: CourseLevelId.a2,
    label: 'A2 Elementary · 55 Days',
    subtitle: 'Perfekt past tense, subordinate clauses (weil/dass), comparatives, travel & workplace fluency.',
    totalDays: 55,
    examAlignment: 'Goethe-Zertifikat A2 · telc Deutsch A2',
  ),
  CourseLevelId.b1: CourseTrackMeta(
    level: CourseLevelId.b1,
    label: 'B1 Intermediate · 45 Days',
    subtitle: 'Independent expression, Konjunktiv II polite requests, Passiv & opinion essays.',
    totalDays: 45,
    examAlignment: 'Goethe-Zertifikat B1 · telc Deutsch B1',
  ),
  CourseLevelId.b2: CourseTrackMeta(
    level: CourseLevelId.b2,
    label: 'B2 Upper Intermediate · 45 Days',
    subtitle: 'Academic argumentation, double connectors, nominal style & confident workplace dialogue.',
    totalDays: 45,
    examAlignment: 'Goethe-Zertifikat B2 · telc Beruf B2',
  ),
  CourseLevelId.c1: CourseTrackMeta(
    level: CourseLevelId.c1,
    label: 'C1 Advanced · 30 Days',
    subtitle: 'University-ready German, nuanced modal particles, advanced passive & discourse.',
    totalDays: 30,
    examAlignment: 'TestDaF · Goethe-Zertifikat C1',
  ),
  CourseLevelId.c2: CourseTrackMeta(
    level: CourseLevelId.c2,
    label: 'C2 Mastery · 30 Days',
    subtitle: 'Near-native precision, literary register, rhetorical idioms & executive negotiation.',
    totalDays: 30,
    examAlignment: 'Großes Deutsches Sprachdiplom (C2)',
  ),
};

int getEffectiveCourseDays(CourseLevelId level, {int timelineMonths = 2}) {
  if (!level.isB1Plus) {
    return courseTrackMeta[level]!.totalDays;
  }
  return timelineMonths * 30;
}

String makeCourseDayKey(CourseLevelId level, int day) => '${level.code}-D$day';

String formatUnlockCountdown(int remainingMs) {
  if (remainingMs <= 0) return 'Unlocked now';
  final totalMinutes = (remainingMs / 60000).ceil().clamp(1, 9999);
  final hours = totalMinutes ~/ 60;
  final mins = totalMinutes % 60;
  if (hours > 0) {
    return mins > 0 ? '${hours}h ${mins}m' : '${hours}h';
  }
  return '${mins}m';
}

CourseDayAccessStatus getCourseDayAccessStatus({
  required CourseLevelId level,
  required int day,
  required List<String> completedDayKeys,
  required Map<String, int> completedDayTimestamps,
  bool previewUnlockAllDays = false,
  int? nowMs,
}) {
  final currentMs = nowMs ?? DateTime.now().millisecondsSinceEpoch;
  if (day <= 1) {
    return const CourseDayAccessStatus(
      unlocked: true,
      reason: CourseAccessReason.day1Open,
    );
  }
  if (previewUnlockAllDays) {
    return const CourseDayAccessStatus(
      unlocked: true,
      reason: CourseAccessReason.previewBypass,
    );
  }
  final currentKey = makeCourseDayKey(level, day);
  if (completedDayKeys.contains(currentKey)) {
    return const CourseDayAccessStatus(
      unlocked: true,
      reason: CourseAccessReason.alreadyCompleted,
    );
  }
  for (int d = 1; d < day; d++) {
    if (!completedDayKeys.contains(makeCourseDayKey(level, d))) {
      return CourseDayAccessStatus(
        unlocked: false,
        reason: CourseAccessReason.prevNotCompleted,
        requiredPrevDay: d,
      );
    }
  }
  final prevKey = makeCourseDayKey(level, day - 1);
  final prevCompletedAt = completedDayTimestamps[prevKey];
  if (prevCompletedAt == null) {
    return const CourseDayAccessStatus(
      unlocked: true,
      reason: CourseAccessReason.completedPriorWaitPassed,
    );
  }
  final unlockAt = prevCompletedAt + oneDayMs;
  if (currentMs >= unlockAt) {
    return const CourseDayAccessStatus(
      unlocked: true,
      reason: CourseAccessReason.completedPriorWaitPassed,
    );
  }
  final remaining = (unlockAt - currentMs).clamp(0, oneDayMs);
  return CourseDayAccessStatus(
    unlocked: false,
    reason: CourseAccessReason.waitingNextDay,
    requiredPrevDay: day - 1,
    unlockAtMs: unlockAt,
    remainingMs: remaining,
    unlockCountdownLabel: formatUnlockCountdown(remaining),
  );
}

const List<GermanLetterCard> germanAlphabet = [
  GermanLetterCard(letter: 'A a', namePronunciation: 'ah', ipa: '[aː]', sampleWord: 'der Apfel', sampleEnglish: 'apple', sampleAudioText: 'A. Der Apfel.'),
  GermanLetterCard(letter: 'B b', namePronunciation: 'beh', ipa: '[beː]', sampleWord: 'das Brot', sampleEnglish: 'bread', sampleAudioText: 'B. Das Brot.'),
  GermanLetterCard(letter: 'C c', namePronunciation: 'tseh', ipa: '[t͡seː]', sampleWord: 'das Café', sampleEnglish: 'café', sampleAudioText: 'C. Das Café.'),
  GermanLetterCard(letter: 'D d', namePronunciation: 'deh', ipa: '[deː]', sampleWord: 'danke', sampleEnglish: 'thank you', sampleAudioText: 'D. Danke.'),
  GermanLetterCard(letter: 'E e', namePronunciation: 'eh', ipa: '[eː]', sampleWord: 'eins', sampleEnglish: 'one', sampleAudioText: 'E. Eins.'),
  GermanLetterCard(letter: 'F f', namePronunciation: 'eff', ipa: '[ɛf]', sampleWord: 'die Familie', sampleEnglish: 'family', sampleAudioText: 'F. Die Familie.'),
  GermanLetterCard(letter: 'G g', namePronunciation: 'geh', ipa: '[ɡeː]', sampleWord: 'guten Tag', sampleEnglish: 'good day', sampleAudioText: 'G. Guten Tag.'),
  GermanLetterCard(letter: 'H h', namePronunciation: 'hah', ipa: '[haː]', sampleWord: 'das Haus', sampleEnglish: 'house', sampleAudioText: 'H. Das Haus.'),
  GermanLetterCard(letter: 'I i', namePronunciation: 'ee', ipa: '[iː]', sampleWord: 'ich', sampleEnglish: 'I', sampleAudioText: 'I. Ich.'),
  GermanLetterCard(letter: 'J j', namePronunciation: 'yot', ipa: '[jɔt]', sampleWord: 'ja', sampleEnglish: 'yes', sampleAudioText: 'J. Ja.'),
  GermanLetterCard(letter: 'K k', namePronunciation: 'kah', ipa: '[kaː]', sampleWord: 'der Kaffee', sampleEnglish: 'coffee', sampleAudioText: 'K. Der Kaffee.'),
  GermanLetterCard(letter: 'L l', namePronunciation: 'ell', ipa: '[ɛl]', sampleWord: 'lernen', sampleEnglish: 'to learn', sampleAudioText: 'L. Lernen.'),
  GermanLetterCard(letter: 'M m', namePronunciation: 'emm', ipa: '[ɛm]', sampleWord: 'die Mutter', sampleEnglish: 'mother', sampleAudioText: 'M. Die Mutter.'),
  GermanLetterCard(letter: 'N n', namePronunciation: 'enn', ipa: '[ɛn]', sampleWord: 'der Name', sampleEnglish: 'name', sampleAudioText: 'N. Der Name.'),
  GermanLetterCard(letter: 'O o', namePronunciation: 'oh', ipa: '[oː]', sampleWord: 'der Oktober', sampleEnglish: 'October', sampleAudioText: 'O. Der Oktober.'),
  GermanLetterCard(letter: 'P p', namePronunciation: 'peh', ipa: '[peː]', sampleWord: 'das Papier', sampleEnglish: 'paper', sampleAudioText: 'P. Das Papier.'),
  GermanLetterCard(letter: 'Q q', namePronunciation: 'koo', ipa: '[kuː]', sampleWord: 'die Quelle', sampleEnglish: 'source', sampleAudioText: 'Q. Die Quelle.'),
  GermanLetterCard(letter: 'R r', namePronunciation: 'err', ipa: '[ɛʁ]', sampleWord: 'der Regen', sampleEnglish: 'rain', sampleAudioText: 'R. Der Regen.'),
  GermanLetterCard(letter: 'S s', namePronunciation: 'ess', ipa: '[ɛs]', sampleWord: 'die Sonne', sampleEnglish: 'sun', sampleAudioText: 'S. Die Sonne.'),
  GermanLetterCard(letter: 'T t', namePronunciation: 'teh', ipa: '[teː]', sampleWord: 'der Tee', sampleEnglish: 'tea', sampleAudioText: 'T. Der Tee.'),
  GermanLetterCard(letter: 'U u', namePronunciation: 'oo', ipa: '[uː]', sampleWord: 'die Uhr', sampleEnglish: 'clock', sampleAudioText: 'U. Die Uhr.'),
  GermanLetterCard(letter: 'V v', namePronunciation: 'fow', ipa: '[faʊ̯]', sampleWord: 'der Vater', sampleEnglish: 'father', sampleAudioText: 'V. Der Vater.'),
  GermanLetterCard(letter: 'W w', namePronunciation: 'veh', ipa: '[veː]', sampleWord: 'das Wetter', sampleEnglish: 'weather', sampleAudioText: 'W. Das Wetter.'),
  GermanLetterCard(letter: 'X x', namePronunciation: 'iks', ipa: '[ɪks]', sampleWord: 'das Xylophon', sampleEnglish: 'xylophone', sampleAudioText: 'X. Das Xylophon.'),
  GermanLetterCard(letter: 'Y y', namePronunciation: 'üpsilon', ipa: '[ˈʏpsilɔn]', sampleWord: 'das Yoga', sampleEnglish: 'yoga', sampleAudioText: 'Y. Das Yoga.'),
  GermanLetterCard(letter: 'Z z', namePronunciation: 'tset', ipa: '[t͡sɛt]', sampleWord: 'die Zeit', sampleEnglish: 'time', sampleAudioText: 'Z. Die Zeit.'),
  GermanLetterCard(letter: 'Ä ä', namePronunciation: 'eh (Umlaut)', ipa: '[ɛː]', sampleWord: 'die Bäckerei', sampleEnglish: 'bakery', sampleAudioText: 'Ä. Die Bäckerei.', isSpecial: true),
  GermanLetterCard(letter: 'Ö ö', namePronunciation: 'rounded eh', ipa: '[øː]', sampleWord: 'schön', sampleEnglish: 'beautiful', sampleAudioText: 'Ö. Schön.', isSpecial: true),
  GermanLetterCard(letter: 'Ü ü', namePronunciation: 'rounded ee', ipa: '[yː]', sampleWord: 'das Frühstück', sampleEnglish: 'breakfast', sampleAudioText: 'Ü. Das Frühstück.', isSpecial: true),
  GermanLetterCard(letter: 'ß', namePronunciation: 'Eszett / ss', ipa: '[s]', sampleWord: 'die Straße', sampleEnglish: 'street', sampleAudioText: 'Eszett. Die Straße.', isSpecial: true),
];

const List<GermanSoundCluster> germanSoundClusters = [
  GermanSoundCluster(cluster: 'ei', soundTip: 'Sounds like English "eye"', example: 'eins · mein · heiß', audio: 'Eins, mein, heiß'),
  GermanSoundCluster(cluster: 'ie', soundTip: 'Long "ee" sound', example: 'die · wie · Liebe', audio: 'Die, wie, Liebe'),
  GermanSoundCluster(cluster: 'eu / äu', soundTip: 'Sounds like "oy" in boy', example: 'heute · Häuser · Euro', audio: 'Heute, Häuser, Euro'),
  GermanSoundCluster(cluster: 'sch', soundTip: 'Soft "sh" sound', example: 'Schule · schön · Tisch', audio: 'Schule, schön, Tisch'),
  GermanSoundCluster(cluster: 'sp / st (start)', soundTip: 'Sounds like "shp" / "sht"', example: 'sprechen · Straße', audio: 'Sprechen, Straße'),
  GermanSoundCluster(cluster: 'ch', soundTip: 'Soft breath after e/i; throat after a/o/u', example: 'ich · Milch · Nacht', audio: 'Ich, Milch, Nacht'),
];

const List<GermanNumberCard> germanNumbersDayOne = [
  GermanNumberCard(numberLabel: '0', german: 'null', ipa: '[nʊl]', englishNote: 'zero', audioText: 'Null.'),
  GermanNumberCard(numberLabel: '1', german: 'eins', ipa: '[aɪ̯ns]', englishNote: 'one', audioText: 'Eins.'),
  GermanNumberCard(numberLabel: '2', german: 'zwei', ipa: '[t͡svaɪ̯]', englishNote: 'two (z=ts)', audioText: 'Zwei.'),
  GermanNumberCard(numberLabel: '3', german: 'drei', ipa: '[dʁaɪ̯]', englishNote: 'three', audioText: 'Drei.'),
  GermanNumberCard(numberLabel: '4', german: 'vier', ipa: '[fiːɐ̯]', englishNote: 'four', audioText: 'Vier.'),
  GermanNumberCard(numberLabel: '5', german: 'fünf', ipa: '[fʏnf]', englishNote: 'five (ü)', audioText: 'Fünf.', highlight: true),
  GermanNumberCard(numberLabel: '6', german: 'sechs', ipa: '[zɛks]', englishNote: 'six', audioText: 'Sechs.'),
  GermanNumberCard(numberLabel: '7', german: 'sieben', ipa: '[ˈziːbn̩]', englishNote: 'seven', audioText: 'Sieben.'),
  GermanNumberCard(numberLabel: '8', german: 'acht', ipa: '[axt]', englishNote: 'eight', audioText: 'Acht.'),
  GermanNumberCard(numberLabel: '9', german: 'neun', ipa: '[nɔɪ̯n]', englishNote: 'nine', audioText: 'Neun.'),
  GermanNumberCard(numberLabel: '10', german: 'zehn', ipa: '[t͡seːn]', englishNote: 'ten', audioText: 'Zehn.'),
  GermanNumberCard(numberLabel: '11', german: 'elf', ipa: '[ɛlf]', englishNote: 'eleven', audioText: 'Elf.', highlight: true),
  GermanNumberCard(numberLabel: '12', german: 'zwölf', ipa: '[t͡svœlf]', englishNote: 'twelve', audioText: 'Zwölf.', highlight: true),
  GermanNumberCard(numberLabel: '13', german: 'dreizehn', ipa: '[ˈdʁaɪ̯t͡seːn]', englishNote: 'thirteen', audioText: 'Dreizehn.'),
  GermanNumberCard(numberLabel: '14', german: 'vierzehn', ipa: '[ˈfɪʁt͡seːn]', englishNote: 'fourteen', audioText: 'Vierzehn.'),
  GermanNumberCard(numberLabel: '15', german: 'fünfzehn', ipa: '[ˈfʏnft͡seːn]', englishNote: 'fifteen', audioText: 'Fünfzehn.'),
  GermanNumberCard(numberLabel: '16', german: 'sechzehn', ipa: '[ˈzɛçt͡seːn]', englishNote: 'sixteen (drop -s)', audioText: 'Sechzehn.', highlight: true),
  GermanNumberCard(numberLabel: '17', german: 'siebzehn', ipa: '[ˈziːpt͡seːn]', englishNote: 'seventeen (drop -en)', audioText: 'Siebzehn.', highlight: true),
  GermanNumberCard(numberLabel: '18', german: 'achtzehn', ipa: '[ˈaxt͡seːn]', englishNote: 'eighteen', audioText: 'Achtzehn.'),
  GermanNumberCard(numberLabel: '19', german: 'neunzehn', ipa: '[ˈnɔɪ̯nt͡seːn]', englishNote: 'nineteen', audioText: 'Neunzehn.'),
  GermanNumberCard(numberLabel: '20', german: 'zwanzig', ipa: '[ˈt͡svant͡sɪç]', englishNote: 'twenty', audioText: 'Zwanzig.', highlight: true),
];

List<CourseDayLesson> getCourseCurriculum(CourseLevelId level, {int timelineMonths = 2}) {
  final totalDays = getEffectiveCourseDays(level, timelineMonths: timelineMonths);

  if (level == CourseLevelId.a1) {
    final core = <CourseDayLesson>[
      CourseDayLesson(
        day: 1,
        level: CourseLevelId.a1,
        week: 1,
        title: 'German Alphabet (A–Z, Ä, Ö, Ü, ß) & Numbers (0–20)',
        moduleTag: 'Letters, Numbers & Greetings',
        estimatedMinutes: 25,
        goalEnglish:
            'Master all 30 German letters (A–Z, Ä, Ö, Ü, ß), count cleanly from 0 to 20, and use everyday greetings.',
        grammarTitle: 'Alphabet, Umlauts, Noun Capitals & Numbers 0–20',
        grammarRule:
            'Every German noun begins with a capital letter (der Kaffee, die Straße). Numbers 13–19 combine unit + zehn (note sechzehn drops -s and siebzehn drops -en).',
        grammarExampleGerman: 'Guten Morgen! Ich lerne das Alphabet und zähle von null bis zwanzig.',
        grammarExampleEnglish: 'Good morning! I am learning the alphabet and counting from zero to twenty.',
        vocabulary: const [
          CourseVocabPreview(german: 'Hallo', ipa: '/ˈhaloː/', english: 'Hello', sentenceGerman: 'Hallo! Wie geht es dir?', sentenceEnglish: 'Hello! How are you?'),
          CourseVocabPreview(german: 'die Zahl', ipa: '/t͡saːl/', english: 'Number', sentenceGerman: 'Meine Lieblingszahl ist sieben.', sentenceEnglish: 'My favorite number is seven.'),
          CourseVocabPreview(german: 'die Straße', ipa: '/ˈʃtʁaːsə/', english: 'Street (ß = sharp ss)', sentenceGerman: 'Ich wohne in der Parkstraße zwölf.', sentenceEnglish: 'I live at Parkstraße 12.'),
        ],
        includesAlphabetBoard: true,
        includesNumbersBoard: true,
        klaraPromptGerman: 'Hallo! Ich lerne heute das Alphabet und die Zahlen von null bis zwanzig.',
        quiz: const CourseQuizItem(
          question: 'Which pair correctly shows the German letter "ß" rule AND 16 & 17?',
          options: ['Straße · sechzehn · siebzehn', 'Strasse · sechszehn · siebenzehn', 'Straß · zwölfzehn · siebzehn'],
          correctIndex: 0,
          explanation: '"ß" follows long vowels (Straße), while 16 (sechzehn) drops -s and 17 (siebzehn) shortens sieben.',
        ),
      ),
      CourseDayLesson(
        day: 2,
        level: CourseLevelId.a1,
        week: 1,
        title: 'Numbers 21–100 & Introducing Yourself',
        moduleTag: 'Basics & Introductions',
        estimatedMinutes: 25,
        goalEnglish: 'Build numbers 21–100 and share your name, origin, and age naturally.',
        grammarTitle: 'Pronouns (ich, du, Sie) & 21–100 Word Order',
        grammarRule:
            'ich + -e (ich komme), du + -st (du kommst), Sie + -en. For 21–99 say ones first: 21 = einundzwanzig.',
        grammarExampleGerman: 'Ich komme aus Indien und wohne jetzt in Berlin.',
        grammarExampleEnglish: 'I come from India and now live in Berlin.',
        vocabulary: const [
          CourseVocabPreview(german: 'heißen', ipa: '/ˈhaɪ̯sn̩/', english: 'To be called', sentenceGerman: 'Wie heißen Sie, bitte?', sentenceEnglish: 'What is your name, please?'),
          CourseVocabPreview(german: 'wohnen', ipa: '/ˈvoːnən/', english: 'To live / reside', sentenceGerman: 'Wir wohnen in München.', sentenceEnglish: 'We live in Munich.'),
        ],
        klaraPromptGerman: 'Hallo! Ich heiße Anjana und komme aus Indien.',
        quiz: const CourseQuizItem(
          question: 'Complete: "Woher ___ du?"',
          options: ['komme', 'kommst', 'kommen'],
          correctIndex: 1,
          explanation: 'With "du", regular German verbs take "-st": du kommst.',
        ),
      ),
      CourseDayLesson(
        day: 3,
        level: CourseLevelId.a1,
        week: 1,
        title: 'Nouns & Definite Articles (der, die, das)',
        moduleTag: 'Nouns & Gender',
        estimatedMinutes: 25,
        goalEnglish: 'Recognize masculine (der), feminine (die), neuter (das), and plural (die) nouns.',
        grammarTitle: 'The 3 Grammatical Genders + Plural',
        grammarRule: 'Always memorize nouns with their article: der Tisch, die Lampe, das Buch. Plural always uses die.',
        grammarExampleGerman: 'Der Tisch ist groß, die Lampe ist neu, das Buch ist spannend.',
        grammarExampleEnglish: 'The table is big, the lamp is new, the book is exciting.',
        vocabulary: const [
          CourseVocabPreview(german: 'der Tisch', ipa: '/tɪʃ/', english: 'Table', sentenceGerman: 'Der Tisch steht im Wohnzimmer.', sentenceEnglish: 'The table is in the living room.'),
          CourseVocabPreview(german: 'das Buch', ipa: '/buːx/', english: 'Book', sentenceGerman: 'Das Buch kostet zehn Euro.', sentenceEnglish: 'The book costs ten euros.'),
        ],
        klaraPromptGerman: 'Das Buch und der Kaffee liegen auf dem Tisch.',
        quiz: const CourseQuizItem(
          question: 'Which article is always used for plural nouns in Nominativ?',
          options: ['der', 'das', 'die'],
          correctIndex: 2,
          explanation: 'All German plural nouns use "die" in Nominativ.',
        ),
      ),
    ];

    final topics = [
      ('Nominativ & Verbs (sein / haben)', 'Use sein and haben accurately in everyday sentences.'),
      ('Indefinite & Negative Articles', 'Contrast ein / eine with kein / keine.'),
      ('Family & Possessives', 'Introduce parents and siblings with mein / dein.'),
      ('Ordering at Café Berlin', 'Use "Ich hätte gern einen..." in Akkusativ.'),
      ('Time, Days & Daily Routine', 'Tell time ("um acht Uhr") with V2 word order.'),
      ('Directions & Public Transit', 'Ask for the Bahnhof with Wo and Wohin.'),
      ('Akkusativ vs. Dativ Core', 'Spot masculine shifts (den vs dem) clearly.'),
      ('Goethe A1 Review & Checkpoint', 'Integrate speaking, reading, and listening fluency.'),
    ];

    for (int d = core.length + 1; d <= totalDays; d++) {
      final t = topics[(d - 4) % topics.length];
      core.add(CourseDayLesson(
        day: d,
        level: CourseLevelId.a1,
        week: ((d - 1) ~/ 7) + 1,
        title: t.$1,
        moduleTag: 'A1 Week ${((d - 1) ~/ 7) + 1}',
        estimatedMinutes: 25,
        goalEnglish: t.$2,
        grammarTitle: '${t.$1} — Pattern Focus',
        grammarRule: 'Keep the conjugated verb in Position 2 in main statements (Subjekt + Verb + Rest) or invert when starting with time.',
        grammarExampleGerman: 'Heute lerne ich zwanzig Minuten aktiv Deutsch.',
        grammarExampleEnglish: 'Today I actively study German for twenty minutes.',
        vocabulary: const [
          CourseVocabPreview(german: 'die Übung', ipa: '/ˈyːbʊŋ/', english: 'Practice exercise', sentenceGerman: 'Diese Übung hilft mir sehr.', sentenceEnglish: 'This exercise helps me a lot.'),
          CourseVocabPreview(german: 'verstehen', ipa: '/fɛɐ̯ˈʃteːən/', english: 'To understand', sentenceGerman: 'Ich verstehe den Satz gut.', sentenceEnglish: 'I understand the sentence well.'),
        ],
        klaraPromptGerman: 'Guten Tag! Lass uns heute ${t.$1} üben.',
        quiz: const CourseQuizItem(
          question: 'Where does the conjugated verb go in a standard German main clause?',
          options: ['Position 1', 'Position 2', 'Always at the end'],
          correctIndex: 1,
          explanation: 'Standard German declarative main clauses always follow V2 (Verb Second).',
        ),
      ));
    }
    return core;
  }

  // Rich A2..C2 Structured Tracks
  final levelFocus = {
    CourseLevelId.a2: ('Perfekt, Weil/Dass Clauses & Workplace Dialogues', 'Nebensatz puts the conjugated verb at the very end after weil/dass/wenn.'),
    CourseLevelId.b1: ('Konjunktiv II, Passiv & Goethe B1 Discussion', 'Use würde + Infinitiv or könnte/hätte for polite requests and indirect hypotheses.'),
    CourseLevelId.b2: ('Doppelkonnektoren & Nominalisierung', 'Pair zwar...aber, nicht nur...sondern auch, and formal noun-preposition style.'),
    CourseLevelId.c1: ('Modalpartikeln & Wissenschaftssprache', 'Blend ja, doch, halt, eben naturally with extended participial attributes.'),
    CourseLevelId.c2: ('Rhetorische Nuancen & GDS C2 Stilistik', 'Master elevated Konjunktiv I/II, literary register, and idiomatic precision.'),
  }[level]!;

  return List<CourseDayLesson>.generate(totalDays, (idx) {
    final day = idx + 1;
    final week = (idx ~/ 7) + 1;
    return CourseDayLesson(
      day: day,
      level: level,
      week: week,
      title: '${level.code} Day $day · ${levelFocus.$1}',
      moduleTag: '${level.code} Week $week',
      estimatedMinutes: 35,
      goalEnglish: 'Advance your ${level.code} fluency on Day $day with structured grammar, authentic vocabulary, and active Klara dialogue.',
      grammarTitle: '${level.code} Core Structure · Day $day',
      grammarRule: levelFocus.$2,
      grammarExampleGerman: level == CourseLevelId.a2
          ? 'Ich lerne Deutsch, weil ich in Berlin arbeiten möchte.'
          : 'Meiner Meinung nach ermöglicht diese Strategie nachhaltige Fortschritte.',
      grammarExampleEnglish: level == CourseLevelId.a2
          ? 'I am learning German because I want to work in Berlin.'
          : 'In my opinion, this strategy enables sustainable progress.',
      vocabulary: [
        CourseVocabPreview(
          german: level == CourseLevelId.a2 ? 'die Erfahrung' : 'der Zusammenhang',
          ipa: level == CourseLevelId.a2 ? '/ɛɐ̯ˈfaːʁʊŋ/' : '/t͡suˈzamənˌhaŋ/',
          english: level == CourseLevelId.a2 ? 'Experience' : 'Context / Connection',
          sentenceGerman: 'Im Alltag sammeln wir wertvolle Erfahrungen.',
          sentenceEnglish: 'In everyday life we gather valuable experiences.',
        ),
      ],
      klaraPromptGerman: 'Hallo Klara! Ich möchte heute meine ${level.code}-Kenntnisse vertiefen.',
      quiz: const CourseQuizItem(
        question: 'In a German subordinate clause introduced by "weil", where does the conjugated verb sit?',
        options: ['Position 2', 'At the very end of the clause', 'Before the subject'],
        correctIndex: 1,
        explanation: 'Subordinating conjunctions such as weil, dass, and obwohl send the conjugated verb to the end.',
      ),
    );
  });
}
