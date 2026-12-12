enum FriendsChannelId {
  all('all', 'All Learners', 'Open A1–C2 doubts, daily wins & phrases'),
  a1A2('a1_a2', 'A1–A2 Basics', 'Alphabet, articles, Akkusativ & daily basics'),
  b1C2('b1_c2', 'B1–C2 Advanced', 'Goethe/telc essays, Nebensätze & idioms');

  final String wireId;
  final String label;
  final String description;

  const FriendsChannelId(this.wireId, this.label, this.description);

  static FriendsChannelId fromWire(String? raw) {
    switch (raw) {
      case 'a1_a2':
        return FriendsChannelId.a1A2;
      case 'b1_c2':
        return FriendsChannelId.b1C2;
      default:
        return FriendsChannelId.all;
    }
  }
}

/// Generates a deterministic anonymous handle matching `^GermanLearner_[0-9]{3,4}$`
/// so real names, emails, phone numbers, and UIDs are never shown in Friends Zone.
String generateAnonymousHandle(String uid) {
  final source = uid.trim().isEmpty ? 'guest_local' : uid.trim();
  var hash = 2166136261;
  for (final code in source.codeUnits) {
    hash ^= code;
    hash = (hash * 16777619) & 0x7fffffff;
  }
  final number = 100 + (hash % 8999);
  return 'GermanLearner_$number';
}

String pickAnonymousAvatar(String uid) {
  const options = ['owl', 'fox', 'bear', 'cat', 'eagle', 'compass'];
  final source = uid.trim().isEmpty ? 'guest_local' : uid.trim();
  var sum = 0;
  for (final c in source.codeUnits) {
    sum = (sum + c * 31) & 0x7fffffff;
  }
  return options[sum % options.length];
}

class FriendsModerationResult {
  final bool allowed;
  final String sanitizedText;
  final bool hadPiiRedacted;
  final String? blockedReason;

  const FriendsModerationResult({
    required this.allowed,
    required this.sanitizedText,
    this.hadPiiRedacted = false,
    this.blockedReason,
  });
}

/// Validates and sanitizes Friends Zone group chat messages before publishing:
/// - Blocks empty or >500-char messages
/// - Blocks common English/German profanity and harassment
/// - Automatically redacts emails, phone numbers, and external contact links
FriendsModerationResult moderateFriendsMessage(String rawText) {
  final collapsed = rawText.trim().replaceAll(RegExp(r'\s+'), ' ');
  if (collapsed.isEmpty) {
    return const FriendsModerationResult(
      allowed: false,
      sanitizedText: '',
      blockedReason: 'Enter a German question or study message first.',
    );
  }
  if (collapsed.length > 500) {
    return FriendsModerationResult(
      allowed: false,
      sanitizedText: collapsed.substring(0, 500),
      blockedReason: 'Messages must be 500 characters or fewer.',
    );
  }

  final profanityRegex = RegExp(
    r'\b(fuck|fucking|shit|bitch|asshole|bastard|slut|whore|cunt|nigger|faggot|scheisse|scheiße|arschloch|hurensohn|fotze|wichser|schlampe|missgeburt)\b',
    caseSensitive: false,
  );
  if (profanityRegex.hasMatch(collapsed)) {
    return const FriendsModerationResult(
      allowed: false,
      sanitizedText: '',
      blockedReason:
          'Please keep Friends Zone welcoming and study-focused (profanity is blocked).',
    );
  }

  var sanitized = collapsed;
  var redacted = false;

  final emailRegex = RegExp(
    r'[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}',
  );
  if (emailRegex.hasMatch(sanitized)) {
    sanitized = sanitized.replaceAll(emailRegex, '[email hidden]');
    redacted = true;
  }

  final phoneRegex = RegExp(
    r'(?:(?:\+|00)\d{1,3}[\s\-]?)?(?:\(?\d{2,4}\)?[\s\-]?){2,4}\d{3,4}',
  );
  if (phoneRegex.hasMatch(sanitized)) {
    sanitized = sanitized.replaceAll(phoneRegex, '[phone hidden]');
    redacted = true;
  }

  final inviteRegex = RegExp(
    r'(?:https?:\/\/)?(?:wa\.me|chat\.whatsapp\.com|t\.me|telegram\.me)\/\S+',
    caseSensitive: false,
  );
  if (inviteRegex.hasMatch(sanitized)) {
    sanitized = sanitized.replaceAll(inviteRegex, '[contact link hidden]');
    redacted = true;
  }

  if (sanitized.length > 500) {
    sanitized = sanitized.substring(0, 500);
  }

  return FriendsModerationResult(
    allowed: true,
    sanitizedText: sanitized,
    hadPiiRedacted: redacted,
  );
}

const String afrinBotUid = 'afrin_cat_bot';
const String afrinBotHandle = 'Afrin (Cat Bot)';
const String afrinBotAvatar = 'afrin';

({bool isAfrinCommand, String prompt}) parseAfrinCommand(String rawText) {
  final trimmed = rawText.trim();
  final match = RegExp(r'^\/afrin(?:\s+([\s\S]*))?$', caseSensitive: false)
      .firstMatch(trimmed);
  if (match == null) {
    return (isAfrinCommand: false, prompt: '');
  }
  return (isAfrinCommand: true, prompt: (match.group(1) ?? '').trim());
}

String buildOfflineAfrinReply(String prompt, {String cefrLevel = 'A1'}) {
  final q = prompt.trim().toLowerCase();
  if (q.isEmpty) {
    return 'Miau! 🐾 I am Afrin, your DeutschMate study cat ($cefrLevel)! Type "/afrin" followed by any German doubt—like der/die/das, Akkusativ vs Dativ, or sentence checks—and I will pounce right on it!';
  }
  if (q.contains('akkusativ') || q.contains('dativ')) {
    return 'Miau! 🐾 Quick purr-rule: Akkusativ = direct target ("der -> den": Ich sehe den Hund). Dativ = receiver or after "mit/bei/zu/nach/von/aus/seit" ("der/das -> dem, die -> der": Ich spiele mit dem Ball).';
  }
  if (q.contains('der') ||
      q.contains('die') ||
      q.contains('das') ||
      q.contains('article')) {
    return 'Miau! 🐾 Noun-gender trick: "-ung, -heit, -keit, -schaft, -tion" are almost always "die" (die Katze, die Zeitung); "-chen/-lein" are always "das"; "-er/-or/-ling" are usually "der"!';
  }
  if (q.contains('weil') || q.contains('dass') || q.contains('word order')) {
    return 'Miau! 🐾 Watch the tail! Subordinating words like "weil" and "dass" kick the conjugated verb to the end: "Ich lerne Deutsch, weil es Spaß macht."';
  }
  return 'Miau! 🐾 Great $cefrLevel question! Keep conjugated verbs in Position 2 in main clauses, and always pair new nouns with der/die/das. Ask me a grammar rule anytime!';
}

class FriendsChatMessage {
  final String id;
  final String authorUid;
  final String anonymousHandle;
  final String avatarId;
  final String cefrLevel; // A1..C2 or CAT BOT
  final String channelId; // all | a1_a2 | b1_c2
  final String messageText;
  final int reportCount;
  final List<String> reportedByUids;
  final int createdAtMs;
  final bool isSeedDemo;
  final bool isBot;

  const FriendsChatMessage({
    required this.id,
    required this.authorUid,
    required this.anonymousHandle,
    this.avatarId = 'owl',
    required this.cefrLevel,
    required this.channelId,
    required this.messageText,
    this.reportCount = 0,
    this.reportedByUids = const [],
    this.createdAtMs = 0,
    this.isSeedDemo = false,
    this.isBot = false,
  });

  bool get isHiddenByReports => reportCount >= 5;

  bool hasBeenReportedBy(String uid) => reportedByUids.contains(uid);

  FriendsChatMessage copyWith({
    int? reportCount,
    List<String>? reportedByUids,
  }) {
    return FriendsChatMessage(
      id: id,
      authorUid: authorUid,
      anonymousHandle: anonymousHandle,
      avatarId: avatarId,
      cefrLevel: cefrLevel,
      channelId: channelId,
      messageText: messageText,
      reportCount: reportCount ?? this.reportCount,
      reportedByUids: reportedByUids ?? this.reportedByUids,
      createdAtMs: createdAtMs,
      isSeedDemo: isSeedDemo,
      isBot: isBot,
    );
  }

  static String _clamp(String s, int maxLen) {
    final t = s.trim();
    return t.length <= maxLen ? t : t.substring(0, maxLen);
  }

  static String _safeId(String raw) {
    final c = raw.replaceAll(RegExp(r'[^a-zA-Z0-9_\-]'), '_');
    return c.isEmpty ? 'fz_msg' : (c.length > 120 ? c.substring(0, 120) : c);
  }

  static const Set<String> _validLevels = {'A1', 'A2', 'B1', 'B2', 'C1', 'C2'};

  /// Strict payload matching `firestore.rules` `isValidFriendsMessage` on create
  /// (caller adds `'createdAt': FieldValue.serverTimestamp()`).
  Map<String, dynamic> toFirestoreCreatePayload(String verifiedAuthUid) {
    final safeLevel =
        _validLevels.contains(cefrLevel.trim()) ? cefrLevel.trim() : 'A1';
    final safeChannel = FriendsChannelId.fromWire(channelId).wireId;
    final safeHandle =
        RegExp(r'^GermanLearner_[0-9]{3,4}$').hasMatch(anonymousHandle)
            ? anonymousHandle
            : generateAnonymousHandle(verifiedAuthUid);
    return {
      'id': _safeId(id),
      'authorUid': _clamp(verifiedAuthUid, 128),
      'anonymousHandle': safeHandle,
      'avatarId': _clamp(avatarId.isEmpty ? 'owl' : avatarId, 32),
      'cefrLevel': safeLevel,
      'channelId': safeChannel,
      'messageText': _clamp(messageText, 500),
      'reportCount': 0,
      'reportedByUids': <String>[],
    };
  }

  static int _parseTimeMs(dynamic val) {
    if (val is int) return val;
    if (val is num) return val.toInt();
    try {
      return (val as dynamic).millisecondsSinceEpoch as int;
    } catch (_) {
      return DateTime.now().millisecondsSinceEpoch;
    }
  }

  factory FriendsChatMessage.fromFirestoreMap(
    Map<String, dynamic> map, {
    String? docId,
  }) {
    final rawReporters = (map['reportedByUids'] as List<dynamic>?) ?? const [];
    final rawHandle = (map['anonymousHandle'] as String?) ?? '';
    final fallbackUid = (map['authorUid'] as String?) ?? 'anon';
    final safeHandle =
        RegExp(r'^GermanLearner_[0-9]{3,4}$').hasMatch(rawHandle)
            ? rawHandle
            : generateAnonymousHandle(fallbackUid);

    return FriendsChatMessage(
      id: docId ?? (map['id'] as String?) ?? '',
      authorUid: fallbackUid,
      anonymousHandle: safeHandle,
      avatarId: (map['avatarId'] as String?) ?? 'owl',
      cefrLevel: (map['cefrLevel'] as String?) ?? 'A1',
      channelId: FriendsChannelId.fromWire(map['channelId'] as String?).wireId,
      messageText: (map['messageText'] as String?) ?? '',
      reportCount: ((map['reportCount'] as num?) ?? 0).toInt(),
      reportedByUids: rawReporters.map((e) => e.toString()).toList(),
      createdAtMs: _parseTimeMs(map['createdAt'] ?? map['createdAtMs']),
    );
  }
}

const List<FriendsChatMessage> seedFriendsZoneMessages = [];
