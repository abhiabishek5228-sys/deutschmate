# DeutschMate — Complete Ready-to-Build Application Prompt & Specification

Build **DeutschMate**, a complete AI-powered German language learning application supporting **CEFR levels A1–C2** with **English** alongside the learner's chosen native language (including **Malayalam `ml`**, **Tamil `ta`**, **Hindi `hi`**, and 30+ supported languages).

---

## 1. Core Product Rules & Design Tokens
1. **Zero-Progress Honesty:** New or guest users ALWAYS start with `0` across all metrics (`0` XP, `0` study minutes, `0` streak days, `0` completed lessons, `0` mastered words, `0%` exam readiness, `0/6` badges). Never invent fake progress, streaks, or exam scores.
2. **Design System & Themes:**
   - Primary Accent (German Flag Red): `#DD0000` (hover `#B91C1C`)
   - Light Mode: Background `#F8F9FC`, Card Surface `#FFFFFF`, Text `#101828`, Secondary Text `#475569`, Borders `#E2E8F0`
   - Dark Mode: Background `#0F172A`, Card Surface `#1E293B`, Text `#F8FAFC`, Secondary Text `#CBD5E1`, Borders `#334155`
   - Semantic Article Colors: `der` (Masculine) `#2563EB` (Blue), `die` (Feminine) `#DC2626` (Red), `das` (Neuter) `#16A34A` (Green)
   - Support Light, Dark, and System theme modes with tabular numerals (`tabular-nums`) for all timers, XP, and scores.
3. **Authentication & Persistence:**
   - Support Guest Preview Mode (local browser/device persistence) and Firebase Authentication (Google Sign-In, Email/Password sign-up/sign-in, password reset, email verification).
   - Sync authenticated user profiles, translation history, custom vocabulary, and exam attempts to Cloud Firestore with graceful offline fallback.

---

## 2. Primary Navigation (Keep Strictly to 5 Main Tabs)
Render a fixed left sidebar on desktop and a 5-tab bottom navigation bar on mobile:
1. **Home** (`home`)
2. **Course** (`course`)
3. **Translate** (`translator`)
4. **Vocabs** (`vocabulary` — display label `"Vocabs"`)
5. **Profile** (`profile`)

Top Global Header Bar displays:
- Current view title, live streak (`0d streak`), daily study progress (`0/20 min today`), active CEFR level (`A1–C2` dropdown switcher), Language quick button (`DE · EN` or `EN · DE · ML`), Theme toggle, and Notification bell popover.
- Sub-studios launched from Home (Fun Zone, Klara, Hannah, Pronunciation, Practice Centre) display a sticky `"← Back to Home"` bar + quick `"Open [Level] Day [N] Course →"` link while keeping the 5 main tabs intact.

---

## 3. Detailed Feature Specifications

### A. Entry & Onboarding (`AuthEntryView`)
- Clean German-inspired welcome card with Google Sign-In, Email Sign-In / Sign-Up (with starting CEFR level picker), Forgot Password flow, and **"Continue as Guest"** option.

### B. Home Dashboard (`HomeDashboardView`)
1. **Header & Native Language Picker:** Greeting (`Willkommen bei DeutschMate!` or `Hallo, [Name]!`), active Daily Practice Schedule badge (if enabled), and Native Language selector button.
2. **Daily German Proverb (*Sprichwort des Tages*):**
   - Placed near the top of Home; fetches today's proverb from `GET /api/proverb/daily?date=YYYY-MM-DD`, caches per calendar day, and falls back deterministically to curated German proverbs if offline.
   - Displays German quote, English translation, literal meaning, cultural usage note, **Listen** (German TTS), and **Refresh** buttons.
3. **Guest Sync Gate (when not signed in):** Honest banner stating all progress, streaks, and scores start at `0` until sign-in.
4. **CEFR Level Progress Roadmap:** A1.1 Intro -> A1.2 Basics -> A2 Elementary -> B1 Independent -> B2–C2 Mastery (`0%` until authenticated progress exists).
5. **4 Key Metrics Cards:** Daily Goal (`0/20m`), Daily Streak (`0 Tage`), Vocabs Deck (`100+` starter words, `0 mastered`), Completed Lessons (`0 Lessons`).
6. **Continue Learning & Word of the Day:**
   - Active track/day card (`Open Day N Lesson`) + link to Klara Live Avatar.
   - Word of the Day (`das Frühstück`) with IPA, audio playback, English reference, native-language localization (`POST /api/localize-learning`), and bilingual example sentence with audio.
7. **Fun Zone Spotlight Launcher Card:**
   - Dedicated Home launcher card (`Spiel & Spaß · Fun Zone (A1–C2)`) highlighting the 8 Mini Games, Music Zone, Short Videos, and Daily Challenges with `"Open Fun Zone"` CTA.
8. **Explore Practice Tools (6 Core Learning Studios):**
   - Klara Live AI Avatar, Hannah 4-Case Grammar Tutor, A1 (45d) & A2 (55d) Course, Vocabs · Wortschatz (A1–C2), Pronunciation Practice, Practice Centre & Mock Exams.
9. **Tipp des Tages:** Grammar/gender clue card + quick `"Open Translator"` button.

### C. Structured CEFR Course (`LanguageCourseView`)
- Supports **A1 (45 days)**, **A2 (55 days)**, and **B1, B2, C1, C2** with configurable **2-, 3-, or 4-month** study timelines (`60 / 90 / 120` days).
- **A1 Day 1 Interactive Alphabet Board:** All 30 characters (`A–Z` plus **`Ä, Ö, Ü, ß`**) with spoken German pronunciation & phonetic examples.
- Daily lesson view with vocabulary, grammar focus, listening/speaking drills, checkpoint quiz, and completion toggle.
- **Daily Practice Alarm & 2-Hour Schedule:** Toggleable daily study reminder (minimum 120 minutes, custom `HH:MM` alarm time, Test Alarm chime + in-app alarm modal + browser Notification support).

### D. Smart Translator (`SmartTranslatorView`)
- Bidirectional **German ↔ English + Native Language** (`POST /api/translate`).
- Voice dictation input button (`SpeechRecognition` `de-DE`), translated output, cultural/grammar note, contextual German/English/Native example sentences, German TTS playback, copy to clipboard, save to Vocabs, and searchable Favorites/History list.

### E. Vocabs · Wortschatz (`VocabularyBookView`)
- 100+ starter words across A1–C2 and categories (*Nouns der/die/das*, *Familie*, *Wetter*, *Zeit & Uhrzeit*, *Essen & Trinken*, *Reisen & Orte*, etc.).
- Filters by CEFR level (`All`, `A1–C2`), status (`All`, `Favorites`, `Learned`, `Needs Practice`), category, and search query.
- Color-coded `der` / `die` / `das` badges, plural forms, IPA, German audio, English + on-demand native-language localization (`POST /api/vocabulary/localize`), and Add Custom Word modal with AI auto-lookup (`POST /api/vocabulary/lookup`).

### F. Fun Zone (`FunZoneView`, A1–C2)
Accessible from Home with CEFR level selector (`A1–C2`), honest zero-default KPI strip (`Total XP`, `Games Completed`, `Time Played`, `Badges Unlocked`), and 5 tabs:
1. **Mini Games (8 playable games, each with live countdown timer `Left: MM:SS`, elapsed timer `Elapsed: MM:SS`, live score `Score: X/Y`, instant feedback with exact correct answer + explanation + German TTS `Hear` button, and round summary scorecard):**
   - *Word Match* (`90s`): Pair German words (with IPA & audio) with English meanings.
   - *Word Scramble* (`105s`): Tap letter tiles to unscramble German words from English + context clues.
   - *Der / Die / Das Challenge* (`75s`): Choose grammatical gender with plural hints and gender rule explanations.
   - *Picture Quiz* (`90s`): Identify real-world German scenarios from vector illustrations.
   - *Sentence Builder* (`120s`): Order German word tiles into valid V2, inversion, `weil`/`obwohl`, or `je...desto` syntax.
   - *Listening Challenge* (`105s`): Play German audio prompts and answer comprehension questions.
   - *Speed Challenge* (`45s`): Rapid-fire vocabulary and grammar blitz round.
   - *Memory Cards* (`120s`): Flip cards to match German vocabulary with English meanings.
2. **Music Zone:** Leveled German rhythm songs/chants (`A1–B2` accessible across `A1–C2`), stanza-by-stanza animated karaoke highlighting synced with German TTS, `0.85x / 1.0x` tempo toggle, Web Audio beat pulse chime toggle, bilingual lyric toggle + native-language verse translation, and an interactive Lyric Memory Gap-Fill quiz.
3. **Short Videos:** Illustrated storyboard micro-dialogues with vector scene artwork, frame-by-frame speaker bubbles, mood tags, Play/Stop dialogue narration, `0.85x / 1.0x` speed, subtitle mode cycler (`DE + EN`, `DE Only`, `Off`), and comprehension check.
4. **Daily Activities:** Quick 1–2 minute daily tasks (etiquette, articles, umlaut plurals, modal bracket, German proverbs) with instant answer verification and audio.
5. **Daily Challenges & Rewards System:** Honest progress tracking (`0 XP`, `0/6` badges initially) with 4 daily challenges (*Warm-Up Round*, *Audio & Story Immersion*, *Daily Habits*, *Active Focus Sprint*), claim buttons that unlock only when goals are met, and 6 milestone badges (*First Spark*, *Article Ace*, *Sharp Ear*, *Story Explorer*, *Daily Achiever*, *Polyglot Gamer*).

### G. Pronunciation Practice (`PronunciationPracticeView`)
- Preset leveled German phrases + Custom Phrase input, IPA guide, articulation focus tip, and Model Audio playback.
- **Record Answer (Web Speech API `de-DE`):**
  - Captures spoken German via `SpeechRecognition` / `webkitSpeechRecognition` (`interimResults = true`, `continuous = true`).
  - Displays immediate **28-bar visual waveform feedback** driven in real time via Web Audio `AudioContext` + `AnalyserNode` (`getByteFrequencyData`) with reactive Web Speech event fallback.
  - Displays **Live Spoken German Transcript** (final + interim text) and elapsed timer while recording.
  - Clicking **Stop & Evaluate** immediately compares spoken German against the target phrase word-by-word (`Word Match %`, `Completeness %`, `matched`/`close`/`missing`/`extra` word chips, English + native feedback, and focus tips). Handles browser-unsupported, silent `NoMatch (0%)`, and permission-denied states cleanly.
- **Record WAV Audio:** In-browser 16 kHz WAV recording with live visual waveform, audio `<audio>` playback review, and server pronunciation assessment (`POST /api/pronunciation/assess`).

### H. Klara Live AI Avatar (`KlaraConversationView`)
- Real-time German voice/text conversation studio with scenario prompts, live microphone capture (`POST /api/speech/transcribe` + `POST /api/conversation/turn`), animated avatar speaking state, and German TTS replies (`POST /api/tts`) with English + native-language support.

### I. Hannah 4-Case Grammar Tutor (`HannahTutorView`)
- Interactive **4-Case Matrix** (Nominativ, Akkusativ, Dativ, Genitiv across Masculine/Feminine/Neuter/Plural), structured grammar lessons with activity checks, and AI Tutor Q&A (`POST /api/tutor/ask`).

### J. Practice Centre & Official Exam Hub (`PracticeAndExamView`)
- CEFR **A1–C2** official 3-part (**Teil 1–3**) preparation across **Hören** (with visual picture-only SVG scene hints), **Lesen**, **Schreiben** (AI grading via `POST /api/exam/writing-assess`), and **Sprechen** (mandatory *sich vorstellen* in Teil 1).
- Timed mock exam mode, objective evaluation, Teil-by-Teil scorecard breakdown, mistake review, and saved exam attempt history.

### K. Profile, Settings & Notification Center (`ProfileSettingsNotificationsView`)
- Profile editor (name, target exam, CEFR level, daily goal minutes, native language, speech playback rate `0.75x–1.25x`), Theme selector (`Light / Dark / System`), Daily Practice Alarm editor, Module Readiness breakdown, Notifications feed, and Account Sign-In / Sign-Out controls.

---

## 4. Backend API Endpoints (Express + Gemini / Azure)
- `GET /api/health`
- `GET /api/proverb/daily?date=YYYY-MM-DD`
- `POST /api/translate`
- `POST /api/localize-learning`
- `POST /api/vocabulary/lookup`
- `POST /api/vocabulary/localize`
- `POST /api/tutor/ask`
- `POST /api/conversation/turn`
- `POST /api/speech/transcribe`
- `POST /api/tts`
- `POST /api/pronunciation/assess`
- `POST /api/exam/writing-assess`
