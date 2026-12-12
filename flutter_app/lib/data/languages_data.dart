import '../models/language_option.dart';
import '../models/user_profile.dart';

const LanguageOption defaultLanguage = LanguageOption(
  code: 'en',
  name: 'English',
  nativeName: 'English',
  flag: '🇬🇧',
  region: 'Global',
);

const List<LanguageOption> supportedLanguages = [
  defaultLanguage,
  LanguageOption(code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', flag: '🇮🇳', region: 'India'),
  LanguageOption(code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', flag: '🇮🇳', region: 'India / Sri Lanka'),
  LanguageOption(code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳', region: 'India'),
  LanguageOption(code: 'ar', name: 'Arabic', nativeName: 'العربية', flag: '🇸🇦', region: 'Middle East / North Africa'),
  LanguageOption(code: 'bn', name: 'Bengali', nativeName: 'বাংলা', flag: '🇧🇩', region: 'Bangladesh / India'),
  LanguageOption(code: 'zh-CN', name: 'Chinese (Simplified)', nativeName: '简体中文', flag: '🇨🇳', region: 'East Asia'),
  LanguageOption(code: 'zh-TW', name: 'Chinese (Traditional)', nativeName: '繁體中文', flag: '🇹🇼', region: 'East Asia'),
  LanguageOption(code: 'nl', name: 'Dutch', nativeName: 'Nederlands', flag: '🇳🇱', region: 'Europe'),
  LanguageOption(code: 'fil', name: 'Filipino', nativeName: 'Filipino', flag: '🇵🇭', region: 'Southeast Asia'),
  LanguageOption(code: 'fr', name: 'French', nativeName: 'Français', flag: '🇫🇷', region: 'Europe / Global'),
  LanguageOption(code: 'el', name: 'Greek', nativeName: 'Ελληνικά', flag: '🇬🇷', region: 'Europe'),
  LanguageOption(code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', flag: '🇮🇳', region: 'India'),
  LanguageOption(code: 'he', name: 'Hebrew', nativeName: 'עברית', flag: '🇮🇱', region: 'Middle East'),
  LanguageOption(code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', flag: '🇮🇩', region: 'Southeast Asia'),
  LanguageOption(code: 'it', name: 'Italian', nativeName: 'Italiano', flag: '🇮🇹', region: 'Europe'),
  LanguageOption(code: 'ja', name: 'Japanese', nativeName: '日本語', flag: '🇯🇵', region: 'East Asia'),
  LanguageOption(code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', flag: '🇮🇳', region: 'India'),
  LanguageOption(code: 'ko', name: 'Korean', nativeName: '한국어', flag: '🇰🇷', region: 'East Asia'),
  LanguageOption(code: 'ms', name: 'Malay', nativeName: 'Bahasa Melayu', flag: '🇲🇾', region: 'Southeast Asia'),
  LanguageOption(code: 'mr', name: 'Marathi', nativeName: 'मराठी', flag: '🇮🇳', region: 'India'),
  LanguageOption(code: 'ne', name: 'Nepali', nativeName: 'नेपाली', flag: '🇳🇵', region: 'South Asia'),
  LanguageOption(code: 'fa', name: 'Persian', nativeName: 'فارسی', flag: '🇮🇷', region: 'Middle East'),
  LanguageOption(code: 'pl', name: 'Polish', nativeName: 'Polski', flag: '🇵🇱', region: 'Europe'),
  LanguageOption(code: 'pt', name: 'Portuguese', nativeName: 'Português', flag: '🇵🇹', region: 'Europe / Americas'),
  LanguageOption(code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', flag: '🇮🇳', region: 'South Asia'),
  LanguageOption(code: 'ro', name: 'Romanian', nativeName: 'Română', flag: '🇷🇴', region: 'Europe'),
  LanguageOption(code: 'ru', name: 'Russian', nativeName: 'Русский', flag: '🇷🇺', region: 'Eurasia'),
  LanguageOption(code: 'si', name: 'Sinhala', nativeName: 'සිංහල', flag: '🇱🇰', region: 'Sri Lanka'),
  LanguageOption(code: 'es', name: 'Spanish', nativeName: 'Español', flag: '🇪🇸', region: 'Europe / Americas'),
  LanguageOption(code: 'sw', name: 'Swahili', nativeName: 'Kiswahili', flag: '🇰🇪', region: 'East Africa'),
  LanguageOption(code: 'sv', name: 'Swedish', nativeName: 'Svenska', flag: '🇸🇪', region: 'Europe'),
  LanguageOption(code: 'te', name: 'Telugu', nativeName: 'తెలుగు', flag: '🇮🇳', region: 'India'),
  LanguageOption(code: 'th', name: 'Thai', nativeName: 'ไทย', flag: '🇹🇭', region: 'Southeast Asia'),
  LanguageOption(code: 'tr', name: 'Turkish', nativeName: 'Türkçe', flag: '🇹🇷', region: 'Europe / Middle East'),
  LanguageOption(code: 'uk', name: 'Ukrainian', nativeName: 'Українська', flag: '🇺🇦', region: 'Europe'),
  LanguageOption(code: 'ur', name: 'Urdu', nativeName: 'اردو', flag: '🇵🇰', region: 'South Asia'),
  LanguageOption(code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', flag: '🇻🇳', region: 'Southeast Asia'),
];

LanguageOption findLanguageByCode(String? code) {
  if (code == null || code.trim().isEmpty) return defaultLanguage;
  final norm = code.trim().toLowerCase();
  for (final lang in supportedLanguages) {
    if (lang.code.toLowerCase() == norm) return lang;
  }
  return defaultLanguage;
}

List<LanguageOption> searchLanguages(String query) {
  final q = query.trim().toLowerCase();
  if (q.isEmpty) return supportedLanguages;
  return supportedLanguages
      .where((l) =>
          l.name.toLowerCase().contains(q) ||
          l.nativeName.toLowerCase().contains(q) ||
          l.code.toLowerCase().contains(q) ||
          l.region.toLowerCase().contains(q))
      .toList();
}

const List<CuratedAvatarOption> curatedAvatars = [
  CuratedAvatarOption(
    id: 'dm_brandenburg',
    label: 'Brandenburg',
    tagline: 'Berlin Landmark',
    primaryHex: 0xFF1D4ED8,
    secondaryHex: 0xFF0284C7,
    badgeGlyph: '🏛️',
  ),
  CuratedAvatarOption(
    id: 'dm_owl',
    label: 'Eule Scholar',
    tagline: 'Grammar Wisdom',
    primaryHex: 0xFF4338CA,
    secondaryHex: 0xFF0EA5E9,
    badgeGlyph: '🦉',
  ),
  CuratedAvatarOption(
    id: 'dm_eagle',
    label: 'Adler Crest',
    tagline: 'Focus & Precision',
    primaryHex: 0xFF1E3A8A,
    secondaryHex: 0xFFB45309,
    badgeGlyph: '🦅',
  ),
  CuratedAvatarOption(
    id: 'dm_compass',
    label: 'Kompass',
    tagline: 'Pathfinder',
    primaryHex: 0xFF0F766E,
    secondaryHex: 0xFF2563EB,
    badgeGlyph: '🧭',
  ),
  CuratedAvatarOption(
    id: 'dm_scholar',
    label: 'Leseratte',
    tagline: 'Vocab Collector',
    primaryHex: 0xFF6D28D9,
    secondaryHex: 0xFF2563EB,
    badgeGlyph: '📚',
  ),
  CuratedAvatarOption(
    id: 'dm_cafe',
    label: 'Kaffeehaus',
    tagline: 'Daily Dialogue',
    primaryHex: 0xFF78350F,
    secondaryHex: 0xFF1D4ED8,
    badgeGlyph: '☕',
  ),
  CuratedAvatarOption(
    id: 'dm_alps',
    label: 'Alpengipfel',
    tagline: 'CEFR Climber',
    primaryHex: 0xFF0369A1,
    secondaryHex: 0xFF4F46E5,
    badgeGlyph: '🏔️',
  ),
  CuratedAvatarOption(
    id: 'dm_rocket',
    label: 'Rakete',
    tagline: 'Fast Fluency',
    primaryHex: 0xFF7E22CE,
    secondaryHex: 0xFF2563EB,
    badgeGlyph: '🚀',
  ),
  CuratedAvatarOption(
    id: 'dm_fox',
    label: 'Fuchs',
    tagline: 'Quick Recall',
    primaryHex: 0xFFC2410C,
    secondaryHex: 0xFF1E3A8A,
    badgeGlyph: '🦊',
  ),
  CuratedAvatarOption(
    id: 'dm_initial',
    label: 'Monogram',
    tagline: 'Classic Initial',
    primaryHex: 0xFF2563EB,
    secondaryHex: 0xFF7C3AED,
    badgeGlyph: 'DM',
  ),
];

CuratedAvatarOption resolveAvatarOption(String? id) {
  for (final item in curatedAvatars) {
    if (item.id == id) return item;
  }
  return curatedAvatars.first;
}
