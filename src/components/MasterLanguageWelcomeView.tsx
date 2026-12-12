import { Award, Globe, GraduationCap, ShieldCheck, Sparkles } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface MasterLanguageWelcomeViewProps {
  onSelectStudent: () => void;
  onSelectTutor: () => void;
  onToggleTheme: () => void;
  isDarkMode: boolean;
}

export function MasterLanguageWelcomeView({
  onSelectStudent,
  onSelectTutor,
  onToggleTheme,
  isDarkMode,
}: MasterLanguageWelcomeViewProps) {
  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#131314] flex items-center justify-center p-4 sm:p-6 pb-[calc(1rem+env(safe-area-inset-bottom))]">
      <div className="w-full max-w-4xl bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl shadow-lg p-6 sm:p-10 space-y-8">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo size="lg" />
            <div className="min-w-0">
              <div className="text-xl font-bold tracking-tight text-[#1F1F1F] dark:text-white truncate">
                DeutschMate
              </div>
              <div className="text-xs font-medium text-[#5F6368] dark:text-[#9AA0A6] truncate">
                A1–C2 German Studio &amp; Interactive Learning
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="compact" />
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle theme"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full border border-slate-200 dark:border-[#39393A] text-[#5F6368] dark:text-[#9AA0A6] hover:bg-slate-100 dark:hover:bg-[#282A2C] transition-colors"
            >
              {isDarkMode ? <span className="text-sm">☀️</span> : <span className="text-sm">🌙</span>}
            </button>
          </div>
        </div>

        <div className="space-y-3 text-center sm:text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2563EB]/10 border border-[#2563EB]/30 text-xs font-bold text-[#1D4ED8] dark:text-[#7DD3FC]">
            <Globe className="w-3.5 h-3.5 shrink-0" />
            <span>Master German with English and Your Native Language</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#1F1F1F] dark:text-white text-balance">
            Willkommen bei DeutschMate
          </h1>
          <p className="text-sm sm:text-base text-[#5F6368] dark:text-[#9AA0A6] max-w-2xl leading-relaxed">
            Your immersive A1–C2 German studio featuring Klara Live AI conversation, Hannah 4-case grammar tutor, 38+ native explanation languages (including Malayalam), voice pronunciation practice, and Goethe/telc mock exams.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          {/* Student Path Card */}
          <div className="border border-[#2563EB]/35 bg-[#F8FAFC] dark:bg-[#131314]/60 rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-6 hover:border-[#2563EB] transition-colors">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="w-12 h-12 rounded-2xl bg-[#2563EB]/15 text-[#2563EB] dark:text-[#7DD3FC] flex items-center justify-center shrink-0">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#2563EB]/12 text-[#1D4ED8] dark:text-[#7DD3FC]">
                  LEARN A1–C2 GERMAN
                </span>
              </div>
              <div className="space-y-1">
                <h2 className="text-lg sm:text-xl font-bold text-[#1F1F1F] dark:text-white">
                  Login / Sign Up as a Student
                </h2>
                <p className="text-xs sm:text-sm text-[#5F6368] dark:text-[#9AA0A6] leading-relaxed">
                  Start your structured 45-day A1 or A2–C2 course, explore 8 mini-games in Fun Zone, practice with Klara &amp; Hannah, and master vocabulary.
                </p>
              </div>
              <ul className="space-y-2 text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]">
                <li className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#2563EB] dark:text-[#7DD3FC] shrink-0" />
                  5-screen interactive feature tour upon login
                </li>
                <li className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#0EA5E9] dark:text-[#38BDF8] shrink-0" />
                  Support for Malayalam &amp; 38+ native languages
                </li>
              </ul>
            </div>
            <button
              type="button"
              onClick={onSelectStudent}
              className="w-full min-h-[48px] py-3 px-6 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-bold shadow-md transition-colors flex items-center justify-center gap-2"
            >
              Continue as Student →
            </button>
          </div>

          {/* Tutor Path Card */}
          <div className="border border-[#7C3AED]/35 bg-[#F8FAFC] dark:bg-[#131314]/60 rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-6 hover:border-[#7C3AED] transition-colors">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="w-12 h-12 rounded-2xl bg-[#7C3AED]/15 text-[#7C3AED] dark:text-[#C4B5FD] flex items-center justify-center shrink-0">
                  <Award className="w-6 h-6" />
                </div>
                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#7C3AED]/12 text-[#6D28D9] dark:text-[#C4B5FD]">
                  MINIMUM CEFR B2 REQUIRED
                </span>
              </div>
              <div className="space-y-1">
                <h2 className="text-lg sm:text-xl font-bold text-[#1F1F1F] dark:text-white">
                  Login / Sign Up as a Tutor
                </h2>
                <p className="text-xs sm:text-sm text-[#5F6368] dark:text-[#9AA0A6] leading-relaxed">
                  For certified speakers who have passed CEFR B2, C1, or C2. Manage doubt sessions, review student writing, and track transparent earnings &amp; payouts.
                </p>
              </div>
              <ul className="space-y-2 text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]">
                <li className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#7C3AED] dark:text-[#C4B5FD] shrink-0" />
                  Mandatory CEFR B2+ verification gate
                </li>
                <li className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#0EA5E9] dark:text-[#38BDF8] shrink-0" />
                  Tutor Dashboard &amp; Payout Ledger
                </li>
              </ul>
            </div>
            <button
              type="button"
              onClick={onSelectTutor}
              className="w-full min-h-[48px] py-3 px-6 rounded-full brand-gradient hover:opacity-95 text-white text-sm font-bold shadow-md transition-opacity flex items-center justify-center gap-2"
            >
              Continue as Tutor (B2+) →
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-[#39393A] flex items-center justify-center gap-2 text-xs text-[#5F6368] dark:text-[#9AA0A6] text-center">
          <ShieldCheck className="w-4 h-4 text-[#2563EB] dark:text-[#7DD3FC] shrink-0" />
          <span>Both iOS and Android apps support offline SQLite/IndexedDB caching and secure Firebase cloud sync.</span>
        </div>
      </div>
    </div>
  );
}
