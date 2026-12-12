export type FriendsChannelId = 'all' | 'a1_a2' | 'b1_c2';

export interface FriendsChatMessage {
  id: string;
  authorUid: string;
  anonymousHandle: string;
  avatarId: string;
  cefrLevel: string;
  channelId: FriendsChannelId;
  messageText: string;
  reportCount: number;
  reportedByUids: string[];
  createdAtMs: number;
  isBot?: boolean;
}

export const AFRIN_BOT_UID = 'afrin_cat_bot';
export const AFRIN_BOT_HANDLE = 'Afrin (Cat Bot)';
export const AFRIN_BOT_AVATAR = 'afrin';

export function generateAnonymousHandle(uid: string): string {
  const source = uid.trim() || 'guest_local';
  let hash = 2166136261;
  for (let i = 0; i < source.length; i++) {
    hash ^= source.charCodeAt(i);
    hash = Math.imul(hash, 16777619) & 0x7fffffff;
  }
  const number = 100 + (Math.abs(hash) % 8999);
  return `GermanLearner_${number}`;
}

export function pickAnonymousAvatar(uid: string): string {
  const options = ['owl', 'fox', 'bear', 'cat', 'eagle', 'compass'];
  const source = uid.trim() || 'guest_local';
  let sum = 0;
  for (let i = 0; i < source.length; i++) {
    sum = (sum + source.charCodeAt(i) * 31) & 0x7fffffff;
  }
  return options[Math.abs(sum) % options.length];
}

const PROFANITY_REGEX =
  /\b(fuck|fucking|shit|bitch|asshole|bastard|slut|whore|cunt|nigger|faggot|scheisse|scheiße|arschloch|hurensohn|fotze|wichser|schlampe|missgeburt)\b/i;
const EMAIL_REGEX = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const PHONE_REGEX = /(?:(?:\+|00)\d{1,3}[\s-]?)?(?:\(?\d{2,4}\)?[\s-]?){2,4}\d{3,4}/g;
const INVITE_REGEX = /(?:https?:\/\/)?(?:wa\.me|chat\.whatsapp\.com|t\.me|telegram\.me)\/\S+/gi;

export function moderateFriendsMessage(rawText: string): {
  allowed: boolean;
  sanitizedText: string;
  hadPiiRedacted: boolean;
  blockedReason?: string;
} {
  const collapsed = rawText.trim().replace(/\s+/g, ' ');
  if (!collapsed) {
    return {
      allowed: false,
      sanitizedText: '',
      hadPiiRedacted: false,
      blockedReason: 'Enter a German question or study message first.',
    };
  }
  if (collapsed.length > 500) {
    return {
      allowed: false,
      sanitizedText: collapsed.slice(0, 500),
      hadPiiRedacted: false,
      blockedReason: 'Messages must be 500 characters or fewer.',
    };
  }

  if (PROFANITY_REGEX.test(collapsed)) {
    return {
      allowed: false,
      sanitizedText: '',
      hadPiiRedacted: false,
      blockedReason:
        'Please keep Friends Zone welcoming and study-focused (profanity is blocked).',
    };
  }

  let sanitized = collapsed;
  let redacted = false;

  if (EMAIL_REGEX.test(sanitized)) {
    sanitized = sanitized.replace(EMAIL_REGEX, '[email hidden]');
    redacted = true;
  }
  if (PHONE_REGEX.test(sanitized)) {
    sanitized = sanitized.replace(PHONE_REGEX, '[phone hidden]');
    redacted = true;
  }
  if (INVITE_REGEX.test(sanitized)) {
    sanitized = sanitized.replace(INVITE_REGEX, '[contact link hidden]');
    redacted = true;
  }

  if (sanitized.length > 500) {
    sanitized = sanitized.slice(0, 500);
  }

  return {
    allowed: true,
    sanitizedText: sanitized,
    hadPiiRedacted: redacted,
  };
}

export function parseAfrinCommand(rawText: string): {
  isAfrinCommand: boolean;
  prompt: string;
} {
  const trimmed = rawText.trim();
  const match = /^\/afrin(?:\s+([\s\S]*))?$/i.exec(trimmed);
  if (!match) {
    return { isAfrinCommand: false, prompt: '' };
  }
  const prompt = (match[1] ?? '').trim();
  return {
    isAfrinCommand: true,
    prompt,
  };
}

export function isLegacySeedDemoMessage(msg: { id?: string; isSeedDemo?: boolean }): boolean {
  if (msg.isSeedDemo) return true;
  return typeof msg.id === 'string' && msg.id.startsWith('seed_fz_');
}

export function filterRealFriendsMessages<T extends { id?: string; isSeedDemo?: boolean }>(
  list: T[],
): T[] {
  return list.filter((m) => !isLegacySeedDemoMessage(m));
}

export function buildOfflineAfrinReply(
  prompt: string,
  cefrLevel = 'A1',
): string {
  const q = prompt.trim().toLowerCase();
  if (!q) {
    return `Miau! 🐾 I am Afrin, your DeutschMate study cat (${cefrLevel})! Type "/afrin" followed by any German doubt—like articles (der/die/das), Akkusativ vs Dativ, or sentence checks—and I will pounce right on it!`;
  }
  if (q.includes('akkusativ') || q.includes('dativ')) {
    return 'Miau! 🐾 Quick purr-rule: Akkusativ = direct target ("der → den": Ich sehe den Hund). Dativ = receiver or after "mit/bei/zu/nach/von/aus/seit" ("der/das → dem, die → der": Ich spiele mit dem Ball).';
  }
  if (q.includes('der') || q.includes('die') || q.includes('das') || q.includes('article')) {
    return 'Miau! 🐾 Noun-gender cat trick: words ending in "-ung, -heit, -keit, -schaft, -tion" are almost always "die" (die Katze, die Zeitung); "-chen/-lein" are always "das" (das Kätzchen); "-er/-or/-ling" are usually "der"!';
  }
  if (q.includes('kein') || q.includes('nicht')) {
    return 'Miau! 🐾 Easy rule: use "kein/keine" to negate nouns with "ein" or no article ("Ich habe keine Zeit"), and "nicht" for verbs, adjectives, or specific "der/die/das" nouns ("Das ist nicht schwer")!';
  }
  if (q.includes('weil') || q.includes('dass') || q.includes('word order')) {
    return 'Miau! 🐾 Watch the tail! Subordinating words like "weil" and "dass" kick the conjugated verb to the very end of the clause: "Ich lerne Deutsch, weil es Spaß macht."';
  }
  return `Miau! 🐾 Great ${cefrLevel} question ("${prompt.slice(0, 80)}")! Remember: keep the conjugated verb in Position 2 in main clauses, and always pair new nouns with der/die/das. Ask me a grammar rule or German sentence anytime!`;
}
