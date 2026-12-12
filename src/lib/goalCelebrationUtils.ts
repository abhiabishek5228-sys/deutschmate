export function isDailyGoalComplete(currentStudyMinutes: number, dailyGoalMinutes: number): boolean {
  const safeGoal = Math.max(1, dailyGoalMinutes);
  return currentStudyMinutes >= safeGoal;
}

export function shouldTriggerDailyGoalCelebration(params: {
  isAuthenticated: boolean;
  currentStudyMinutes: number;
  dailyGoalMinutes: number;
  dateKey: string;
  celebratedDateKey: string | null;
}): boolean {
  if (!params.isAuthenticated) return false;
  if (!isDailyGoalComplete(params.currentStudyMinutes, params.dailyGoalMinutes)) return false;
  return params.celebratedDateKey !== params.dateKey;
}
