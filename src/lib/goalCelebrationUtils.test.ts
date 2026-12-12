import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isDailyGoalComplete,
  shouldTriggerDailyGoalCelebration,
} from './goalCelebrationUtils';

test('isDailyGoalComplete detects when minutes reach or exceed daily goal', () => {
  assert.equal(isDailyGoalComplete(0, 20), false);
  assert.equal(isDailyGoalComplete(19, 20), false);
  assert.equal(isDailyGoalComplete(20, 20), true);
  assert.equal(isDailyGoalComplete(35, 20), true);
  assert.equal(isDailyGoalComplete(1, 0), true);
});

test('shouldTriggerDailyGoalCelebration fires once per dateKey when authenticated and goal complete', () => {
  assert.equal(
    shouldTriggerDailyGoalCelebration({
      isAuthenticated: false,
      currentStudyMinutes: 25,
      dailyGoalMinutes: 20,
      dateKey: '2026-12-10',
      celebratedDateKey: null,
    }),
    false,
  );

  assert.equal(
    shouldTriggerDailyGoalCelebration({
      isAuthenticated: true,
      currentStudyMinutes: 15,
      dailyGoalMinutes: 20,
      dateKey: '2026-12-10',
      celebratedDateKey: null,
    }),
    false,
  );

  assert.equal(
    shouldTriggerDailyGoalCelebration({
      isAuthenticated: true,
      currentStudyMinutes: 20,
      dailyGoalMinutes: 20,
      dateKey: '2026-12-10',
      celebratedDateKey: null,
    }),
    true,
  );

  assert.equal(
    shouldTriggerDailyGoalCelebration({
      isAuthenticated: true,
      currentStudyMinutes: 25,
      dailyGoalMinutes: 20,
      dateKey: '2026-12-10',
      celebratedDateKey: '2026-12-10',
    }),
    false,
  );

  assert.equal(
    shouldTriggerDailyGoalCelebration({
      isAuthenticated: true,
      currentStudyMinutes: 25,
      dailyGoalMinutes: 20,
      dateKey: '2026-12-11',
      celebratedDateKey: '2026-12-10',
    }),
    true,
  );
});
