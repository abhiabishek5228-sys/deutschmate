# DeutschMate — Standalone Flutter + Dart + Firebase App (Android & iOS)

Complete, self-contained **Flutter 3 / Dart 3 Material 3 + Firebase** application for **DeutschMate** (`CEFR A1–C2` German Learning Studio) targeting **Android and iOS** with zero web-only dependencies.

## Key Features
- **Firebase Auth, Cloud Firestore Sync & Offline SQLite (`sqflite`)**: Email/Password (with Email Verification banner, resend & password reset), Mobile Phone SMS/OTP, Google Sign-In, Apple Sign-In (`OAuthProvider('apple.com')`), Guest local mode, Firestore (`ai-studio-07c486be-b7c7-4d24-9302-f6ddfd91ae3a`) sync, plus local SQLite (`sqflite`) caching so Vocabulary Book & Translation History work reliably offline.
- **Friends Zone · Anonymous Study Group Chat**: Real-time Firestore group chat (`friends_zone_messages`) with `All Learners`, `A1–A2 Basics`, and `B1–C2 Advanced` channels. Strict privacy lock hides emails, phone numbers, and UIDs, assigning an anonymous handle (`GermanLearner_XXX`) + CEFR badge with profanity filtering, PII redaction, and message reporting.
- **AI Doubt-Clearing Chatbot (ChatGPT + Gemini Fallback)**: Interactive ChatGPT-style tutor (`gpt-4o-mini` / `gpt-4o`) with automatic Gemini & offline fallback, explaining German doubts in **English, German, or Malayalam**, plus floating **Ask AI Doubt** buttons inside Course & Grammar screens and encrypted local API key storage via `flutter_secure_storage`.
- **Home Dashboard**: Active CEFR Level Pole (`A1–C2`), study streaks, Daily German Proverb (*Sprichwort des Tages*), Word of the Day, Interactive Studios grid, Friends Zone & AI Doubt Tutor quick launchers, and Fun Zone launcher card.
- **Fun Zone · Spiel & Spaß**: 8 interactive mini-games (Word Match, Word Scramble, Der/Die/Das, Picture Quiz, Sentence Builder, Listening Challenge, Speed Blitz, Memory Cards), Music Zone karaoke tracks with haptic beat pulse & 0.80x slow toggle, Short Videos with `DE+EN / DE / Off` subtitles, Daily Activities, Daily Challenges, Milestone Badges, XP tracking, midnight reset, and Firestore sync.
- **Voice Recorder & Pronunciation Studio**: On-device 16 kHz WAV voice recording (`record` + `path_provider` + `audioplayers`), real-time 28-bar waveform visualizer, instant local playback review, word-by-word German accuracy & completeness scoring, and Gemini multimodal audio phonetics coaching (with on-device acoustic cadence fallback).
- **Structured A1–C2 Course**: 45-day A1, 55-day A2, and customisable B1–C2 tracks; Day 1 **30-letter German Alphabet (`A–Z, Ä, Ö, Ü, ß`) & Numbers (`0–20`) Studio** with sequential sequence playback; strict sequential 24-hour day lock + optional Preview Mode bypass (off by default); and 2-hour daily study alarm (`showTimePicker`).
- **Klara Live AI Tutor**: Direct Google Gemini REST SSE streaming (`gemini-3.1-flash-lite` / `gemini-4-hydrogen`) + rich contextual offline fallback, lip-sync `CustomPainter` avatar, sentence-by-sentence pipelined `flutter_tts` playback (`de-DE`), native translations, and one-tap phrase saving to Vocabulary Book.
- **Hannah 4-Case Grammar Tutor**: Collapsible **4-Case German Article Overview Matrix** (`Nominativ / Akkusativ / Dativ / Genitiv`), 8 gated grammar topics, and AI/offline grammar Q&A in English + your native language.
- **Smart Trilingual Translator**: Bidirectional German ↔ English + 38+ native languages (including Malayalam + Manglish transliteration), German Umlaut quick-insert bar (`ä ö ü Ä Ö Ü ß`), `0.7x / 1.0x / 1.15x` TTS, Save to Vocabs, Favorites, and SQLite + Firestore-backed history.
- **Vocabulary Book (Neon Red / Black / Violet)**: `der / die / das / Verb` cards, `+ Add Word`, Edit/Delete, Gemini AI auto-fill (with local dictionary fallback), **ChatGPT Bulk List Import**, CEFR filters, Flashcards, and 4-option Needs Practice Quiz.
- **Practice Centre & Official Exam Hub**: Goethe-Zertifikat & telc Deutsch (`A1–C2`), strict `0%` initial readiness, 3-Teile runners for **Hören** (15 pure-vector picture-only `CustomPainter` scenes), **Lesen**, **Schreiben** (Umlaut bar + photo upload via `image_picker`), **Sprechen** (mandatory Teil 1 *Sich vorstellen*, countdown timer, and on-device voice rehearsal recorder), and recent Exam Attempt History.

## Build & Run on Android & iOS
```bash
cd flutter_app

# Generate iOS Xcode runner scaffolding if setting up on macOS for the first time
# (keeps the preconfigured ios/Runner/Info.plist microphone/camera/speech permissions):
flutter create --platforms=ios .

flutter pub get
flutter analyze
flutter test

# Run in debug/profile/release on Android or iOS simulator/device:
flutter run

# Optional: supply Gemini and/or OpenAI keys at build time (or configure in Profile -> Settings):
flutter run \
  --dart-define=GEMINI_API_KEY=YOUR_GEMINI_API_KEY \
  --dart-define=OPENAI_API_KEY=YOUR_OPENAI_API_KEY

# Build release artifacts:
flutter build apk --release
flutter build ios --release
```

> **Firebase Note**: Add your `android/app/google-services.json` (package `com.deutschmate.app`) and `ios/Runner/GoogleService-Info.plist` from Firebase Console (`lucid-chess-k7jcg`) before shipping signed builds so Auth & Cloud Firestore connect directly to your project. Without network or AI API keys, every screen continues working seamlessly via on-device SQLite cache, `SharedPreferences`, and offline German tutors.
