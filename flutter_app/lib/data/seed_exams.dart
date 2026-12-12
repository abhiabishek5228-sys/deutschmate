import '../models/exam_models.dart';

LevelExamPack getExamPackForLevel(String level, String board) {
  final norm = level.toUpperCase();
  final boardLabel = board == 'telc' ? 'telc Deutsch' : 'Goethe-Zertifikat';

  return LevelExamPack(
    level: norm,
    boardSubtitle: '$boardLabel $norm · Official 3-Teile Format',
    difficultySummary: norm == 'A1'
        ? 'Everyday situations, clear slow announcements, short signs & self-introduction.'
        : norm == 'A2'
            ? 'Everyday conversations, travel notices, brief personal emails & guided dialogues.'
            : 'Authentic broadcasts, structured essays, argumentation & oral presentation.',
    passRuleSummary: 'Pass Threshold: 60% overall across Hören, Lesen, Schreiben & Sprechen.',
    hoeren: [
      ExamQuestion(
        id: '${norm}_h1',
        module: 'Hören · Teil 1',
        part: 'Teil 1',
        sectionType: 'hoeren',
        questionNumber: 1,
        points: 5,
        audioTrackTitle: '$norm Listening Track 1 · Im Café',
        audioSubtitle: 'Clear spoken German dialogue',
        audioTranscript:
            'Kellner: Guten Morgen! Was möchten Sie bestellen? Gast: Ich hätte gern einen großen Kaffee mit Milch und ein Käsebrötchen, bitte. Kellner: Sehr gern, das macht zusammen fünf Euro fünfzig.',
        prompt: 'Was bestellt der Gast zum Trinken und wie viel kostet es?',
        instruction: 'Listen carefully and inspect the picture hint (no text spoilers inside).',
        englishMeaning: 'What drink does the guest order and how much does the order cost?',
        options: const [
          ExamOption(letter: 'A', title: 'Einen Kaffee mit Milch · 5,50 €', subtitle: 'Large coffee with milk · €5.50'),
          ExamOption(letter: 'B', title: 'Einen grünen Tee · 4,20 €', subtitle: 'Green tea · €4.20'),
          ExamOption(letter: 'C', title: 'Ein Mineralwasser · 3,00 €', subtitle: 'Mineral water · €3.00'),
        ],
        correctOptionIndex: 0,
        pictureHintId: PictureHintSceneId.cafeOrder,
      ),
      ExamQuestion(
        id: '${norm}_h2',
        module: 'Hören · Teil 2',
        part: 'Teil 2',
        sectionType: 'hoeren',
        questionNumber: 2,
        points: 5,
        audioTrackTitle: '$norm Listening Track 2 · Durchsage am Bahnhof',
        audioSubtitle: 'Station platform announcement',
        audioTranscript:
            'Achtung an Gleis vier! Der ICE nach München fährt heute ausnahmsweise von Gleis neun ab. Bitte beachten Sie die geänderte Abfahrt.',
        prompt: 'Von welchem Gleis fährt der Zug nach München heute ab?',
        instruction: 'Listen to the platform announcement.',
        englishMeaning: 'Which platform does the train to Munich depart from today?',
        options: const [
          ExamOption(letter: 'A', title: 'Von Gleis vier', subtitle: 'Platform 4'),
          ExamOption(letter: 'B', title: 'Von Gleis neun', subtitle: 'Platform 9'),
          ExamOption(letter: 'C', title: 'Der Zug fällt aus', subtitle: 'Train canceled'),
        ],
        correctOptionIndex: 1,
        pictureHintId: PictureHintSceneId.trainPlatform,
      ),
      ExamQuestion(
        id: '${norm}_h3',
        module: 'Hören · Teil 3',
        part: 'Teil 3',
        sectionType: 'hoeren',
        questionNumber: 3,
        points: 5,
        audioTrackTitle: '$norm Listening Track 3 · Telefonansage Arztpraxis',
        audioSubtitle: 'Voicemail / appointment check',
        audioTranscript:
            'Praxis Dr. Weber: Unsere Sprechstunde am Donnerstag ist vormittags von neun bis zwölf Uhr. Am Freitagnachmittag bleibt die Praxis geschlossen.',
        prompt: 'Wann ist die Arztpraxis am Donnerstag geöffnet?',
        instruction: 'Choose the matching opening time.',
        englishMeaning: 'When is the medical clinic open on Thursday?',
        options: const [
          ExamOption(letter: 'A', title: 'Vormittags 9:00–12:00 Uhr', subtitle: 'Morning 9 AM – 12 PM'),
          ExamOption(letter: 'B', title: 'Nur am Freitagnachmittag', subtitle: 'Only Friday afternoon'),
          ExamOption(letter: 'C', title: 'Den ganzen Sonntag', subtitle: 'All day Sunday'),
        ],
        correctOptionIndex: 0,
        pictureHintId: PictureHintSceneId.clinicCalendar,
      ),
    ],
    lesen: [
      ExamQuestion(
        id: '${norm}_l1',
        module: 'Lesen · Teil 1',
        part: 'Teil 1',
        sectionType: 'lesen',
        questionNumber: 1,
        points: 5,
        audioTrackTitle: 'Lesen Teil 1 · E-Mail an Anna',
        audioSubtitle: 'Short personal message',
        audioTranscript:
            'Liebe Anna, unser Deutschkurs fängt nächste Woche nicht am Montag, sondern erst am Dienstag um 18:30 Uhr in Raum 204 an. Bis bald, Lukas.',
        prompt: 'Wann beginnt der Deutschkurs nächste Woche?',
        instruction: 'Read the short message and answer.',
        englishMeaning: 'When does the German course start next week?',
        options: const [
          ExamOption(letter: 'A', title: 'Am Montag um 18:30 Uhr', subtitle: 'Monday 6:30 PM'),
          ExamOption(letter: 'B', title: 'Am Dienstag um 18:30 Uhr', subtitle: 'Tuesday 6:30 PM'),
          ExamOption(letter: 'C', title: 'Am Mittwochvormittag', subtitle: 'Wednesday morning'),
        ],
        correctOptionIndex: 1,
      ),
      ExamQuestion(
        id: '${norm}_l2',
        module: 'Lesen · Teil 2',
        part: 'Teil 2',
        sectionType: 'lesen',
        questionNumber: 2,
        points: 5,
        audioTrackTitle: 'Lesen Teil 2 · Schild im Supermarkt',
        audioSubtitle: 'Public store notice',
        audioTranscript:
            'Sonderangebot heute: Frische Äpfel aus der Region — 1 Kilogramm nur 1,99 Euro. Gültig bis 20:00 Uhr.',
        prompt: 'Was kostet ein Kilo Äpfel heute?',
        instruction: 'Read the store notice carefully.',
        englishMeaning: 'How much does one kilogram of apples cost today?',
        options: const [
          ExamOption(letter: 'A', title: '1,99 €', subtitle: 'One euro ninety-nine'),
          ExamOption(letter: 'B', title: '2,99 €', subtitle: 'Two euros ninety-nine'),
          ExamOption(letter: 'C', title: 'Nur nach 20:00 Uhr', subtitle: 'Only after 8 PM'),
        ],
        correctOptionIndex: 0,
      ),
      ExamQuestion(
        id: '${norm}_l3',
        module: 'Lesen · Teil 3',
        part: 'Teil 3',
        sectionType: 'lesen',
        questionNumber: 3,
        points: 5,
        audioTrackTitle: 'Lesen Teil 3 · Hausordnung',
        audioSubtitle: 'Notice in apartment building',
        audioTranscript:
            'Bitte schließen Sie die Haustür nach 22:00 Uhr ab und stellen Sie keine Fahrräder vor den Notausgang.',
        prompt: 'Wo dürfen die Fahrräder NICHT stehen?',
        instruction: 'Read the building rule.',
        englishMeaning: 'Where are bicycles NOT allowed to be parked?',
        options: const [
          ExamOption(letter: 'A', title: 'Im Fahrradkeller', subtitle: 'In the bike cellar'),
          ExamOption(letter: 'B', title: 'Vor dem Notausgang', subtitle: 'In front of the emergency exit'),
          ExamOption(letter: 'C', title: 'Im Innenhof', subtitle: 'In the courtyard'),
        ],
        correctOptionIndex: 1,
      ),
    ],
    schreiben: [
      WritingExamTask(
        id: '${norm}_s1',
        part: 'Teil 1',
        title: '$norm Schreiben · Teil 1 (Formular & Notiz)',
        germanPrompt:
            'Sie möchten im Café Berlin frühstücken. Schreiben Sie eine kurze Nachricht an Ihre Freundin: Wann kommen Sie? Was möchten Sie bestellen? Wer bezahlt?',
        englishMeaning:
            'You want to have breakfast at Café Berlin. Write a short note to your friend covering arrival time, order, and who pays.',
        checklist: const ['Anrede (Liebe/Hallo)', 'Zeit nennen', 'Essen/Trinken', 'Schlussgruß'],
        targetWords: 35,
        points: 10,
      ),
      WritingExamTask(
        id: '${norm}_s2',
        part: 'Teil 2',
        title: '$norm Schreiben · Teil 2 (Halbformelle E-Mail)',
        germanPrompt:
            'Schreiben Sie eine E-Mail an die Sprachschule: Sie können morgen leider nicht zum Kurs kommen. Entschuldigen Sie sich, nennen Sie den Grund und fragen Sie nach den Hausaufgaben.',
        englishMeaning:
            'Write an email to your language school explaining why you cannot attend tomorrow and asking for homework.',
        checklist: const ['Sehr geehrte...', 'Grund nennen', 'Hausaufgaben fragen', 'Mit freundlichen Grüßen'],
        targetWords: 55,
        points: 15,
      ),
      WritingExamTask(
        id: '${norm}_s3',
        part: 'Teil 3',
        title: '$norm Schreiben · Teil 3 (Meinung / Antwort)',
        germanPrompt:
            'Schreiben Sie eine kurze Antwort auf eine Einladung zum Geburtstag am Samstag. Sagen Sie zu oder ab und fragen Sie, was Sie mitbringen sollen.',
        englishMeaning: 'Reply to a birthday invitation for Saturday and ask what you can bring.',
        checklist: const ['Dank für Einladung', 'Zusage/Absage', 'Frage nach Mitbringsel'],
        targetWords: 45,
        points: 15,
      ),
    ],
    sprechen: [
      SpeakingExamTask(
        id: '${norm}_sp1',
        part: 'Teil 1',
        title: 'Teil 1 · Sich vorstellen (Self-Introduction)',
        includesSelfIntro: true,
        germanPrompt:
            'Stellen Sie sich bitte kurz auf Deutsch vor: Name, Alter, Land, Wohnort, Sprachen, Beruf/Studium und Hobbys.',
        englishMeaning:
            'Introduce yourself in German covering Name, Age, Country, City, Languages, Job/Study, and Hobbies.',
        guidedPoints: const ['Name', 'Alter', 'Land', 'Wohnort', 'Sprachen', 'Beruf / Studium', 'Hobbys'],
        sampleResponseGerman:
            'Hallo! Ich heiße Anjana, bin 25 Jahre alt und komme aus Indien. Jetzt wohne ich in Berlin. Ich spreche Englisch, Malayalam und ein bisschen Deutsch. In meiner Freizeit lese ich gern und trinke Kaffee.',
        sampleResponseIpa:
            '/ˈhaloː ɪç ˈhaɪ̯sə andʒana bɪn fʏnfʔʊntˈt͡svant͡sɪç ˈjaːʁə alt/',
        targetSeconds: 60,
        points: 10,
      ),
      SpeakingExamTask(
        id: '${norm}_sp2',
        part: 'Teil 2',
        title: 'Teil 2 · Um Informationen bitten (Theme: Essen & Alltag)',
        germanPrompt:
            'Stellen Sie Ihrer Partnerin eine Frage zum Thema "Frühstück" oder "Wochenende" und reagieren Sie höflich auf die Antwort.',
        englishMeaning: 'Ask your partner a question about breakfast or weekend plans and respond politely.',
        guidedPoints: const ['Frage stellen', 'Höflich reagieren', 'Nachfragen'],
        sampleResponseGerman: 'Was isst du normalerweise zum Frühstück? Trinkst du lieber Kaffee oder Tee?',
        sampleResponseIpa: '/vas ɪst duː nɔʁˈmaːlɐvaɪ̯zə t͡sʊm ˈfʁyːʃtʏk/',
        targetSeconds: 45,
        points: 10,
      ),
      SpeakingExamTask(
        id: '${norm}_sp3',
        part: 'Teil 3',
        title: 'Teil 3 · Bitten formulieren (Polite Request)',
        germanPrompt:
            'Bitten Sie höflich um einen Gefallen (z. B. das Fenster öffnen, die Speisekarte bringen oder etwas wiederholen).',
        englishMeaning: 'Formulate a polite request and respond to your partner.',
        guidedPoints: const ['Könnten Sie bitte...?', 'Vielen Dank!', 'Gern geschehen!'],
        sampleResponseGerman: 'Entschuldigung, könnten Sie mir bitte die Speisekarte bringen? Vielen Dank!',
        sampleResponseIpa: '/ɛntˈʃʊldɪɡʊŋ ˈkœntn̩ ziː miːɐ̯ ˈbɪtə diː ˈʃpaɪ̯zəˌkaʁtə ˈbʁɪŋən/',
        targetSeconds: 45,
        points: 10,
      ),
    ],
  );
}

ExamEvaluation evaluateExamSubmission({
  required List<ExamQuestion> questions,
  required Map<String, int> selectedAnswers,
  required String examTitle,
  int timeTakenSec = 0,
}) {
  int score = 0;
  int maxScore = 0;
  int answered = 0;
  final mistakes = <ExamMistake>[];

  final buckets = {
    'Teil 1': <String, int>{'score': 0, 'max': 0, 'ok': 0, 'total': 0},
    'Teil 2': <String, int>{'score': 0, 'max': 0, 'ok': 0, 'total': 0},
    'Teil 3': <String, int>{'score': 0, 'max': 0, 'ok': 0, 'total': 0},
  };

  for (final q in questions) {
    maxScore += q.points;
    final b = buckets[q.part] ?? buckets['Teil 1']!;
    b['max'] = (b['max'] ?? 0) + q.points;
    b['total'] = (b['total'] ?? 0) + 1;

    final chosenIdx = selectedAnswers[q.id];
    if (chosenIdx != null) answered++;
    if (chosenIdx == q.correctOptionIndex) {
      score += q.points;
      b['score'] = (b['score'] ?? 0) + q.points;
      b['ok'] = (b['ok'] ?? 0) + 1;
    } else {
      final chosenOpt = chosenIdx != null ? q.options[chosenIdx] : null;
      final correctOpt = q.options[q.correctOptionIndex];
      mistakes.add(ExamMistake(
        questionId: q.id,
        questionNumber: q.questionNumber,
        module: q.module,
        prompt: q.prompt,
        englishMeaning: q.englishMeaning,
        userAnswer: chosenOpt != null ? '${chosenOpt.letter}. ${chosenOpt.title}' : 'No answer selected',
        correctAnswer: '${correctOpt.letter}. ${correctOpt.title}',
        transcript: q.audioTranscript,
        pointsDeducted: q.points,
      ));
    }
  }

  final breakdown = ['Teil 1', 'Teil 2', 'Teil 3'].map((p) {
    final b = buckets[p]!;
    final s = b['score'] ?? 0;
    final m = b['max'] ?? 0;
    return TeilAccuracyBreakdown(
      part: p,
      score: s,
      maxScore: m,
      percentage: m > 0 ? ((s / m) * 100).round() : 0,
      correctCount: b['ok'] ?? 0,
      totalCount: b['total'] ?? 0,
    );
  }).toList();

  final passThreshold = (maxScore * 0.6).ceil();
  final percentage = maxScore > 0 ? ((score / maxScore) * 100).round() : 0;

  return ExamEvaluation(
    examTitle: examTitle,
    score: score,
    maxScore: maxScore,
    passThreshold: passThreshold,
    passed: score >= passThreshold,
    percentage: percentage,
    answeredCount: answered,
    timeTakenSec: timeTakenSec < 0 ? 0 : timeTakenSec,
    teilBreakdown: breakdown,
    mistakes: mistakes,
  );
}
