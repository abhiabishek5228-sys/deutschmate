# DeutschMate — Ready-to-Build Flutter Frontend-Only Prompt (Android Studio Agent)

Copy and paste everything below the line directly into **Android Studio's built-in AI agent** to build the complete **DeutschMate Flutter Frontend** with exact UI, colors, typography, layout structure, animations, and interactive client-side flows—no backend server, API keys, or database setup required.

---

```text
Build a complete, production-quality **Flutter (Dart, Material 3) FRONTEND-ONLY** mobile & tablet application named **DeutschMate** (`der · die · das · CEFR A1–C2 Learning Studio`) that reproduces **100% of the UI screens, modals, popovers, animations, color tokens, typography, navigation shell, and interactive client-side state** described below.

## 0. SCOPE & ARCHITECTURE RULES (FRONTEND-ONLY)
- **No backend, no Firebase, no cloud DB, and no external API keys required.** All state lives cleanly in memory using `provider` (`ChangeNotifier`) controllers pre-seeded with realistic mock/demo data and local in-memory simulation handlers (plus `flutter_tts` for real on-device German speech playback if supported, gracefully falling back to visual speaking state if TTS is unavailable on an emulator).
- **Clean Separation**: Organize under `lib/`:
  - `lib/theme/app_theme.dart` (Light, Dark, and Vocabs Neon Red/Black/Violet tokens + `Plus Jakarta Sans` via `google_fonts` + `FontFeature.tabularFigures()` helpers)
  - `lib/models/` (`user_profile.dart`, `vocab_word.dart`, `course_day.dart`, `exam_models.dart`, `grammar_topic.dart`, `klara_models.dart`, `notification_item.dart`, `language_option.dart`, `daily_proverb.dart`)
  - `lib/data/` (`seed_vocab.dart` with rich A1–C2 words across all categories, `seed_course.dart`, `seed_exams.dart`, `seed_grammar.dart`, `seed_klara.dart`, `seed_proverbs.dart` with curated German Sprichwörter rotated daily by `YYYY-MM-DD`, `languages_data.dart` with all 38 languages)
  - `lib/state/app_state.dart` (single or modular `ChangeNotifier` providers holding auth/guest mode, active CEFR Level Pole `A1..C2`, native language, theme mode, speech rate, study stats defaulting to 0% when unauthenticated or untried, B1+ timeline 2/3/4 months, daily 2h practice alarm config & trigger modal, saved vocab, translation history, Klara conversation, Hannah unlocked topics + activity gate scores, exam progress + scorecard + attempt history, support tickets, notifications)
  - `lib/widgets/` (`brand_logo.dart`, `klara_portrait_painter.dart`, `hannah_avatar.dart`, `listening_picture_hint.dart` with 15 pure vector `CustomPainter` scenes, `language_picker_modal.dart`, `alarm_trigger_dialog.dart`, `notification_popover.dart`)
  - `lib/screens/` (all 11 screens & sub-studios + `main_shell_screen.dart`)
- **Packages**: `provider`, `google_fonts`, `lucide_icons_flutter` (or standard Material `Icons` styled identically), `flutter_tts`, `image_picker` (for handwritten exam photo attachment preview in Schreiben).
- **Zero Overflow & Responsive Layout**: Support both mobile portrait (`< 900px` bottom 5-tab bar) and tablet/desktop (`>= 900px` fixed `256px` left sidebar) with `SingleChildScrollView` / `ListView` / `CustomScrollView` so zero `RenderFlex overflow` occurs on any screen size.

---

## 1. DESIGN SYSTEM & EXACT COLOR TOKENS

### Light Mode Tokens
- Scaffold / Canvas Background: `#F8F9FC`
- Card / Surface / Sidebar / Header: `#FFFFFF`
- Subtle Nested Surface / Input Fill: `#F8FAFC` (`slate-50`) / `#F1F5F9` (`slate-100`)
- Border: `#E2E8F0` (`slate-200`)
- Primary Text: `#101828`
- Secondary Text: `#475569` (`slate-600`)
- Muted Text: `#64748B` (`slate-500`)

### Dark Mode Tokens
- Scaffold / Canvas Background: `#0F172A`
- Card / Surface / Sidebar / Header: `#1E293B`
- Nested Card / Dark Field: `#0F172A`
- Border: `#334155` (`slate-700`)
- Primary Text: `#F1F5F9`
- Secondary Text: `#CBD5E1` (`slate-300`)
- Muted Text: `#94A3B8` (`slate-400`)

### Brand & Semantic Accents
- Brand Crimson Primary (`DeutschMate Red`): `#DD0000` (hover/pressed `#B91C1C`)
- Indigo Accent (Hannah / Progress): `#4F46E5` / `#6366F1`
- Emerald (Success / `das` article / Passed): `#059669` / `#10B981`
- Amber (Warning / Verb / Flagged): `#D97706` / `#F59E0B`
- Sky / Blue (Pronunciation / Sprechen): `#2563EB`

### Dedicated "Vocabs" Tab Theme (Neon Red, Black & Violet)
The **Vocabs** screen MUST use a distinct dark Neon Red, Black & Violet theme regardless of Light/Dark app mode:
- Outer Container / Main Backdrop: `#09090B` (near-black) with subtle border `#A855F7` at 30% opacity
- Card Surfaces: `#111118` and nested `#09090B`
- Neon Red Accent (`der` / primary CTAs / active filters): `#FF1744` (with subtle glow shadow)
- Violet / Purple Accent (`die` / category chips / flashcard front / lookup badge): `#7C3AED`, `#A855F7`, text `#C084FC` / `#E9D5FF`
- Emerald (`das` nouns / Learned badge): `#34D399`
- Amber (`Verb` badge): `#FBBF24`

### Typography
- Font family: `Plus Jakarta Sans` (`GoogleFonts.plusJakartaSansTextTheme`)
- Use `FontFeature.tabularFigures()` on ALL timers (`MM:SS`), percentages (`0%`–`100%`), word/char counters, day counters, and scores.
- Brand Logo (`BrandLogo`): Show rounded square emblem (`32dp` sm, `40dp` md, `48dp` lg) displaying the German tricolor / stylized book-crown `DM` mark alongside title **DeutschMate** and subtitle `der · die · das`.

---

## 2. GLOBAL PERSISTENT SHELL, HEADER, MODALS & AUTH GATE

### A. Navigation Structure
1. **5 Primary Destinations** (Desktop Left Sidebar `256dp` wide + Mobile Bottom Navigation Bar `64dp` high):
   - `Home` (`Home` icon)
   - `Course` (`BookOpen` icon)
   - `Translator` (Bottom label: `Translate`, `Languages` icon)
   - `Vocabs` (`Library` / `BookMarked` icon)
   - `Profile & Settings` (Bottom label: `Profile`, `User` icon)
2. **4 Sub-Studio Screens** (launched from Home, Course, or Exam Centre; replaces body with a sticky top bar `56dp` tall):
   - `klara` -> Title: `Klara Live AI Avatar`
   - `hannah` -> Title: `Hannah 4-Case Grammar Tutor`
   - `pronunciation` -> Title: `Pronunciation Practice`
   - `practice` -> Title: `Practice Centre & Official Exam Hub`
   - Sticky Sub-Studio Top Bar has: Left button `← Back to Home`; Right pill button `Open [activeLevel] Day [N] Course →`.

### B. Persistent Top Header Bar (`64dp` tall)
- **Left**: On mobile `< 900dp`, compact `BrandLogo` + current page title.
- **Center (wide screens)**: Quick status strip: `[streakDays]d streak · [todayStudyMinutes]/[dailyGoalMinutes] min today · [activeCefrLevel]`.
- **Right Controls**:
  1. **Active CEFR Level Pole (`Dropdown` / compact pill selector)**: `A1`, `A2`, `B1`, `B2`, `C1`, `C2`. Changing this syncs `activeCefrLevel` across Home, Course, Vocabs, Exam Hub, and Profile simultaneously!
  2. **Language Pill Button**: Shows globe icon + `DE · EN` (if native is English) or `EN · DE · [CODE]` (e.g., `EN · DE · ML`). Tapping opens `LanguagePickerModal`.
  3. **Theme Toggle Button**: Sun / Moon icon switching Light <-> Dark mode.
  4. **Notification Bell Button**: Bell icon with `#DD0000` dot badge when `unreadCount > 0`. Tapping opens a `320dp` wide dropdown/bottom-sheet popover showing:
     - Header: `Notifications` + badge `[N] unread` + `"Mark all read"` action button.
     - Scrollable list (`maxHeight: 288dp`) of notifications (`[CATEGORY] · Unread` dot, `timeLabel`, bold `title`, 2-line `message`). Tapping marks it read.
     - Footer button: `"Open Settings & Full Notification Center"` (navigates to Profile & Settings).

### C. Global Conditional Banners & Dialogs
1. **Email Verification Banner** (shown right below top header when signed in with unverified email): Amber bar with alert icon, `"Verify your email ([email]) to unlock cloud progress sync."`, `"Resend"` button, and `"Refresh Status"` button.
2. **`LanguagePickerModal` (38 Languages)**:
   - Modal card (`maxWidth: 512dp`, `maxHeight: 82%`).
   - Header: `"Choose Native Language"` + subtitle `"English always stays visible alongside your native language."` + Close (`X`) button.
   - Live Search field (`"Search language, native script, or region..."`).
   - Scrollable list of **all 38 languages**: English (`en`), Malayalam (`ml`), Tamil (`ta`), Hindi (`hi`), Arabic (`ar`), Bengali (`bn`), Chinese Simplified (`zh-CN`), Chinese Traditional (`zh-TW`), Dutch (`nl`), Filipino (`fil`), French (`fr`), Greek (`el`), Gujarati (`gu`), Hebrew (`he`), Indonesian (`id`), Italian (`it`), Japanese (`ja`), Kannada (`kn`), Korean (`ko`), Malay (`ms`), Marathi (`mr`), Nepali (`ne`), Persian (`fa`), Polish (`pl`), Portuguese (`pt`), Punjabi (`pa`), Romanian (`ro`), Russian (`ru`), Sinhala (`si`), Spanish (`es`), Swahili (`sw`), Swedish (`sv`), Telugu (`te`), Thai (`th`), Turkish (`tr`), Ukrainian (`uk`), Urdu (`ur`), Vietnamese (`vi`).
   - Each row displays: Flag emoji, bold `[English Name] · [Native Script Name]`, subtitle `[Region] · [code]`, and `#DD0000` check icon when selected.
3. **Daily 2-Hour Practice Alarm Trigger Dialog**:
   - Triggered automatically when clock hits `fixedTimeHHMM` OR manually via `"Test Alarm Now"` in Course/Profile.
   - Red gradient alarm badge + `"Daily Practice Alarm · [HH:MM]"` + `"Zeit für Deutsch! ([dailyMinutes] mins)"` + German/English motivational copy + `"Dismiss"` button & `"Open Course"` button (which navigates directly to Course and starts focus).

### D. Zero-Progress & Guest Authentication Rules (CRITICAL)
- In **Guest / Logged-Out mode**, DO NOT display fake streaks, fake daily minutes, or fake completed lessons:
  - `todayStudyMinutes = 0`, `streakDays = 0`, `completedLessonsCount = 0`, `examReadiness = 0%`, all 4 exam module percentages (`Hören`, `Lesen`, `Schreiben`, `Sprechen`) = `0%`.
- Any exam module or course day the user has NOT attempted stays strictly at **0%** and increases ONLY when the user completes an exam/lesson/activity inside the app.

---

## 3. SCREEN-BY-SCREEN UI SPECIFICATION

### Screen 1: `AuthEntryScreen` (Sign In / Sign Up / Forgot Password / Guest Entry)
Centered split layout (`maxWidth: 1024dp`, rounded `20dp` card; 2 columns on wide screens, stacked scrollable on phones):
- **Left Hero Column (subtle `#DD0000/10` gradient surface)**:
  - `BrandLogo` + `DeutschMate` + `der · die · das · CEFR A1–C2 Learning Studio`
  - Headline: `"Master German with English and Your Native Language"`
  - Subtitle explaining side-by-side English + native language + German audio.
  - 4 Feature rows (icon card + bold title + 1-line description):
    1. `38+ Native Languages` — Explain grammar & idioms in your native language alongside English.
    2. `Klara AI & Hannah Tutor` — Real-time German voice conversation plus 4-case interactive drills.
    3. `Full A1–C2 Vocabulary` — Rich `der`/`die`/`das` cards, audio & AI word lookup.
    4. `Direct Voice Assessment` — Live German speech recognition with word-by-word feedback.
  - Bottom `Quick Guest Preview` card: Display Name text input (`"Your name for guest preview"`) + `"Continue as Guest"` button (enters app immediately as Guest with 0% stats).
- **Right Form Column**:
  - Top segmented switch (hidden in reset mode): `Log In` | `Sign Up`.
  - Dynamic Header (`Create Your Account` / `Welcome Back` / `Reset Your Password`).
  - When **Sign Up**:
    - `Full Name` input
    - `Starting German Level` 3-button toggle: `A1` (`Beginner`), `A2` (`Elementary`), `B1` (`Intermediate`).
  - `Email Address` input
  - `Password` input with `Eye` / `EyeOff` visibility toggle + **4-segment strength meter** (`Weak` red -> `Fair` amber -> `Good` blue -> `Strong` emerald) during Sign Up.
  - Inline `"Forgot password?"` link (opens password reset form with `"Send Reset Email"` & `"Back to Log In"`).
  - Sign-Up GDPR consent checkbox (`"I agree to the Terms of Service and Privacy Policy..."`).
  - Primary `#DD0000` CTA button (`Create Free Account` / `Sign In` / `Send Reset Email`).
  - Divider `"Or continue with"` + `"Continue with Google"` button (simulates immediate signed-in demo user profile in frontend-only mode).

---

### Screen 2: `HomeDashboardScreen`
1. **Top Row**:
   - Greeting: If signed in -> `"Hallo, [FirstName]!"`; if guest -> `"Willkommen bei DeutschMate!"` + level/exam subtitle.
   - Right badges: If alarm enabled -> emerald pill `"Alarm [HH:MM] · [hours]h"`; plus Native Language pill button opening `LanguagePickerModal`.
2. **Daily German Proverb Card (Right at Top Beneath Greeting)**:
   - Quote icon pill + heading `"DAILY GERMAN PROVERB · SPRICHWORT DES TAGES"` + tabular date string (`YYYY-MM-DD`).
   - Top-right action buttons: `"Listen"` (`flutter_tts` German playback with pulse state) and `"Refresh"` (rotates/refreshes today's proverb cleanly).
   - Bold German proverb quote (`„Morgenstund hat Gold im Mund.“`), English translation (`English: The early bird catches the worm.`), and secondary line with literal translation + cultural usage note (`Literal: "Morning hour has gold in its mouth." · ...`).
   - Deterministic date-keyed daily rotation (`seed_proverbs.dart`) with local caching so the same date shows a consistent daily proverb and each new calendar day displays a new one.
3. **Guest Sign-In Banner** (only when unauthenticated):
   - Card `"Account Required for Progress Sync"` with `"Sign In / Create Account"` (`#DD0000`) and `"View Profile"` buttons.
4. **CEFR Level Progress Roadmap Card**:
   - Header `"CEFR Level Progress Roadmap"` + current active level badge.
   - Horizontal 5-milestone step bar (`A1.1 Intro`, `A1.2 Basics`, `A2 Elementary`, `B1 Independent`, `B2–C2 Mastery`) highlighting active milestone and showing progress bar.
5. **4-KPI Stat Grid** (2x2 on phone, 4x1 on tablet):
   - `Daily Goal`: `[today]/[goal]m`
   - `Daily Streak`: `[streak] Tage`
   - `Vocabs Deck`: `[total] words ([learned] learned)`
   - `Completed`: `[count] Lessons`
6. **Continue Learning + Word of the Day (2-Column Grid)**:
   - **Left Card — Continue Learning**: Shows current `[activeLevel] Day [N] · [Title]`, `%` completion bar, and `"Resume Course →"` button.
   - **Right Card — Word of the Day**:
     - Badge `WORD OF THE DAY · A1` + `"Speak Word"` TTS icon button.
     - Word: **`das Frühstück`** + IPA `/das ˈfʁyːʃtʏk/`.
     - Nested `English Reference` box (`"Breakfast"`).
     - Nested `[Native Language] / Article & Plural` box (`das · die Frühstücke` + translated note).
     - Example sentence `"Ich esse heute ein gesundes Frühstück mit Kaffee und Brot."` + `"Play Example"` audio button.
7. **6 Interactive Practice Studio Cards** (2 or 3 columns):
   - `Klara Live AI Avatar` (Crimson)
   - `Hannah 4-Case Grammar Tutor` (Indigo)
   - `A1 (45d) & A2 (55d) Course` (Slate/Dark)
   - `Vocabs · Wortschatz (A1–C2)` (Violet/Neon Red badge)
   - `Pronunciation Practice` (Sky Blue)
   - `Practice Centre & Mock Exams` (Amber)
8. **Tipp des Tages Card**:
   - Gender clue `"Compound Nouns always take the article of the last word"` + `"Open Translator"` button.

---

### Screen 3: `LanguageCourseView` (Structured CEFR Course + Alphabet Board + B1+ Timelines + 2h Alarm)
1. **Course Track Header Card**:
   - Displays track title (`A1 · 45 Days`, `A2 · 55 Days`, `B1/B2/C1/C2` with `2/3/4 Months`), alignment (`Goethe-Zertifikat` / `telc` / `TestDaF`), and right-side `%` Mastery Ring/Box (`[done]/[total] days`).
2. **6 CEFR Track Selector Pills**: `A1 · 45d`, `A2 · 55d`, `B1 · [60/90/120]d`, `B2`, `C1`, `C2`.
3. **B1+ Multi-Month Study Timeline Selector** (visible whenever `activeLevel` is `B1`, `B2`, `C1`, or `C2`):
   - Segmented options: `2 Months · 60 Days` | `3 Months · 90 Days` | `4 Months · 120 Days`. Dynamically updates day stepper length and progress `%`.
4. **Daily 2-Hour Fixed-Time Practice Alarm Card**:
   - Shows minimum `120 min` (`2h`) daily commitment slider/stepper (`120` to `480` mins), native time picker (`HH:MM`, default `19:00`), `"Enable Alarm"` / `"Alarm Active"` toggle pill, `"Allow Alerts"` permission status button, and `"Test Alarm Now"` button (opens global Alarm Dialog).
5. **Week / Day Horizontal Stepper**:
   - `Prev` / `Next` buttons + scrollable numbered day pills `D1` through `D[total]` (completed days show green check dot, current day `#DD0000`).
6. **Active Day Lesson Content Card**:
   - Lesson badge (`Week X · Day Y · [estimatedMinutes] min`), title, English goal.
   - **Special Day 1 Interactive German Alphabet & Sound Board** (visible on Day 1 of A1):
     - Header `"Das Deutsche Alphabet (A–Z + Ä, Ö, Ü, ß)"` + `"Hear Special Sounds"` button.
     - Responsive grid of **30 tappable letter tiles** (`A–Z` plus highlighted `#DD0000` border tiles for **`Ä`**, **`Ö`**, **`Ü`**, **`ß`**). Each tile shows Letter, spoken name/IPA, sample German word (e.g., `Ä — der Apfel / die Äpfel`, `ß — die Straße`), English gloss, and plays German pronunciation on tap.
     - **6 Key German Sound Cluster Cards**: `ei / ai`, `eu / äu`, `ie`, `ch`, `sch`, `sp / st` with tappable audio example buttons.
   - **Grammar Focus Box**: Rule summary + German example sentence + `"Listen"` TTS button + English gloss.
   - **Day N Key Words & Sentences List**: Word tiles with IPA, English, sentence + audio button + `"Open Full Vocabulary →"`.
   - **Quick Check-in Quiz Card**: 1 question with 3 tappable options, instant green/red evaluation + explanation text.
   - **Dual Practice Links**: `"Practice with Klara Live AI"` card & `"Ask Hannah Grammar Tutor"` card.
   - **Primary Bottom CTA**: `"Complete Day [N] & Next"` (adds `[level]-D[N]` to `completedCourseDays`, increments study minutes, advances day & unlocks progress).

---

### Screen 4: `SmartTranslatorView` (Strict Trilingual Direction + History)
1. **Top Bar**: Title `"Smart Trilingual Translator"` + Native Language pill button.
2. **Direction & Controls Bar**:
   - Segmented Direction Selector: `Auto Detect` | `English → German` | `Deutsch → English`.
   - Speech Rate Chips: `0.75x` | `1.0x` | `1.2x`.
   - `"Dictate German"` mic toggle button (simulates/runs German speech-to-text into input box with active red pulse).
3. **Input Card**:
   - 3-line multiline text input (`"Enter German, English, or mixed text..."`) + Clear (`X`) button.
   - 4 Quick-Fill Sample Chips (e.g. `"Good morning, two coffees please"`, `"Ich möchte einen Termin vereinbaren"`, `"How do I get to the train station?"`, `"Wegen des Regens nehme ich den Bus."`).
   - Primary `#DD0000` `"Translate"` button (performs strict direction rules: English input -> German + Selected Native Language; German input -> English + Selected Native Language).
4. **Translation Result Card**:
   - Top header row: Detected Direction badge (`EN → DE + [CODE]` or `DE → EN + [CODE]`), German phrase/word in bold large text, IPA phonetic line, `"Listen ([speed]x)"` button, `"Compare Mode"` toggle, `"Copy"`, and `"Save Word"` (adds directly to Vocabs deck with feedback snackbar).
   - **English Meaning Box** + concise grammar/article note.
   - **`[NativeLanguageName]` Meaning Box** + `Pronunciation guide` (Latin transliteration helper) + cultural usage note.
   - **Trilingual Example Sentence Card**: German sentence + `"Play Example"` button + English + Native translation.
5. **Recent Translations Card**:
   - Filter tabs: `All` | `Starred`.
   - Each history row shows direction badge, source -> German/English text, tap-to-reload, Star toggle icon, and Delete trash icon.

---

### Screen 5: `VocabularyBookView` ("Vocabs" — Neon Red, Black & Violet Theme)
Use `#09090B` black canvas, `#111118` cards, `#FF1744` Neon Red, and `#7C3AED` / `#A855F7` Violet throughout!
1. **Header Bar**:
   - Title `"Vocabs Studio · A1–C2 Wortschatz"` + badge `[total] Words`.
   - Color Grammar Key Legend pills: `der` (`#FF1744` Red), `die` (`#A855F7` Violet), `das` (`#34D399` Emerald), `Verb` (`#FBBF24` Amber).
   - Action Buttons: `"Practice Flashcards ([N])"` (Violet button) + `"Add Word"` (Neon Red `#FF1744` button).
2. **Filters Toolbar Card**:
   - **CEFR Level Row**: `All ([count])`, `A1`, `A2`, `B1`, `B2`, `C1`, `C2` pills (active `#FF1744`).
   - **Status Filter Chips**: `All` | `Favorites` | `Learned` | `Needs Practice`.
   - **Horizontal Category Chips**: `All`, `Everyday Phrases`, `Nouns (der/die/das)`, `Familie`, `Wetter`, `Zeit & Uhrzeit`, `Essen & Trinken`, `Reisen & Orte`, `Adjectives & Verbs`, `Health`, `Work & Study`, `Society & Mind`, `Discourse & Academic`, `Nuance & Idioms`.
   - Action button: `"Translate [N] to [NativeLanguage]"` (updates native glosses across visible cards).
   - **Search & AI Lookup Bar**: Search input + `"EN ↔ DE Lookup"` Violet button + `"Load More [Level] Words"` outline button (appends freshly generated vocabulary cards for that level/query into the deck).
3. **2-Column Vocabulary Word Cards Grid** (1 column on phones):
   - Color-coded left/top accent matching `der`/`die`/`das`/`Verb`.
   - Card top row: Grammar article badge (`der`/`die`/`das`/`Verb`/`Adj`/`Expr`), CEFR level pill, Category tag, `"Listen"` TTS button, Favorite Star toggle, Delete button.
   - German word (with article) + plural/conjugation note + IPA guide.
   - `EN`: English meaning + `[NativeCode]`: Native meaning.
   - Nested dark example box (`#09090B`): German example sentence + `"Sentence"` TTS button + English & Native sentence translations.
   - Bottom full-width toggle button: `"Mark Learned"` <-> `"Mastered (Learned)"` (turns emerald).
   - **Empty State**: Helpful card with `"Lookup with AI"` + `"Reset Filters"` buttons.
4. **Modals**:
   - **Add Custom Word Modal**: Inputs for German Word, Article/POS dropdown (`der`, `die`, `das`, `Verb`, `Adj`, `Expr`), Plural/Form, IPA, English Meaning, Native Meaning, Example German, Example English, Category, CEFR Level (`A1–C2`) + `"Save to Vocabs"`.
   - **2-Sided Interactive Flashcard Modal**: Card counter (`1 / N`), progress bar, flip card front (Article badge + German Word + IPA + `"Listen"` button; tap card to flip) -> back (English + Native meaning + example sentence + `"Play Example"`), bottom buttons `"Needs Practice"`, `"Got It (Learned)"`, `"Next →"`.

---

### Screen 6: `KlaraConversationView` (Live Animated AI Avatar + Continuous Real-Time Mic)
1. **Top Session & Scenario Header**:
   - Live emerald dot badge `LIVE SESSION · [MM:SS]` + `[activeLevel]`.
   - Quick Controls: Speech Speed toggle (`0.85x Slow` / `1.0x Normal`), Translation toggle (`Translations On` / `German Only`), Voice Output toggle (`Klara Voice On` / `Voice Muted`), and `Restart` button.
   - Horizontal **5 Scenario Pills**: `Free Chat with Klara`, `Im Café bestellen`, `Am Bahnhof München`, `In der Arztpraxis`, `Small Talk in Berlin`.
2. **Responsive 2-Column Workspace** (stacked on portrait phones, 5/12 + 7/12 on tablets):
   - **Left Panel — Animated `KlaraPortrait` Avatar & Continuous Voice Studio**:
     - Animated `CustomPainter` portrait card (`Live AI Avatar` badge, dark indigo-slate studio backdrop):
       - Soft breathing scale/halo animation (`klara-breathe`)
       - Glowing active ring when Klara is speaking (`#DD0000`) or listening (`#10B981`)
       - Natural blinking eyes + **animated 4-state mouth viseme cycle** synced while Klara speaks!
       - Live bottom badge `DE · Klara Live` + 3-bar equalizer waveform animation.
     - Status line (`"Klara is speaking..."`, `"Listening continuously — speak naturally..."`, or `"Tap Mic for continuous hands-free chat"`).
     - Continuous Mic Live Volume Progress Bar + `"Send Now"` manual flush button when listening.
     - 3-Button Control Deck: `[Keyboard Toggle]` | **[Large Central Mic / Stop Button]** (`64dp` circle pulsing crimson/emerald) | `[Replay Last Reply]`.
     - Collapsible `"Stuck on a phrase?"` Vocab Hint card showing 3 scenario-relevant German phrases with IPA & English.
   - **Right Panel — Live Conversation Feed**:
     - Scrollable chat list:
       - User bubbles (`You · Du`, `#101828` / dark slate bubble, right-aligned)
       - Klara bubbles (`Klara · Native AI Partner`, bordered card, left-aligned): German reply + IPA + optional collapsible `EN` & `[Native]` translation boxes + Audio replay button.
       - Inline Emerald Coaching Card (`"Gut gemacht!"` grammar/phrasing tip when user sends a turn).
     - `Suggested Quick Replies` 2-column tappable chips (tapping immediately sends German reply & triggers simulated contextual German response + TTS).
     - Optional Keyboard Input Bar (when Keyboard toggle is active): text field + `"Send"` button (supports English or German input; English greetings like *"Hallo, how are you?"* automatically yield natural German replies + translation!).

---

### Screen 7: `HannahTutorView` (4-Case Grammar Tutor + Activity Gate)
1. **Header Card**:
   - `HannahAvatar` badge + `"Hannah · Native German AI Tutor"` + `"Active Grammatik Session · Standardhochdeutsch"` + `Speech Rate: 0.85x / 1.0x` toggle.
2. **Level Guidance Banner & Topic Progression Bar**:
   - Shows `"Unlocked: [X] / 8 Topics"` + lock rule explanation (`Complete each topic's Practice Activity Gate to unlock the next grammar module`).
   - Scrollable 8 Topic Pills (`Nominativ`, `All 4 Cases`, `Akkusativ & Dativ`, `Familie & Plurals`, `Wetter & Zeit`, `Modalverben`, `Trennbare Verben`, `V2 Word Order`): completed topics show emerald `CheckCircle2`, locked topics show `Lock` icon + inline alert toast if clicked while locked.
3. **2-Column Workspace**:
   - **Left Column (Grammar Visuals & Activity Gate)**:
     - Voice Intro Card (`summary` + `"Listen to Tutor Example"` TTS button).
     - **4-Case German Article Matrix** (shown on `All 4 Cases` & `Nominativ`): 4 columns (`Masculine der`, `Neuter das`, `Feminine die`, `Plural die`) × 4 rows (`Nominativ`, `Akkusativ`, `Dativ`, `Genitiv`) highlighting shifted endings (`den`, `dem`, `des`, `der`, `den+n`). Other topics display `rulePattern` card + highlighted example sentences with TTS buttons.
     - `English Reference Formula` card (`englishInsight`).
     - **`Topic Activity Gate` Card**:
       - Numbered step indicators (`1`, `2`, `3`).
       - Fill-in-the-blank German drill sentence + English cue.
       - 3 tappable option buttons -> instant green/red feedback + grammar explanation (`"Ausgezeichnet!"`).
       - Controls: `Next Activity`, `Gate Score X/Y`, `Retry Activities`, and `"Unlock & Open [NextTopic]"` button once gate threshold passes!
   - **Right Column ("Ask Hannah Anything")**:
     - Multiline question box + `"Speak"` mic toggle + `#DD0000` `"Ask Hannah"` button.
     - 4 Quick Sample Question Chips (`"When do I use den vs dem?"`, `"How does Genitiv work?"`, `"Why does the verb go to the end?"`, `"Explain separable verbs"`).
     - Structured AI Tutor Answer Card: `English Explanation`, `[NativeLanguage] Explanation`, highlighted German example + IPA + English + Audio playback button, and clickable `"Suggested follow-ups"` chips.

---

### Screen 8: `PronunciationPracticeView` (6-State Voice Assessment Studio)
1. **Top Header + Native Language Trigger**.
2. **2-Column Layout**:
   - **Left Column**:
     - Toggle between **Preset Phrases List** (4 leveled cards `A1–B1`: e.g. *"Guten Morgen! Ich hätte gern einen Kaffee."*) and **Custom Phrase Input** (`"Enter Custom Phrase"` toggle + textarea).
     - Privacy shield info banner (`"Audio is analyzed only during active practice turns."`).
   - **Right Column**:
     - **Target Phrase Card**: Level badge, bold German target sentence, IPA phonetic transcription, English gloss, `"Listen to Model"` TTS button, and `Articulation Focus` tip card.
     - **6-Phase Interactive Recorder Panel**:
       1. `idle`: Large `#DD0000` `"Start Recording"` mic button.
       2. `recording`: Animated live audio level meter, `00:SS` tabular timer, `"Stop Recording"` & `"Cancel"` buttons.
       3. `recordedReview`: Audio playback scrubber bar (`Play Recorded Clip`), `"Submit for Assessment"` button, `"Re-record"` button.
       4. `permissionDenied`: Clear error card + `"Retry Microphone"` button.
       5. `error`: Recovery message + `"Retry Submission"` / `"Record Again"`.
       6. `assessed`: Full **Assessment Scorecard**:
          - 2–4 Score Tiles (`Word Match %`, `Completeness %`, `Fluency %`, `Pronunciation %`).
          - `"Heard German Speech"` transcript box.
          - **`Word-by-Word Alignment` Chips**: color-coded green (`matched`), amber (`close`), red (`missing`), slate (`extra`).
          - `English Feedback` + `[NativeLanguage] Feedback` + `"Next Focus Tips"` bullet list.

---

### Screen 9: `PracticeAndExamView` (Goethe / telc Exam Hub A1–C2 + 3-Teile Runners + 15 Picture Hints + Scorecard)
1. **Top Bar**: Title `"Practice Centre & Official Exam Hub"` + 3-segment mode switcher: `Exam Hub` | `Exam Runner` | `Scorecard ([N])`.
2. **Board & Level Sync Card**:
   - Exam Board toggle: `Goethe-Zertifikat` | `telc Deutsch`.
   - Level pills (`A1..C2`, synced globally with Header Level Pole).
   - Badge (`Start Deutsch 1` .. `GDS C2`), difficulty description, pass rule summary, and `"Estimated [Level] Exam Readiness: [X]%"` pill.
3. **`Exam Hub` Mode**:
   - **4 Module Cards** (showing **0%** initially until attempted!):
     1. `1. Hören (Listening)` — `3 Teile · Visual Picture Hints only`
     2. `2. Lesen (Reading)` — `3 Teile · Signs, notices & texts`
     3. `3. Schreiben (Writing)` — `3 Teile · Text typing + Umlauts & photo upload grading`
     4. `4. Sprechen (Speaking)` — `3 Teile · Teil 1 „Sich vorstellen“ + timer & mic studio`
   - Bottom quick card: `"Prepare [Level] Sprechen Live with Klara"` + `"Talk to Klara →"`.
4. **`Exam Runner` Mode**:
   - Top 4-module switcher pills (`Hören · 3 Teile`, `Lesen · 3 Teile`, `Schreiben · 3 Teile`, `Sprechen · 3 Teile`).
   - **Hören Runner**:
     - `Teil 1` / `Teil 2` / `Teil 3` tabs, Question `[X] of [Total]`, `"Markieren"` (flag) toggle, live `MM:SS` countdown clock, numbered question navigator squares (`#DD0000` active, green answered, amber flagged).
     - Track box (`Track Title`, `Replays left: N`, `"Play German Audio"` button, `"Show Picture Hint"` toggle).
     - **CRITICAL**: Listening hints render **pure visual SVG/CustomPainter illustrations ONLY** (15 distinct scenes: `supermarket_prices`, `cafe_order`, `family_livingroom`, `train_platform`, `store_closing`, `airport_gate`, `clinic_calendar`, `restaurant_water`, `classroom_floor`, `office_meeting`, `weather_forecast`, `pharmacy_medicine`, `university_lecture`, `city_cycling`, `conference_stage`) with **ZERO German/English text clues inside the hint!**
     - 3 radio option cards (`A`, `B`, `C` with German title + English subtitle) + `Previous` / `Next Question` / `Submit Hören Exam`.
   - **Lesen Runner**:
     - Same `Teil 1–3`, timer, navigator, plus passage box with `"Question Meaning"` English context toggle, and 3 options.
   - **Schreiben Runner (3 Teile)**:
     - `Teil 1` / `Teil 2` / `Teil 3` tabs, target word count & points.
     - Task prompt card (German prompt, English guide, checklist chips `✓ ...`).
     - **Umlaut Toolbar** (`ä`, `ö`, `ü`, `ß`, `Ä`, `Ö`, `Ü` buttons that insert directly at cursor position!) + live `X words · Y chars` tabular counter + 6-row text editor.
     - **Handwritten Photo Upload / Camera Capture Box**: `"Upload Image"` & `"Take Photo"` buttons (`image_picker`), thumbnail preview with filename + `"Image attached & ready for submission"` + `"Remove"` button.
     - `"Submit Writing for Grading"` button -> renders Rubric Assessment card (`Bestanden · Passed` / `Needs Revision`, score, English & native feedback, correction bullets).
   - **Sprechen Runner (3 Teile — Teil 1 Always `"Sich vorstellen"`)**:
     - `Teil 1 · Sich vorstellen`, `Teil 2`, `Teil 3` tabs + interactive practice timer (`00:00 / target`, `Start Timer` / `Pause`, `Reset`).
     - Prompt card (`Pflichtteil: Sich vorstellen`, German prompt, English guide, guided bullet pills e.g. Name, Alter, Land, Wohnort, Sprachen, Beruf, Hobby).
     - `Model German Response` card with IPA & `"Listen Sample"` audio button.
     - Recorder panel: `"Record Speaking"` / `"Stop Recording"`, `"Complete & Score [Teil]"` quick log button, live level bar, recorded audio review + `"Assess My Speech"`, feedback score card, and `"Practice live with Klara →"` link.
5. **`Scorecard` Mode**:
   - Summary card (`Bestanden · Passed` or `More Practice Needed`, time taken `MM:SS`, pass threshold, `Score / Max` & `%`, `"Retake"` button).
   - **3-Column `Teil 1 / Teil 2 / Teil 3` Breakdown** progress bars (`correct/total`, `score/max`).
   - `Question Diagnostics` list with `All Questions` | `Mistakes Only` filter showing user's choice vs. correct answer + transcript.
   - `Saved Exam Attempt History` list below.

---

### Screen 10: `ProfileSettingsNotificationsView`
1. **Structured Learner Profile Card**:
   - Circular/squircle monogram avatar (`activeCefrLevel` corner badge).
   - Display name, sync status subtitle (or `"Guest Preview Mode"`), optional `stateRegion, country`.
   - Auth buttons: When Guest -> `"Sign In / Create Account"` + `"Google Sign-In"`; when Signed In -> `"Sign Out"`.
   - `Active CEFR Level Pole`: `A1..C2` quick selector chips.
   - 4 Skill Readiness Progress Bars (`Hören`, `Lesen`, `Schreiben`, `Sprechen` — initialized at `0%`).
2. **4 Achievement Stat Tiles**: `Current Streak`, `Best Streak`, `Words Learned`, `Completed Lessons`.
3. **3 Milestone Cards**: `3-Day Habit`, `A1–C2 Explorer`, `Voice Ready` (locked vs. unlocked badge states).
4. **2-Column Bottom Settings, Support & Notifications Grid**:
   - **Left Column — `Einstellungen · Learner Preferences`**:
     - Native Language card + `"Change Language"` button.
     - `Daily 2-Hour Practice Alarm` inline controls (minutes slider/input `120–480`, time picker, toggle, `"Test Alarm"`).
     - `App Theme` segmented selector (`Light` | `Dark` | `System`).
     - `German Speech Playback Rate` chips (`0.75x`, `0.85x`, `1.0x`, `1.25x`).
     - Text fields & dropdowns: `Display Name`, `CEFR Level`, `Target Exam` (`Goethe-Zertifikat A1..C2`, `telc`, `TestDaF`), `Daily Goal (Minutes)`, `Country`, `State / Region`.
     - Switches: `Latin Pronunciation Transliteration (Manglish Helper)` & `Daily Study Reminder`.
     - `"Save Profile Settings"` button with saved confirmation feedback.
   - **Right Column**:
     - **`Customer Service` Card**: Tab switch `Report a Problem` | `Feedback`. In Report mode: Category dropdown (`Audio / Microphone`, `Course Content`, `Exam Scoring`, `Account / Sync`, `Other`), Subject, Message, `"Submit Support Ticket"`. In Feedback mode: Interactive 5-Star rating selector, Subject, Message, `"Send Feedback"`. Lists `Recent Support Tickets` underneath with status badges (`Open`, `Submitted`).
     - **`Notifications` Panel**: `"Mark all read"`, filter chips (`All`, `Unread`, `Study`, `Exam`), scrollable notification cards with category pill, relative timestamp, unread dot, and tap-to-read interaction.

---

## 4. FINAL ACCEPTANCE CHECKLIST
Verify before finishing:
1. App compiles cleanly with `flutter analyze` (0 errors) and launches directly into `AuthEntryScreen` with working `Continue as Guest`, `Sign In`, `Sign Up`, `Reset Password`, and `Continue with Google` UI simulation.
2. Guest / fresh state shows strictly `0%` on all 4 Exam modules and `0` on streaks/completed lessons until the user performs an action.
3. Top Header Level Pole (`A1–C2`), Language Picker (`38` languages), Light/Dark toggle, Notification Bell Popover, and Daily 2-Hour Practice Alarm Dialog work across all tabs.
4. Bottom navigation displays `Home`, `Course`, `Translate`, `Vocabs`, `Profile`, and **Vocabs** renders cleanly in its Neon Red (`#FF1744`), Black (`#09090B`), and Violet (`#A855F7`) palette.
5. `HomeDashboardScreen` displays the **Daily German Proverb (`Sprichwort des Tages`)** card at the top with German proverb, English translation, literal/usage note, `Listen` audio, and `Refresh`.
6. Course Day 1 displays all 30 German Alphabet tiles + 6 sound clusters; B1–C2 levels display the 2/3/4-Month timeline switcher; Hören shows picture-only CustomPainter hints; Sprechen Teil 1 features `Sich vorstellen`; Schreiben includes the Umlaut toolbar and photo attachment preview.
```
