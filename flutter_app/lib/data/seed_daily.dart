import '../models/daily_items.dart';

String formatDateKey(DateTime date) {
  final yyyy = date.year.toString().padLeft(4, '0');
  final mm = date.month.toString().padLeft(2, '0');
  final dd = date.day.toString().padLeft(2, '0');
  return '$yyyy-$mm-$dd';
}

const List<Map<String, String>> curatedProverbsBank = [
  {
    'german': 'Übung macht den Meister.',
    'english': 'Practice makes perfect.',
    'literalEnglish': 'Practice makes the master.',
    'meaningNote': 'Used to encourage steady daily repetition when learning a skill or language.',
  },
  {
    'german': 'Aller Anfang ist schwer.',
    'english': 'Every beginning is hard.',
    'literalEnglish': 'All beginning is heavy.',
    'meaningNote': 'Reassures learners that early steps feel challenging before momentum builds.',
  },
  {
    'german': 'Morgenstund hat Gold im Mund.',
    'english': 'The early bird catches the worm.',
    'literalEnglish': 'Morning hour has gold in its mouth.',
    'meaningNote': 'Celebrates starting study or work early in the morning with fresh focus.',
  },
  {
    'german': 'Wer A sagt, muss auch B sagen.',
    'english': 'In for a penny, in for a pound.',
    'literalEnglish': 'Whoever says A must also say B.',
    'meaningNote': 'Means following through on a commitment once you have started.',
  },
  {
    'german': 'Der Appetit kommt beim Essen.',
    'english': 'Appetite grows with what it feeds on.',
    'literalEnglish': 'The appetite comes while eating.',
    'meaningNote': 'Enthusiasm often grows naturally once you begin practicing.',
  },
  {
    'german': 'Es ist noch kein Meister vom Himmel gefallen.',
    'english': 'No one is born a master.',
    'literalEnglish': 'No master has ever fallen from the sky yet.',
    'meaningNote': 'Reminds learners that expertise always comes through patient effort.',
  },
  {
    'german': 'Viele Wege führen nach Rom.',
    'english': 'All roads lead to Rome.',
    'literalEnglish': 'Many paths lead to Rome.',
    'meaningNote': 'There is more than one valid method to reach your German fluency goal.',
  },
  {
    'german': 'Ohne Fleiß kein Preis.',
    'english': 'No pain, no gain.',
    'literalEnglish': 'Without diligence, no prize.',
    'meaningNote': 'Highlights that consistent diligence brings rewarding results.',
  },
  {
    'german': 'Steter Tropfen höhlt den Stein.',
    'english': 'Constant dripping wears away the stone.',
    'literalEnglish': 'A steady drop hollows the stone.',
    'meaningNote': 'Small daily habits compound into major long-term progress.',
  },
  {
    'german': 'Reden ist Silber, Schweigen ist Gold.',
    'english': 'Speech is silver, silence is golden.',
    'literalEnglish': 'Speaking is silver, being silent is gold.',
    'meaningNote': 'Listening thoughtfully can be even wiser than speaking immediately.',
  },
];

DailyProverb getCuratedProverbForDate(String dateKey, {int offset = 0}) {
  final parts = dateKey.split('-');
  int daySeed = 0;
  if (parts.length == 3) {
    final y = int.tryParse(parts[0]) ?? 2026;
    final m = int.tryParse(parts[1]) ?? 1;
    final d = int.tryParse(parts[2]) ?? 1;
    daySeed = DateTime.utc(y, m, d).millisecondsSinceEpoch ~/ 86400000;
  }
  final idx = ((daySeed + offset) % curatedProverbsBank.length + curatedProverbsBank.length) %
      curatedProverbsBank.length;
  final row = curatedProverbsBank[idx];
  return DailyProverb(
    dateKey: dateKey,
    german: row['german']!,
    english: row['english']!,
    literalEnglish: row['literalEnglish']!,
    meaningNote: row['meaningNote']!,
    source: 'curated',
  );
}

const List<DailyWordItem> dailyWordBank = [
  DailyWordItem(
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
  ),
  DailyWordItem(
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
    tipBodyEnglish: 'Nouns ending in "-ung" are consistently feminine ("die") and add "-en" in plural.',
  ),
  DailyWordItem(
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
    tipBodyEnglish: 'Because "der Hof" becomes "die Höfe", "der Bahnhof" becomes "die Bahnhöfe".',
  ),
  DailyWordItem(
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
    tipBodyEnglish: 'All German nouns ending in "-heit" or "-keit" are feminine ("die").',
  ),
  DailyWordItem(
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
    tipBodyEnglish: '"der Regen" (rain) + "der Schirm" (shield) literally means a rain shield!',
  ),
  DailyWordItem(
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
    tipBodyEnglish: 'Neuter nouns ending in "-er" keep the same spelling in singular and plural.',
  ),
];

DailyWordItem getWordOfTheDayForDate(String dateKey, {int offset = 0}) {
  final parts = dateKey.split('-');
  int daySeed = 0;
  if (parts.length == 3) {
    final y = int.tryParse(parts[0]) ?? 2026;
    final m = int.tryParse(parts[1]) ?? 1;
    final d = int.tryParse(parts[2]) ?? 1;
    daySeed = DateTime.utc(y, m, d).millisecondsSinceEpoch ~/ 86400000;
  }
  final idx = ((daySeed + offset) % dailyWordBank.length + dailyWordBank.length) %
      dailyWordBank.length;
  return dailyWordBank[idx];
}

const List<NotificationItem> initialNotifications = [
  NotificationItem(
    id: 'notif_daily_goal',
    category: 'Study',
    title: 'Daily 2-Hour Focus Reminder Ready',
    message: 'Tap the Bell or Course Alarm settings to customize your German study reminder.',
    timeLabel: 'Just now',
    unread: true,
  ),
  NotificationItem(
    id: 'notif_day1_alpha',
    category: 'Study',
    title: 'Day 1 Alphabet & Numbers Studio Unlocked',
    message: 'Master all 30 German letters (A–Z, Ä, Ö, Ü, ß) plus numbers 0–20 with audio.',
    timeLabel: 'Today',
    unread: true,
  ),
  NotificationItem(
    id: 'notif_klara_fast',
    category: 'System',
    title: 'Klara Instant Voice Streaming Active',
    message: 'Klara now streams replies sentence-by-sentence for low-latency conversation.',
    timeLabel: 'System',
    unread: false,
  ),
];
