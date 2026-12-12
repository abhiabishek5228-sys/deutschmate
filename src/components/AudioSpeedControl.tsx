import { useEffect, useState } from 'react';
import { Volume2 } from 'lucide-react';
import {
  SPEECH_SPEED_PRESETS,
  subscribeSpeechStatus,
  type SpeechStatusNotice,
} from '../lib/audioRecorder';

interface AudioSpeedControlProps {
  rate: number;
  onChangeRate: (rate: number) => void;
  compact?: boolean;
  label?: string;
}

export function AudioSpeedControl({
  rate,
  onChangeRate,
  compact = false,
  label = 'Voice Pace',
}: AudioSpeedControlProps) {
  return (
    <div
      className="inline-flex items-center gap-1 rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] p-0.5"
      role="group"
      aria-label="Audio playback speed"
    >
      {!compact && (
        <span className="pl-2 pr-1 text-[11px] font-semibold text-[#5F6368] dark:text-[#9AA0A6] hidden sm:inline">
          {label}:
        </span>
      )}
      {SPEECH_SPEED_PRESETS.map((preset) => {
        const active = Math.abs(rate - preset.rate) < 0.08;
        return (
          <button
            key={preset.rate}
            type="button"
            onClick={() => onChangeRate(preset.rate)}
            aria-pressed={active}
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
              active
                ? 'bg-white dark:bg-[#1E1F20] text-[#1D4ED8] dark:text-[#7DD3FC] shadow-2xs'
                : 'text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#1F1F1F] dark:hover:text-white'
            }`}
          >
            {compact ? preset.shortLabel : `${preset.label} ${preset.shortLabel}`}
          </button>
        );
      })}
    </div>
  );
}

export function SpeechStatusBanner() {
  const [notice, setNotice] = useState<SpeechStatusNotice | null>(null);

  useEffect(() => {
    let hideTimer: ReturnType<typeof setTimeout> | null = null;
    const unsub = subscribeSpeechStatus((next) => {
      if (hideTimer) clearTimeout(hideTimer);
      setNotice(next);
      if (next) {
        hideTimer = setTimeout(() => setNotice(null), 4000);
      }
    });
    return () => {
      if (hideTimer) clearTimeout(hideTimer);
      unsub();
    };
  }, []);

  if (!notice) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-2xl text-xs font-medium border ${
        notice.level === 'warning'
          ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200'
          : 'bg-[#2563EB]/10 dark:bg-[#2563EB]/20 border-[#2563EB]/30 text-[#1D4ED8] dark:text-[#7DD3FC]'
      }`}
    >
      <Volume2 className="w-3.5 h-3.5 shrink-0" />
      <span>{notice.message}</span>
    </div>
  );
}
