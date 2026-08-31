import assert from 'node:assert/strict';
import test from 'node:test';
import { approveWorkoutDraft, createWorkoutDraft, evaluateWorkoutDraft, markDraftValidated, previewWorkoutRepair, proposeWorkoutFromIntent, repairWorkoutDraft, serializeWorkoutJson, serializeWorkoutZwo, updateWorkoutDraft, WorkoutStudioError, type StudioContext } from './workout-studio.ts';

const context: StudioContext = { ftpWatts: 268, readinessScore: 68, readinessBand: 'moderate', protectedRideName: 'North Ridge endurance ride', rideEnvironment: 'indoor' };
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

test('draft creation rejects constraints and intent outside the public tool contract', () => {
  const input = { templateId: 'over_under' as const, constraints, source: 'site_tool' as const };
  assert.throws(
    () => createWorkoutDraft({ ...input, constraints: { ...input.constraints, availableMinutes: 10 } }, context),
    (error: unknown) => error instanceof WorkoutStudioError && error.code === 'invalid_draft',
  );
  assert.throws(
    () => createWorkoutDraft({ ...input, targetFtpPercent: 130 }, context),
    (error: unknown) => error instanceof WorkoutStudioError && error.code === 'invalid_draft',
  );
});

test('save/export serializers require the approved unchanged revision', () => {
  const created = createWorkoutDraft({ templateId: 'over_under', constraints, source: 'site_tool' }, context, { id: () => 'four' });
  assert.throws(() => serializeWorkoutZwo(created), (error: unknown) => error instanceof WorkoutStudioError && error.code === 'approval_required');
  const approved = approveWorkoutDraft(markDraftValidated(created, 1, context), 1);
  assert.match(serializeWorkoutZwo(approved), /<workout_file>/);
  assert.equal(JSON.parse(serializeWorkoutJson(approved, 268)).revision, 1);
});

test('intent proposal selects and fits a Cadence-owned structure', () => {
  const proposal = proposeWorkoutFromIntent({ trainingGoal: 'threshold_variability', targetFtpPercent: 95, constraints: { ...constraints, availableMinutes: 45 }, source: 'site_tool' }, context, { id: () => 'intent' });
  assert.equal(proposal.draft.templateId, 'over_under');
  assert.equal(proposal.draft.metrics.durationMinutes, 45);
  assert.equal(proposal.selection.rejectedAlternatives.length, 2);
  assert.match(proposal.selection.rationale, /alternating threshold pressure/);
  assert.ok(proposal.fittingActions.length > 0);
});

test('evaluation explains an athlete violation and bounded repair preserves quality work', () => {
  const created = createWorkoutDraft({ templateId: 'over_under', constraints, source: 'site_tool' }, context, { id: () => 'repair' });
  const edited = updateWorkoutDraft(created, created.blocks.map((block) => block.id === 'under' ? { ...block, repetitions: 5 } : block), context);
  const evaluation = evaluateWorkoutDraft(edited, 2, context, new Date('2026-08-26T12:00:00Z'));
  assert.deepEqual(evaluation.blockingIssues.map((issue) => issue.code), ['available_time']);
  assert.equal(evaluation.changedBlocks[0]?.blockId, 'under');
  assert.equal(evaluation.protectedSessionImpact, 'preserved');
  const repaired = repairWorkoutDraft(edited, 2, context, { objective: 'fit_constraints', priorities: ['preserve_threshold_time', 'preserve_cooldown', 'protect_upcoming_ride'] });
  assert.equal(repaired.draft.revision, 3);
  assert.equal(repaired.draft.metrics.durationMinutes, 60);
  assert.equal(repaired.draft.metrics.timeInZoneMinutes.threshold, 28);
  assert.equal(repaired.draft.validation.some((message) => message.severity === 'error'), false);
  assert.ok(repaired.draft.lastRepair?.actions.some((action) => action.includes('Progressive warmup')));
});

test('primary repair restores the available time when an exact easy-block fit exists', () => {
  const created = createWorkoutDraft({ templateId: 'over_under', targetFtpPercent: 95, constraints, source: 'site_tool' }, context, { id: () => 'exact-repair' });
  const edited = updateWorkoutDraft(created, created.blocks.map((block) => block.id === 'over' ? { ...block, repetitions: 5 } : block), context);
  const thresholdMinutes = edited.metrics.timeInZoneMinutes.threshold;
  const cooldownMinutes = edited.blocks.filter((block) => block.type === 'cooldown').reduce((total, block) => total + block.durationMinutes * block.repetitions, 0);
  const priorities = ['preserve_threshold_time', 'preserve_cooldown', 'protect_upcoming_ride'] as const;
  const preview = previewWorkoutRepair(edited, context, [...priorities]);

  const repaired = repairWorkoutDraft(edited, 2, context, { objective: 'fit_constraints', priorities: [...priorities] });

  assert.equal(repaired.draft.metrics.durationMinutes, 60);
  assert.deepEqual(preview.metrics, repaired.draft.metrics);
  assert.deepEqual(preview.actions, repaired.actions);
  assert.equal(repaired.draft.metrics.timeInZoneMinutes.threshold, thresholdMinutes);
  assert.equal(repaired.draft.blocks.filter((block) => block.type === 'cooldown').reduce((total, block) => total + block.durationMinutes * block.repetitions, 0), cooldownMinutes);
  assert.equal(repaired.draft.validation.some((message) => message.severity === 'error'), false);
});
