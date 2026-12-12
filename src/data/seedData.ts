import type { ExamQuestion, WritingExamTask } from '../lib/examUtils';
import type { VocabularyWord } from '../lib/firestoreService';

export interface PronunciationPromptItem {
  id: string;
  level: 'A1' | 'A2' | 'B1';
  german: string;
  phonetic: string;
  english: string;
  focusTip: string;
}

export interface GrammarActivityQuestion {
  id: string;
  sentence: string;
  english: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface GrammarTopic {
  id: string;
  title: string;
  shortTitle: string;
  level: string;
  summary: string;
  rulePattern: string;
  englishInsight: string;
  examples: Array<{ german: string; english: string; highlight: string }>;
  drillQuestion: GrammarActivityQuestion;
  activities: GrammarActivityQuestion[];
}

export interface NotificationItem {
  id: string;
  category: 'Study' | 'Exam' | 'System';
  title: string;
  message: string;
  timeLabel: string;
  unread: boolean;
}

export const WORD_OF_THE_DAY = {
  german: 'das Frühstück',
  article: 'das',
  ipa: '/das ˈfʁyːʃtʏk/',
  english: 'Breakfast',
  exampleGerman: 'Ich esse heute ein gesundes Frühstück mit Kaffee und Brot.',
  exampleEnglish: 'Today I am eating a healthy breakfast with coffee and bread.',
  tipTitleEnglish: 'Gender Clue: Compound Nouns',
  tipBodyEnglish:
    'In German, compound nouns always take the article of the last word ("das Stück" -> "das Frühstück").',
};

function v(
  id: string,
  german: string,
  article: string,
  plural: string,
  ipa: string,
  english: string,
  exampleGerman: string,
  exampleEnglish: string,
  category: string,
  level: VocabularyWord['level'],
  opts?: { isVerb?: boolean; isFavorite?: boolean; isLearned?: boolean; needsPractice?: boolean },
): Omit<VocabularyWord, 'uid' | 'updatedAtMs'> {
  return {
    id,
    german,
    article,
    plural,
    ipa,
    english,
    nativeLanguageCode: 'en',
    nativeMeaning: english,
    exampleGerman,
    exampleEnglish,
    exampleNative: exampleEnglish,
    category,
    level,
    isVerb: Boolean(opts?.isVerb ?? article === 'Verb'),
    isFavorite: Boolean(opts?.isFavorite),
    isLearned: Boolean(opts?.isLearned),
    needsPractice: Boolean(opts?.needsPractice),
  };
}

export const SEED_VOCABULARY: Array<Omit<VocabularyWord, 'uid' | 'updatedAtMs'>> = [
  // A1: Everyday Phrases & Basics (8)
  v('vocab_hallo', 'Hallo!', 'Expr', 'Begrüßung', '/ˈhaloː/', 'Hello!', 'Hallo! Wie geht es dir heute?', 'Hello! How are you today?', 'Everyday Phrases', 'A1', { isFavorite: false }),
  v('vocab_entschuldigung', 'die Entschuldigung', 'die', 'die Entschuldigungen', '/ɛntˈʃʊldɪɡʊŋ/', 'Excuse me / Apology', 'Entschuldigung, sprechen Sie Englisch?', 'Excuse me, do you speak English?', 'Everyday Phrases', 'A1'),
  v('vocab_vielen_dank', 'Vielen Dank!', 'Expr', 'höflich (polite)', '/ˈfiːlən daŋk/', 'Thank you very much!', 'Vielen Dank für Ihre freundliche Hilfe!', 'Thank you very much for your kind help!', 'Everyday Phrases', 'A1', { isFavorite: true }),
  v('vocab_auf_wiedersehen', 'Auf Wiedersehen!', 'Expr', 'formell', '/aʊ̯f ˈviːdɐˌzeːən/', 'Goodbye! (formal)', 'Auf Wiedersehen und eine gute Heimreise!', 'Goodbye and have a good trip home!', 'Everyday Phrases', 'A1'),
  v('vocab_guten_morgen', 'Guten Morgen', 'Expr', 'bis 11:00 Uhr', '/ˈɡuːtn̩ ˈmɔʁɡn̩/', 'Good morning', 'Guten Morgen! Hast du gut geschlafen?', 'Good morning! Did you sleep well?', 'Everyday Phrases', 'A1'),
  v('vocab_wie_gehts', 'Wie geht es dir?', 'Expr', 'informell (du)', '/viː ɡeːt ɛs diːɐ̯/', 'How are you?', 'Hallo Klara! Wie geht es dir heute?', 'Hello Klara! How are you today?', 'Everyday Phrases', 'A1', { isFavorite: true }),
  v('vocab_kein_problem', 'kein Problem', 'Expr', 'Redewendung', '/kaɪ̯n pʁoˈbleːm/', 'No problem', 'Das ist überhaupt kein Problem.', 'That is no problem at all.', 'Everyday Phrases', 'A1'),
  v('vocab_alles_klar', 'Alles klar!', 'Expr', 'umgangssprachlich', '/ˈaləs klaːɐ̯/', 'All clear! / Got it!', 'Alles klar, wir treffen uns um fünf Uhr.', 'Got it, we will meet at five o’clock.', 'Everyday Phrases', 'A1'),

  // A1: Nouns der / die / das (10)
  v('vocab_tisch', 'der Tisch', 'der', 'die Tische', '/tɪʃ/', 'Table', 'Der Tisch im Wohnzimmer ist aus Holz.', 'The table in the living room is made of wood.', 'Nouns (der/die/das)', 'A1'),
  v('vocab_stuhl', 'der Stuhl', 'der', 'die Stühle', '/ʃtuːl/', 'Chair', 'Bitte nehmen Sie auf dem Stuhl Platz.', 'Please take a seat on the chair.', 'Nouns (der/die/das)', 'A1'),
  v('vocab_lampe', 'die Lampe', 'die', 'die Lampen', '/ˈlampə/', 'Lamp', 'Die Lampe auf dem Schreibtisch ist hell.', 'The lamp on the desk is bright.', 'Nouns (der/die/das)', 'A1'),
  v('vocab_buch', 'das Buch', 'das', 'die Bücher', '/buːx/', 'Book', 'Ich lese jeden Abend ein deutsches Buch.', 'I read a German book every evening.', 'Nouns (der/die/das)', 'A1', { isFavorite: true }),
  v('vocab_haus', 'das Haus', 'das', 'die Häuser', '/haʊ̯s/', 'House', 'Unser Haus hat einen kleinen Garten.', 'Our house has a small garden.', 'Nouns (der/die/das)', 'A1'),
  v('vocab_wohnung', 'die Wohnung', 'die', 'die Wohnungen', '/ˈvoːnʊŋ/', 'Apartment / Flat', 'Die Wohnung liegt im zweiten Stock.', 'The apartment is on the second floor.', 'Nouns (der/die/das)', 'A1', { needsPractice: true }),
  v('vocab_schluessel', 'der Schlüssel', 'der', 'die Schlüssel', '/ˈʃlʏsl̩/', 'Key', 'Hast du meinen Wohnungsschlüssel gesehen?', 'Have you seen my apartment key?', 'Nouns (der/die/das)', 'A1', { needsPractice: true }),
  v('vocab_tasche', 'die Tasche', 'die', 'die Taschen', '/ˈtaʃə/', 'Bag / Handbag', 'Mein Handy ist in meiner Tasche.', 'My phone is in my bag.', 'Nouns (der/die/das)', 'A1'),
  v('vocab_handy', 'das Handy', 'das', 'die Handys', '/ˈhɛndi/', 'Mobile phone', 'Ich habe mein Handy heute vergessen.', 'I forgot my mobile phone today.', 'Nouns (der/die/das)', 'A1'),
  v('vocab_fenster', 'das Fenster', 'das', 'die Fenster', '/ˈfɛnstɐ/', 'Window', 'Können Sie bitte das Fenster öffnen?', 'Could you please open the window?', 'Nouns (der/die/das)', 'A1'),

  // A1: Familie (8)
  v('vocab_familie', 'die Familie', 'die', 'die Familien', '/faˈmiːli̯ə/', 'Family', 'Am Sonntag isst die ganze Familie zusammen.', 'On Sunday the whole family eats together.', 'Familie', 'A1', { isFavorite: true }),
  v('vocab_mutter', 'die Mutter', 'die', 'die Mütter', '/ˈmʊtɐ/', 'Mother', 'Meine Mutter ruft mich jeden Abend an.', 'My mother calls me every evening.', 'Familie', 'A1'),
  v('vocab_vater', 'der Vater', 'der', 'die Väter', '/ˈfaːtɐ/', 'Father', 'Mein Vater arbeitet als Architekt in Köln.', 'My father works as an architect in Cologne.', 'Familie', 'A1'),
  v('vocab_eltern', 'die Eltern', 'die', 'nur Plural', '/ˈɛltɐn/', 'Parents', 'Meine Eltern besuchen mich nächsten Monat.', 'My parents are visiting me next month.', 'Familie', 'A1'),
  v('vocab_schwester', 'die Schwester', 'die', 'die Schwestern', '/ˈʃvɛstɐ/', 'Sister', 'Meine jüngere Schwester studiert Medizin.', 'My younger sister is studying medicine.', 'Familie', 'A1'),
  v('vocab_bruder', 'der Bruder', 'der', 'die Brüder', '/ˈbʁuːdɐ/', 'Brother', 'Ich kaufe meinem Bruder ein Geschenk.', 'I am buying a present for my brother.', 'Familie', 'A1'),
  v('vocab_kind', 'das Kind', 'das', 'die Kinder', '/kɪnt/', 'Child', 'Das Kind spielt glücklich im Park.', 'The child is playing happily in the park.', 'Familie', 'A1'),
  v('vocab_freund', 'der Freund', 'der', 'die Freunde', '/fʁɔɪ̯nt/', 'Friend (male)', 'Mein bester Freund wohnt in Hamburg.', 'My best friend lives in Hamburg.', 'Familie', 'A1'),

  // A1: Wetter & Natur (7)
  v('vocab_wetter', 'das Wetter', 'das', 'ohne Plural', '/ˈvɛtɐ/', 'Weather', 'Wie wird das Wetter am Wochenende?', 'What will the weather be like on the weekend?', 'Wetter', 'A1', { needsPractice: true }),
  v('vocab_sonne', 'die Sonne', 'die', 'die Sonnen', '/ˈzɔnə/', 'Sun', 'Heute scheint die Sonne bei zwanzig Grad.', 'Today the sun is shining at twenty degrees.', 'Wetter', 'A1'),
  v('vocab_regen', 'der Regen', 'der', 'ohne Plural', '/ˈʁeːɡn̩/', 'Rain', 'Nach dem Regen kommt oft ein Regenbogen.', 'After the rain there often comes a rainbow.', 'Wetter', 'A1'),
  v('vocab_schnee', 'der Schnee', 'der', 'ohne Plural', '/ʃneː/', 'Snow', 'Im Januar liegt in Bayern viel Schnee.', 'In January there is a lot of snow in Bavaria.', 'Wetter', 'A1'),
  v('vocab_wind', 'der Wind', 'der', 'die Winde', '/vɪnt/', 'Wind', 'An der Nordsee weht heute ein starker Wind.', 'At the North Sea a strong wind is blowing today.', 'Wetter', 'A1'),
  v('vocab_regenschirm', 'der Regenschirm', 'der', 'die Regenschirme', '/ˈʁeːɡn̩ˌʃɪʁm/', 'Umbrella', 'Nimm einen Regenschirm mit, es regnet!', 'Take an umbrella with you, it is raining!', 'Wetter', 'A1'),
  v('vocab_wolke', 'die Wolke', 'die', 'die Wolken', '/ˈvɔlkə/', 'Cloud', 'Am blauen Himmel sieht man keine Wolke.', 'In the blue sky you cannot see a single cloud.', 'Wetter', 'A1'),

  // A1: Zeit & Uhrzeit (8)
  v('vocab_zeit', 'die Zeit', 'die', 'die Zeiten', '/t͡saɪ̯t/', 'Time', 'Hast du heute Nachmittag ein wenig Zeit?', 'Do you have a little time this afternoon?', 'Zeit & Uhrzeit', 'A1'),
  v('vocab_uhr', 'die Uhr', 'die', 'die Uhren', '/uːɐ̯/', 'Clock / Watch / O’clock', 'Der Deutschkurs fängt um neun Uhr an.', 'The German course starts at nine o’clock.', 'Zeit & Uhrzeit', 'A1'),
  v('vocab_stunde', 'die Stunde', 'die', 'die Stunden', '/ˈʃtʊndə/', 'Hour', 'Die Fahrt mit dem Zug dauert eine Stunde.', 'The train ride takes one hour.', 'Zeit & Uhrzeit', 'A1'),
  v('vocab_woche', 'die Woche', 'die', 'die Wochen', '/ˈvɔxə/', 'Week', 'Diese Woche habe ich viel zu tun.', 'This week I have a lot to do.', 'Zeit & Uhrzeit', 'A1'),
  v('vocab_monat', 'der Monat', 'der', 'die Monate', '/ˈmoːnat/', 'Month', 'Im nächsten Monat fliege ich nach Wien.', 'Next month I am flying to Vienna.', 'Zeit & Uhrzeit', 'A1'),
  v('vocab_jahr', 'das Jahr', 'das', 'die Jahre', '/jaːɐ̯/', 'Year', 'Dieses Jahr möchte ich B1 erreichen.', 'This year I want to reach B1.', 'Zeit & Uhrzeit', 'A1'),
  v('vocab_morgen', 'der Morgen', 'der', 'morgens', '/ˈmɔʁɡn̩/', 'Morning', 'Am Morgen trinke ich immer schwarzen Kaffee.', 'In the morning I always drink black coffee.', 'Zeit & Uhrzeit', 'A1'),
  v('vocab_heute', 'heute', 'Adv', 'heutig', '/ˈhɔɪ̯tə/', 'Today', 'Heute lerne ich zwanzig neue Wörter.', 'Today I am learning twenty new words.', 'Zeit & Uhrzeit', 'A1'),

  // A1: Essen & Trinken (8)
  v('vocab_fruehstueck', 'das Frühstück', 'das', 'die Frühstücke', '/ˈfʁyːʃtʏk/', 'Breakfast', 'Das Frühstück ist um acht Uhr.', 'Breakfast is at eight o’clock.', 'Essen & Trinken', 'A1', { isFavorite: true }),
  v('vocab_kaffee', 'der Kaffee', 'der', 'die Kaffees', '/ˈkafe/', 'Coffee', 'Möchten Sie einen Kaffee trinken?', 'Would you like to drink a coffee?', 'Essen & Trinken', 'A1', { isFavorite: true }),
  v('vocab_brot', 'das Brot', 'das', 'die Brote', '/bʁoːt/', 'Bread', 'Ich esse morgens frisches Brot mit Käse.', 'I eat fresh bread with cheese in the morning.', 'Essen & Trinken', 'A1'),
  v('vocab_milch', 'die Milch', 'die', 'ohne Plural', '/mɪlç/', 'Milk', 'Kaffee mit Milch und Zucker, bitte.', 'Coffee with milk and sugar, please.', 'Essen & Trinken', 'A1', { needsPractice: true }),
  v('vocab_wasser', 'das Wasser', 'das', 'die Wässer', '/ˈvasɐ/', 'Water', 'Ein Glas Mineralwasser ohne Kohlensäure, bitte.', 'A glass of still mineral water, please.', 'Essen & Trinken', 'A1'),
  v('vocab_apfel', 'der Apfel', 'der', 'die Äpfel', '/ˈapfl̩/', 'Apple', 'Ein Kilo Äpfel kostet heute zwei Euro.', 'One kilo of apples costs two euros today.', 'Essen & Trinken', 'A1'),
  v('vocab_rechnung', 'die Rechnung', 'die', 'die Rechnungen', '/ˈʁɛçnʊŋ/', 'Bill / Invoice', 'Herr Ober, die Rechnung bitte!', 'Waiter, the bill please!', 'Essen & Trinken', 'A1', { isFavorite: true, needsPractice: true }),
  v('vocab_bestellen', 'bestellen', 'Verb', 'bestellt · bestellte', '/bəˈʃtɛlən/', 'To order', 'Wir möchten jetzt zwei Kaffee bestellen.', 'We would like to order two coffees now.', 'Essen & Trinken', 'A1', { isVerb: true, needsPractice: true }),

  // A1: Reisen & Orte (6)
  v('vocab_bahnhof', 'der Bahnhof', 'der', 'die Bahnhöfe', '/ˈbaːnˌhoːf/', 'Train station', 'Entschuldigung, wo ist der Hauptbahnhof?', 'Excuse me, where is the central station?', 'Reisen & Orte', 'A1'),
  v('vocab_zug', 'der Zug', 'der', 'die Züge', '/t͡suːk/', 'Train', 'Der Zug nach Berlin fährt auf Gleis drei.', 'The train to Berlin departs from platform three.', 'Reisen & Orte', 'A1'),
  v('vocab_flughafen', 'der Flughafen', 'der', 'die Flughäfen', '/ˈfluːkˌhaːfn̩/', 'Airport', 'Wir fahren mit der S-Bahn zum Flughafen.', 'We are taking the suburban train to the airport.', 'Reisen & Orte', 'A1'),
  v('vocab_strasse', 'die Straße', 'die', 'die Straßen', '/ˈʃtʁaːsə/', 'Street', 'Gehen Sie diese Straße entlang bis zur Ampel.', 'Go along this street up to the traffic light.', 'Reisen & Orte', 'A1'),
  v('vocab_hotel', 'das Hotel', 'das', 'die Hotels', '/hoˈtɛl/', 'Hotel', 'Das Hotel liegt direkt im Stadtzentrum.', 'The hotel is located right in the city center.', 'Reisen & Orte', 'A1'),
  v('vocab_supermarkt', 'der Supermarkt', 'der', 'die Supermärkte', '/ˈzuːpɐˌmaʁkt/', 'Supermarket', 'Der Supermarkt hat bis zwanzig Uhr geöffnet.', 'The supermarket is open until eight PM.', 'Reisen & Orte', 'A1'),

  // A1: Adjectives & Core Verbs (8)
  v('vocab_sprechen', 'sprechen', 'Verb', 'spricht · sprach', '/ˈʃpʁɛçn̩/', 'To speak', 'Sprechen Sie Deutsch oder Englisch?', 'Do you speak German or English?', 'Adjectives & Verbs', 'A1', { isVerb: true }),
  v('vocab_lernen', 'lernen', 'Verb', 'lernt · lernte', '/ˈlɛʁnən/', 'To learn / study', 'Ich lerne seit zwei Monaten Deutsch.', 'I have been learning German for two months.', 'Adjectives & Verbs', 'A1', { isVerb: true }),
  v('vocab_helfen', 'helfen', 'Verb', 'hilft · half (+Dativ)', '/ˈhɛlfn̩/', 'To help', 'Können Sie mir bitte kurz helfen?', 'Could you please help me briefly?', 'Adjectives & Verbs', 'A1', { isVerb: true, needsPractice: true }),
  v('vocab_gross', 'groß', 'Adj', 'größer · am größten', '/ɡʁoːs/', 'Big / Tall', 'Berlin ist eine sehr große und lebendige Stadt.', 'Berlin is a very big and lively city.', 'Adjectives & Verbs', 'A1'),
  v('vocab_klein', 'klein', 'Adj', 'kleiner · am kleinsten', '/klaɪ̯n/', 'Small / Little', 'Ich wohne in einer kleinen, ruhigen Straße.', 'I live on a small, quiet street.', 'Adjectives & Verbs', 'A1'),
  v('vocab_neu', 'neu', 'Adj', 'neuer · am neuesten', '/nɔɪ̯/', 'New', 'Hast du schon meine neue Telefonnummer?', 'Do you already have my new phone number?', 'Adjectives & Verbs', 'A1'),
  v('vocab_schoen', 'schön', 'Adj', 'schöner · am schönsten', '/øːn/', 'Beautiful / Nice', 'Das Wetter heute ist wirklich wunderschön!', 'The weather today is really wonderful!', 'Adjectives & Verbs', 'A1'),
  v('vocab_schnell', 'schnell', 'Adj', 'schneller · am schnellsten', '/ʃnɛl/', 'Fast / Quick', 'Der ICE-Zug ist sehr modern und schnell.', 'The ICE train is very modern and fast.', 'Adjectives & Verbs', 'A1'),

  // A2 Elementary (10)
  v('vocab_fahrkarte', 'die Fahrkarte', 'die', 'die Fahrkarten', '/ˈfaːɐ̯ˌkaʁtə/', 'Transit ticket', 'Ich kaufe eine Fahrkarte nach Berlin.', 'I am buying a ticket to Berlin.', 'Reisen & Orte', 'A2', { needsPractice: true }),
  v('vocab_ueberraschung', 'die Überraschung', 'die', 'die Überraschungen', '/yːbɐˈʁaʃʊŋ/', 'Surprise', 'Was für eine schöne Überraschung!', 'What a lovely surprise!', 'Everyday Phrases', 'A2'),
  v('vocab_termin', 'der Termin', 'der', 'die Termine', '/tɛʁˈmiːn/', 'Appointment', 'Ich habe morgen einen Termin beim Arzt.', 'I have an appointment at the doctor tomorrow.', 'Zeit & Uhrzeit', 'A2'),
  v('vocab_umsteigen', 'umsteigen', 'Verb', 'steigt um · stieg um', '/ˈʊmˌʃtaɪ̯ɡn̩/', 'To transfer (trains/buses)', 'Sie müssen in Frankfurt umsteigen.', 'You have to transfer in Frankfurt.', 'Reisen & Orte', 'A2', { isVerb: true, needsPractice: true }),
  v('vocab_speisekarte', 'die Speisekarte', 'die', 'die Speisekarten', '/ˈʃpaɪ̯zəˌkaʁtə/', 'Menu', 'Könnten Sie mir die Speisekarte bringen?', 'Could you bring me the menu?', 'Essen & Trinken', 'A2'),
  v('vocab_gesundheit', 'die Gesundheit', 'die', 'ohne Plural', '/ɡəˈzʊnthaɪ̯t/', 'Health / Bless you!', 'Gesundheit ist das Wichtigste im Leben.', 'Health is the most important thing in life.', 'Health', 'A2'),
  v('vocab_einladung', 'die Einladung', 'die', 'die Einladungen', '/ˈaɪ̯nˌlaːdʊŋ/', 'Invitation', 'Vielen Dank für die herzliche Einladung!', 'Thank you very much for the warm invitation!', 'Everyday Phrases', 'A2'),
  v('vocab_miete', 'die Miete', 'die', 'die Mieten', '/ˈmiːtə/', 'Rent', 'Die monatliche Miete enthält auch Strom.', 'The monthly rent also includes electricity.', 'Nouns (der/die/das)', 'A2'),
  v('vocab_sich_freuen', 'sich freuen', 'Verb', 'freut sich · freute sich', '/zɪç ˈfʁɔɪ̯ən/', 'To be happy / look forward to', 'Ich freue mich sehr auf das Wochenende.', 'I am really looking forward to the weekend.', 'Adjectives & Verbs', 'A2', { isVerb: true }),
  v('vocab_vergleichen', 'vergleichen', 'Verb', 'vergleicht · verglich', '/fɛɐ̯ˈɡlaɪ̯çn̩/', 'To compare', 'Man sollte die Preise vor dem Kauf vergleichen.', 'One should compare prices before buying.', 'Adjectives & Verbs', 'A2', { isVerb: true }),

  // B1 Intermediate (8)
  v('vocab_zusammenfassung', 'die Zusammenfassung', 'die', 'die Zusammenfassungen', '/t͡suˈzamənˌfasʊŋ/', 'Summary', 'Bitte schreiben Sie eine kurze Zusammenfassung.', 'Please write a short summary.', 'Work & Study', 'B1', { needsPractice: true }),
  v('vocab_erfahrung', 'die Erfahrung', 'die', 'die Erfahrungen', '/ɛɐ̯ˈfaːʁʊŋ/', 'Experience', 'Ich habe drei Jahre Erfahrung im Marketing.', 'I have three years of experience in marketing.', 'Work & Study', 'B1'),
  v('vocab_vereinbaren', 'vereinbaren', 'Verb', 'vereinbart · vereinbarte', '/fɛɐ̯ˈʔaɪ̯nbaːʁən/', 'To arrange / agree upon', 'Lassen Sie uns einen neuen Termin vereinbaren.', 'Let us arrange a new appointment.', 'Work & Study', 'B1', { isVerb: true, needsPractice: true }),
  v('vocab_entscheidung', 'die Entscheidung', 'die', 'die Entscheidungen', '/ɛntˈʃaɪ̯dʊŋ/', 'Decision', 'Das war eine schwierige Entscheidung.', 'That was a difficult decision.', 'Society & Mind', 'B1'),
  v('vocab_umwelt', 'die Umwelt', 'die', 'ohne Plural', '/ˈʊmvɛlt/', 'Environment', 'Wir müssen unsere Umwelt besser schützen.', 'We must protect our environment better.', 'Wetter', 'B1'),
  v('vocab_unterstuetzen', 'unterstützen', 'Verb', 'unterstützt · unterstützte', '/ʊntɐˈʃtʏt͡sn̩/', 'To support', 'Meine Kolleginnen unterstützen mich sehr.', 'My colleagues support me a lot.', 'Work & Study', 'B1', { isVerb: true }),
  v('vocab_bewerbung', 'die Bewerbung', 'die', 'die Bewerbungen', '/bəˈvɛʁbʊŋ/', 'Job application', 'Ich schicke meine Bewerbung heute per E-Mail ab.', 'I am sending off my job application by email today.', 'Work & Study', 'B1'),
  v('vocab_meinung', 'die Meinung', 'die', 'die Meinungen', '/ˈmaɪ̯nʊŋ/', 'Opinion', 'Meiner Meinung nach ist das eine tolle Idee.', 'In my opinion, that is a great idea.', 'Society & Mind', 'B1'),

  // B2 Upper Intermediate (7)
  v('vocab_verantwortung', 'die Verantwortung', 'die', 'die Verantwortungen', '/fɛɐ̯ˈʔantvɔʁtʊŋ/', 'Responsibility', 'Sie übernimmt viel Verantwortung im Projekt.', 'She takes on a lot of responsibility in the project.', 'Leadership', 'B2', { needsPractice: true }),
  v('vocab_herausforderung', 'die Herausforderung', 'die', 'die Herausforderungen', '/hɛˈʁaʊ̯sfɔʁdəʁʊŋ/', 'Challenge', 'Der Umzug ins Ausland war eine große Herausforderung.', 'Moving abroad was a big challenge.', 'Work & Study', 'B2'),
  v('vocab_beeinflussen', 'beeinflussen', 'Verb', 'beeinflusst · beeinflusste', '/bəˈʔaɪ̯nflʊsn̩/', 'To influence', 'Soziale Medien beeinflussen die öffentliche Meinung.', 'Social media influences public opinion.', 'Society & Mind', 'B2', { isVerb: true }),
  v('vocab_gleichgewicht', 'das Gleichgewicht', 'das', 'die Gleichgewichte', '/ˈɡlaɪ̯çɡəˌvɪçt/', 'Balance / Equilibrium', 'Ein gesundes Gleichgewicht zwischen Arbeit und Freizeit ist wichtig.', 'A healthy balance between work and leisure is important.', 'Health', 'B2'),
  v('vocab_voraussetzung', 'die Voraussetzung', 'die', 'die Voraussetzungen', '/foˈʁaʊ̯sˌzɛt͡sʊŋ/', 'Prerequisite / Requirement', 'Gute Deutschkenntnisse sind eine wichtige Voraussetzung.', 'Good German skills are an important prerequisite.', 'Work & Study', 'B2', { needsPractice: true }),
  v('vocab_nachhaltig', 'nachhaltig', 'Adj', 'nachhaltiger · am nachhaltigsten', '/ˈnaːxhaltɪç/', 'Sustainable / Lasting', 'Wir suchen nach einer nachhaltigen Lösung.', 'We are looking for a sustainable solution.', 'Wetter', 'B2'),
  v('vocab_zusammenhang', 'der Zusammenhang', 'der', 'die Zusammenhänge', '/t͡suˈzamənˌhaŋ/', 'Context / Connection', 'In diesem Zusammenhang ist ein Beispiel hilfreich.', 'In this context, an example is helpful.', 'Society & Mind', 'B2'),

  // C1 Advanced (7)
  v('vocab_auseinandersetzung', 'die Auseinandersetzung', 'die', 'die Auseinandersetzungen', '/aʊ̯sʔaɪ̯ˈnandɐˌzɛt͡sʊŋ/', 'Critical debate / Confrontation', 'Eine sachliche Auseinandersetzung mit dem Thema ist notwendig.', 'An objective engagement with the topic is necessary.', 'Discourse & Academic', 'C1', { needsPractice: true }),
  v('vocab_hinterfragen', 'hinterfragen', 'Verb', 'hinterfragt · hinterfragte', '/hɪntɐˈfʁaːɡn̩/', 'To critically question', 'In der Wissenschaft muss man bestehende Theorien hinterfragen.', 'In science, one must critically question existing theories.', 'Discourse & Academic', 'C1', { isVerb: true }),
  v('vocab_wechselwirkung', 'die Wechselwirkung', 'die', 'die Wechselwirkungen', '/ˈvɛksl̩ˌvɪʁkʊŋ/', 'Interaction / Interplay', 'Die Wechselwirkung zwischen Klima und Wirtschaft ist komplex.', 'The interplay between climate and economy is complex.', 'Discourse & Academic', 'C1'),
  v('vocab_gewaehrleisten', 'gewährleisten', 'Verb', 'gewährleistet · gewährleistete', '/ɡəˈvɛːɐ̯ˌlaɪ̯stn̩/', 'To guarantee / ensure', 'Neue Standards sollen höchste Qualität gewährleisten.', 'New standards are meant to guarantee the highest quality.', 'Work & Study', 'C1', { isVerb: true }),
  v('vocab_gesichtspunkt', 'der Gesichtspunkt', 'der', 'die Gesichtspunkte', '/ɡəˈzɪçt͡sˌpʊŋkt/', 'Point of view / Aspect', 'Unter diesem Gesichtspunkt erscheint die Reform sinnvoll.', 'From this point of view, the reform appears sensible.', 'Discourse & Academic', 'C1'),
  v('vocab_unabdingbar', 'unabdingbar', 'Adj', 'unverzichtbar', '/ʊnʔapˈdɪŋbaːɐ̯/', 'Indispensable / Essential', 'Präzise Kommunikation ist für internationale Teams unabdingbar.', 'Precise communication is indispensable for international teams.', 'Discourse & Academic', 'C1', { needsPractice: true }),
  v('vocab_beruecksichtigen', 'berücksichtigen', 'Verb', 'berücksichtigt · berücksichtigte', '/bəˈʁʏkzɪçtɪɡn̩/', 'To take into account', 'Wir müssen alle relevanten Faktoren berücksichtigen.', 'We must take all relevant factors into account.', 'Discourse & Academic', 'C1', { isVerb: true }),

  // C2 Mastery (7)
  v('vocab_fingerspitzengefuehl', 'das Fingerspitzengefühl', 'das', 'ohne Plural', '/ˈfɪŋɐʃpɪt͡sn̩ɡəˌfyːl/', 'Tact / Diplomatic finesse', 'Diese Verhandlung erfordert viel Fingerspitzengefühl.', 'This negotiation requires a great deal of diplomatic tact.', 'Nuance & Idioms', 'C2', { isFavorite: true, needsPractice: true }),
  v('vocab_paradigmenwechsel', 'der Paradigmenwechsel', 'der', 'die Paradigmenwechsel', '/paʁaˈdɪɡmənˌvɛksl̩/', 'Paradigm shift', 'Die Energiewende markiert einen historischen Paradigmenwechsel.', 'The energy transition marks a historic paradigm shift.', 'Society & Mind', 'C2'),
  v('vocab_unwiderlegbar', 'unwiderlegbar', 'Adj', 'nicht widerlegbar', '/ˈʊnviːdɐˌleːkbaːɐ̯/', 'Irrefutable', 'Die Messdaten liefern einen unwiderlegbaren Beweis.', 'The measurement data provides irrefutable proof.', 'Discourse & Academic', 'C2'),
  v('vocab_nichtsdestotrotz', 'nichtsdestotrotz', 'Expr', 'Konnektor (gehoben)', '/ˌnɪçt͡sdɛstoˈtʁɔt͡s/', 'Nevertheless / Nonetheless', 'Die Prognose war verhalten; nichtsdestotrotz gelang der Durchbruch.', 'The forecast was cautious; nevertheless, the breakthrough succeeded.', 'Nuance & Idioms', 'C2'),
  v('vocab_verinnerlichen', 'verinnerlichen', 'Verb', 'verinnerlicht · verinnerlichte', '/fɛɐ̯ˈʔɪnɐlɪçn̩/', 'To internalize deeply', 'Man muss idiomatische Redewendungen verinnerlichen.', 'One has to internalize idiomatic expressions deeply.', 'Nuance & Idioms', 'C2', { isVerb: true }),
  v('vocab_zeitgeist', 'der Zeitgeist', 'der', 'ohne Plural', '/ˈt͡saɪ̯tˌɡaɪ̯st/', 'Spirit of the times', 'Der Roman fängt den Zeitgeist der zwanziger Jahre präzise ein.', 'The novel captures the spirit of the 1920s with precision.', 'Society & Mind', 'C2'),
  v('vocab_weltanschauung', 'die Weltanschauung', 'die', 'die Weltanschauungen', '/ˈvɛltʔanˌʃaʊ̯ʊŋ/', 'Worldview / Philosophy of life', 'Jede Epoche prägt ihre eigene kulturelle Weltanschauung.', 'Every era shapes its own cultural worldview.', 'Society & Mind', 'C2'),
];

export const PRONUNCIATION_PROMPTS: PronunciationPromptItem[] = [
  {
    id: 'pron_1',
    level: 'A1',
    german: 'Guten Morgen! Ich hätte gern einen Kaffee.',
    phonetic: '/ˈɡuːtn̩ ˈmɔʁɡn̩ ɪç ˈhɛtə ɡɛʁn ˈaɪ̯nən ˈkafe/',
    english: 'Good morning! I would like a coffee.',
    focusTip: 'Keep "ch" in "ich" soft (like a gentle breath) and round the "ü/ä" cleanly.',
  },
  {
    id: 'pron_2',
    level: 'A1',
    german: 'Das Frühstück ist fertig.',
    phonetic: '/das ˈfʁyːʃtʏk ɪst ˈfɛʁtɪç/',
    english: 'Breakfast is ready.',
    focusTip: 'Shape lips as if whistling for "ü" in "Frühstück", and pronounce "st" as "sht".',
  },
  {
    id: 'pron_3',
    level: 'A2',
    german: 'Entschuldigung, fährt dieser Zug nach München?',
    phonetic: '/ɛntˈʃʊldɪɡʊŋ fɛːɐ̯t ˈdiːzɐ t͡suːk naːx ˈmʏnçn̩/',
    english: 'Excuse me, does this train go to Munich?',
    focusTip: 'Notice "Z" is pronounced "ts" in "Zug" and "ch" after "a" in "nach" comes from the back of the throat.',
  },
  {
    id: 'pron_4',
    level: 'B1',
    german: 'Könnten Sie mir bitte das Salz reichen?',
    phonetic: '/ˈkœntn̩ ziː miːɐ̯ ˈbɪtə das zalt͡s ˈʁaɪ̯çn̩/',
    english: 'Could you please pass me the salt?',
    focusTip: 'Keep "ö" rounded in "könnten" and voice the initial "S" in "Sie" and "Salz" like a "z".',
  },
];

export const GRAMMAR_TOPICS: GrammarTopic[] = [
  {
    id: 'nominativ',
    title: 'Nominativ & Core Verbs (sein, haben, ein/kein)',
    shortTitle: 'Nominativ',
    level: 'A1',
    summary:
      'Nominativ is the base case for the subject (who or what performs the action). Every noun you memorize (der Mann, die Frau, das Kind, die Kinder) is in Nominativ.',
    rulePattern: 'der / ein / kein (m) · die / eine / keine (f) · das / ein / kein (n) · die / meine (pl)',
    englishInsight: 'Ask "Who or What is doing the verb?" ("Der Kaffee ist heiß." -> Der Kaffee is Nominativ). With "sein" (to be), both sides stay Nominativ!',
    examples: [
      {
        german: 'Der Lehrer ist sehr freundlich.',
        english: 'The teacher is very friendly. (Masculine Nominativ subject)',
        highlight: 'Der Lehrer ist',
      },
      {
        german: 'Das ist kein Tee, das ist ein Kaffee.',
        english: 'That is not tea, that is a coffee. (Negation of nouns with kein)',
        highlight: 'kein Tee ... ein Kaffee',
      },
    ],
    drillQuestion: {
      id: 'nom_1',
      sentence: 'Das ___ meine Familie und mein Bruder ___ Student.',
      english: 'This is my family and my brother is a student.',
      options: ['bin / bist', 'ist / ist', 'sind / sind'],
      correctIndex: 1,
      explanation: 'Both subjects ("Das" and "mein Bruder") are 3rd-person singular Nominativ, so "sein" takes "ist".',
    },
    activities: [
      {
        id: 'nom_1',
        sentence: 'Das ___ meine Familie und mein Bruder ___ Student.',
        english: 'This is my family and my brother is a student.',
        options: ['bin / bist', 'ist / ist', 'sind / sind'],
        correctIndex: 1,
        explanation: 'Both subjects ("Das" and "mein Bruder") are 3rd-person singular Nominativ, so "sein" takes "ist".',
      },
      {
        id: 'nom_2',
        sentence: 'Das ist ___ Tee, das ist ___ Kaffee. (der Tee / der Kaffee)',
        english: 'That is not tea, that is a coffee.',
        options: ['nicht / eine', 'kein / ein', 'keine / einer'],
        correctIndex: 1,
        explanation: 'Nouns are negated with "kein" (masculine/neuter Nominativ) and take "ein" for masculine/neuter singular.',
      },
      {
        id: 'nom_3',
        sentence: '___ du morgen Zeit? — Ja, ich ___ viel Zeit!',
        english: 'Do you have time tomorrow? — Yes, I have lots of time!',
        options: ['Habst / habe', 'Hast / habe', 'Hat / haben'],
        correctIndex: 1,
        explanation: 'Conjugating "haben": du hast, ich habe.',
      },
    ],
  },
  {
    id: 'all_cases',
    title: 'All 4 German Cases (Nominativ, Akkusativ, Dativ, Genitiv)',
    shortTitle: 'All 4 Cases',
    level: 'A1–A2',
    summary:
      'German uses 4 grammatical cases to show who is doing the action (Nominativ), the direct object (Akkusativ), the recipient/location (Dativ), and possession (Genitiv).',
    rulePattern: 'Nom: der/die/das/die · Akk: den/die/das/die · Dat: dem/der/dem/den+n · Gen: des(+s)/der/des(+s)/der',
    englishInsight: 'Compare: Der Mann (subject) gibt der Frau (recipient Dativ) das Buch (direct object Akkusativ) des Kindes (possessor Genitiv).',
    examples: [
      {
        german: 'Das Fahrrad des Bruders steht vor dem Haus.',
        english: 'The brother’s bicycle is standing in front of the house. (Genitiv + Dativ)',
        highlight: 'des Bruders ... dem Haus',
      },
      {
        german: 'Wegen des Regens kaufen wir einen Regenschirm.',
        english: 'Because of the rain we are buying an umbrella. (Genitiv + Akkusativ)',
        highlight: 'des Regens ... einen Regenschirm',
      },
    ],
    drillQuestion: {
      id: 'all_1',
      sentence: 'Wegen ___ (das) schlechten Wetters bleiben wir zu Hause.',
      english: 'Because of the bad weather we are staying home.',
      options: ['dem', 'das', 'des'],
      correctIndex: 2,
      explanation: 'Neuter "das Wetter" changes to "des ... Wetters" in Genitiv after "wegen".',
    },
    activities: [
      {
        id: 'all_1',
        sentence: 'Wegen ___ (das) schlechten Wetters bleiben wir zu Hause.',
        english: 'Because of the bad weather we are staying home.',
        options: ['dem', 'das', 'des'],
        correctIndex: 2,
        explanation: 'Neuter "das Wetter" changes to "des ... Wetters" in Genitiv after "wegen".',
      },
      {
        id: 'all_2',
        sentence: 'Der Lehrer gibt ___ (die) Schülerin ___ (der) Stift.',
        english: 'The teacher gives the female student the pen.',
        options: ['die / der', 'der / den', 'dem / dem'],
        correctIndex: 1,
        explanation: 'Recipient is Dativ feminine ("die Schülerin" -> "der Schülerin") and direct object is Akkusativ masculine ("der Stift" -> "den Stift").',
      },
      {
        id: 'all_3',
        sentence: 'Am Ende ___ (die) Straße liegt ein schönes Café.',
        english: 'At the end of the street lies a lovely café.',
        options: ['der', 'die', 'des'],
        correctIndex: 0,
        explanation: 'Feminine "die Straße" uses "der" in Genitiv ("am Ende der Straße").',
      },
    ],
  },
  {
    id: 'akk_dat',
    title: 'Akkusativ vs. Dativ (Objekte & Präpositionen)',
    shortTitle: 'Akkusativ & Dativ',
    level: 'A1–A2',
    summary:
      'Use Akkusativ for who or what directly receives the action, and Dativ for who benefits or receives the object. Notice only masculine shifts in Akkusativ, while every gender shifts in Dativ.',
    rulePattern: 'der -> den (Akk) / dem (Dat) · das -> das / dem · die -> die / der · Plural -> die / den +n',
    englishInsight: 'Subject (Nominativ) + Verb + Indirect Recipient (Dativ) + Direct Object (Akkusativ): "Ich gebe dem Mann einen Apfel."',
    examples: [
      {
        german: 'Ich bestelle den Kaffee.',
        english: 'I order the coffee. (Masculine Akkusativ: der -> den)',
        highlight: 'den Kaffee',
      },
      {
        german: 'Ich kaufe dem Bruder ein Buch.',
        english: 'I buy my brother a book. (Dativ recipient: der -> dem)',
        highlight: 'dem Bruder',
      },
    ],
    drillQuestion: {
      id: 'ad_1',
      sentence: 'Ich kaufe ___ (der) Bruder ein Buch.',
      english: 'I am buying my brother a book.',
      options: ['den', 'dem', 'des'],
      correctIndex: 1,
      explanation: '"Kaufen" takes Dativ for the recipient (dem Bruder — to the brother) and Akkusativ for the item purchased (ein Buch).',
    },
    activities: [
      {
        id: 'ad_1',
        sentence: 'Ich kaufe ___ (der) Bruder ein Buch.',
        english: 'I am buying my brother a book.',
        options: ['den', 'dem', 'des'],
        correctIndex: 1,
        explanation: '"Kaufen" takes Dativ for the recipient (dem Bruder) and Akkusativ for the item (ein Buch).',
      },
      {
        id: 'ad_2',
        sentence: 'Dieses Geschenk ist für ___ (mein) Vater.',
        english: 'This gift is for my father.',
        options: ['meinem', 'meinen', 'mein'],
        correctIndex: 1,
        explanation: '"für" ALWAYS triggers Akkusativ; masculine "mein Vater" becomes "meinen Vater".',
      },
      {
        id: 'ad_3',
        sentence: 'Wir fahren heute mit ___ (die) Freunden nach Köln.',
        english: 'Today we are traveling to Cologne with the friends.',
        options: ['die', 'der', 'den'],
        correctIndex: 2,
        explanation: '"mit" ALWAYS triggers Dativ; Plural shifts to "den Freunden" (+n).',
      },
    ],
  },
  {
    id: 'familie_possessives',
    title: 'Familie, Possessives (mein/dein) & Plurals',
    shortTitle: 'Familie & Plurals',
    level: 'A1',
    summary:
      'Talking about family uses possessive determiners (mein, dein, sein, ihr, unser) which add "-e" for feminine (die Mutter -> meine Mutter) and all plurals (die Eltern -> meine Eltern).',
    rulePattern: 'mein Vater (m) · mein Kind (n) · meine Mutter (f) · meine Geschwister (pl)',
    englishInsight: 'German plural nouns add endings (-e, -er, -en, -s) and often an Umlaut (der Bruder -> die Brüder, die Mutter -> die Mütter).',
    examples: [
      {
        german: 'Meine Eltern wohnen in Kochi, aber mein Bruder lebt in Berlin.',
        english: 'My parents live in Kochi, but my brother lives in Berlin.',
        highlight: 'Meine Eltern ... mein Bruder',
      },
      {
        german: 'Wie alt sind deine Schwestern?',
        english: 'How old are your sisters?',
        highlight: 'deine Schwestern',
      },
    ],
    drillQuestion: {
      id: 'fam_1',
      sentence: '___ (my) Schwester besucht mich am Wochenende.',
      english: 'My sister is visiting me on the weekend.',
      options: ['Mein', 'Meine', 'Meinen'],
      correctIndex: 1,
      explanation: 'Since "die Schwester" is feminine Nominativ subject, use "Meine Schwester".',
    },
    activities: [
      {
        id: 'fam_1',
        sentence: '___ (my) Schwester besucht mich am Wochenende.',
        english: 'My sister is visiting me on the weekend.',
        options: ['Mein', 'Meine', 'Meinen'],
        correctIndex: 1,
        explanation: 'Since "die Schwester" is feminine Nominativ subject, use "Meine Schwester".',
      },
      {
        id: 'fam_2',
        sentence: 'Ich besuche ___ (my) Großeltern am Sonntag.',
        english: 'I am visiting my grandparents on Sunday.',
        options: ['mein', 'meine', 'meiner'],
        correctIndex: 1,
        explanation: 'Plural direct object (Akkusativ) uses "meine" (die Großeltern -> meine Großeltern).',
      },
    ],
  },
  {
    id: 'wetter_zeit',
    title: 'Wetter, Zeit & Uhrzeit (am, um, im)',
    shortTitle: 'Wetter & Zeit',
    level: 'A1',
    summary:
      'Tell clock times with "um", weekdays/parts of day with "am", and months/seasons with "im". Describe weather using "es" (Es regnet, Es schneit, Es ist sonnig).',
    rulePattern: 'um 08:30 Uhr · am Montag / am Abend · im Sommer / im Mai · Es regnet / scheint',
    englishInsight: 'English says "at 8, on Monday, in May"; German mirrors this cleanly as "um acht Uhr, am Montag, im Mai"!',
    examples: [
      {
        german: 'Am Dienstag scheint die Sonne, und unser Kurs beginnt um neun Uhr.',
        english: 'On Tuesday the sun shines, and our course starts at nine o’clock.',
        highlight: 'Am Dienstag ... um neun Uhr',
      },
      {
        german: 'Im Winter schneit es oft in Süddeutschland.',
        english: 'In winter it often snows in Southern Germany.',
        highlight: 'Im Winter schneit es',
      },
    ],
    drillQuestion: {
      id: 'wz_1',
      sentence: '___ Montag treffen wir uns ___ vierzehn Uhr im Café.',
      english: 'On Monday we are meeting at two PM in the café.',
      options: ['Im / am', 'Am / um', 'Um / im'],
      correctIndex: 1,
      explanation: 'Days of the week use "am" (Am Montag) and clock times use "um" (um 14 Uhr).',
    },
    activities: [
      {
        id: 'wz_1',
        sentence: '___ Montag treffen wir uns ___ vierzehn Uhr im Café.',
        english: 'On Monday we are meeting at two PM in the café.',
        options: ['Im / am', 'Am / um', 'Um / im'],
        correctIndex: 1,
        explanation: 'Days of the week use "am" (Am Montag) and clock times use "um" (um 14 Uhr).',
      },
      {
        id: 'wz_2',
        sentence: '___ Juli wird es sehr warm und sonnig.',
        english: 'In July it gets very warm and sunny.',
        options: ['Am', 'Um', 'Im'],
        correctIndex: 2,
        explanation: 'Months and seasons always use "im" (im Juli, im Sommer).',
      },
    ],
  },
  {
    id: 'modalverben',
    title: 'Modalverben (können, möchten, müssen)',
    shortTitle: 'Modalverben',
    level: 'A1',
    summary:
      'Modal verbs express ability, polite wishes, or necessity. Conjugate the modal verb in position 2 and send the main action verb in its infinitive form to the very end.',
    rulePattern: '[Subject] + [Modal Verb Pos 2] + [Details] + [Infinitive at End]',
    englishInsight: 'Unlike English ("I can speak German"), German splits the verb pair and pushes the infinitive to the end: "Ich kann gut Deutsch sprechen."',
    examples: [
      {
        german: 'Ich möchte einen Kaffee bestellen.',
        english: 'I would like to order a coffee.',
        highlight: 'möchte ... bestellen',
      },
      {
        german: 'Wir müssen heute früh aufstehen.',
        english: 'We have to get up early today.',
        highlight: 'müssen ... aufstehen',
      },
    ],
    drillQuestion: {
      id: 'mod_1',
      sentence: 'Kannst du heute Abend mit uns ___?',
      english: 'Can you come with us tonight?',
      options: ['kommst', 'kommen', 'gekommen'],
      correctIndex: 1,
      explanation: 'With the modal verb "kannst" in position 2, the main verb "kommen" stays in its base infinitive form at the end.',
    },
    activities: [
      {
        id: 'mod_1',
        sentence: 'Kannst du heute Abend mit uns ___?',
        english: 'Can you come with us tonight?',
        options: ['kommst', 'kommen', 'gekommen'],
        correctIndex: 1,
        explanation: 'With the modal verb "kannst" in position 2, the main verb "kommen" stays in infinitive form at the end.',
      },
      {
        id: 'mod_2',
        sentence: 'Hier ___ man nicht fotografieren.',
        english: 'One is not allowed to take photos here.',
        options: ['darf', 'dürft', 'will'],
        correctIndex: 0,
        explanation: '"man" uses 3rd-person singular: "darf" (dürfen = to be allowed).',
      },
    ],
  },
  {
    id: 'trennbare_verben',
    title: 'Trennbare Verben (Separable Verbs)',
    shortTitle: 'Trennbare Verben',
    level: 'A1–A2',
    summary:
      'Prefixes like auf-, an-, ein-, mit-, and um- detach from the conjugated stem in main clauses and travel to the end of the sentence.',
    rulePattern: 'einkaufen -> Ich kaufe heute im Supermarkt ein.',
    englishInsight: 'Think of English phrasal verbs like "turn on" or "pick up"—German simply waits until the final word to drop the prefix!',
    examples: [
      {
        german: 'Der Zug kommt um neun Uhr an.',
        english: 'The train arrives at nine o’clock. (ankommen)',
        highlight: 'kommt ... an',
      },
      {
        german: 'Ich rufe dich morgen wieder an.',
        english: 'I will call you again tomorrow. (anrufen)',
        highlight: 'rufe ... an',
      },
    ],
    drillQuestion: {
      id: 'sep_1',
      sentence: 'Wir steigen in München ___.',
      english: 'We are transferring trains in Munich. (umsteigen)',
      options: ['um', 'aus', 'mit'],
      correctIndex: 0,
      explanation: 'The separable verb "umsteigen" splits into "steigen" (position 2) and its prefix "um" at the end.',
    },
    activities: [
      {
        id: 'sep_1',
        sentence: 'Wir steigen in München ___.',
        english: 'We are transferring trains in Munich. (umsteigen)',
        options: ['um', 'aus', 'mit'],
        correctIndex: 0,
        explanation: 'The separable verb "umsteigen" splits into "steigen" and prefix "um" at the end.',
      },
      {
        id: 'sep_2',
        sentence: 'Der Unterricht fängt pünktlich um acht Uhr ___. (anfangen)',
        english: 'Class starts punctually at eight o’clock.',
        options: ['ein', 'an', 'auf'],
        correctIndex: 1,
        explanation: '"anfangen" separates into "fängt" + "an" at the end.',
      },
    ],
  },
  {
    id: 'verb_second',
    title: 'V2 Word Order (Verb-Zweit-Stellung)',
    shortTitle: 'V2 Word Order',
    level: 'A1–B1',
    summary:
      'In standard German main statements, the conjugated verb always holds the second grammatical slot—even when time or place opens the sentence.',
    rulePattern: '[Time / Topic / Subject] + [Conjugated Verb] + [Rest of Sentence]',
    englishInsight: 'If "Heute" or "Morgen" moves to Position 1, the subject politely steps behind the verb so the verb stays #2.',
    examples: [
      {
        german: 'Heute trinke ich einen Tee.',
        english: 'Today I am drinking a tea.',
        highlight: 'trinke',
      },
      {
        german: 'Am Morgen lernen wir Deutsch.',
        english: 'In the morning we learn German.',
        highlight: 'lernen',
      },
    ],
    drillQuestion: {
      id: 'v2_1',
      sentence: 'Morgen ___ wir nach Hamburg.',
      english: 'Tomorrow we are traveling to Hamburg.',
      options: ['wir fahren', 'fahren', 'fährt'],
      correctIndex: 1,
      explanation: 'With "Morgen" in position 1, the conjugated plural verb "fahren" takes position 2 before "wir".',
    },
    activities: [
      {
        id: 'v2_1',
        sentence: 'Morgen ___ wir nach Hamburg.',
        english: 'Tomorrow we are traveling to Hamburg.',
        options: ['wir fahren', 'fahren', 'fährt'],
        correctIndex: 1,
        explanation: 'With "Morgen" in position 1, the conjugated plural verb "fahren" takes position 2 before "wir".',
      },
      {
        id: 'v2_2',
        sentence: 'Am Wochenende ___ meine Schwester im Park.',
        english: 'On the weekend my sister jogs in the park.',
        options: ['joggt', 'meine Schwester joggt', 'joggen'],
        correctIndex: 0,
        explanation: '"Am Wochenende" occupies slot 1, so singular verb "joggt" stands in slot 2.',
      },
    ],
  },
];

export const KLARA_SCENARIOS = [
  {
    id: 'free_chat',
    title: 'Free Chat with Klara',
    subtitle: 'Greet or ask anything in English or German — Klara answers naturally in German',
    starterGerman: 'Hallo! Schön, dass du da bist! Wie geht es dir heute? Worüber möchtest du sprechen?',
    starterIpa: '/ˈhaloː | øːn das duː daː bɪst | viː ɡeːt ɛs diːɐ̯ ˈhɔɪ̯tə/',
    starterEnglish: 'Hello! Nice that you are here! How are you today? What would you like to talk about?',
    suggestedReplies: [
      { german: 'Hallo, wie geht’s?', english: 'Hello, how are you?' },
      { german: 'Hallo, how are you?', english: 'Try asking Klara in English + German!' },
      { german: 'Mir geht es gut, danke! Und dir?', english: 'I am doing well, thanks! And you?' },
    ],
  },
  {
    id: 'cafe',
    title: 'Im Café bestellen',
    subtitle: 'Ordering coffee, pastries & paying the bill at Café Berlin',
    starterGerman: 'Hallo! Willkommen im Café Berlin. Was darf es für Sie sein?',
    starterIpa: '/ˈhaloː vɪlˈkɔmən ɪm kaˈfeː bɛʁˈliːn | vas daʁf ɛs fyːɐ̯ ziː zaɪ̯n/',
    starterEnglish: 'Hello! Welcome to Café Berlin. What can I get for you?',
    suggestedReplies: [
      { german: 'Ich möchte einen Kaffee und ein Croissant, bitte.', english: 'I would like a coffee and a croissant, please.' },
      { german: 'Was kostet das zusammen?', english: 'How much does that cost together?' },
    ],
  },
  {
    id: 'station',
    title: 'Am Bahnhof München',
    subtitle: 'Asking about platforms, ICE delays & buying tickets',
    starterGerman: 'Guten Tag! Kann ich Ihnen am Fahrkartenschalter helfen?',
    starterIpa: '/ˈɡuːtn̩ taːk | kan ɪç ˈiːnən am ˈfaːɐ̯kaʁtn̩ˌʃaltɐ ˈhɛlfn̩/',
    starterEnglish: 'Good day! Can I help you at the ticket counter?',
    suggestedReplies: [
      { german: 'Ich brauche eine Fahrkarte nach München, bitte.', english: 'I need a ticket to Munich, please.' },
      { german: 'Auf welchem Gleis fährt der Zug ab?', english: 'Which platform does the train depart from?' },
    ],
  },
  {
    id: 'doctor',
    title: 'In der Arztpraxis',
    subtitle: 'Making an appointment & explaining symptoms politely',
    starterGerman: 'Praxis Doktor Weber, guten Tag! Wie kann ich Ihnen helfen?',
    starterIpa: '/ˈpʁaksɪs ˈdɔktoːɐ̯ ˈveːbɐ ˈɡuːtn̩ taːk | viː kan ɪç ˈiːnən ˈhɛlfn̩/',
    starterEnglish: 'Dr. Weber’s clinic, hello! How can I help you?',
    suggestedReplies: [
      { german: 'Ich möchte bitte einen Termin vereinbaren.', english: 'I would like to make an appointment, please.' },
      { german: 'Ich habe seit gestern Halsschmerzen.', english: 'I have had a sore throat since yesterday.' },
    ],
  },
  {
    id: 'smalltalk',
    title: 'Small Talk in Berlin',
    subtitle: 'Natural everyday chat about family, weather & weekend plans',
    starterGerman: 'Hey! Schön, dass wir uns treffen. Wie war deine Woche bisher?',
    starterIpa: '/heɪ̯ | øːn das viːɐ̯ ʊns ˈtʁɛfn̩ | viː vaːɐ̯ ˈdaɪ̯nə ˈvɔxə bɪsˈheːɐ̯/',
    starterEnglish: 'Hey! Nice that we are meeting. How has your week been so far?',
    suggestedReplies: [
      { german: 'Meine Woche war gut, und das Wetter ist schön!', english: 'My week was good, and the weather is nice!' },
      { german: 'Am Wochenende besuche ich meine Familie.', english: 'On the weekend I am visiting my family.' },
    ],
  },
] as const;

export const GOETHE_A1_EXAM_QUESTIONS: ExamQuestion[] = [
  // HÖREN · TEIL 1 (Short everyday dialogues / announcements — 3 Questions)
  {
    id: 'goethe_h1',
    module: 'Hören · Teil 1',
    part: 'Teil 1',
    sectionType: 'hoeren',
    questionNumber: 1,
    points: 5,
    maxReplays: 2,
    pictureHintId: 'supermarket_prices',
    audioTrackTitle: 'Track 01 · Durchsage im Supermarkt',
    audioSubtitle: 'Supermarket discount announcement (listen closely to prices)',
    audioTranscript:
      'Liebe Kunden, heute gibt es frische Erdbeeren für drei Euro zwanzig. Ein Kilo Äpfel kostet zwei Euro fünfzig, und Bananen kosten ein Euro neunzig.',
    prompt: 'Was kostet heute genau zwei Euro fünfzig?',
    instruction: 'Hören Sie das Gespräch bzw. die Durchsage und wählen Sie A, B oder C.',
    englishMeaning: 'What costs exactly two euros fifty today?',
    options: [
      { letter: 'A', title: 'Ein Kilo Äpfel', subtitle: 'One kilo of apples' },
      { letter: 'B', title: 'Frische Erdbeeren', subtitle: 'Fresh strawberries' },
      { letter: 'C', title: 'Ein Kilo Bananen', subtitle: 'One kilo of bananas' },
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'goethe_h2',
    module: 'Hören · Teil 1',
    part: 'Teil 1',
    sectionType: 'hoeren',
    questionNumber: 2,
    points: 5,
    maxReplays: 2,
    pictureHintId: 'cafe_order',
    audioTrackTitle: 'Track 02 · Im Café am Markt',
    audioSubtitle: 'Dialogue between waiter and guest with order change',
    audioTranscript:
      'Guten Tag! Möchten Sie Kaffee mit Milch? — Nein danke, lieber einen schwarzen Kaffee ohne Zucker, und dazu ein Käsebrötchen statt Kuchen.',
    prompt: 'Was bestellt der Gast am Ende?',
    instruction: 'Listen carefully—the guest declines milk and cake.',
    englishMeaning: 'What does the guest end up ordering?',
    options: [
      { letter: 'A', title: 'Kaffee mit Milch und Kuchen', subtitle: 'Coffee with milk and cake' },
      { letter: 'B', title: 'Schwarzen Kaffee und ein Käsebrötchen', subtitle: 'Black coffee and a cheese roll' },
      { letter: 'C', title: 'Einen Tee mit Zucker', subtitle: 'A tea with sugar' },
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'goethe_h3',
    module: 'Hören · Teil 1',
    part: 'Teil 1',
    sectionType: 'hoeren',
    questionNumber: 3,
    points: 5,
    maxReplays: 2,
    pictureHintId: 'family_livingroom',
    audioTrackTitle: 'Track 03 · Familienwochenende',
    audioSubtitle: 'Short conversation about Saturday plans',
    audioTranscript:
      'Fährst du am Samstag zu deinen Eltern nach Bonn? — Nein, meine Eltern kommen mit meinem Bruder zu mir nach Köln. Wir kochen zusammen.',
    prompt: 'Wo trifft sich die Familie am Samstag?',
    instruction: 'Pay attention to who travels and where they meet.',
    englishMeaning: 'Where does the family meet on Saturday?',
    options: [
      { letter: 'A', title: 'Bei den Eltern in Bonn', subtitle: 'At the parents’ place in Bonn' },
      { letter: 'B', title: 'Im Restaurant am Bahnhof', subtitle: 'At the restaurant near the station' },
      { letter: 'C', title: 'In Köln beim Sprecher zu Hause', subtitle: 'In Cologne at the speaker’s home' },
    ],
    correctOptionIndex: 2,
  },

  // HÖREN · TEIL 2 (Public announcements: train, airport, store — 3 Questions)
  {
    id: 'goethe_h4',
    module: 'Hören · Teil 2',
    part: 'Teil 2',
    sectionType: 'hoeren',
    questionNumber: 4,
    points: 5,
    maxReplays: 1,
    pictureHintId: 'train_platform',
    audioTrackTitle: 'Track 04 · Ansage am Hauptbahnhof',
    audioSubtitle: 'DB Gleiswechsel announcement (played once in official exam)',
    audioTranscript:
      'Achtung am Gleis vier: Der ICE nach München fährt heute nicht um vierzehn Uhr zehn, sondern zehn Minuten später um vierzehn Uhr zwanzig von Gleis sieben ab.',
    prompt: 'Von welchem Gleis fährt der ICE nach München heute ab?',
    instruction: 'Beachten Sie den Gleiswechsel und die neue Uhrzeit.',
    englishMeaning: 'From which platform does the ICE to Munich depart today?',
    options: [
      { letter: 'A', title: 'Von Gleis 7 um 14:20 Uhr', subtitle: 'From platform 7 at 2:20 PM' },
      { letter: 'B', title: 'Von Gleis 4 um 14:10 Uhr', subtitle: 'From platform 4 at 2:10 PM' },
      { letter: 'C', title: 'Von Gleis 7 um 14:10 Uhr', subtitle: 'From platform 7 at 2:10 PM' },
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'goethe_h5',
    module: 'Hören · Teil 2',
    part: 'Teil 2',
    sectionType: 'hoeren',
    questionNumber: 5,
    points: 5,
    maxReplays: 1,
    pictureHintId: 'store_closing',
    audioTrackTitle: 'Track 05 · Durchsage im Kaufhaus',
    audioSubtitle: 'Department store closing announcement',
    audioTranscript:
      'Verehrte Kunden, unser Kaufhaus schließt in fünfzehn Minuten um neunzehn Uhr dreißig. Bitte gehen Sie jetzt zu den Kassen im Erdgeschoss.',
    prompt: 'Wann schließt das Kaufhaus heute?',
    instruction: 'Listen for the closing time and floor mentioned.',
    englishMeaning: 'When does the department store close today?',
    options: [
      { letter: 'A', title: 'Um 19:15 Uhr', subtitle: 'At 7:15 PM' },
      { letter: 'B', title: 'Um 19:30 Uhr', subtitle: 'At 7:30 PM' },
      { letter: 'C', title: 'Um 20:00 Uhr', subtitle: 'At 8:00 PM' },
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'goethe_h6',
    module: 'Hören · Teil 2',
    part: 'Teil 2',
    sectionType: 'hoeren',
    questionNumber: 6,
    points: 5,
    maxReplays: 1,
    pictureHintId: 'airport_gate',
    audioTrackTitle: 'Track 06 · Flughafen Gate-Änderung',
    audioSubtitle: 'Airport boarding gate announcement',
    audioTranscript:
      'Passagiere nach Wien: Ihr Flug LH 123 startet jetzt am Gate B zwölf statt B vier. Das Boarding beginnt sofort.',
    prompt: 'Zu welchem Gate müssen die Passagiere nach Wien gehen?',
    instruction: 'Identify the updated boarding gate.',
    englishMeaning: 'Which gate must passengers for Vienna go to?',
    options: [
      { letter: 'A', title: 'Gate B4', subtitle: 'Old gate' },
      { letter: 'B', title: 'Gate A12', subtitle: 'Terminal A' },
      { letter: 'C', title: 'Gate B12', subtitle: 'Updated gate B12' },
    ],
    correctOptionIndex: 2,
  },

  // HÖREN · TEIL 3 (Voicemails & telephone messages — 3 Questions)
  {
    id: 'goethe_h7',
    module: 'Hören · Teil 3',
    part: 'Teil 3',
    sectionType: 'hoeren',
    questionNumber: 7,
    points: 5,
    maxReplays: 2,
    pictureHintId: 'clinic_calendar',
    audioTrackTitle: 'Track 07 · Anrufbeantworter Arztpraxis',
    audioSubtitle: 'Voicemail from Dr. Weber’s medical clinic',
    audioTranscript:
      'Guten Tag, hier spricht die Praxis Doktor Weber. Ihr Termin am Dienstag fällt leider aus. Bitte kommen Sie am Donnerstag um neun Uhr dreißig und bringen Sie Ihre Krankenkassenkarte mit.',
    prompt: 'Wann ist der neue Termin und was soll der Patient mitbringen?',
    instruction: 'Check both the new day/time and required document.',
    englishMeaning: 'When is the new appointment and what must the patient bring?',
    options: [
      { letter: 'A', title: 'Donnerstag 09:30 Uhr mit Karte', subtitle: 'Thursday 9:30 AM with health insurance card' },
      { letter: 'B', title: 'Dienstag 09:30 Uhr mit Reisepass', subtitle: 'Tuesday 9:30 AM with passport' },
      { letter: 'C', title: 'Freitag 10:00 Uhr ohne Karte', subtitle: 'Friday 10:00 AM without card' },
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'goethe_h8',
    module: 'Hören · Teil 3',
    part: 'Teil 3',
    sectionType: 'hoeren',
    questionNumber: 8,
    points: 5,
    maxReplays: 2,
    pictureHintId: 'restaurant_water',
    audioTrackTitle: 'Track 08 · Nachricht von Tobias',
    audioSubtitle: 'Voicemail about a dinner reservation',
    audioTranscript:
      'Hallo Sarah, hier ist Tobias. Der Zug hat Verspätung, deshalb komme ich erst um zwanzig Uhr ins Restaurant. Bitte bestell mir schon ein Mineralwasser ohne Gas.',
    prompt: 'Warum kommt Tobias später und was möchte er trinken?',
    instruction: 'Listen for the reason for delay and drink request.',
    englishMeaning: 'Why is Tobias arriving late and what does he want to drink?',
    options: [
      { letter: 'A', title: 'Er arbeitet lange · Bier', subtitle: 'Working late · Beer' },
      { letter: 'B', title: 'Der Zug hat Verspätung · Stilles Wasser', subtitle: 'Train delayed · Still water' },
      { letter: 'C', title: 'Schlechtes Wetter · Kaffee', subtitle: 'Bad weather · Coffee' },
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'goethe_h9',
    module: 'Hören · Teil 3',
    part: 'Teil 3',
    sectionType: 'hoeren',
    questionNumber: 9,
    points: 5,
    maxReplays: 2,
    pictureHintId: 'classroom_floor',
    audioTrackTitle: 'Track 09 · Sprachschule Empfang',
    audioSubtitle: 'Voicemail from the German language institute',
    audioTranscript:
      'Guten Morgen! Hier ist die Sprachschule DeutschPlus. Unser A1-Kurs findet heute nicht in Raum drei, sondern im zweiten Stock in Raum zweihundertfünf statt.',
    prompt: 'In welchem Raum findet der Deutschkurs heute statt?',
    instruction: 'Spot the room change announced.',
    englishMeaning: 'Which room is the German class taking place in today?',
    options: [
      { letter: 'A', title: 'Raum 3 im Erdgeschoss', subtitle: 'Room 3 on ground floor' },
      { letter: 'B', title: 'Raum 102 im ersten Stock', subtitle: 'Room 102 on 1st floor' },
      { letter: 'C', title: 'Raum 205 im zweiten Stock', subtitle: 'Room 205 on 2nd floor' },
    ],
    correctOptionIndex: 2,
  },
];

export const LESEN_EXAM_QUESTIONS: ExamQuestion[] = [
  // LESEN · TEIL 1 (Short emails & invitations — 3 Questions)
  {
    id: 'lesen_q1',
    module: 'Lesen · Teil 1',
    part: 'Teil 1',
    sectionType: 'lesen',
    questionNumber: 1,
    points: 5,
    audioTrackTitle: 'E-Mail von Lukas',
    audioSubtitle: 'Lesen Sie die Nachricht von Ihrem Kollegen',
    audioTranscript:
      'Hallo Anna, ich habe am Samstag Geburtstag und mache ab 18 Uhr eine kleine Feier in meinem Garten. Wenn es regnet, treffen wir uns im Wohnzimmer. Kannst du bitte einen Salat mitbringen? Liebe Grüße, Lukas',
    prompt: 'Was soll Anna zur Geburtstagsfeier am Samstag mitbringen?',
    instruction: 'Prüfen Sie genau, worum Lukas in der E-Mail bittet.',
    englishMeaning: 'What should Anna bring to the birthday party on Saturday?',
    options: [
      { letter: 'A', title: 'Einen Salat', subtitle: 'A salad' },
      { letter: 'B', title: 'Einen Kuchen', subtitle: 'A cake' },
      { letter: 'C', title: 'Getränke', subtitle: 'Drinks' },
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'lesen_q2',
    module: 'Lesen · Teil 1',
    part: 'Teil 1',
    sectionType: 'lesen',
    questionNumber: 2,
    points: 5,
    audioTrackTitle: 'Nachricht von Frau Becker',
    audioSubtitle: 'Lesen Sie die Notiz am Schreibtisch',
    audioTranscript:
      'Liebe Frau Klein, ich bin heute bis 13 Uhr beim Zahnarzt. Bitte rufen Sie Herrn Weber wegen des Vertrags nach 14 Uhr zurück. Vielen Dank! Becker',
    prompt: 'Wann soll Frau Klein Herrn Weber anrufen?',
    instruction: 'Lesen Sie die genaue Zeitangabe.',
    englishMeaning: 'When should Ms. Klein call Mr. Weber back?',
    options: [
      { letter: 'A', title: 'Vor 13:00 Uhr', subtitle: 'Before 1:00 PM' },
      { letter: 'B', title: 'Nach 14:00 Uhr', subtitle: 'After 2:00 PM' },
      { letter: 'C', title: 'Erst am nächsten Montag', subtitle: 'Only next Monday' },
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'lesen_q3',
    module: 'Lesen · Teil 1',
    part: 'Teil 1',
    sectionType: 'lesen',
    questionNumber: 3,
    points: 5,
    audioTrackTitle: 'SMS von Marco',
    audioSubtitle: 'Kurzmitteilung über ein Treffen',
    audioTranscript:
      'Hey! Das Museum ist am Montag leider zu. Wollen wir stattdessen am Dienstag um 15 Uhr gehen oder heute Abend ins Kino? Sag mir kurz Bescheid!',
    prompt: 'Warum können die Freunde am Montag nicht ins Museum gehen?',
    instruction: 'Finden Sie den Grund im Text.',
    englishMeaning: 'Why can the friends not visit the museum on Monday?',
    options: [
      { letter: 'A', title: 'Die Tickets sind zu teuer', subtitle: 'Tickets are too expensive' },
      { letter: 'B', title: 'Marco hat keine Zeit', subtitle: 'Marco has no time' },
      { letter: 'C', title: 'Das Museum ist montags geschlossen', subtitle: 'The museum is closed on Mondays' },
    ],
    correctOptionIndex: 2,
  },

  // LESEN · TEIL 2 (Classified ads & web notices — 3 Questions)
  {
    id: 'lesen_q4',
    module: 'Lesen · Teil 2',
    part: 'Teil 2',
    sectionType: 'lesen',
    questionNumber: 4,
    points: 5,
    audioTrackTitle: 'Anzeige · Wohnungsmarkt Berlin',
    audioSubtitle: 'Vergleichen Sie die Details der Wohnungsanzeige',
    audioTranscript:
      'Helle 2-Zimmer-Wohnung in Kreuzberg, 52 m², Balkon, 3 Minuten zur U-Bahn. Kaltmiete: 780 €, Nebenkosten: 140 €. Frei ab 1. Mai. Keine Haustiere.',
    prompt: 'Welche Aussage zur Wohnung stimmt?',
    instruction: 'Achten Sie auf Kaltmiete vs. Nebenkosten und Regeln.',
    englishMeaning: 'Which statement about the apartment is correct?',
    options: [
      { letter: 'A', title: 'Die Wohnung hat einen Balkon (ab 1. Mai frei)', subtitle: 'Apartment has a balcony, free May 1' },
      { letter: 'B', title: 'Hunde und Katzen sind erlaubt', subtitle: 'Pets are allowed' },
      { letter: 'C', title: 'Die Gesamtmiete beträgt genau 780 €', subtitle: 'Total rent is 780 €' },
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'lesen_q5',
    module: 'Lesen · Teil 2',
    part: 'Teil 2',
    sectionType: 'lesen',
    questionNumber: 5,
    points: 5,
    audioTrackTitle: 'Bäckerei & Café Sonnenschein',
    audioSubtitle: 'Öffnungszeiten im Schaufenster',
    audioTranscript:
      'Öffnungszeiten: Montag–Freitag 06:30–18:00 Uhr · Samstag 07:00–13:00 Uhr · Sonntag Ruhetag! Sonntags nur Brötchenservice per Vorbestellung bis Samstag 11 Uhr.',
    prompt: 'Kann man sonntags einfach ohne Bestellung Brot im Laden kaufen?',
    instruction: 'Lesen Sie die Bedingungen für Sonntag genau.',
    englishMeaning: 'Can you simply buy bread in the shop on Sunday without ordering?',
    options: [
      { letter: 'A', title: 'Ja, von 07:00 bis 13:00 Uhr', subtitle: 'Yes, 7:00 to 13:00' },
      { letter: 'B', title: 'Nein, Sonntag ist Ruhetag (nur Vorbestellung)', subtitle: 'No, rest day (pre-order only)' },
      { letter: 'C', title: 'Ja, den ganzen Abend', subtitle: 'Yes, all evening' },
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'lesen_q6',
    module: 'Lesen · Teil 2',
    part: 'Teil 2',
    sectionType: 'lesen',
    questionNumber: 6,
    points: 5,
    audioTrackTitle: 'Webseite · VHS Sprachkurse',
    audioSubtitle: 'Kursinformation für Berufstätige',
    audioTranscript:
      'Abendkurs Deutsch A2: Jeden Dienstag und Donnerstag, 18:30–20:30 Uhr. Kursbuch inklusive. Anmeldung online bis spätestens 10. September.',
    prompt: 'Wie oft pro Woche findet dieser Abendkurs statt?',
    instruction: 'Prüfen Sie Wochentage und Anmeldefrist.',
    englishMeaning: 'How many times per week does this evening course take place?',
    options: [
      { letter: 'A', title: 'Einmal am Wochenende', subtitle: 'Once on the weekend' },
      { letter: 'B', title: 'Jeden Tag morgens', subtitle: 'Every morning' },
      { letter: 'C', title: 'Zweimal pro Woche (Di & Do abends)', subtitle: 'Twice a week (Tue & Thu evenings)' },
    ],
    correctOptionIndex: 2,
  },

  // LESEN · TEIL 3 (Public signs, clinic notices & rules — 3 Questions)
  {
    id: 'lesen_q7',
    module: 'Lesen · Teil 3',
    part: 'Teil 3',
    sectionType: 'lesen',
    questionNumber: 7,
    points: 5,
    audioTrackTitle: 'Schild im Stadtkrankenhaus',
    audioSubtitle: 'Hinweis am Eingang der Praxis',
    audioTranscript:
      'Besuchszeiten Station 4: Täglich 14:00 bis 19:00 Uhr. Kinder unter 12 Jahren bitte nur in Begleitung eines Erwachsenen.',
    prompt: 'Wann dürfen Besucher auf Station 4 kommen?',
    instruction: 'Überprüfen Sie die Besuchszeiten.',
    englishMeaning: 'When may visitors enter Ward 4?',
    options: [
      { letter: 'A', title: 'Jeden Tag zwischen 14:00 und 19:00 Uhr', subtitle: 'Daily between 2 PM and 7 PM' },
      { letter: 'B', title: 'Nur am Wochenende vormittags', subtitle: 'Weekend mornings only' },
      { letter: 'C', title: 'Kinder dürfen allein ab 10 Uhr kommen', subtitle: 'Children allowed alone from 10 AM' },
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'lesen_q8',
    module: 'Lesen · Teil 3',
    part: 'Teil 3',
    sectionType: 'lesen',
    questionNumber: 8,
    points: 5,
    audioTrackTitle: 'Hinweis in der Bibliothek',
    audioSubtitle: 'Benutzungsordnung im Lesesaal',
    audioTranscript:
      'Liebe Gäste, bitte schalten Sie Ihr Handy lautlos und sprechen Sie leise. Essen ist im Lesesaal verboten; geschlossene Wasserflaschen sind erlaubt.',
    prompt: 'Was ist im Lesesaal erlaubt?',
    instruction: 'Unterscheiden Sie Erlaubtes und Verbotenes.',
    englishMeaning: 'What is permitted in the reading room?',
    options: [
      { letter: 'A', title: 'Laut telefonieren und Brötchen essen', subtitle: 'Loud phone calls and eating rolls' },
      { letter: 'B', title: 'Eine geschlossene Wasserflasche mitbringen', subtitle: 'Bringing a closed bottle of water' },
      { letter: 'C', title: 'Kaffee ohne Deckel trinken', subtitle: 'Drinking coffee without a lid' },
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'lesen_q9',
    module: 'Lesen · Teil 3',
    part: 'Teil 3',
    sectionType: 'lesen',
    questionNumber: 9,
    points: 5,
    audioTrackTitle: 'Parkhaus am Zentrum',
    audioSubtitle: 'Tarifinformation an der Einfahrt',
    audioTranscript:
      'Erste 30 Minuten kostenlos! Jede weitere angefangene Stunde: 2,00 €. Tagesmaximum: 14,00 €. Bezahlung bitte vor der Ausfahrt am Kassenautomaten.',
    prompt: 'Wo müssen Autofahrer bezahlen?',
    instruction: 'Lesen Sie den letzten Satz genau.',
    englishMeaning: 'Where must drivers pay?',
    options: [
      { letter: 'A', title: 'Beim Einsteigen an der Schranke bar', subtitle: 'At the barrier upon entering' },
      { letter: 'B', title: 'Im Supermarkt nebenan', subtitle: 'At the supermarket next door' },
      { letter: 'C', title: 'Vor der Ausfahrt am Kassenautomaten', subtitle: 'Before exiting at the payment machine' },
    ],
    correctOptionIndex: 2,
  },
];

export const SCHREIBEN_EXAM_TASKS: WritingExamTask[] = [
  {
    id: 'schreiben_t1',
    part: 'Teil 1',
    title: 'Formular ausfüllen & kurze Angaben (Personal Form)',
    germanPrompt:
      'Ihr Freund Marco möchte einen Deutschkurs buchen und schickt Ihnen seine Daten. Schreiben Sie 3 kurze Sätze auf Deutsch: Wann möchte Marco lernen, woher kommt er, und wie bezahlt er?',
    englishMeaning:
      'Your friend Marco wants to book a German course. Write 3 short German sentences covering when he wants to study, his hometown/country, and payment method.',
    checklist: ['Vorname & Herkunft', 'Kurszeit (morgens/abends)', 'Zahlungsart (Überweisung / bar)'],
    targetWords: 20,
    points: 10,
  },
  {
    id: 'schreiben_t2',
    part: 'Teil 2',
    title: 'Kurze E-Mail an das Hotel „Alpenblick“ (Booking Inquiry)',
    germanPrompt:
      'Sie möchten vom 12. bis 15. August nach München fahren und ein Einzelzimmer mit Frühstück buchen. Schreiben Sie eine höfliche E-Mail (Anrede, Wunsch, Frage nach dem Preis, Gruß).',
    englishMeaning:
      'You want to visit Munich from August 12–15 and book a single room with breakfast. Write a polite German email including salutation, room request, price question, and closing.',
    checklist: ['Anrede + Komma + Kleinbuchstabe (ich...)', 'Datum (12.–15. August)', 'Einzelzimmer mit Frühstück & Preisfrage', 'Mit freundlichen Grüßen'],
    targetWords: 30,
    points: 15,
  },
  {
    id: 'schreiben_t3',
    part: 'Teil 3',
    title: 'Nachricht an Kollegen / Ärztin (Termin verschieben)',
    germanPrompt:
      'Sie haben morgen um 10:00 Uhr einen Termin, aber Ihr Zug hat Verspätung oder Sie sind krank. Schreiben Sie eine kurze Nachricht: Entschuldigen Sie sich und schlagen Sie einen neuen Termin vor.',
    englishMeaning:
      'You have an appointment tomorrow at 10:00 AM but must reschedule. Apologize briefly in German and propose a new day and time.',
    checklist: ['Höfliche Entschuldigung', 'Kurzer Grund (z. B. Zug / krank)', 'Neuer Terminvorschlag (Tag + Uhrzeit)'],
    targetWords: 25,
    points: 15,
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif_1',
    category: 'Study',
    title: 'A1 (45d), A2 (55d) & B1+ (2–4 Month) Courses Ready',
    message: 'Choose your timeline and configure your daily 2-hour fixed-time alarm inside Course or Settings.',
    timeLabel: 'Just now',
    unread: true,
  },
  {
    id: 'notif_2',
    category: 'Exam',
    title: '3-Teile Goethe & telc Practice Centre Active',
    message: 'Hören (Teil 1–3), Lesen (Teil 1–3), and Schreiben typing + photo upload are ready in Practice Centre.',
    timeLabel: 'Yesterday',
    unread: true,
  },
  {
    id: 'notif_3',
    category: 'System',
    title: 'Klara Live Mic & Hannah Activity Gate Ready',
    message: 'Enable continuous real-time microphone chat with Klara or unlock grammar topics with Hannah.',
    timeLabel: 'Today',
    unread: false,
  },
];
