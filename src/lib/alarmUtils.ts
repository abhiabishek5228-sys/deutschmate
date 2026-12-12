export interface DailyPracticeSchedule {
  enabled: boolean;
  dailyMinutes: number; // enforced >= 120 (minimum 2 hours/day)
  fixedTimeHHMM: string; // 24h "HH:MM", e.g. "19:00"
  lastTriggeredDate: string; // "YYYY-MM-DD"
}

export const MIN_DAILY_PRACTICE_MINUTES = 120;

export const DEFAULT_PRACTICE_SCHEDULE: DailyPracticeSchedule = {
  enabled: false,
  dailyMinutes: MIN_DAILY_PRACTICE_MINUTES,
  fixedTimeHHMM: '19:00',
  lastTriggeredDate: '',
};

export function normalizePracticeMinutes(minutes: number): number {
  if (!Number.isFinite(minutes)) return MIN_DAILY_PRACTICE_MINUTES;
  return Math.min(480, Math.max(MIN_DAILY_PRACTICE_MINUTES, Math.round(minutes)));
}

export function formatDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatTimeHHMM(now: Date = new Date()): string {
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function shouldTriggerPracticeAlarm(
  schedule: DailyPracticeSchedule,
  now: Date = new Date(),
): boolean {
  if (!schedule.enabled) return false;
  const target = schedule.fixedTimeHHMM?.trim();
  if (!/^\d{2}:\d{2}$/.test(target)) return false;

  const todayKey = formatDateKey(now);
  if (schedule.lastTriggeredDate === todayKey) {
    return false;
  }

  return formatTimeHHMM(now) === target;
}

export function getScheduleStorageKey(uid: string): string {
  return `deutschmate_daily_schedule_v1_${uid}`;
}

export function loadPracticeSchedule(uid: string): DailyPracticeSchedule {
  try {
    const raw = localStorage.getItem(getScheduleStorageKey(uid));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DailyPracticeSchedule>;
      return {
        enabled: Boolean(parsed.enabled),
        dailyMinutes: normalizePracticeMinutes(Number(parsed.dailyMinutes ?? MIN_DAILY_PRACTICE_MINUTES)),
        fixedTimeHHMM:
          typeof parsed.fixedTimeHHMM === 'string' && /^\d{2}:\d{2}$/.test(parsed.fixedTimeHHMM)
            ? parsed.fixedTimeHHMM
            : '19:00',
        lastTriggeredDate: typeof parsed.lastTriggeredDate === 'string' ? parsed.lastTriggeredDate : '',
      };
    }
  } catch {
    // Ignore storage error
  }
  return { ...DEFAULT_PRACTICE_SCHEDULE };
}

export function savePracticeSchedule(uid: string, schedule: DailyPracticeSchedule): void {
  try {
    localStorage.setItem(
      getScheduleStorageKey(uid),
      JSON.stringify({
        ...schedule,
        dailyMinutes: normalizePracticeMinutes(schedule.dailyMinutes),
      }),
    );
  } catch {
    // Ignore quota failure
  }
}

export function playPracticeAlarmChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.16;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.16, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.36);
    });
    window.setTimeout(() => {
      void ctx.close().catch(() => undefined);
    }, 1500);
  } catch {
    // Web Audio may be blocked until user interaction
  }
}
