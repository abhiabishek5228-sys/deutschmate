import { useEffect, useState } from 'react';

export type TutorPersona = 'klara' | 'hannah';

interface TutorAvatarCharacterProps {
  persona: TutorPersona;
  isSpeaking?: boolean;
  isListening?: boolean;
  isThinking?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showStatusPill?: boolean;
}

export function TutorAvatarCharacter({
  persona,
  isSpeaking = false,
  isListening = false,
  isThinking = false,
  size = 'lg',
  showStatusPill = true,
}: TutorAvatarCharacterProps) {
  const [viseme, setViseme] = useState<0 | 1 | 2 | 3>(0);
  const [isBlinking, setIsBlinking] = useState(false);

  useEffect(() => {
    if (!isSpeaking) {
      setViseme(0);
      return;
    }
    const id = window.setInterval(() => {
      setViseme((prev) => ((prev + 1) % 4) as 0 | 1 | 2 | 3);
    }, 130);
    return () => window.clearInterval(id);
  }, [isSpeaking]);

  useEffect(() => {
    let blinkTimeout: number | undefined;
    const intervalId = window.setInterval(() => {
      setIsBlinking(true);
      blinkTimeout = window.setTimeout(() => setIsBlinking(false), 140);
    }, 3400);
    return () => {
      window.clearInterval(intervalId);
      if (blinkTimeout) window.clearTimeout(blinkTimeout);
    };
  }, []);

  const isHannah = persona === 'hannah';
  const sizeClass =
    size === 'sm'
      ? 'w-14 h-14'
      : size === 'md'
        ? 'w-20 h-20'
        : 'w-32 h-32 sm:w-36 sm:h-36';

  const renderMouth = () => {
    const lipStroke = isHannah ? '#6D28D9' : '#7C2D12';
    const innerFill = isHannah ? '#831843' : '#991B1B';
    if (!isSpeaking || viseme === 0) {
      return (
        <path
          d="M52 62 Q60 68 68 62"
          fill="none"
          stroke={lipStroke}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      );
    }
    if (viseme === 1) {
      return (
        <ellipse
          cx="60"
          cy="64"
          rx="4.2"
          ry="3.4"
          fill={innerFill}
          stroke={lipStroke}
          strokeWidth="1.4"
        />
      );
    }
    if (viseme === 2) {
      return (
        <>
          <path d="M51 62 Q60 72 69 62 Z" fill={innerFill} stroke={lipStroke} strokeWidth="1.6" />
          <path d="M54 62.5 H66" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
        </>
      );
    }
    return (
      <ellipse
        cx="60"
        cy="64"
        rx="5.5"
        ry="2.2"
        fill={innerFill}
        stroke={lipStroke}
        strokeWidth="1.5"
      />
    );
  };

  const ringClass = isSpeaking
    ? 'brand-gradient shadow-lg shadow-[#2563EB]/30 scale-[1.04]'
    : isListening
      ? 'bg-gradient-to-tr from-[#6DD58C] via-[#F59E0B] to-[#2563EB] shadow-md shadow-[#2563EB]/25 scale-[1.02]'
      : isThinking
        ? 'bg-gradient-to-tr from-[#F59E0B] to-[#2563EB] shadow-sm animate-pulse'
        : isHannah
          ? 'bg-gradient-to-tr from-[#2563EB]/80 via-[#7C3AED]/80 to-[#0EA5E9]/80'
          : 'bg-gradient-to-tr from-[#0EA5E9]/75 via-[#2563EB]/75 to-[#F59E0B]/75';

  return (
    <div className="relative flex flex-col items-center shrink-0">
      {showStatusPill && (
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-[10px] font-bold tracking-wider uppercase text-[#1F1F1F] dark:text-[#E3E3E3] mb-2.5">
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              isSpeaking
                ? 'bg-[#2563EB] animate-ping'
                : isListening
                  ? 'bg-[#6DD58C] animate-ping'
                  : 'bg-[#F59E0B]'
            }`}
          />
          {isSpeaking
            ? `${isHannah ? 'Hannah' : 'Klara'} • Speaking`
            : isListening
              ? 'Listening Live'
              : isThinking
                ? 'Thinking...'
                : isHannah
                  ? '4-Case Tutor'
                  : 'Live AI Avatar'}
        </div>
      )}

      <div className={`relative ${sizeClass} rounded-full p-1 transition-all duration-300 ${ringClass}`}>
        <div className="w-full h-full rounded-full overflow-hidden bg-[#FDF6EC] dark:bg-[#1E1F20] flex items-center justify-center relative">
          <svg
            viewBox="0 0 120 120"
            className="w-full h-full animate-klara-breathe"
            aria-label={isHannah ? 'Hannah German Grammar Tutor' : 'Klara Live AI Avatar'}
          >
            <rect width="120" height="120" fill={isHannah ? '#E0F2FE' : '#FDE6C4'} />
            <circle
              cx="96"
              cy="24"
              r="14"
              fill={isHannah ? '#BAE6FD' : '#FFF7EB'}
              opacity="0.7"
            />
            {/* Hair back */}
            <ellipse cx="60" cy="48" rx="30" ry="32" fill={isHannah ? '#3B2314' : '#8C5332'} />
            {!isHannah && <circle cx="60" cy="20" r="12" fill="#8C5332" />}
            {/* Neck & outfit */}
            <rect x="51" y="72" width="18" height="16" rx="6" fill="#F5C6A5" />
            <path
              d="M24 120 C24 92 42 86 60 86 C78 86 96 92 96 120 Z"
              fill={isHannah ? '#1E293B' : '#FFFFFF'}
            />
            {isHannah ? (
              <>
                <path d="M46 86 L60 106 L74 86 Z" fill="#E0F2FE" />
                <path d="M36 90 L48 120 M84 90 L72 120" stroke="#2563EB" strokeWidth="2.5" />
              </>
            ) : (
              <>
                <path d="M36 92 L84 92 L88 120 L32 120 Z" fill="#C49A6C" />
                <path d="M44 92 L44 120 M76 92 L76 120" stroke="#A0784E" strokeWidth="2.5" />
              </>
            )}
            {/* Face */}
            <ellipse cx="60" cy="52" rx="22" ry="25" fill="#F8D2B4" />
            {/* Eyebrows */}
            <path
              d={isSpeaking ? 'M46 44.5 Q51 42.5 56 44.5' : 'M46 46 Q51 44.5 56 46'}
              fill="none"
              stroke={isHannah ? '#2D1A0E' : '#6D3D22'}
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d={isSpeaking ? 'M64 44.5 Q69 42.5 74 44.5' : 'M64 46 Q69 44.5 74 46'}
              fill="none"
              stroke={isHannah ? '#2D1A0E' : '#6D3D22'}
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            {/* Hair bangs */}
            <path
              d={
                isHannah
                  ? 'M37 47 C41 27 79 27 83 47 C74 34 62 34 55 40 C48 35 42 40 37 47 Z'
                  : 'M37 46 C40 28 80 28 83 46 C74 37 64 36 60 41 C54 36 45 38 37 46 Z'
              }
              fill={isHannah ? '#3B2314' : '#8C5332'}
            />
            {/* Eyes with natural blink */}
            {isBlinking ? (
              <>
                <path d="M47 52 Q51 54 55 52" fill="none" stroke="#1F2937" strokeWidth="2" strokeLinecap="round" />
                <path d="M65 52 Q69 54 73 52" fill="none" stroke="#1F2937" strokeWidth="2" strokeLinecap="round" />
              </>
            ) : (
              <>
                <ellipse cx="51" cy="52" rx="2.7" ry="3.2" fill="#1F2937" />
                <ellipse cx="69" cy="52" rx="2.7" ry="3.2" fill="#1F2937" />
                <circle cx="52" cy="51" r="0.95" fill="#FFFFFF" />
                <circle cx="70" cy="51" r="0.95" fill="#FFFFFF" />
              </>
            )}
            {/* Stylish Tutor glasses on Hannah */}
            {isHannah && (
              <>
                <circle cx="51" cy="52" r="6.8" fill="none" stroke="#334155" strokeWidth="1.4" />
                <circle cx="69" cy="52" r="6.8" fill="none" stroke="#334155" strokeWidth="1.4" />
                <line x1="57.8" y1="52" x2="62.2" y2="52" stroke="#334155" strokeWidth="1.4" />
              </>
            )}
            {/* Cheeks */}
            <ellipse cx="44" cy="59" rx="4" ry="2.2" fill="#F29C85" opacity="0.5" />
            <ellipse cx="76" cy="59" rx="4" ry="2.2" fill="#F29C85" opacity="0.5" />
            {/* Dynamic Lip-Sync Mouth */}
            {renderMouth()}
          </svg>
        </div>

        {size === 'lg' && (
          <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-[#1F1F1F] dark:bg-[#282A2C] border border-slate-700 dark:border-[#39393A] text-white text-[11px] font-bold shadow-xs whitespace-nowrap">
            {isHannah ? 'DE · Hannah Tutor' : 'DE · Klara Live'}
          </span>
        )}
      </div>

      {showStatusPill && size !== 'sm' && (
        <div className="mt-3 flex items-center justify-center gap-2 text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6] min-h-5">
          {isSpeaking ? (
            <>
              <span className="text-[#1D4ED8] dark:text-[#7DD3FC]">
                {isHannah ? 'Hannah is speaking...' : 'Klara is speaking German...'}
              </span>
              <span className="inline-flex items-end gap-0.5 h-4" aria-hidden="true">
                <span className="w-1 h-4 bg-[#2563EB] rounded-full origin-bottom animate-klara-wave-1" />
                <span className="w-1 h-4 bg-[#F59E0B] rounded-full origin-bottom animate-klara-wave-2" />
                <span className="w-1 h-4 bg-[#7C3AED] rounded-full origin-bottom animate-klara-wave-3" />
                <span className="w-1 h-4 bg-[#2563EB] rounded-full origin-bottom animate-klara-wave-2" />
              </span>
            </>
          ) : isListening ? (
            <span className="text-emerald-600 dark:text-[#6DD58C]">Listening to your voice...</span>
          ) : isThinking ? (
            <span className="text-[#B45309] dark:text-[#FCD34D]">
              {isHannah ? 'Hannah is preparing feedback...' : 'Klara is preparing her German reply...'}
            </span>
          ) : null}
        </div>
      )}
    </div>
  );
}
