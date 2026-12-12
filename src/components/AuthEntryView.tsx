import { useState } from 'react';
import {
  BookOpen,
  Check,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Loader2,
  Mail,
  Mic,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import {
  normalizeE164PhoneNumber,
  validateEmailAddress,
  validatePhoneNumber,
} from '../lib/validation';
import { BrandLogo } from './BrandLogo';

interface AuthEntryViewProps {
  onGoogleSignIn: () => void;
  onAppleSignIn: () => void;
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onEmailSignUp: (params: {
    name: string;
    email: string;
    password: string;
    startingLevel: string;
  }) => Promise<void>;
  onForgotPassword: (email: string) => Promise<void>;
  onSendPhoneOtp: (phoneNumber: string, recaptchaContainerId: string) => Promise<boolean>;
  onVerifyPhoneOtp: (otpCode: string, displayName?: string) => Promise<void>;
  onCancelPhoneOtp: () => void;
  onClearAuthFeedback?: () => void;
  onBackToWelcome?: () => void;
  phoneOtpSentTo: string | null;
  isSigningIn: boolean;
  activeAuthAction?: 'email' | 'phone' | 'google' | 'apple' | null;
  authError: string | null;
  authNotice: string | null;
}

const PHONE_RECAPTCHA_CONTAINER_ID = 'deutschmate-phone-recaptcha';

const COUNTRY_CODES = [
  { code: '+49', label: 'DE +49' },
  { code: '+91', label: 'IN +91' },
  { code: '+1', label: 'US +1' },
  { code: '+44', label: 'UK +44' },
];

function getPasswordStrength(pw: string): { label: string; score: number; color: string } {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;

  if (score <= 1) return { label: 'Weak', score: 1, color: 'bg-red-500' };
  if (score === 2) return { label: 'Fair', score: 2, color: 'bg-amber-500' };
  if (score === 3) return { label: 'Good', score: 3, color: 'bg-emerald-500' };
  return { label: 'Strong', score: 4, color: 'bg-emerald-600' };
}

function GoogleIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg className="w-4 h-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01ZM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25Z" />
    </svg>
  );
}

export function AuthEntryView({
  onGoogleSignIn,
  onAppleSignIn,
  onEmailSignIn,
  onEmailSignUp,
  onForgotPassword,
  onSendPhoneOtp,
  onVerifyPhoneOtp,
  onCancelPhoneOtp,
  onClearAuthFeedback,
  onBackToWelcome,
  phoneOtpSentTo,
  isSigningIn,
  activeAuthAction = null,
  authError,
  authNotice,
}: AuthEntryViewProps) {
  const [authChannel, setAuthChannel] = useState<'email' | 'phone'>('email');
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('signup');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [startingLevel, setStartingLevel] = useState('A1.2 · Beginner');
  const [agreedTerms, setAgreedTerms] = useState(true);

  const [phoneInput, setPhoneInput] = useState('+49 ');
  const [phoneName, setPhoneName] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const pwStrength = getPasswordStrength(password);

  const clearFeedback = () => {
    setLocalError(null);
    onClearAuthFeedback?.();
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSigningIn) return;
    clearFeedback();

    const emailErr = validateEmailAddress(email);
    if (emailErr) {
      setLocalError(emailErr);
      return;
    }

    if (mode === 'forgot') {
      await onForgotPassword(email.trim());
      return;
    }

    if (mode === 'signup') {
      if (fullName.trim().length < 2) {
        setLocalError('Please enter your full name (at least 2 characters) so DeutschMate can personalize your dashboard.');
        return;
      }
      if (!password) {
        setLocalError('Please choose a password (at least 8 characters).');
        return;
      }
      if (password.length < 8) {
        setLocalError('Password must be at least 8 characters.');
        return;
      }
      if (!agreedTerms) {
        setLocalError('Please accept the Terms of Service and Privacy Policy.');
        return;
      }
      await onEmailSignUp({
        name: fullName.trim(),
        email: email.trim(),
        password,
        startingLevel,
      });
      return;
    }

    if (!password) {
      setLocalError('Please enter your password.');
      return;
    }
    await onEmailSignIn(email.trim(), password);
  };

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSigningIn) return;
    clearFeedback();

    if (!phoneOtpSentTo) {
      const err = validatePhoneNumber(phoneInput);
      if (err) {
        setLocalError(err);
        return;
      }
      const normalized = normalizeE164PhoneNumber(phoneInput);
      await onSendPhoneOtp(normalized, PHONE_RECAPTCHA_CONTAINER_ID);
      return;
    }

    const cleanCode = otpCode.replace(/\s+/g, '');
    if (!/^\d{6}$/.test(cleanCode)) {
      setLocalError('Please enter the 6-digit SMS verification code.');
      return;
    }
    await onVerifyPhoneOtp(cleanCode, phoneName.trim() || undefined);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#131314] flex flex-col items-center justify-center p-4 sm:p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
      <div className="w-full max-w-5xl space-y-3">
        {onBackToWelcome && (
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={onBackToWelcome}
              className="min-h-[40px] py-2 px-4 rounded-full border border-slate-200 dark:border-[#39393A] text-xs font-bold bg-white dark:bg-[#1E1F20] text-[#1F1F1F] dark:text-white shadow-xs hover:border-[#2563EB]/60 transition-colors"
            >
              ← Back to Welcome
            </button>
          </div>
        )}
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl shadow-xs overflow-hidden">
        <div className="lg:col-span-6 p-7 lg:p-10 space-y-6 flex flex-col justify-between bg-gradient-to-br from-white via-[#F8FAFC] to-[#2563EB]/6 dark:from-[#1E1F20] dark:via-[#1E1F20] dark:to-[#131314]">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <BrandLogo size="lg" />
              <div>
                <div className="text-lg font-bold tracking-tight text-[#1F1F1F] dark:text-white">
                  DeutschMate
                </div>
                <div className="text-xs font-medium text-[#5F6368] dark:text-[#9AA0A6]">
                  Learn German. Grow Further. · CEFR A1–C2
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-[#1F1F1F] dark:text-white text-balance">
                Master German with English and Your Native Language
              </h1>
              <p className="text-sm text-[#5F6368] dark:text-[#9AA0A6] leading-relaxed">
                Practice real spoken German with Klara, master grammar with Hannah, explore A1–C2 vocabulary with dual German audio, and prepare for Goethe &amp; telc exams.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#1F1F1F] dark:text-white">
                  <Globe className="w-4 h-4 text-[#2563EB] dark:text-[#7DD3FC]" />
                  38+ Native Languages
                </div>
                <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                  English default plus Malayalam, Tamil, Hindi, Arabic, Spanish, Japanese &amp; more.
                </p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#1F1F1F] dark:text-white">
                  <Sparkles className="w-4 h-4 text-[#7C3AED] dark:text-[#C4B5FD]" />
                  Klara AI &amp; Hannah Tutor
                </div>
                <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                  Natural voice conversations with Klara and structured grammar drills with Hannah.
                </p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#1F1F1F] dark:text-white">
                  <BookOpen className="w-4 h-4 text-[#2563EB] dark:text-[#7DD3FC]" />
                  Full A1–C2 Vocabulary
                </div>
                <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                  Color-coded der/die/das cards, dual audio playback, and instant AI word lookup.
                </p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#1F1F1F] dark:text-white">
                  <Mic className="w-4 h-4 text-[#1E8E3E] dark:text-[#6DD58C]" />
                  Direct Voice Assessment
                </div>
                <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                  Ephemeral microphone recording with real German speech accuracy analysis.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-[#39393A] flex items-center gap-2.5 text-xs text-[#5F6368] dark:text-[#9AA0A6]">
            <ShieldCheck className="w-4 h-4 text-[#2563EB] dark:text-[#7DD3FC] shrink-0" />
            <span>
              Secured learner account · Sync your A1–C2 streaks, Vocabs &amp; Goethe/telc progress across Mobile, Web &amp; iOS.
            </span>
          </div>
        </div>

        <div className="lg:col-span-6 p-7 lg:p-10 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-[#39393A] flex flex-col justify-center space-y-5">
          {/* Primary Sign-In Method Switch: Email vs Mobile Number */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-[#F1F3F4] dark:bg-[#131314]">
            <button
              type="button"
              onClick={() => {
                setAuthChannel('email');
                if (mode === 'forgot') setMode('login');
                clearFeedback();
              }}
              className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-full transition-colors ${
                authChannel === 'email'
                  ? 'bg-[#2563EB] text-white shadow-xs'
                  : 'text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#1F1F1F] dark:hover:text-white'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              Email
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthChannel('phone');
                clearFeedback();
              }}
              className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-full transition-colors ${
                authChannel === 'phone'
                  ? 'bg-[#2563EB] text-white shadow-xs'
                  : 'text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#1F1F1F] dark:hover:text-white'
              }`}
            >
              <Phone className="w-3.5 h-3.5" />
              Mobile Number
            </button>
          </div>

          {authChannel === 'email' && mode !== 'forgot' && (
            <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-[#F1F3F4] dark:bg-[#131314]">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  clearFeedback();
                }}
                className={`py-2 text-xs font-semibold rounded-full transition-colors ${
                  mode === 'login'
                    ? 'bg-white dark:bg-[#282A2C] text-[#1F1F1F] dark:text-white shadow-xs'
                    : 'text-[#5F6368] dark:text-[#9AA0A6]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  clearFeedback();
                }}
                className={`py-2 text-xs font-semibold rounded-full transition-colors ${
                  mode === 'signup'
                    ? 'bg-white dark:bg-[#282A2C] text-[#1D4ED8] dark:text-[#7DD3FC] shadow-xs'
                    : 'text-[#5F6368] dark:text-[#9AA0A6]'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          <div className="space-y-1">
            <h2 className="text-xl font-bold text-[#1F1F1F] dark:text-white">
              {authChannel === 'phone'
                ? phoneOtpSentTo
                  ? 'Enter SMS Verification Code'
                  : 'Sign In with Mobile Number'
                : mode === 'signup'
                  ? 'Create Your Account'
                  : mode === 'login'
                    ? 'Welcome Back'
                    : 'Reset Your Password'}
            </h2>
            <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
              {authChannel === 'phone'
                ? phoneOtpSentTo
                  ? `We sent a 6-digit SMS code to ${phoneOtpSentTo}.`
                  : 'Enter your mobile number with country code to receive a one-time SMS passcode.'
                : mode === 'signup'
                  ? 'Personalize your CEFR path and sync your vocabulary across devices.'
                  : mode === 'login'
                    ? 'Sign in with Email, Mobile Number, Google, or Apple (iOS).'
                    : 'Enter your registered email and we will send a password reset link.'}
            </p>
          </div>

          {(localError || authError) && (
            <div className="p-3 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
              {localError || authError}
            </div>
          )}

          {authNotice && (
            <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-[#6DD58C]">
              {authNotice}
            </div>
          )}

          {authChannel === 'email' ? (
            <form noValidate onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-3.5">
              {mode === 'signup' && (
                <>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-[#5F6368] dark:text-[#E3E3E3]">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[#5F6368] dark:text-[#9AA0A6] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Anjana"
                        className="w-full pl-10 pr-4 py-2.5 rounded-full border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#131314] text-sm text-[#1F1F1F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/35 focus:border-[#2563EB]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="block text-xs font-semibold text-[#5F6368] dark:text-[#E3E3E3]">
                      Starting German Level
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { value: 'A1.2 · Beginner', code: 'A1', label: 'Beginner' },
                        { value: 'A2 · Elementary', code: 'A2', label: 'Elementary' },
                        { value: 'B1 · Intermediate', code: 'B1', label: 'Intermediate' },
                      ].map((lvl) => {
                        const active = startingLevel === lvl.value;
                        return (
                          <button
                            key={lvl.code}
                            type="button"
                            onClick={() => setStartingLevel(lvl.value)}
                            className={`p-2.5 rounded-2xl border text-left transition-colors ${
                              active
                                ? 'border-[#2563EB] bg-[#2563EB]/10 dark:bg-[#2563EB]/15'
                                : 'border-slate-200 dark:border-[#39393A] bg-white dark:bg-[#131314]'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-[#1F1F1F] dark:text-white">
                                {lvl.code}
                              </span>
                              {active && <Check className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#7DD3FC]" />}
                            </div>
                            <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
                              {lvl.label}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#5F6368] dark:text-[#E3E3E3]">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#5F6368] dark:text-[#9AA0A6] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-full border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#131314] text-sm text-[#1F1F1F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/35 focus:border-[#2563EB]"
                  />
                </div>
              </div>

              {mode !== 'forgot' && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-[#5F6368] dark:text-[#E3E3E3]">
                      Password
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot');
                          clearFeedback();
                        }}
                        className="text-xs font-semibold text-[#1D4ED8] dark:text-[#7DD3FC] hover:underline"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-[#5F6368] dark:text-[#9AA0A6] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      className="w-full pl-10 pr-10 py-2.5 rounded-full border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#131314] text-sm text-[#1F1F1F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/35 focus:border-[#2563EB]"
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#1F1F1F] dark:hover:text-white"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {mode === 'signup' && password.length > 0 && (
                    <div className="space-y-1 pt-1">
                      <div className="grid grid-cols-4 gap-1.5">
                        {[1, 2, 3, 4].map((step) => (
                          <div
                            key={step}
                            className={`h-1.5 rounded-full ${
                              step <= pwStrength.score
                                ? pwStrength.color
                                : 'bg-slate-200 dark:bg-[#282A2C]'
                            }`}
                          />
                        ))}
                      </div>
                      <div className="text-[11px] font-medium text-[#5F6368] dark:text-[#9AA0A6]">
                        Password strength: {pwStrength.label}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {mode === 'signup' && (
                <label className="flex items-start gap-2.5 text-xs text-[#5F6368] dark:text-[#9AA0A6] cursor-pointer pt-0.5">
                  <input
                    type="checkbox"
                    checked={agreedTerms}
                    onChange={(e) => setAgreedTerms(e.target.checked)}
                    className="mt-0.5 accent-[#2563EB]"
                  />
                  <span>
                    I agree to DeutschMate&apos;s Terms of Service and GDPR Privacy Notice.
                  </span>
                </label>
              )}

              <button
                type="submit"
                disabled={isSigningIn}
                aria-busy={isSigningIn && activeAuthAction === 'email'}
                className="w-full py-2.5 px-5 rounded-full brand-gradient disabled:opacity-60 text-white text-sm font-semibold transition-opacity hover:opacity-95 flex items-center justify-center gap-2 shadow-xs"
              >
                {isSigningIn && activeAuthAction === 'email' && (
                  <Loader2 className="w-4 h-4 animate-spin" />
                )}
                {isSigningIn && activeAuthAction === 'email'
                  ? mode === 'signup'
                    ? 'Creating account...'
                    : mode === 'login'
                      ? 'Signing in...'
                      : 'Sending reset link...'
                  : mode === 'signup'
                    ? 'Create Free Account'
                    : mode === 'login'
                      ? 'Sign In with Email'
                      : 'Send Reset Email'}
              </button>

              {mode === 'forgot' ? (
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    clearFeedback();
                  }}
                  className="w-full py-2 text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6] hover:underline"
                >
                  Back to Sign In
                </button>
              ) : (
                <div className="text-center text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                  {mode === 'signup' ? (
                    <>
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setMode('login');
                          clearFeedback();
                        }}
                        className="font-semibold text-[#1D4ED8] dark:text-[#7DD3FC] hover:underline"
                      >
                        Sign In
                      </button>
                    </>
                  ) : (
                    <>
                      New to DeutschMate?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setMode('signup');
                          clearFeedback();
                        }}
                        className="font-semibold text-[#1D4ED8] dark:text-[#7DD3FC] hover:underline"
                      >
                        Create Account
                      </button>
                    </>
                  )}
                </div>
              )}
            </form>
          ) : (
            <form noValidate onSubmit={(e) => void handlePhoneSubmit(e)} className="space-y-3.5">
              {!phoneOtpSentTo ? (
                <>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-[#5F6368] dark:text-[#E3E3E3]">
                      Display Name (Optional)
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[#5F6368] dark:text-[#9AA0A6] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={phoneName}
                        onChange={(e) => setPhoneName(e.target.value)}
                        placeholder="e.g. Arjun Menon"
                        className="w-full pl-10 pr-4 py-2.5 rounded-full border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#131314] text-sm text-[#1F1F1F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/35 focus:border-[#2563EB]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <label className="block text-xs font-semibold text-[#5F6368] dark:text-[#E3E3E3]">
                        Mobile Number (with Country Code)
                      </label>
                      <div className="flex items-center gap-1">
                        {COUNTRY_CODES.map((c) => (
                          <button
                            key={c.code}
                            type="button"
                            onClick={() => setPhoneInput(`${c.code} `)}
                            className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F1F3F4] dark:bg-[#282A2C] text-[#5F6368] dark:text-[#E3E3E3] hover:text-[#2563EB] dark:hover:text-[#7DD3FC]"
                          >
                            {c.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-[#5F6368] dark:text-[#9AA0A6] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        value={phoneInput}
                        onChange={(e) => setPhoneInput(e.target.value)}
                        placeholder="+49 170 1234567"
                        aria-label="Mobile Number"
                        className="w-full pl-10 pr-4 py-2.5 rounded-full border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#131314] text-sm font-mono text-[#1F1F1F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/35 focus:border-[#2563EB]"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-[#5F6368] dark:text-[#E3E3E3]">
                    6-Digit SMS Verification Code
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/[^\d]/g, ''))}
                    placeholder="123456"
                    aria-label="SMS verification code"
                    className="w-full px-4 py-2.5 rounded-full border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#131314] text-center text-base font-mono font-bold tracking-widest text-[#1F1F1F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/35 focus:border-[#2563EB]"
                  />
                  <div className="flex items-center justify-between text-xs pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onCancelPhoneOtp();
                        setOtpCode('');
                        clearFeedback();
                      }}
                      className="font-semibold text-[#5F6368] dark:text-[#9AA0A6] hover:underline"
                    >
                      Change number
                    </button>
                    <button
                      type="button"
                      disabled={isSigningIn}
                      onClick={() =>
                        void onSendPhoneOtp(
                          normalizeE164PhoneNumber(phoneInput),
                          PHONE_RECAPTCHA_CONTAINER_ID,
                        )
                      }
                      className="font-semibold text-[#1D4ED8] dark:text-[#7DD3FC] hover:underline disabled:opacity-50"
                    >
                      Resend code
                    </button>
                  </div>
                </div>
              )}

              <div id={PHONE_RECAPTCHA_CONTAINER_ID} />

              <button
                type="submit"
                disabled={isSigningIn}
                aria-busy={isSigningIn && activeAuthAction === 'phone'}
                className="w-full py-2.5 px-5 rounded-full brand-gradient disabled:opacity-60 text-white text-sm font-semibold transition-opacity hover:opacity-95 flex items-center justify-center gap-2 shadow-xs"
              >
                {isSigningIn && activeAuthAction === 'phone' && (
                  <Loader2 className="w-4 h-4 animate-spin" />
                )}
                {isSigningIn && activeAuthAction === 'phone'
                  ? phoneOtpSentTo
                    ? 'Verifying code...'
                    : 'Sending code...'
                  : phoneOtpSentTo
                    ? 'Verify Code & Sign In'
                    : 'Send Verification Code (SMS)'}
              </button>
            </form>
          )}

          {mode !== 'forgot' && (
            <>
              <div className="relative flex items-center py-1">
                <div className="flex-1 border-t border-slate-200 dark:border-[#39393A]" />
                <span className="px-3 text-[11px] font-semibold uppercase tracking-wider text-[#5F6368] dark:text-[#9AA0A6]">
                  Or continue with
                </span>
                <div className="flex-1 border-t border-slate-200 dark:border-[#39393A]" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={isSigningIn}
                  aria-busy={isSigningIn && activeAuthAction === 'google'}
                  onClick={onGoogleSignIn}
                  className="w-full min-h-[44px] py-2.5 px-4 rounded-full bg-white dark:bg-[#282A2C] hover:bg-slate-50 dark:hover:bg-[#39393A] border border-slate-200 dark:border-[#39393A] disabled:opacity-60 text-[#1F1F1F] dark:text-[#E3E3E3] text-xs font-semibold transition-colors flex items-center justify-center gap-2"
                >
                  {isSigningIn && activeAuthAction === 'google' ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#2563EB]" />
                  ) : (
                    <GoogleIcon />
                  )}
                  Continue with Google
                </button>

                <button
                  type="button"
                  disabled={isSigningIn}
                  aria-busy={isSigningIn && activeAuthAction === 'apple'}
                  onClick={onAppleSignIn}
                  className="w-full min-h-[44px] py-2.5 px-4 rounded-full bg-[#131314] dark:bg-white hover:opacity-90 border border-[#131314] dark:border-white disabled:opacity-60 text-white dark:text-[#131314] text-xs font-semibold transition-opacity flex items-center justify-center gap-2"
                >
                  {isSigningIn && activeAuthAction === 'apple' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <AppleIcon />
                  )}
                  Continue with Apple (iOS)
                </button>
              </div>
            </>
          )}
          </div>
        </div>
      </div>
    </div>
  );
}
