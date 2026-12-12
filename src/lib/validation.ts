export const BLUEPRINT_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  langCodePattern: /^[a-zA-Z-]+$/,
  maxIdLen: 128,
  maxNameLen: 100,
  maxEmailLen: 160,
  maxLevelLen: 40,
  maxExamLen: 80,
  maxLangCodeLen: 16,
  maxLangNameLen: 64,
  maxLocationLen: 80,
  maxGermanSourceLen: 600,
  maxTranslationTextLen: 800,
  maxExampleLen: 600,
  maxVocabGermanLen: 200,
  maxVocabEnglishLen: 300,
} as const;

export function sanitizeId(raw: string, fallbackPrefix = 'item'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, BLUEPRINT_LIMITS.maxIdLen);
  if (cleaned && BLUEPRINT_LIMITS.idPattern.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}_${Date.now()}`;
}

export function clampStr(val: string | undefined | null, maxLen: number): string {
  return (val ?? '').trim().slice(0, maxLen);
}

export function validateTranslationInput(germanText: string): string | null {
  const trimmed = germanText.trim();
  if (!trimmed) {
    return 'Please enter a German or English word or sentence to translate.';
  }
  if (trimmed.length > BLUEPRINT_LIMITS.maxGermanSourceLen) {
    return `Input cannot exceed ${BLUEPRINT_LIMITS.maxGermanSourceLen} characters.`;
  }
  return null;
}

export function validateCustomWordInput(german: string, english: string): string | null {
  if (!german.trim()) return 'German word is required.';
  if (!english.trim()) return 'English meaning is required.';
  if (german.trim().length > BLUEPRINT_LIMITS.maxVocabGermanLen) {
    return `German word cannot exceed ${BLUEPRINT_LIMITS.maxVocabGermanLen} characters.`;
  }
  if (english.trim().length > BLUEPRINT_LIMITS.maxVocabEnglishLen) {
    return `English meaning cannot exceed ${BLUEPRINT_LIMITS.maxVocabEnglishLen} characters.`;
  }
  return null;
}

export function validateEmailAddress(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return 'Please enter your email address.';
  }
  if (trimmed.length > BLUEPRINT_LIMITS.maxEmailLen || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return 'Please enter a valid email address (e.g. anjana@example.com).';
  }
  return null;
}

export function normalizeE164PhoneNumber(raw: string): string {
  const trimmed = raw.trim();
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/[^\d]/g, '');
  if (!digits) return '';
  return hasPlus ? `+${digits}` : `+${digits}`;
}

export function validatePhoneNumber(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return 'Please enter your mobile number with country code (e.g. +49 170 1234567).';
  }
  const normalized = normalizeE164PhoneNumber(trimmed);
  if (!/^\+[1-9]\d{6,14}$/.test(normalized)) {
    return 'Enter a valid international mobile number in E.164 format (e.g. +491701234567 or +919876543210).';
  }
  return null;
}

export function formatAuthError(
  err: unknown,
  fallback = 'Authentication failed. Please try again.',
  providerName = 'This sign-in method',
): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err && typeof err.code === 'string'
      ? err.code
      : '';
  const rawMessage = err instanceof Error ? err.message : '';
  const combined = `${code} ${rawMessage}`.toLowerCase();

  if (
    combined.includes('auth/operation-not-allowed') ||
    combined.includes('auth/configuration-not-found')
  ) {
    return `${providerName} is not enabled or configured yet in Firebase Authentication. Enable it under Firebase Console → Authentication → Sign-in method, or use an enabled provider.`;
  }
  if (combined.includes('auth/unauthorized-domain')) {
    return 'This app domain is not yet authorized in Firebase Authentication → Settings → Authorized domains.';
  }
  if (
    combined.includes('auth/captcha-check-failed') ||
    combined.includes('auth/missing-app-credential') ||
    combined.includes('auth/app-not-authorized')
  ) {
    return 'SMS security verification (reCAPTCHA) could not verify this domain. Check Firebase Console → Authentication → Settings → Authorized domains and retry.';
  }
  if (combined.includes('auth/popup-blocked')) {
    return 'Sign-in popup was blocked by your browser. Allow popups for this site and try again.';
  }
  if (
    combined.includes('auth/popup-closed-by-user') ||
    combined.includes('auth/cancelled-popup-request')
  ) {
    return 'Sign-in window was closed before completion. Please try again.';
  }
  if (combined.includes('auth/operation-not-supported-in-this-environment')) {
    return `${providerName} popup is not supported in this embedded browser view. Try opening in a standard browser tab or sign in with Email / Mobile Number.`;
  }
  if (combined.includes('auth/account-exists-with-different-credential')) {
    return 'An account already exists with this email using a different sign-in method (such as Google, Apple, or Email & Password). Sign in with that method first.';
  }
  if (combined.includes('auth/credential-already-in-use')) {
    return 'This credential is already linked to another DeutschMate account.';
  }
  if (combined.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Switch to Sign In or reset your password.';
  }
  if (
    combined.includes('auth/invalid-credential') ||
    combined.includes('auth/wrong-password') ||
    combined.includes('auth/user-not-found')
  ) {
    return 'Incorrect email or password. Please check your credentials and try again.';
  }
  if (combined.includes('auth/missing-password')) {
    return 'Please enter your password to continue.';
  }
  if (combined.includes('auth/invalid-email')) {
    return 'Please enter a valid email address.';
  }
  if (combined.includes('auth/weak-password')) {
    return 'Password is too weak. Use at least 8 characters with letters and numbers.';
  }
  if (combined.includes('auth/user-disabled')) {
    return 'This account has been disabled. Please contact support for assistance.';
  }
  if (
    combined.includes('auth/invalid-phone-number') ||
    combined.includes('auth/missing-phone-number')
  ) {
    return 'Enter a valid mobile number with country code (e.g. +49 170 1234567).';
  }
  if (combined.includes('auth/invalid-verification-code')) {
    return 'The 6-digit SMS verification code is incorrect. Please check and try again.';
  }
  if (combined.includes('auth/code-expired')) {
    return 'The SMS verification code expired. Please request a new code.';
  }
  if (combined.includes('auth/quota-exceeded')) {
    return 'SMS verification quota has been temporarily reached. Please try again later or sign in with Email or Google.';
  }
  if (combined.includes('auth/too-many-requests')) {
    return 'Too many attempts. Please wait a minute before trying again.';
  }
  if (combined.includes('auth/network-request-failed')) {
    return 'Network error while connecting to authentication. Check your connection and try again.';
  }
  if (combined.includes('auth/internal-error')) {
    return `${providerName} encountered a configuration or temporary service error. Confirm the provider is enabled in Firebase Console and try again.`;
  }

  return rawMessage || fallback;
}

