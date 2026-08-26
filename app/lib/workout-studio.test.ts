import assert from 'node:assert/strict';
import test from 'node:test';
import { approveWorkoutDraft, createWorkoutDraft, markDraftValidated, serializeWorkoutJson, serializeWorkoutZwo, updateWorkoutDraft, WorkoutStudioError, type StudioContext } from './workout-studio.ts';

const context: StudioContext = { ftpWatts: 268, readinessScore: 68, readinessBand: 'moderate', protectedRideName: 'North Ridge endurance ride' };
const constraints = { availableMinutes: 60, maxTrainingLoad: 75, cooldownMinutes: 10, preserveProtectedSession: true };

test('over-under template creates a 60-minute bounded draft with live metrics', () => {
  const draft = createWorkoutDraft({ templateId: 'over_under', targetFtpPercent: 95, constraints, source: 'site_tool' }, context, { now: new Date('2026-08-26T12:00:00Z'), id: () => 'one' });
  assert.equal(draft.metrics.durationMinutes, 60);
  assert.ok(draft.metrics.trainingLoad <= 75);
  assert.equal(draft.blocks.find((block) => block.id === 'over')?.targetFtpPercent, 100);
  assert.equal(draft.validation.some((message) => message.severity === 'error'), false);
});

test('manual edits increment revision and invalidate exact approval state', () => {
  const created = createWorkoutDraft({ templateId: 'over_under', constraints, source: 'human' }, context, { id: () => 'two' });
  const validated = markDraftValidated(created, 1, context);
  const approved = approveWorkoutDraft(validated, 1);
  const edited = updateWorkoutDraft(approved, approved.blocks.map((block) => block.id === 'under' ? { ...block, targetFtpPercent: 92 } : block), context);
  assert.equal(edited.revision, 2);
  assert.equal(edited.status, 'draft');
  assert.equal(edited.approvedRevision, undefined);
  assert.equal(edited.history.length, 2);
});

test('time, load, cooldown, and protected-ride errors prevent validation', () => {
  const created = createWorkoutDraft({ templateId: 'over_under', constraints: { ...constraints, availableMinutes: 40, maxTrainingLoad: 20, cooldownMinutes: 15 }, source: 'human' }, context, { id: () => 'three' });
  const edited = updateWorkoutDraft(created, created.blocks.map((block) => block.id === 'cooldown' ? { ...block, durationMinutes: 10 } : block), context);
  assert.deepEqual(edited.validation.filter((message) => message.severity === 'error').map((message) => message.code), ['available_time', 'training_load', 'cooldown']);
  assert.throws(() => markDraftValidated(edited, 2, context), (error: unknown) => error instanceof WorkoutStudioError && error.code === 'validation_required');
});

test('save/export serializers require the approved unchanged revision', () => {
  const created = createWorkoutDraft({ templateId: 'over_under', constraints, source: 'site_tool' }, context, { id: () => 'four' });
  assert.throws(() => serializeWorkoutZwo(created), (error: unknown) => error instanceof WorkoutStudioError && error.code === 'approval_required');
  const approved = approveWorkoutDraft(markDraftValidated(created, 1, context), 1);
  assert.match(serializeWorkoutZwo(approved), /<workout_file>/);
  assert.equal(JSON.parse(serializeWorkoutJson(approved, 268)).revision, 1);
});
