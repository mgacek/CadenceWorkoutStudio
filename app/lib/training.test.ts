import assert from 'node:assert/strict';
import test from 'node:test';
import { summarizeWeek } from './training.ts';

test('summarizeWeek includes only the current Monday-Sunday window', () => {
  const summary = summarizeWeek([
    { activity_date: '2026-08-25', training_load: 117 },
    { activity_date: '2026-08-24', training_load: 49 },
    { activity_date: '2026-08-23', training_load: 206 },
    { activity_date: '2026-08-22', training_load: 86 },
  ], new Date('2026-08-26T12:00:00-05:00'));

  assert.equal(summary.startDate, '2026-08-24');
  assert.equal(summary.endDate, '2026-08-30');
  assert.equal(summary.totalLoad, 166);
  assert.deepEqual(summary.dailyLoads, [49, 117, 0, 0, 0, 0, 0]);
});

test('summarizeWeek handles a Sunday without rolling into the next week', () => {
  const summary = summarizeWeek([
    { activity_date: '2026-08-30', training_load: 75 },
    { activity_date: '2026-08-31', training_load: 400 },
  ], new Date('2026-08-30T08:00:00-05:00'));

  assert.equal(summary.startDate, '2026-08-24');
  assert.equal(summary.endDate, '2026-08-30');
  assert.equal(summary.totalLoad, 75);
});
