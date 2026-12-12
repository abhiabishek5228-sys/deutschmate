import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle,
  GraduationCap,
  Languages,
  Mic,
  Rocket,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface StudentOnboardingWalkthroughViewProps {
  onComplete: () => void;
}

const SLIDES = [
  {
    tag: 'STUDIO 1 OF 5 · CURRICULUM',
    title: 'Structured A1–C2 Curriculum & 30-Letter Alphabet',
    description:
      'Follow day-by-day German tracks (45 days for A1, 55 days for A2, plus B1–C2 tracks) starting with the 30-letter German alphabet and numbers 0–20.',
    highlights: [
      'Covers A–Z plus Ä, Ö, Ü, and ß with spoken audio',
      'Sequential day lock with optional Preview Mode unlock',
    ],
    icon: GraduationCap,
    accent: 'text-[#2563EB] bg-[#2563EB]/15 border-[#2563EB]/40',
  },
  {
    tag: 'STUDIO 2 OF 5 · LIVE VOICE',
    title: 'Klara Live AI Conversation & Hannah Grammar Tutor',
    description:
      'Practice speaking and chatting in German with Klara using fast streaming responses and sentence-by-sentence voice playback, plus Hannah for the 4 grammatical cases.',
    highlights: [
      'Real-life coffee shop, travel & interview roleplays',
      'Nominativ, Akkusativ, Dativ & Genitiv article matrices',
    ],
    icon: Sparkles,
    accent: 'text-emerald-600 bg-emerald-500/15 border-emerald-500/40',
  },
  {
    tag: 'STUDIO 3 OF 5 · WORTSCHATZ',
    title: 'Vocabulary Book & Offline IndexedDB Sync',
    description:
      'Master der/die/das nouns, verbs, and daily phrases with speed controls, single-word AI auto-fill, and ChatGPT bulk paste import, fully available offline.',
    highlights: [
      'IndexedDB offline vocabulary caching',
      'Needs Practice filters & Firebase Firestore cloud backup',
    ],
    icon: BookOpen,
    accent: 'text-[#7C3AED] dark:text-[#C4B5FD] bg-[#7C3AED]/15 border-[#7C3AED]/40',
  },
  {
    tag: 'STUDIO 4 OF 5 · VOICE STUDIO',
    title: 'Pronunciation Practice & Fun Zone Mini-Games',
    description:
      'Record your German voice with live waveform feedback, and stay motivated with 8 mini-games, rhythmic German songs, XP points, and daily challenges.',
    highlights: [
      'Adjustable 0.7x / 1.0x / 1.15x German reference speed',
      'Word Match, Scramble, Der/Die/Das & Memory Cards',
    ],
    icon: Mic,
    accent: 'text-[#0284C7] dark:text-[#38BDF8] bg-[#0EA5E9]/15 border-[#0EA5E9]/40',
  },
  {
    tag: 'STUDIO 5 OF 5 · COMMUNITY & DOUBTS',
    title: 'Friends Zone Chat & AI Doubt Assistant',
    description:
      'Practice German together in anonymous study group chats and get instant ChatGPT-style help in English, German, or Malayalam whenever you are stuck.',
    highlights: [
      '100% privacy via GermanLearner_XXX handles',
      'AI Study Assistant chatbot inside lessons & grammar',
    ],
    icon: Languages,
    accent: 'text-amber-600 bg-amber-500/15 border-amber-500/40',
  },
];

export function StudentOnboardingWalkthroughView({
  onComplete,
}: StudentOnboardingWalkthroughViewProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const slide = SLIDES[currentIndex];
  const Icon = slide.icon;
  const isLast = currentIndex === SLIDES.length - 1;

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#131314] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-xl bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl shadow-xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <BrandLogo size="md" />
          <button
            type="button"
            onClick={onComplete}
            className="min-h-[40px] px-3 rounded-full text-xs font-bold text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#1F1F1F] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#282A2C] transition-colors"
          >
            Skip Tour
          </button>
        </div>

        {/* Progress bar */}
        <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-[#282A2C] overflow-hidden">
          <div
            className="h-full brand-gradient transition-all duration-300"
            style={{ width: `${((currentIndex + 1) / SLIDES.length) * 100}%` }}
          />
        </div>

        <div className="space-y-6 py-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-extrabold border bg-slate-100 dark:bg-[#282A2C] text-[#2563EB] dark:text-[#7DD3FC]">
            {slide.tag}
          </div>

          <div className="flex items-center gap-4">
            <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center shrink-0 ${slide.accent}`}>
              <Icon className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#1F1F1F] dark:text-white leading-tight">
                {slide.title}
              </h2>
            </div>
          </div>

          <p className="text-sm text-[#5F6368] dark:text-[#9AA0A6] leading-relaxed">
            {slide.description}
          </p>

          <div className="space-y-2.5 pt-2">
            {slide.highlights.map((item, idx) => (
              <div key={idx} className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]">
                <CheckCircle className="w-4 h-4 text-[#2563EB] dark:text-[#7DD3FC] shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-[#39393A]">
          <div className="flex items-center gap-1.5">
            {SLIDES.map((_, idx) => (
              <div
                key={idx}
                className={`h-2 rounded-full transition-all ${
                  idx === currentIndex ? 'w-6 bg-[#2563EB]' : 'w-2 bg-slate-200 dark:bg-[#282A2C]'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {currentIndex > 0 && (
              <button
                type="button"
                onClick={() => setCurrentIndex((c) => c - 1)}
                className="min-h-[44px] py-2.5 px-4 rounded-full border border-slate-200 dark:border-[#39393A] text-xs font-bold text-[#1F1F1F] dark:text-white"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isLast) {
                  onComplete();
                } else {
                  setCurrentIndex((c) => c + 1);
                }
              }}
              className="min-h-[44px] py-2.5 px-5 sm:px-6 rounded-full brand-gradient text-white text-xs sm:text-sm font-bold shadow-md flex items-center gap-2 hover:opacity-95"
            >
              {isLast ? (
                <>
                  <Rocket className="w-4 h-4" /> Get Started
                </>
              ) : (
                <>
                  Next Feature <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
