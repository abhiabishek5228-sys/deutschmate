import type { CourseLevelId } from '../lib/courseUtils';
import type { ExamQuestion, SpeakingExamTask, WritingExamTask } from '../lib/examUtils';
import {
  GOETHE_A1_EXAM_QUESTIONS,
  LESEN_EXAM_QUESTIONS,
  SCHREIBEN_EXAM_TASKS,
} from './seedData';

export interface LevelExamSuiteMeta {
  level: CourseLevelId;
  badge: string;
  difficultyLabel: string;
  timerSeconds: {
    hoeren: number;
    lesen: number;
    schreiben: number;
    sprechen: number;
  };
  passRuleSummary: string;
  speechRateHint: number;
}

export interface LevelExamSuite {
  meta: LevelExamSuiteMeta;
  hoeren: ExamQuestion[];
  lesen: ExamQuestion[];
  schreiben: WritingExamTask[];
  sprechen: SpeakingExamTask[];
}

export const LEVEL_EXAM_META: Record<CourseLevelId, LevelExamSuiteMeta> = {
  A1: {
    level: 'A1',
    badge: 'Start Deutsch 1 · Goethe / telc A1',
    difficultyLabel: 'A1 Realistic Challenge (Medium–Hard Distractors)',
    timerSeconds: { hoeren: 20 * 60, lesen: 25 * 60, schreiben: 20 * 60, sprechen: 15 * 60 },
    passRuleSummary: '60% overall threshold (36/60 pts equivalents) across Hören, Lesen, Schreiben & Sprechen.',
    speechRateHint: 0.9,
  },
  A2: {
    level: 'A2',
    badge: 'Goethe-Zertifikat A2 · telc A2',
    difficultyLabel: 'A2 Everyday Situations & Past Events',
    timerSeconds: { hoeren: 30 * 60, lesen: 30 * 60, schreiben: 30 * 60, sprechen: 15 * 60 },
    passRuleSummary: '60% pass mark across receptive & productive modules (Perfekt, modal verbs, subordinate clauses).',
    speechRateHint: 0.95,
  },
  B1: {
    level: 'B1',
    badge: 'Goethe-Zertifikat B1 · telc B1',
    difficultyLabel: 'B1 Modular Independent Certification',
    timerSeconds: { hoeren: 40 * 60, lesen: 65 * 60, schreiben: 60 * 60, sprechen: 15 * 60 },
    passRuleSummary: 'Modular pass rule: minimum 60% in each individual module (Hören, Lesen, Schreiben, Sprechen).',
    speechRateHint: 1.0,
  },
  B2: {
    level: 'B2',
    badge: 'Goethe-Zertifikat B2 · telc Beruf B2',
    difficultyLabel: 'B2 Professional & Abstract Argumentation',
    timerSeconds: { hoeren: 40 * 60, lesen: 65 * 60, schreiben: 75 * 60, sprechen: 15 * 60 },
    passRuleSummary: 'Modular 60% per section testing Nuance, Workplace Discourse, Passive & Nominal Style.',
    speechRateHint: 1.0,
  },
  C1: {
    level: 'C1',
    badge: 'Goethe C1 · TestDaF Academic',
    difficultyLabel: 'C1 University & Academic Discourse',
    timerSeconds: { hoeren: 40 * 60, lesen: 70 * 60, schreiben: 80 * 60, sprechen: 20 * 60 },
    passRuleSummary: '60% modular university benchmark focusing on implied stance, synthesis & academic register.',
    speechRateHint: 1.05,
  },
  C2: {
    level: 'C2',
    badge: 'Großes Deutsches Sprachdiplom (C2)',
    difficultyLabel: 'C2 Near-Native Precision & Rhetorical Nuance',
    timerSeconds: { hoeren: 35 * 60, lesen: 80 * 60, schreiben: 80 * 60, sprechen: 20 * 60 },
    passRuleSummary: '60% executive mastery across subtle irony, literary prose, policy debate & structured rhetoric.',
    speechRateHint: 1.05,
  },
};

const A2_HOEREN: ExamQuestion[] = [
  {
    id: 'a2_h1',
    module: 'Hören · Teil 1',
    part: 'Teil 1',
    sectionType: 'hoeren',
    questionNumber: 1,
    points: 5,
    maxReplays: 2,
    pictureHintId: 'weather_forecast',
    audioTrackTitle: 'Track 01 · Wetterbericht im Radio',
    audioSubtitle: 'Morning radio weather forecast across regions',
    audioTranscript:
      'Guten Morgen! Im Norden regnet es am Vormittag bei zwölf Grad. Erst am Nachmittag lockern die Wolken auf und in Süddeutschland scheint die Sonne bei zwanzig Grad.',
    prompt: 'Wie wird das Wetter am Nachmittag im Süden Deutschlands?',
    instruction: 'Hören Sie den Wetterbericht und wählen Sie A, B oder C.',
    englishMeaning: 'How will the weather be in southern Germany in the afternoon?',
    options: [
      { letter: 'A', title: 'Regen bei 12 Grad', subtitle: 'Rain at 12°C' },
      { letter: 'B', title: 'Sonnig bei 20 Grad', subtitle: 'Sunny at 20°C' },
      { letter: 'C', title: 'Starker Wind und Nebel', subtitle: 'Strong wind and fog' },
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'a2_h2',
    module: 'Hören · Teil 2',
    part: 'Teil 2',
    sectionType: 'hoeren',
    questionNumber: 2,
    points: 5,
    maxReplays: 1,
    pictureHintId: 'train_platform',
    audioTrackTitle: 'Track 02 · Gespräch am Fahrkartenschalter',
    audioSubtitle: 'Traveler asking about weekend ticket options',
    audioTranscript:
      'Ich möchte am Samstag nach Nürnberg fahren. Ist das Tagesticket günstiger als die Einzelfahrt? — Ja, wenn Sie am selben Tag zurückfahren, zahlen Sie mit dem Tagesticket neun Euro weniger.',
    prompt: 'Warum empfiehlt die Mitarbeiterin das Tagesticket?',
    instruction: 'Listen for the cost condition.',
    englishMeaning: 'Why does the staff member recommend the day ticket?',
    options: [
      { letter: 'A', title: 'Es spart Geld bei Rückfahrt am selben Tag', subtitle: 'Saves €9 on same-day return' },
      { letter: 'B', title: 'Es gilt einen ganzen Monat lang', subtitle: 'Valid for a full month' },
      { letter: 'C', title: 'Nur damit darf man ICE fahren', subtitle: 'Only valid for ICE' },
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'a2_h3',
    module: 'Hören · Teil 3',
    part: 'Teil 3',
    sectionType: 'hoeren',
    questionNumber: 3,
    points: 5,
    maxReplays: 2,
    pictureHintId: 'pharmacy_medicine',
    audioTrackTitle: 'Track 03 · Gespräch in der Apotheke',
    audioSubtitle: 'Pharmacist explaining dosage instructions',
    audioTranscript:
      'Nehmen Sie diese Tabletten bitte immer nach dem Essen ein, nicht auf nüchternen Magen — am besten zweimal täglich morgens und abends mit viel Wasser.',
    prompt: 'Wie oft und wann soll der Patient die Tabletten nehmen?',
    instruction: 'Spot the meal condition and frequency.',
    englishMeaning: 'How often and when should the patient take the tablets?',
    options: [
      { letter: 'A', title: 'Einmal täglich vor dem Frühstück', subtitle: 'Once daily before breakfast' },
      { letter: 'B', title: 'Dreimal täglich vor dem Schlafen', subtitle: 'Three times before sleep' },
      { letter: 'C', title: 'Zweimal täglich nach dem Essen', subtitle: 'Twice daily after meals' },
    ],
    correctOptionIndex: 2,
  },
];

const A2_LESEN: ExamQuestion[] = [
  {
    id: 'a2_l1',
    module: 'Lesen · Teil 1',
    part: 'Teil 1',
    sectionType: 'lesen',
    questionNumber: 1,
    points: 5,
    audioTrackTitle: 'E-Mail · Umzugshilfe am Samstag',
    audioSubtitle: 'Private invitation from a friend moving apartments',
    audioTranscript:
      'Hallo Leon, endlich habe ich meine neue Wohnung in Leipzig gefunden! Am Samstag um 10 Uhr holen wir den Transporter ab. Wenn du mir beim Tragen der Kisten hilfst, lade ich dich danach auf Pizza ein.',
    prompt: 'Warum schreibt die Person diese E-Mail an Leon?',
    instruction: 'Wählen Sie die richtige Antwort.',
    englishMeaning: 'Why is the sender writing this email to Leon?',
    options: [
      { letter: 'A', title: 'Sie bittet um Hilfe beim Umzug am Samstag', subtitle: 'Asking for help moving on Saturday' },
      { letter: 'B', title: 'Sie möchte Leon ihre alte Wohnung verkaufen', subtitle: 'Wants to sell old flat' },
      { letter: 'C', title: 'Sie sucht ein italienisches Restaurant', subtitle: 'Looking for an Italian restaurant' },
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'a2_l2',
    module: 'Lesen · Teil 2',
    part: 'Teil 2',
    sectionType: 'lesen',
    questionNumber: 2,
    points: 5,
    audioTrackTitle: 'Sportverein · Kursplan Herbst',
    audioSubtitle: 'Community center notice',
    audioTranscript:
      'Für alle Schwimmkurse müssen Sie sich mindestens eine Woche vorher anmelden. Falls ein Kurs ausfällt, erhalten alle Teilnehmer eine E-Mail mit einem Ersatztermin.',
    prompt: 'Was passiert, wenn ein Schwimmkurs nicht stattfinden kann?',
    instruction: 'Lesen Sie die Regel genau.',
    englishMeaning: 'What happens if a swimming class cannot take place?',
    options: [
      { letter: 'A', title: 'Man muss sich erneut anrufen', subtitle: 'Must call again' },
      { letter: 'B', title: 'Die Teilnehmer bekommen per E-Mail einen Ersatztermin', subtitle: 'Participants receive a replacement date by email' },
      { letter: 'C', title: 'Der Kurs wird automatisch um einen Monat verschoben', subtitle: 'Delayed by a month' },
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'a2_l3',
    module: 'Lesen · Teil 3',
    part: 'Teil 3',
    sectionType: 'lesen',
    questionNumber: 3,
    points: 5,
    audioTrackTitle: 'Anzeige · Gebrauchtes Fahrrad',
    audioSubtitle: 'Online classified listing',
    audioTranscript:
      'Verkaufe mein Stadtfahrrad (28 Zoll), erst zwei Jahre alt, neue Bremsen und Licht funktioniert perfekt. Nur Abholung am Hauptbahnhof, kein Versand.',
    prompt: 'Welche Aussage zum Fahrrad ist richtig?',
    instruction: 'Prüfen Sie Zustand und Übergabe.',
    englishMeaning: 'Which statement about the bicycle is correct?',
    options: [
      { letter: 'A', title: 'Es wird kostenlos nach Hause geliefert', subtitle: 'Free home delivery' },
      { letter: 'B', title: 'Das Licht muss repariert werden', subtitle: 'Light needs repair' },
      { letter: 'C', title: 'Der Käufer muss das Fahrrad selbst abholen', subtitle: 'Buyer must pick it up in person' },
    ],
    correctOptionIndex: 2,
  },
];

const B1_HOEREN: ExamQuestion[] = [
  {
    id: 'b1_h1',
    module: 'Hören · Teil 1',
    part: 'Teil 1',
    sectionType: 'hoeren',
    questionNumber: 1,
    points: 5,
    maxReplays: 2,
    pictureHintId: 'office_meeting',
    audioTrackTitle: 'Track 01 · Teambesprechung Homeoffice',
    audioSubtitle: 'Colleagues discussing hybrid work rules',
    audioTranscript:
      'Ab nächsten Monat können alle Mitarbeiter drei Tage pro Woche im Homeoffice arbeiten, solange die Kernarbeitszeit zwischen zehn und fünfzehn Uhr eingehalten wird.',
    prompt: 'Welche Regel gilt künftig für das Homeoffice?',
    instruction: 'Achten Sie auf Tage und Kernarbeitszeit.',
    englishMeaning: 'Which rule applies to working from home in future?',
    options: [
      { letter: 'A', title: 'Bis zu drei Tage Homeoffice mit Kernzeit 10–15 Uhr', subtitle: 'Up to 3 days with core hours 10–15' },
      { letter: 'B', title: 'Homeoffice ist nur noch freitags erlaubt', subtitle: 'Only Fridays allowed' },
      { letter: 'C', title: 'Alle arbeiten komplett ohne feste Zeiten', subtitle: 'No fixed hours at all' },
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'b1_h2',
    module: 'Hören · Teil 2',
    part: 'Teil 2',
    sectionType: 'hoeren',
    questionNumber: 2,
    points: 5,
    maxReplays: 1,
    pictureHintId: 'city_cycling',
    audioTrackTitle: 'Track 02 · Stadtrundfahrt per Fahrrad',
    audioSubtitle: 'Tour guide briefing visitors on traffic rules',
    audioTranscript:
      'Bevor wir losfahren, ein wichtiger Hinweis: In der Fußgängerzone müssen wir absteigen und schieben. Auf der Hauptstraße bleiben wir hintereinander auf dem markierten Radweg.',
    prompt: 'Wie sollen sich die Radfahrer in der Fußgängerzone verhalten?',
    instruction: 'Einmaliges Hören wie im Goethe-Zertifikat B1 Teil 2.',
    englishMeaning: 'How should cyclists behave in the pedestrian zone?',
    options: [
      { letter: 'A', title: 'Langsam nebeneinander fahren', subtitle: 'Ride slowly side by side' },
      { letter: 'B', title: 'Absteigen und das Fahrrad schieben', subtitle: 'Dismount and push the bicycle' },
      { letter: 'C', title: 'Die Klingel dauernd benutzen', subtitle: 'Ring bell continuously' },
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'b1_h3',
    module: 'Hören · Teil 3',
    part: 'Teil 3',
    sectionType: 'hoeren',
    questionNumber: 3,
    points: 5,
    maxReplays: 1,
    pictureHintId: 'classroom_floor',
    audioTrackTitle: 'Track 03 · Interview zu Lerngewohnheiten',
    audioSubtitle: 'Learner sharing experience about studying daily',
    audioTranscript:
      'Früher habe ich nur vor Prüfungen gelernt. Seit ich mir jeden Abend zwei feste Stunden reserviere und laut spreche, vergesse ich deutlich weniger Wörter.',
    prompt: 'Was hat der Sprecherin beim Deutschlernen am meisten geholfen?',
    instruction: 'Listen for contrast between past and current habit.',
    englishMeaning: 'What helped the speaker most when learning German?',
    options: [
      { letter: 'A', title: 'Nur am Wochenende Grammatik lesen', subtitle: 'Reading grammar on weekends only' },
      { letter: 'B', title: 'Untertitel komplett ausschalten', subtitle: 'Turning subtitles off completely' },
      { letter: 'C', title: 'Regelmäßiges tägliches Üben mit lautem Sprechen', subtitle: 'Regular daily practice & speaking aloud' },
    ],
    correctOptionIndex: 2,
  },
];

const B1_LESEN: ExamQuestion[] = [
  {
    id: 'b1_l1',
    module: 'Lesen · Teil 1',
    part: 'Teil 1',
    sectionType: 'lesen',
    questionNumber: 1,
    points: 5,
    audioTrackTitle: 'Blogbeitrag · Leben ohne Smartphone im Urlaub',
    audioSubtitle: 'Personal reflection article (Goethe B1 Lesen style)',
    audioTranscript:
      'Zwei Wochen lang lag mein Handy ausgeschaltet im Koffer. Die ersten zwei Tage fühlte ich mich unruhig, weil ich keine Nachrichten checken konnte. Danach habe ich jedoch viel bewusster gelesen, Menschen beobachtet und deutlich besser geschlafen.',
    prompt: 'Wie hat sich die Autorin nach den ersten zwei Tagen gefühlt?',
    instruction: 'Lesen Sie die Entwicklung der Autorin.',
    englishMeaning: 'How did the author feel after the first two days?',
    options: [
      { letter: 'A', title: 'Entspannter und aufmerksamer für ihre Umgebung', subtitle: 'More relaxed and observant' },
      { letter: 'B', title: 'Sie hat den Urlaub sofort abgebrochen', subtitle: 'Cancelled her vacation' },
      { letter: 'C', title: 'Sie konnte überhaupt nicht schlafen', subtitle: 'Could not sleep at all' },
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'b1_l2',
    module: 'Lesen · Teil 2',
    part: 'Teil 2',
    sectionType: 'lesen',
    questionNumber: 2,
    points: 5,
    audioTrackTitle: 'Zeitungsbericht · Mehr Grünflächen in Innenstädten',
    audioSubtitle: 'Urban climate adaptation report',
    audioTranscript:
      'Viele Städte pflanzen heute gezielt schattenspendende Bäume an belebten Plätzen, weil versiegelter Asphalt im Sommer stark aufheizt. Dadurch sinkt die gefühlte Temperatur um mehrere Grad.',
    prompt: 'Warum werden in vielen Städten mehr Bäume gepflanzt?',
    instruction: 'Finden Sie Ursache und Wirkung.',
    englishMeaning: 'Why are more trees being planted in many cities?',
    options: [
      { letter: 'A', title: 'Um Parkplätze für Autos zu vergrößern', subtitle: 'To expand car parking' },
      { letter: 'B', title: 'Um sommerliche Hitze in der Stadt zu reduzieren', subtitle: 'To reduce summer heat in cities' },
      { letter: 'C', title: 'Weil Obstbäume Geld für Schulen sparen', subtitle: 'To save school budgets' },
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'b1_l3',
    module: 'Lesen · Teil 3',
    part: 'Teil 3',
    sectionType: 'lesen',
    questionNumber: 3,
    points: 5,
    audioTrackTitle: 'Forumsdiskussion · Arbeitszeitverkürzung',
    audioSubtitle: 'Opinion post comparing pros and cons',
    audioTranscript:
      'Eine Vier-Tage-Woche steigert aus meiner Sicht die Zufriedenheit, allerdings funktioniert sie nicht in jedem Beruf gleich gut. Gerade im Pflegebereich braucht man verlässliche Schichtpläne und genug Personal.',
    prompt: 'Welche Einschränkung nennt der Verfasser zur Vier-Tage-Woche?',
    instruction: 'Achten Sie auf das Wort "allerdings".',
    englishMeaning: 'Which limitation does the author mention regarding a four-day week?',
    options: [
      { letter: 'A', title: 'Sie senkt die Motivation aller Angestellten', subtitle: 'Lowers motivation everywhere' },
      { letter: 'B', title: 'Sie ist gesetzlich in Deutschland verboten', subtitle: 'Legally banned in Germany' },
      { letter: 'C', title: 'Sie lässt sich nicht in allen Branchen gleich leicht umsetzen', subtitle: 'Not equally easy to implement in all sectors' },
    ],
    correctOptionIndex: 2,
  },
];

const B2_HOEREN: ExamQuestion[] = [
  {
    id: 'b2_h1',
    module: 'Hören · Teil 1',
    part: 'Teil 1',
    sectionType: 'hoeren',
    questionNumber: 1,
    points: 5,
    maxReplays: 1,
    pictureHintId: 'office_meeting',
    audioTrackTitle: 'Track 01 · Podcast Beruf & Weiterbildung',
    audioSubtitle: 'Radio discussion on lifelong learning',
    audioTranscript:
      'Fachkräfte wechseln heute seltener aus Unzufriedenheit den Beruf, sondern weil sich digitale Werkzeuge rasant weiterentwickeln. Wer regelmäßig Weiterbildungen nutzt, bleibt langfristig flexibel.',
    prompt: 'Worin sieht der Experte den Hauptgrund für berufliche Neuorientierung?',
    instruction: 'Analysieren Sie die Kernaussage des Experten.',
    englishMeaning: 'What does the expert identify as the main driver of career upskilling?',
    options: [
      { letter: 'A', title: 'Der schnelle Wandel digitaler Arbeitsprozesse', subtitle: 'Rapid evolution of digital tools' },
      { letter: 'B', title: 'Fehlende Urlaubstage in Großunternehmen', subtitle: 'Lack of vacation days' },
      { letter: 'C', title: 'Zu lange Arbeitswege auf dem Land', subtitle: 'Long rural commutes' },
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'b2_h2',
    module: 'Hören · Teil 2',
    part: 'Teil 2',
    sectionType: 'hoeren',
    questionNumber: 2,
    points: 5,
    maxReplays: 1,
    pictureHintId: 'city_cycling',
    audioTrackTitle: 'Track 02 · Interview Mobilitätswende',
    audioSubtitle: 'Municipal planner on public transit & bike lanes',
    audioTranscript:
      'Ein bloßes Verbot von Privatfahrzeugen reicht nicht aus; zunächst müssen Taktfrequenzen im Nahverkehr spürbar erhöht und sichere Umsteigeorte geschaffen werden.',
    prompt: 'Welche Voraussetzung betont die Planerin für eine erfolgreiche Verkehrswende?',
    instruction: 'Einmaliges Hören · Argumentationslogik erkennen.',
    englishMeaning: 'Which prerequisite does the planner emphasize for transport transition?',
    options: [
      { letter: 'A', title: 'Sofortige Abschaffung aller Buslinien', subtitle: 'Abolishing bus lines immediately' },
      { letter: 'B', title: 'Ausbau zuverlässiger ÖPNV-Takte vor Verboten', subtitle: 'Expanding reliable transit frequency before bans' },
      { letter: 'C', title: 'Höhere Parkgebühren ausschließlich sonntags', subtitle: 'Sunday-only parking fees' },
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'b2_h3',
    module: 'Hören · Teil 3',
    part: 'Teil 3',
    sectionType: 'hoeren',
    questionNumber: 3,
    points: 5,
    maxReplays: 1,
    pictureHintId: 'university_lecture',
    audioTrackTitle: 'Track 03 · Podiumsdiskussion Wissenschaft',
    audioSubtitle: 'Evaluating study findings carefully',
    audioTranscript:
      'Obwohl die Umfrage einen positiven Trend zeigt, sollte man vorsichtig bleiben: Befragt wurden überwiegend Studierende in Großstädten, sodass die Ergebnisse nicht repräsentativ für alle Regionen sind.',
    prompt: 'Welchen methodischen Kritikpunkt äußert der Wissenschaftler?',
    instruction: 'Erkennen Sie die Einschränkung der Aussagekraft.',
    englishMeaning: 'What methodological criticism does the researcher raise?',
    options: [
      { letter: 'A', title: 'Die Daten wurden vor zehn Jahren erhoben', subtitle: 'Data is ten years old' },
      { letter: 'B', title: 'Es fehlten jegliche Fragen zur Bildung', subtitle: 'Missing education questions' },
      { letter: 'C', title: 'Die Stichprobe bildet nicht alle Bevölkerungsgruppen ab', subtitle: 'Sample is not regionally representative' },
    ],
    correctOptionIndex: 2,
  },
];

const B2_LESEN: ExamQuestion[] = [
  {
    id: 'b2_l1',
    module: 'Lesen · Teil 1',
    part: 'Teil 1',
    sectionType: 'lesen',
    questionNumber: 1,
    points: 5,
    audioTrackTitle: 'Leitartikel · Künstliche Intelligenz in Redaktionen',
    audioSubtitle: 'Editorial nuance & journalistic responsibility',
    audioTranscript:
      'Automatisierte Systeme können zwar Wetter- und Börsendaten innerhalb von Sekunden zusammenfassen, doch investigative Recherche, Quellenprüfung und kritische Einordnung bleiben unverzichtbare Aufgaben menschlicher Redaktionen.',
    prompt: 'Welche Position vertritt der Leitartikel?',
    instruction: 'Unterscheiden Sie Unterstützung vs. Ersetzung.',
    englishMeaning: 'What stance does the editorial take?',
    options: [
      { letter: 'A', title: 'KI entlastet bei Routinefakten, ersetzt aber keine Recherche', subtitle: 'AI aids routine summaries, cannot replace investigative journalism' },
      { letter: 'B', title: 'Redaktionen sollten künftig ganz ohne Menschen arbeiten', subtitle: 'Newsrooms should remove humans' },
      { letter: 'C', title: 'Wetterdaten dürfen nicht mehr veröffentlicht werden', subtitle: 'Weather data should not be published' },
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'b2_l2',
    module: 'Lesen · Teil 2',
    part: 'Teil 2',
    sectionType: 'lesen',
    questionNumber: 2,
    points: 5,
    audioTrackTitle: 'Unternehmensmitteilung · Nachhaltige Lieferketten',
    audioSubtitle: 'Corporate compliance report excerpt',
    audioTranscript:
      'Um Emissionen messbar zu senken, verpflichtet sich der Betrieb, Verpackungsmaterialien bis Ende des Jahres um vierzig Prozent zu reduzieren und regionale Zulieferer bevorzugt zu beauftragen.',
    prompt: 'Welche zwei Maßnahmen setzt das Unternehmen um?',
    instruction: 'Vergleichen Sie konkrete Fakten im Text.',
    englishMeaning: 'Which two measures is the company implementing?',
    options: [
      { letter: 'A', title: 'Exportstopp und Preiserhöhung', subtitle: 'Export freeze and price hike' },
      { letter: 'B', title: 'Weniger Verpackung und mehr regionale Partner', subtitle: 'Less packaging and regional suppliers' },
      { letter: 'C', title: 'Verlagerung aller Werke ins Ausland', subtitle: 'Moving plants abroad' },
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'b2_l3',
    module: 'Lesen · Teil 3',
    part: 'Teil 3',
    sectionType: 'lesen',
    questionNumber: 3,
    points: 5,
    audioTrackTitle: 'Leserbrief · Öffentliche Bibliotheken als Lernorte',
    audioSubtitle: 'Critical reader letter on civic spaces',
    audioTranscript:
      'Wer Bibliotheken bloß als Ausleihorte für Bücher betrachtet, übersieht ihre soziale Funktion: Sie bieten ruhige Arbeitsplätze, kostenfreien Wissenszugang und Begegnung ohne Konsumzwang.',
    prompt: 'Was hebt der Leserbrief besonders positiv an Bibliotheken hervor?',
    instruction: 'Identifizieren Sie das Hauptargument.',
    englishMeaning: 'What does the letter emphasize most positively about libraries?',
    options: [
      { letter: 'A', title: 'Sie verkaufen preiswerte Getränke', subtitle: 'Selling cheap drinks' },
      { letter: 'B', title: 'Sie verleihen ausschließlich digitale Zeitungen', subtitle: 'Lending digital newspapers only' },
      { letter: 'C', title: 'Sie ermöglichen offenes Lernen ohne Konsumpflicht', subtitle: 'Open learning space with no obligation to spend' },
    ],
    correctOptionIndex: 2,
  },
];

const C1_HOEREN: ExamQuestion[] = [
  {
    id: 'c1_h1',
    module: 'Hören · Teil 1',
    part: 'Teil 1',
    sectionType: 'hoeren',
    questionNumber: 1,
    points: 5,
    maxReplays: 1,
    pictureHintId: 'university_lecture',
    audioTrackTitle: 'Track 01 · Ringvorlesung Energieforschung',
    audioSubtitle: 'University lecture excerpt (TestDaF / Goethe C1 register)',
    audioTranscript:
      'Entscheidend für die Netzstabilität ist weniger die reine Spitzenleistung erneuerbarer Anlagen, sondern vielmehr die räumliche Vernetzung sowie der Ausbau dezentraler Speichertechnologien.',
    prompt: 'Worauf legt der Dozent den eigentlichen Schwerpunkt bei der Netzstabilität?',
    instruction: 'Achten Sie auf die Gegenüberstellung "weniger ... sondern vielmehr".',
    englishMeaning: 'Where does the lecturer place primary emphasis regarding grid stability?',
    options: [
      { letter: 'A', title: 'Auf Vernetzung und dezentrale Energiespeicher', subtitle: 'Interconnection and decentralized storage' },
      { letter: 'B', title: 'Ausschließlich auf den Bau höherer Windräder', subtitle: 'Taller turbines only' },
      { letter: 'C', title: 'Auf den Verzicht industrieller Stromnetze', subtitle: 'Removing industrial grids' },
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'c1_h2',
    module: 'Hören · Teil 2',
    part: 'Teil 2',
    sectionType: 'hoeren',
    questionNumber: 2,
    points: 5,
    maxReplays: 1,
    pictureHintId: 'conference_stage',
    audioTrackTitle: 'Track 02 · Fachsymposium Mehrsprachigkeit',
    audioSubtitle: 'Linguist addressing heritage language retention',
    audioTranscript:
      'Empirische Langzeitstudien widerlegen die alte Befürchtung, frühe Mehrsprachigkeit überfordere Kinder; vielmehr fördert sie metasprachliche Bewusstheit, sofern beide Sprachen wertgeschätzt werden.',
    prompt: 'Welche Bedingung verknüpft die Referentin mit dem Erfolg früher Mehrsprachigkeit?',
    instruction: 'Achten Sie auf den Konditionalsatz ("sofern").',
    englishMeaning: 'Which condition does the speaker tie to successful early multilingualism?',
    options: [
      { letter: 'A', title: 'Trennung der Sprachen bis zum zwölften Lebensjahr', subtitle: 'Separating languages until age 12' },
      { letter: 'B', title: 'Gesellschaftliche und familiäre Wertschätzung beider Sprachen', subtitle: 'Valuing both languages actively' },
      { letter: 'C', title: 'Verzicht auf schriftlichen Unterricht', subtitle: 'Avoiding written instruction' },
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'c1_h3',
    module: 'Hören · Teil 3',
    part: 'Teil 3',
    sectionType: 'hoeren',
    questionNumber: 3,
    points: 5,
    maxReplays: 1,
    pictureHintId: 'office_meeting',
    audioTrackTitle: 'Track 03 · Rundfunkkommentar Stadtentwicklung',
    audioSubtitle: 'Critical commentary on urban housing policy',
    audioTranscript:
      'Zwar klingen Neubauziele auf dem Papier ambitioniert, doch solange Genehmigungsverfahren sich über Jahre hinziehen, bleibt bezahlbarer Wohnraum für junge Familien Mangelware.',
    prompt: 'Welches Hindernis bremst laut Kommentar den Wohnungsbau?',
    instruction: 'Einmaliges Hören · Konzessivstruktur "zwar ... doch".',
    englishMeaning: 'What obstacle slows housing construction according to the commentary?',
    options: [
      { letter: 'A', title: 'Mangelndes Interesse junger Familien an Städten', subtitle: 'Lack of family demand' },
      { letter: 'B', title: 'Vollständiges Fehlen von Architekturbüros', subtitle: 'No architecture firms' },
      { letter: 'C', title: 'Langwierige behördliche Genehmigungsprozesse', subtitle: 'Lengthy administrative approval procedures' },
    ],
    correctOptionIndex: 2,
  },
];

const C1_LESEN: ExamQuestion[] = [
  {
    id: 'c1_l1',
    module: 'Lesen · Teil 1',
    part: 'Teil 1',
    sectionType: 'lesen',
    questionNumber: 1,
    points: 5,
    audioTrackTitle: 'Wissenschaftsjournal · Kognitive Ermüdung im digitalen Alltag',
    audioSubtitle: 'Academic synthesis passage (C1 level)',
    audioTranscript:
      'Ständige Benachrichtigungen fragmentieren unsere Aufmerksamkeitsspanne selbst dann, wenn wir sie ignorieren, weil bereits die bloße Erwartung einer Nachricht Arbeitsgedächtniskapazität bindet.',
    prompt: 'Warum beeinträchtigen Benachrichtigungen die Konzentration laut Studie?',
    instruction: 'Analysieren Sie die kausale Begründung.',
    englishMeaning: 'Why do notifications impair focus according to the study?',
    options: [
      { letter: 'A', title: 'Schon die Erwartung eines Signals beansprucht das Arbeitsgedächtnis', subtitle: 'Anticipation alone consumes working memory' },
      { letter: 'B', title: 'Weil Bildschirme automatisch abgeschaltet werden', subtitle: 'Screens turn off automatically' },
      { letter: 'C', title: 'Nur bei akustischen Klingeltönen tritt Ermüdung auf', subtitle: 'Only audible ringtones matter' },
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'c1_l2',
    module: 'Lesen · Teil 2',
    part: 'Teil 2',
    sectionType: 'lesen',
    questionNumber: 2,
    points: 5,
    audioTrackTitle: 'Kulturteil · Wandel öffentlicher Debattenkultur',
    audioSubtitle: 'Editorial essay excerpt',
    audioTranscript:
      'Eine lebendige Demokratie bedarf kontroverser Sachdebatten; problematisch wird es erst dort, wo differenzierte Argumente zugunsten zugespitzter Empörung verdrängt werden.',
    prompt: 'Was kritisiert der Essay an modernen Debatten?',
    instruction: 'Erfassen Sie den feinen Unterschied im Text.',
    englishMeaning: 'What does the essay criticize about modern debates?',
    options: [
      { letter: 'A', title: 'Dass überhaupt Meinungsverschiedenheiten bestehen', subtitle: 'The existence of disagreement itself' },
      { letter: 'B', title: 'Dass Nuancen hinter polarisierender Zuspitzung zurücktreten', subtitle: 'Nuance gets displaced by polarized outrage' },
      { letter: 'C', title: 'Dass Fachleute zu viel Redezeit erhalten', subtitle: 'Experts get too much time' },
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'c1_l3',
    module: 'Lesen · Teil 3',
    part: 'Teil 3',
    sectionType: 'lesen',
    questionNumber: 3,
    points: 5,
    audioTrackTitle: 'Forschungsbericht · Interdisziplinäre Hochschulprojekte',
    audioSubtitle: 'Institutional policy evaluation',
    audioTranscript:
      'Obwohl interdisziplinäre Teams initial mehr Abstimmungszeit benötigen, übertreffen ihre Lösungen langfristig jene homogener Fachgruppen an Innovationskraft.',
    prompt: 'Welche Bilanz zieht der Bericht über interdisziplinäre Teams?',
    instruction: 'Prüfen Sie den kurzfristigen Aufwand vs. langfristigen Ertrag.',
    englishMeaning: 'What balance does the report draw on interdisciplinary teams?',
    options: [
      { letter: 'A', title: 'Sie scheitern regelmäßig an Sprachbarrieren', subtitle: 'Fail regularly' },
      { letter: 'B', title: 'Sie benötigen keinerlei Koordination', subtitle: 'Need zero coordination' },
      { letter: 'C', title: 'Höherer Abstimmungsaufwand zahlt sich durch stärkere Innovation aus', subtitle: 'Higher coordination pays off via stronger innovation' },
    ],
    correctOptionIndex: 2,
  },
];

const C2_HOEREN: ExamQuestion[] = [
  {
    id: 'c2_h1',
    module: 'Hören · Teil 1',
    part: 'Teil 1',
    sectionType: 'hoeren',
    questionNumber: 1,
    points: 5,
    maxReplays: 1,
    pictureHintId: 'conference_stage',
    audioTrackTitle: 'Track 01 · Essayistische Radioanalyse',
    audioSubtitle: 'Nuanced cultural philosophy broadcast (GDS C2)',
    audioTranscript:
      'Fortschrittsglaube schlägt dort in Blindheit um, wo Effizienzsteigerung zum Selbstzweck erhoben wird und die Frage nach dem gesellschaftlichen Sinn verstummt.',
    prompt: 'Welcher Gedanke steht im Zentrum der Radioanalyse?',
    instruction: 'Erfassen Sie die rhetorische Pointe.',
    englishMeaning: 'What central thought is expressed in the broadcast analysis?',
    options: [
      { letter: 'A', title: 'Effizienz ohne Sinnreflexion verfehlt echten Fortschritt', subtitle: 'Efficiency without reflection on purpose misses true progress' },
      { letter: 'B', title: 'Technischer Fortschritt sei grundsätzlich abzulehnen', subtitle: 'Progress should be rejected outright' },
      { letter: 'C', title: 'Gesellschaften benötigen keine Produktivität mehr', subtitle: 'Societies need no productivity' },
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'c2_h2',
    module: 'Hören · Teil 2',
    part: 'Teil 2',
    sectionType: 'hoeren',
    questionNumber: 2,
    points: 5,
    maxReplays: 1,
    pictureHintId: 'university_lecture',
    audioTrackTitle: 'Track 02 · Podium Literatur & Übersetzung',
    audioSubtitle: 'Literary translators debating fidelity vs. tone',
    audioTranscript:
      'Eine wörtliche Übertragung verrät mitunter den Geist eines Romans; erst wer Rhythmus, Ironie und Atem des Originals im Zielidiom neu erschafft, wird dem Werk gerecht.',
    prompt: 'Wodurch zeichnet sich laut Sprecherin eine gelungene literarische Übersetzung aus?',
    instruction: 'Einmaliges Hören · Stilistische Differenzierung.',
    englishMeaning: 'What defines a successful literary translation according to the speaker?',
    options: [
      { letter: 'A', title: 'Streng wortgetreue Abbildung jeder Satzstruktur', subtitle: 'Strict word-for-word mirroring' },
      { letter: 'B', title: 'Schöpferische Nachbildung von Ton, Rhythmus und Ironie', subtitle: 'Creative recreation of tone, rhythm, and irony' },
      { letter: 'C', title: 'Kürzung aller metaphorischen Passagen', subtitle: 'Cutting all metaphors' },
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'c2_h3',
    module: 'Hören · Teil 3',
    part: 'Teil 3',
    sectionType: 'hoeren',
    questionNumber: 3,
    points: 5,
    maxReplays: 1,
    pictureHintId: 'office_meeting',
    audioTrackTitle: 'Track 03 · Wirtschaftsethisches Kolloquium',
    audioSubtitle: 'Executive panel on algorithmic accountability',
    audioTranscript:
      'Transparenzberichte dürfen kein Feigenblatt bleiben; vielmehr muss nachvollziehbar bleiben, wer bei fehlerhaften Prognosen die rechtliche und ethische Verantwortung trägt.',
    prompt: 'Was fordert der Diskussionsteilnehmer über bloße Transparenz hinaus?',
    instruction: 'Verstehen Sie die Redewendung "kein Feigenblatt".',
    englishMeaning: 'What does the panelist demand beyond mere transparency reports?',
    options: [
      { letter: 'A', title: 'Verzicht auf schriftliche Dokumentation', subtitle: 'Skipping documentation' },
      { letter: 'B', title: 'Vollständige Geheimhaltung aller Prüfberichte', subtitle: 'Full secrecy of audits' },
      { letter: 'C', title: 'Klare Zurechenbarkeit rechtlicher und ethischer Haftung', subtitle: 'Clear attribution of legal and ethical accountability' },
    ],
    correctOptionIndex: 2,
  },
];

const C2_LESEN: ExamQuestion[] = [
  {
    id: 'c2_l1',
    module: 'Lesen · Teil 1',
    part: 'Teil 1',
    sectionType: 'lesen',
    questionNumber: 1,
    points: 5,
    audioTrackTitle: 'Feuilleton · Die Ökonomie der Aufmerksamkeit',
    audioSubtitle: 'High-register journalistic prose',
    audioTranscript:
      'Wo jedes Schweigen als Leerstelle gilt, die unverzüglich mit Kommentar gefüllt werden muss, verkümmert jene gedankliche Reife, die erst aus dem Zögern erwächst.',
    prompt: 'Welche These vertritt der Text über gedankliche Reife?',
    instruction: 'Lesen Sie die sprachliche Verdichtung genau.',
    englishMeaning: 'What thesis does the text advance about intellectual maturity?',
    options: [
      { letter: 'A', title: 'Sie braucht bewusste Pausen und Raum zum Nachdenken', subtitle: 'It requires deliberate pauses and reflection' },
      { letter: 'B', title: 'Sie entsteht durch möglichst schnelle Kommentare', subtitle: 'It arises from rapid commenting' },
      { letter: 'C', title: 'Schweigen verhindert gesellschaftlichen Austausch', subtitle: 'Silence blocks exchange' },
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'c2_l2',
    module: 'Lesen · Teil 2',
    part: 'Teil 2',
    sectionType: 'lesen',
    questionNumber: 2,
    points: 5,
    audioTrackTitle: 'Rechtsphilosophischer Auszug · Norm und Ermessen',
    audioSubtitle: 'Formal institutional discourse',
    audioTranscript:
      'Ein Gesetz vermag nicht jede Einzelfallkonstellation vorwegzunehmen; gerade deshalb erfordert rechtsstaatliche Praxis geschultes Augenmaß innerhalb klarer Prinzipien.',
    prompt: 'Warum bleibt richterliches Augenmaß laut Auszug unverzichtbar?',
    instruction: 'Analysieren Sie die juristisch-philosophische Begründung.',
    englishMeaning: 'Why does measured judicial judgment remain indispensable according to the excerpt?',
    options: [
      { letter: 'A', title: 'Weil Gesetze völlig beliebig formuliert werden', subtitle: 'Because laws are arbitrary' },
      { letter: 'B', title: 'Weil abstrakte Normen nicht jeden konkreten Einzelfall exakt abbilden', subtitle: 'Abstract rules cannot pre-empt every unique case' },
      { letter: 'C', title: 'Um schriftliche Urteilsbegründungen abzuschaffen', subtitle: 'To abolish written rulings' },
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'c2_l3',
    module: 'Lesen · Teil 3',
    part: 'Teil 3',
    sectionType: 'lesen',
    questionNumber: 3,
    points: 5,
    audioTrackTitle: 'Architekturkritik · Weiterbauen im Bestand',
    audioSubtitle: 'Critique on adaptive reuse in cities',
    audioTranscript:
      'Anstatt historische Bausubstanz vorschnell einer vermeintlich makellosen Neubauästhetik zu opfern, liegt die eigentliche Meisterschaft im behutsamen Weiterdenken des Vorhandenen.',
    prompt: 'Wofür plädiert die Architekturkritik?',
    instruction: 'Erkennen Sie die wertende Haltung.',
    englishMeaning: 'What does the architectural critique advocate for?',
    options: [
      { letter: 'A', title: 'Für den konsequenten Abriss älterer Quartiere', subtitle: 'Systematic demolition of old quarters' },
      { letter: 'B', title: 'Für reine Kopien barocker Fassaden ohne Nutzung', subtitle: 'Purely decorative copies' },
      { letter: 'C', title: 'Für eine respektvolle Weiterentwicklung bestehender Gebäude', subtitle: 'Thoughtful adaptive evolution of existing buildings' },
    ],
    correctOptionIndex: 2,
  },
];

function buildWritingTasksForLevel(level: CourseLevelId): WritingExamTask[] {
  if (level === 'A1') return SCHREIBEN_EXAM_TASKS;
  if (level === 'A2') {
    return [
      {
        id: 'a2_w1',
        part: 'Teil 1',
        title: 'SMS an eine Freundin (Treffen verschieben)',
        germanPrompt:
          'Sie wollten heute um 17 Uhr mit Lara Kaffee trinken, müssen aber länger arbeiten. Schreiben Sie eine kurze Nachricht: Entschuldigen Sie sich, nennen Sie den Grund und schlagen Sie morgen 18 Uhr vor.',
        englishMeaning: 'Write a short message apologizing for delaying coffee due to work and proposing tomorrow at 6 PM.',
        checklist: ['Anrede + Entschuldigung', 'Grund (länger arbeiten)', 'Neuer Vorschlag (morgen 18 Uhr)'],
        targetWords: 30,
        points: 10,
      },
      {
        id: 'a2_w2',
        part: 'Teil 2',
        title: 'E-Mail an die Sprachschule (Kurswechsel)',
        germanPrompt:
          'Sie besuchen aktuell einen Vormittagskurs, haben aber eine neue Arbeit gefunden. Schreiben Sie eine höfliche E-Mail an Frau Weber und fragen Sie nach einem Abendkurs.',
        englishMeaning: 'Write a polite email to Ms. Weber requesting to switch to an evening German class due to a new job.',
        checklist: ['Sehr geehrte Frau Weber,', 'Begründung im Perfekt/Präsens', 'Frage nach Abendkurs + Gruß'],
        targetWords: 45,
        points: 15,
      },
      {
        id: 'a2_w3',
        part: 'Teil 3',
        title: 'Rückmeldung zu einem Stadtfest (Kurzbericht)',
        germanPrompt:
          'Sie waren am Wochenende auf einem Straßenfest in Ihrer Stadt. Beschreiben Sie kurz für Ihren Kurs: Mit wem waren Sie dort, was hat Ihnen gefallen und was war nicht so gut?',
        englishMeaning: 'Describe a weekend street festival: who went, what you enjoyed, and one drawback.',
        checklist: ['Perfekt-Formen (war / hat gefallen)', 'Verbindungswörter (weil / aber)', 'Eigene Empfehlung'],
        targetWords: 50,
        points: 15,
      },
    ];
  }
  if (level === 'B1') {
    return [
      {
        id: 'b1_w1',
        part: 'Teil 1',
        title: 'Persönliche E-Mail (Erlebnis & Einladung)',
        germanPrompt:
          'Sie haben letzte Woche ein interessantes Kulturfest besucht. Berichten Sie einem Freund darüber, erklären Sie, warum es sich gelohnt hat, und laden Sie ihn zum nächsten Termin ein.',
        englishMeaning: 'Report on a cultural event to a friend, explain why it was worthwhile, and invite them next time.',
        checklist: ['Bericht im Präteritum/Perfekt', 'Begründung mit "weil / deshalb"', 'Einladung mit Terminvorschlag'],
        targetWords: 80,
        points: 15,
      },
      {
        id: 'b1_w2',
        part: 'Teil 2',
        title: 'Forumsbeitrag (Online-Lernen vs. Präsenzkurs)',
        germanPrompt:
          'Äußern Sie Ihre begründete Meinung in einem Online-Forum zum Thema „Deutsch im digitalen Kurs oder im Klassenzimmer lernen?“ Nennen Sie Vor- und Nachteile.',
        englishMeaning: 'Write a reasoned forum opinion comparing online vs. classroom German learning with pros and cons.',
        checklist: ['Eigene Position (Meiner Meinung nach...)', 'Mindestens 1 Vorteil & 1 Nachteil', 'Konjunktiv II / Konnektoren'],
        targetWords: 90,
        points: 15,
      },
      {
        id: 'b1_w3',
        part: 'Teil 3',
        title: 'Formelle Entschuldigung an die Kursleitung',
        germanPrompt:
          'Sie können am kommenden Prüfungsvorbereitungstag wegen eines wichtigen Behördentermins nicht teilnehmen. Schreiben Sie eine formelle Mitteilung und bitten Sie um die Übungsblätter.',
        englishMeaning: 'Write a formal excuse to your instructor for missing prep day and request the worksheets.',
        checklist: ['Formelle Anrede', 'Höfliche Bitte im Konjunktiv II (Könnten Sie...)', 'Mit freundlichen Grüßen'],
        targetWords: 45,
        points: 10,
      },
    ];
  }
  return [
    {
      id: `${level.toLowerCase()}_w1`,
      part: 'Teil 1',
      title: `${level} Strukturierter Kommentar / Stellungnahme`,
      germanPrompt: `Verfassen Sie auf Niveau ${level} eine kohärente Stellungnahme zum Thema „Künstliche Intelligenz als Lernbegleiter im Sprachunterricht: Chance oder Risiko?“. Wägen Sie zwei Perspektiven ab und ziehen Sie ein Fazit.`,
      englishMeaning: `Write a structured ${level} opinion essay weighing opportunities vs. risks of AI companions in language learning with a clear conclusion.`,
      checklist: [
        'Einleitung mit Problemaufriss',
        'Differenzierte Pro/Contra-Argumentation (einerseits ... andererseits)',
        `Niveau-angemessener Wortschatz (${level}) & klares Fazit`,
      ],
      targetWords: level === 'B2' ? 120 : 160,
      points: 20,
    },
    {
      id: `${level.toLowerCase()}_w2`,
      part: 'Teil 2',
      title: `${level} Formelle Beschwerde / Sachliche Anfrage`,
      germanPrompt: `Schreiben Sie eine formelle E-Mail an einen Seminarveranstalter (${level}): Die angekündigten Praxisworkshops fielen aus und die Unterlagen waren unvollständig. Bitten Sie sachlich um Nachbesserung oder Teilerstattung.`,
      englishMeaning: `Write a formal ${level} letter addressing missing workshops/materials professionally and requesting remediation.`,
      checklist: ['Sachlich-höflicher Ton', 'Konkrete Mängelbeschreibung', 'Klare Frist & Forderung'],
      targetWords: 90,
      points: 15,
    },
    {
      id: `${level.toLowerCase()}_w3`,
      part: 'Teil 3',
      title: `${level} Kurzresümee & Handlungsempfehlung`,
      germanPrompt: `Fassen Sie in 4–5 präzisen Sätzen zusammen, wie Berufstätige durch täglich zwei Stunden fokussierte Sprachpraxis nachhaltig ${level}-Sicherheit erreichen.`,
      englishMeaning: `Summarize in 4–5 precise German sentences how professionals achieve ${level} fluency through 2 hours of daily structured practice.`,
      checklist: ['Nominalstil / Passiv oder Partizipialkonstruktion', 'Kausale Struktur', 'Präzise Schlussfolgerung'],
      targetWords: 70,
      points: 15,
    },
  ];
}

function buildSpeakingTasksForLevel(level: CourseLevelId): SpeakingExamTask[] {
  const selfIntroPrompts: Record<CourseLevelId, SpeakingExamTask> = {
    A1: {
      id: 'a1_s1',
      part: 'Teil 1',
      title: 'Sich vorstellen (Pflichtteil · Self-Introduction)',
      includesSelfIntro: true,
      germanPrompt:
        'Stellen Sie sich bitte kurz auf Deutsch vor! Nennen Sie Name, Alter, Land, Wohnort, Sprachen, Beruf/Studium und ein Hobby.',
      englishMeaning:
        'Mandatory Goethe/telc A1 Teil 1: Introduce yourself in German covering name, age, country, city, languages, profession, and a hobby.',
      guidedPoints: ['Name', 'Alter', 'Land / Heimat', 'Wohnort', 'Sprachen', 'Beruf', 'Hobbys'],
      sampleResponseGerman:
        'Hallo! Ich heiße Abhishek, ich bin fünfundzwanzig Jahre alt und komme aus Indien. Jetzt lerne ich Deutsch, weil ich in Berlin arbeiten möchte. Ich spreche Englisch, Malayalam und ein bisschen Deutsch. In meiner Freizeit lese ich gern und trinke Kaffee.',
      sampleResponseIpa:
        '/ˈhaloː | ɪç ˈhaɪ̯sə ... ɪç bɪn ... jaːʁə alt ʊnt ˈkɔmə aʊ̯s ˈɪndiən/',
      targetSeconds: 60,
      points: 15,
    },
    A2: {
      id: 'a2_s1',
      part: 'Teil 1',
      title: 'Sich vorstellen & Alltagsgespräch (Pflichtteil)',
      includesSelfIntro: true,
      germanPrompt:
        'Stellen Sie sich vor und erzählen Sie kurz von Ihrem Alltag, warum Sie Deutsch lernen und was Sie am Wochenende gern machen.',
      englishMeaning:
        'Introduce yourself (sich vorstellen) plus explain your daily routine, why you study German, and weekend habits.',
      guidedPoints: ['Name & Herkunft', 'Tagesablauf / Beruf', 'Warum Deutsch?', 'Wochenendpläne'],
      sampleResponseGerman:
        'Guten Tag! Mein Name ist Abhishek und ich wohne zurzeit in Kochi. Ich arbeite als Ingenieur und lerne seit einigen Monaten intensiv Deutsch. Am Wochenende treffe ich meine Familie oder bereite mich auf die A2-Prüfung vor.',
      sampleResponseIpa: '/ˈɡuːtn̩ taːk | maɪ̯n ˈnaːmə ɪst .../',
      targetSeconds: 75,
      points: 15,
    },
    B1: {
      id: 'b1_s1',
      part: 'Teil 1',
      title: 'Sich vorstellen & Gemeinsam planen (Pflichtteil)',
      includesSelfIntro: true,
      germanPrompt:
        'Stellen Sie sich zunächst persönlich vor (sich vorstellen: Hintergrund, Lernziele, berufliche Pläne) und schlagen Sie danach ein gemeinsames Lernprojekt am Wochenende vor.',
      englishMeaning:
        'Begin with a personal self-introduction (sich vorstellen), then propose a joint weekend study project.',
      guidedPoints: ['Persönliche Vorstellung', 'Bisherige Sprachreise', 'B1-Prüfungsziel', 'Gemeinsamer Terminvorschlag'],
      sampleResponseGerman:
        'Hallo zusammen! Ich heiße Abhishek, komme ursprünglich aus Indien und möchte bald in Deutschland im technischen Bereich arbeiten. Deshalb übe ich täglich zwei Stunden Deutsch. Wollen wir am Samstag zusammen den Sprechteil trainieren?',
      sampleResponseIpa: '/ˈhaloː tsuˈzamən | ɪç ˈhaɪ̯sə .../',
      targetSeconds: 90,
      points: 15,
    },
    B2: {
      id: 'b2_s1',
      part: 'Teil 1',
      title: 'Sich vorstellen im Fachkontext (Pflichtteil)',
      includesSelfIntro: true,
      germanPrompt:
        'Stellen Sie sich souverän vor (sich vorstellen): Skizzieren Sie Ihren beruflichen Werdegang, Ihre interkulturellen Stärken und Ihre konkreten Ziele auf B2-Niveau.',
      englishMeaning:
        'Present a confident professional self-introduction (sich vorstellen) highlighting career background and B2 goals.',
      guidedPoints: ['Werdegang & Fachgebiet', 'Sprachbiografie', 'B2-Motivation', 'Zukunftsperspektive'],
      sampleResponseGerman:
        'Guten Tag! Mein Name ist Abhishek. Nach meinem Studium habe ich erste Berufserfahrung im Projektmanagement gesammelt. Auf B2-Niveau lege ich besonderen Wert darauf, komplexe Sachverhalte präzise auf Deutsch zu verhandeln.',
      sampleResponseIpa: '/ˈɡuːtn̩ taːk | maɪ̯n ˈnaːmə ɪst .../',
      targetSeconds: 105,
      points: 15,
    },
    C1: {
      id: 'c1_s1',
      part: 'Teil 1',
      title: 'Akademisches Sich-Vorstellen (Pflichtteil)',
      includesSelfIntro: true,
      germanPrompt:
        'Stellen Sie sich im akademischen Kontext vor (sich vorstellen): Erläutern Sie Ihren Studienschwerpunkt, ein aktuelles Forschungsinteresse und Ihren Bezug zum deutschsprachigen Raum.',
      englishMeaning:
        'Deliver a C1 academic self-introduction (sich vorstellen) covering research interest and ties to German-speaking countries.',
      guidedPoints: ['Fachlicher Schwerpunkt', 'Methodischer Ansatz', 'Deutschsprachiger Bezug', 'Studienziel'],
      sampleResponseGerman:
        'Guten Tag, ich darf mich kurz vorstellen: Mein Name ist Abhishek. Mein besonderes Interesse gilt nachhaltiger Infrastruktur und der Frage, wie technologische Innovation gesellschaftlich verantwortbar gestaltet werden kann.',
      sampleResponseIpa: '/ˈɡuːtn̩ taːk | ɪç daʁf mɪç kʊʁts ˈfoːɐ̯ʃtɛlən/',
      targetSeconds: 120,
      points: 15,
    },
    C2: {
      id: 'c2_s1',
      part: 'Teil 1',
      title: 'Sich vorstellen & Positionierung (Pflichtteil · C2)',
      includesSelfIntro: true,
      germanPrompt:
        'Stellen Sie sich auf C2-Niveau differenziert vor (sich vorstellen) und verbinden Sie Ihre persönliche Bildungsbiografie elegant mit einer gesellschaftlichen Leitfrage.',
      englishMeaning:
        'Deliver a C2-register self-introduction linking personal background to a broader intellectual question.',
      guidedPoints: ['Differenzierte Selbstvorstellung', 'Kulturelle Mehrsprachigkeit', 'Reflektierte Leitfrage'],
      sampleResponseGerman:
        'Guten Tag, gestatten Sie mir eine knappe Selbstvorstellung: Geprägt durch ein mehrsprachiges Umfeld begreife ich Sprache nicht bloß als Werkzeug der Effizienz, sondern als Schlüssel zu kultureller Urteilskraft.',
      sampleResponseIpa: '/ˈɡuːtn̩ taːk | ɡəˈʃtatn̩ ziː miːɐ̯/',
      targetSeconds: 120,
      points: 15,
    },
  };

  return [
    selfIntroPrompts[level],
    {
      id: `${level.toLowerCase()}_s2`,
      part: 'Teil 2',
      title: level === 'A1' || level === 'A2' ? 'Um Informationen bitten (Alltag)' : 'Kurzvortrag zu einem Thema',
      germanPrompt:
        level === 'A1'
          ? 'Ziehen Sie eine Wortkarte „Frühstück / Wochenende“: Formulieren Sie zwei passende Fragen auf Deutsch und antworten Sie höflich.'
          : level === 'A2'
            ? 'Erzählen Sie 1 Minute über Ihr letztes Wochenende oder Ihre Lieblingsjahreszeit — verwenden Sie Perfekt und „weil“.'
            : `Halten Sie einen kurzen strukturierten Beitrag (${level}) zu: „Vor- und Nachteile von täglichen Lernroutinen“.`,
      englishMeaning:
        level === 'A1'
          ? 'Ask two polite everyday German questions about breakfast/weekend and respond.'
          : level === 'A2'
            ? 'Speak for 1 minute about last weekend or your favorite season using Perfekt and "weil".'
            : `Deliver a structured ${level} mini-presentation on daily study routines.`,
      guidedPoints:
        level === 'A1'
          ? ['W-Frage stellen (Wann / Was?)', 'Höflich antworten', '„Danke“ / „Bitte“ nutzen']
          : ['Einstiegssatz', '2 Argumente mit Beispiel', 'Kurzer Abschluss'],
      sampleResponseGerman:
        level === 'A1'
          ? 'Wann essen Sie am Wochenende Frühstück? — Ich frühstücke meistens um neun Uhr mit meiner Familie und trinke Kaffee.'
          : 'Meiner Erfahrung nach ist eine feste tägliche Lernzeit entscheidend, weil Regelmäßigkeit langfristig mehr bringt als seltenes Auswendiglernen.',
      sampleResponseIpa: '/van ˈɛsn̩ ziː am ˈvɔxn̩ˌʔɛndə ˈfʁyːʃtʏk/',
      targetSeconds: level === 'A1' ? 45 : 90,
      points: 15,
    },
    {
      id: `${level.toLowerCase()}_s3`,
      part: 'Teil 3',
      title: level === 'A1' || level === 'A2' ? 'Bitten formulieren & reagieren' : 'Diskussion & Konsens finden',
      germanPrompt:
        level === 'A1'
          ? 'Bitten Sie höflich um eine Fahrkarte nach München und ein Glas stilles Wasser — reagieren Sie freundlich auf die Antwort.'
          : level === 'A2'
            ? 'Planen Sie gemeinsam mit einem Partner einen Ausflug am Sonntag (Treffpunkt, Uhrzeit, Verkehrsmittel).'
            : `Diskutieren Sie auf ${level}-Niveau eine Kompromisslösung: Wie lassen sich Beruf, Familie und zwei Stunden tägliches Sprachtraining vereinbaren?`,
      englishMeaning:
        level === 'A1'
          ? 'Make polite requests (ticket + water) and respond naturally.'
          : level === 'A2'
            ? 'Plan a Sunday outing with a partner (meeting spot, time, transport).'
            : `Negotiate a practical ${level} compromise balancing work, family, and daily study.`,
      guidedPoints:
        level === 'A1'
          ? ['„Könnten Sie mir bitte...?“', '„Ich hätte gern...“', '„Vielen Dank!“']
          : ['Vorschlag machen', 'Auf Einwand eingehen', 'Gemeinsame Entscheidung'],
      sampleResponseGerman:
        level === 'A1'
          ? 'Entschuldigung, ich hätte gern eine Fahrkarte nach München und ein stilles Wasser, bitte. Vielen Dank!'
          : 'Ein guter Kompromiss wäre, täglich feste Zeiten am Abend zu reservieren und am Wochenende kürzere Wiederholungsphasen einzuplanen.',
      sampleResponseIpa: '/ɛntˈʃʊldɪɡʊŋ | ɪç ˈhɛtə ɡɛʁn/',
      targetSeconds: level === 'A1' ? 45 : 90,
      points: 15,
    },
  ];
}

export function getLevelExamSuite(level: CourseLevelId): LevelExamSuite {
  const hoerenMap: Record<CourseLevelId, ExamQuestion[]> = {
    A1: GOETHE_A1_EXAM_QUESTIONS,
    A2: A2_HOEREN,
    B1: B1_HOEREN,
    B2: B2_HOEREN,
    C1: C1_HOEREN,
    C2: C2_HOEREN,
  };
  const lesenMap: Record<CourseLevelId, ExamQuestion[]> = {
    A1: LESEN_EXAM_QUESTIONS,
    A2: A2_LESEN,
    B1: B1_LESEN,
    B2: B2_LESEN,
    C1: C1_LESEN,
    C2: C2_LESEN,
  };

  return {
    meta: LEVEL_EXAM_META[level],
    hoeren: hoerenMap[level],
    lesen: lesenMap[level],
    schreiben: buildWritingTasksForLevel(level),
    sprechen: buildSpeakingTasksForLevel(level),
  };
}
