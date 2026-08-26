import assert from 'node:assert/strict';
import test from 'node:test';
import { createCadenceServices } from './cadence-services.ts';
import { canonicalSyntheticData, createSyntheticCadenceRepository } from './synthetic-cadence-repository.ts';
import { createWorkoutDecision, PREVIEW_TTL_MS, proposeWorkout, validateConstraints, WorkoutDecisionError } from './workout-decision.ts';

const canonical = () => structuredClone(canonicalSyntheticData);
const ids = () => { let value = 0; return () => String(++value); };
const at = (milliseconds = 0) => new Date(Date.parse('2026-08-26T12:00:00.000Z') + milliseconds);
const heavy45 = { availableMinutes: 45, legFeel: 'heavy' as const, preserveProtectedSession: true };
const storage = () => {
  const values = new Map<string, string>();
  return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); }, removeItem: (key: string) => { values.delete(key); } };
};

test('canonical constraints produce the bounded 45-minute tempo proposal', () => {
  const proposal = proposeWorkout(canonical().today_workout, heavy45, 268);
  assert.deepEqual(proposal, {
    workout_id: 'template-tempo-2x10-45', name: '2 × 10 minutes at tempo', duration_minutes: 45,
    intensity_band: 'tempo', training_cost: 'moderate', intervals: '2 × 10 min · 5 min easy between',
    target_power_watts: { minimum: 214, maximum: 228 },
  });
});

test('approved templates cover very-heavy, short, normal, and unchanged boundaries', () => {
  const original = canonical().today_workout;
  assert.equal(proposeWorkout(original, { ...heavy45, legFeel: 'very_heavy' }, 268).intensity_band, 'recovery');
  assert.equal(proposeWorkout(original, { ...heavy45, availableMinutes: 20 }, 268).duration_minutes, 20);
  assert.equal(proposeWorkout(original, { ...heavy45, legFeel: 'normal' }, 268).name, '2 × 10 minutes at sweet spot');
  assert.deepEqual(proposeWorkout(original, { availableMinutes: 75, legFeel: 'good', preserveProtectedSession: true }, 268), original);
});

test('constraints reject missing, fractional, out-of-range, and unsupported values', () => {
  for (const value of [
    { ...heavy45, availableMinutes: 19 }, { ...heavy45, availableMinutes: 241 },
    { ...heavy45, availableMinutes: 45.5 }, { ...heavy45, legFeel: 'injured' },
    { availableMinutes: 45, legFeel: 'heavy' },
  ]) assert.throws(() => validateConstraints(value as never), (error: unknown) => error instanceof WorkoutDecisionError && error.code === 'invalid_constraints');
});

test('preview captures evidence, identity, expiry, changes, and protected-session impact', () => {
  const decision = createWorkoutDecision(canonical(), heavy45, { now: at(), id: ids() });
  assert.equal(decision.previewId, 'preview-2');
  assert.equal(decision.expiresAt, at(PREVIEW_TTL_MS).toISOString());
  assert.equal(decision.protectedSessionImpact, 'preserved');
  assert.ok(decision.evidence.length >= 4 && decision.changes.length >= 3 && decision.rationale.length >= 2);
});

test('preview must be visible and human-authorized, then applies exactly once', () => {
  const repository = createSyntheticCadenceRepository(storage());
  let visible: string | undefined;
  const services = createCadenceServices(repository, { visiblePreviewId: () => visible, showDecision: (id) => { visible = id; } }, { now: at, id: ids() });
  const preview = services.previewWorkoutAdjustment(heavy45, 'site_tool');
  assert.throws(() => services.applyWorkoutAdjustment(preview.previewId, 'site_tool'), (error: unknown) => error instanceof WorkoutDecisionError && error.code === 'review_required');
  services.authorizeWorkoutAdjustment(preview.previewId);
  assert.equal(services.applyWorkoutAdjustment(preview.previewId, 'site_tool').resultingWorkout.durationMinutes, 45);
  assert.throws(() => services.applyWorkoutAdjustment(preview.previewId), (error: unknown) => error instanceof WorkoutDecisionError && error.code === 'preview_already_used');
});

test('expired, stale, mismatched, rejected, and missing previews fail deterministically', () => {
  let clock = at();
  let visible: string | undefined;
  const repository = createSyntheticCadenceRepository(storage());
  const services = createCadenceServices(repository, { visiblePreviewId: () => visible, showDecision: (id) => { visible = id; } }, { now: () => clock, id: ids() });
  assert.throws(() => services.applyWorkoutAdjustment('missing'), (error: unknown) => error instanceof WorkoutDecisionError && error.code === 'preview_not_found');
  const first = services.previewWorkoutAdjustment(heavy45);
  visible = 'different';
  assert.throws(() => services.authorizeWorkoutAdjustment(first.previewId), (error: unknown) => error instanceof WorkoutDecisionError && error.code === 'preview_mismatch');
  visible = first.previewId;
  repository.updateProfile({ ...repository.getDashboard().profile, ftp: 270 });
  assert.throws(() => services.authorizeWorkoutAdjustment(first.previewId), (error: unknown) => error instanceof WorkoutDecisionError && error.code === 'context_changed');

  repository.reset();
  const second = services.previewWorkoutAdjustment(heavy45);
  clock = at(PREVIEW_TTL_MS);
  assert.throws(() => services.authorizeWorkoutAdjustment(second.previewId), (error: unknown) => error instanceof WorkoutDecisionError && error.code === 'preview_expired');

  clock = at(); repository.reset();
  const third = services.previewWorkoutAdjustment(heavy45);
  services.discardWorkoutAdjustment(third.previewId);
  assert.throws(() => services.authorizeWorkoutAdjustment(third.previewId), (error: unknown) => error instanceof WorkoutDecisionError && error.code === 'preview_rejected');
});
