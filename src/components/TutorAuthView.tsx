import { useState } from 'react';
import { Award, CheckCircle2, Lock, Mail, ShieldAlert, User, XCircle } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface TutorAuthViewProps {
  onTutorSignIn: (email: string, password: string) => Promise<void>;
  onTutorSignUp: (params: {
    name: string;
    email: string;
    password: string;
    cefrLevel: string;
    credentialNote: string;
  }) => Promise<void>;
  onBackToWelcome: () => void;
  isSigningIn: boolean;
  authError: string | null;
  authNotice: string | null;
}

export function TutorAuthView({
  onTutorSignIn,
  onTutorSignUp,
  onBackToWelcome,
  isSigningIn,
  authError,
  authNotice,
}: TutorAuthViewProps) {
  const [isSignUp, setIsSignUp] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedLevel, setSelectedLevel] = useState<'B2' | 'C1' | 'C2' | 'A1' | 'A2' | 'B1'>('B2');
  const [credentialNote, setCredentialNote] = useState('');
  const [confirmedB2Pass, setConfirmedB2Pass] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const isEligible = ['B2', 'C1', 'C2'].includes(selectedLevel);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (isSignUp) {
      if (!isEligible) {
        setLocalError('Minimum CEFR B2 level (B2, C1, or C2) is required to register as a Tutor on DeutschMate.');
        return;
      }
      if (!confirmedB2Pass) {
        setLocalError('Please confirm that you have passed at least CEFR B2 in German.');
        return;
      }
      if (name.trim().length < 2) {
        setLocalError('Please enter your tutor display name.');
        return;
      }
    }

    if (!email.trim() || !email.includes('@')) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters.');
      return;
    }

    if (isSignUp) {
      await onTutorSignUp({
        name: name.trim(),
        email: email.trim(),
        password,
        cefrLevel: selectedLevel,
        credentialNote: credentialNote.trim() || `Goethe-Zertifikat ${selectedLevel} Verified`,
      });
    } else {
      await onTutorSignIn(email.trim(), password);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#131314] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-lg bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl shadow-xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BrandLogo size="md" />
            <div className="text-sm font-bold text-[#1F1F1F] dark:text-white">
              Tutor Portal (B2+)
            </div>
          </div>
          <button
            type="button"
            onClick={onBackToWelcome}
            className="min-h-[40px] px-3 rounded-full text-xs font-bold text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#1F1F1F] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#282A2C] transition-colors"
          >
            ← Back
          </button>
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold bg-[#7C3AED]/12 text-[#6D28D9] dark:text-[#C4B5FD]">
            <Award className="w-3.5 h-3.5" />
            MINIMUM CEFR B2 QUALIFICATION REQUIRED
          </div>
          <h1 className="text-2xl font-extrabold text-[#1F1F1F] dark:text-white">
            {isSignUp ? 'Tutor Registration (B2+)' : 'Tutor Sign In'}
          </h1>
          <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
            {isSignUp
              ? 'Only learners/speakers who have passed CEFR B2, C1, or C2 can create a verified tutor profile.'
              : 'Sign in to access your Tutor Dashboard, student bookings, and earnings payout ledger.'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-[#F1F3F4] dark:bg-[#131314]">
          <button
            type="button"
            onClick={() => {
              setIsSignUp(true);
              setLocalError(null);
            }}
            className={`min-h-[40px] py-2 text-xs font-bold rounded-full transition-colors ${
              isSignUp ? 'brand-gradient text-white shadow-xs' : 'text-[#5F6368] dark:text-[#9AA0A6]'
            }`}
          >
            Tutor Sign Up
          </button>
          <button
            type="button"
            onClick={() => {
              setIsSignUp(false);
              setLocalError(null);
            }}
            className={`min-h-[40px] py-2 text-xs font-bold rounded-full transition-colors ${
              !isSignUp ? 'bg-[#2563EB] text-white shadow-xs' : 'text-[#5F6368] dark:text-[#9AA0A6]'
            }`}
          >
            Tutor Login
          </button>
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

        <form noValidate onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {isSignUp && (
            <>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#5F6368] dark:text-[#E3E3E3]">
                  Tutor Display Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#5F6368] dark:text-[#9AA0A6] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Anjana"
                    className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-full border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#131314] text-sm text-[#1F1F1F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/35 focus:border-[#2563EB]"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#1F1F1F] dark:text-white">
                  Highest German CEFR Level Passed
                </label>
                <div className="grid grid-cols-6 gap-1.5">
                  {(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const).map((lvl) => {
                    const eligible = ['B2', 'C1', 'C2'].includes(lvl);
                    const active = selectedLevel === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setSelectedLevel(lvl)}
                        className={`min-h-[42px] p-2 rounded-xl border text-center transition-colors ${
                          active
                            ? eligible
                              ? 'border-emerald-600 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold'
                              : 'border-red-600 bg-red-500/15 text-red-700 dark:text-red-300 font-bold'
                            : 'border-slate-200 dark:border-[#39393A] text-[#5F6368] dark:text-[#9AA0A6]'
                        }`}
                      >
                        <div className="text-xs font-extrabold">{lvl}</div>
                      </button>
                    );
                  })}
                </div>

                <div
                  className={`p-3 rounded-2xl border text-xs font-semibold flex items-start gap-2.5 ${
                    isEligible
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                      : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
                  }`}
                >
                  {isEligible ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>Level {selectedLevel} is eligible for DeutschMate Tutor registration.</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      <span>Level {selectedLevel} is below B2 requirement. Tutors must pass B2, C1, or C2.</span>
                    </>
                  )}
                </div>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#5F6368] dark:text-[#9AA0A6] cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmedB2Pass}
                  onChange={(e) => setConfirmedB2Pass(e.target.checked)}
                  className="mt-0.5 accent-[#2563EB]"
                />
                <span>
                  I confirm I have passed at least CEFR B2 in German and agree to professional conduct guidelines.
                </span>
              </label>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#5F6368] dark:text-[#E3E3E3]">
                  Certificate / Credential Note (Optional)
                </label>
                <input
                  type="text"
                  value={credentialNote}
                  onChange={(e) => setCredentialNote(e.target.value)}
                  placeholder="e.g. Goethe-Zertifikat B2 Verified"
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-full border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#131314] text-xs text-[#1F1F1F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/35 focus:border-[#2563EB]"
                />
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
                placeholder="tutor@example.com"
                className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-full border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#131314] text-sm text-[#1F1F1F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/35 focus:border-[#2563EB]"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[#5F6368] dark:text-[#E3E3E3]">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#5F6368] dark:text-[#9AA0A6] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-full border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#131314] text-sm text-[#1F1F1F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/35 focus:border-[#2563EB]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSigningIn || (isSignUp && !isEligible)}
            className="w-full min-h-[48px] py-3 px-6 rounded-full brand-gradient hover:opacity-95 disabled:opacity-50 text-white text-sm font-bold shadow-md transition-opacity"
          >
            {isSigningIn
              ? 'Please wait...'
              : isSignUp
                ? `Create Tutor Account (${selectedLevel})`
                : 'Sign In as Tutor'}
          </button>
        </form>
      </div>
    </div>
  );
}
