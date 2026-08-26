import assert from 'node:assert/strict';
import test from 'node:test';
import { analyzeActivity } from './activity-analysis.ts';

test('zero-load supporting activities are not described as hard training', () => {
  const result = analyzeActivity({ sport: 'running', duration_minutes: 33, training_load: 0 }, 268);
  assert.match(result.verdict, /Supporting work/);
  assert.match(result.detail, /synthetic activity/);
});

test('cycling analysis relates average power to FTP', () => {
  const result = analyzeActivity({ sport: 'cycling', duration_minutes: 75, training_load: 117, avg_power: 201 }, 268);
  assert.match(result.verdict, /key load-bearing/);
  assert.match(result.detail, /75%/);
  assert.equal(result.loadDensity, 94);
});
