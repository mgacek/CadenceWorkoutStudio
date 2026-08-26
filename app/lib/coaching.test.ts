import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCurrentCoachingAnalysis } from './coaching-analysis.ts';

test('current coaching narrative teaches from the latest workload', () => {
  const analysis = buildCurrentCoachingAnalysis([
    { id:'run', sport:'running', title:'Morning Run', activity_date:'2026-08-25', duration_minutes:33, training_load:0 },
    { id:'tuesday', sport:'cycling', title:'Cycling', activity_date:'2026-08-25', duration_minutes:75, training_load:117 },
    { id:'monday', sport:'cycling', title:'Cycling', activity_date:'2026-08-24', duration_minutes:76, training_load:49 },
    { id:'sunday', sport:'cycling', title:'Cycling', activity_date:'2026-08-23', duration_minutes:180, training_load:206 },
  ], { ftp:268, goal:'Raise FTP to 285 W' }, '2026-08-26');

  assert.match(analysis.narrative, /Tuesday’s 75-minute cycling session/);
  assert.match(analysis.narrative, /training load of 117/);
  assert.match(analysis.narrative, /week at 166 load/);
  assert.match(analysis.lessonBody, /recovery/i);
  assert.match(analysis.recommendation, /Recovery spin/);
});
