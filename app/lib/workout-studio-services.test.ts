import assert from 'node:assert/strict';
import test from 'node:test';
import { createSyntheticCadenceRepository } from './synthetic-cadence-repository.ts';
import { createWorkoutStudioServices } from './workout-studio-services.ts';
import { WorkoutStudioError } from './workout-studio.ts';

const storage = () => { const values = new Map<string, string>(); return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); }, removeItem: (key: string) => { values.delete(key); } }; };
const input = { templateId: 'over_under' as const, targetFtpPercent: 95, constraints: { availableMinutes: 60, maxTrainingLoad: 75, cooldownMinutes: 10, preserveProtectedSession: true } };

test('studio service persists draft, exact validation, approval, and local library save', () => {
  const repository = createSyntheticCadenceRepository(storage());
  const services = createWorkoutStudioServices(repository, {}, { id: () => 'fixed', now: () => new Date('2026-08-26T12:00:00Z') });
  services.setWorkoutContext({ ftpWatts: 268, rideEnvironment: 'indoor' });
  const draft = services.createDraft(input, 'site_tool');
  assert.equal(repository.getDashboard().workout_studio.draft?.source, 'site_tool');
  services.validateDraft(draft.draftId, draft.revision, 'site_tool');
  services.approveDraft(draft.draftId, draft.revision);
  services.saveDraft(draft.draftId);
  assert.equal(repository.getDashboard().workout_studio.library.length, 1);
  assert.ok(repository.getDashboard().activity_log.some((event) => event.action === 'authorized' && event.actor === 'human'));
});

test('editing invalidates validation and stale revisions fail', () => {
  const repository = createSyntheticCadenceRepository(storage());
  const services = createWorkoutStudioServices(repository, {}, { id: () => 'fixed' });
  services.setWorkoutContext({ ftpWatts: 268, rideEnvironment: 'indoor' });
  const draft = services.createDraft(input);
  const edited = services.replaceBlocks(draft.draftId, 1, draft.blocks.map((block) => block.id === 'under' ? { ...block, targetFtpPercent: 93 } : block));
  assert.equal(edited.revision, 2);
  assert.throws(() => services.validateDraft(draft.draftId, 1), (error: unknown) => error instanceof WorkoutStudioError && error.code === 'revision_mismatch');
  assert.throws(() => services.saveDraft(draft.draftId), (error: unknown) => error instanceof WorkoutStudioError && error.code === 'approval_required');
});

test('renaming preserves workout blocks and creates a reviewable revision', () => {
  const repository = createSyntheticCadenceRepository(storage());
  const services = createWorkoutStudioServices(repository, {}, { id: () => 'fixed' });
  services.setWorkoutContext({ ftpWatts: 268, rideEnvironment: 'indoor' });
  const draft = services.createDraft(input);
  const renamed = services.renameDraft(draft.draftId, draft.revision, 'Lunch Break Over-Unders');
  assert.equal(renamed.name, 'Lunch Break Over-Unders');
  assert.equal(renamed.revision, draft.revision + 1);
  assert.deepEqual(renamed.blocks, draft.blocks);
  assert.throws(() => services.renameDraft(draft.draftId, draft.revision, 'Stale name'), (error: unknown) => error instanceof WorkoutStudioError && error.code === 'revision_mismatch');
});

test('custom mode persists without changing the reviewed workout revision', () => {
  const repository = createSyntheticCadenceRepository(storage());
  const services = createWorkoutStudioServices(repository, {}, { id: () => 'fixed' });
  services.setWorkoutContext({ ftpWatts: 268, rideEnvironment: 'indoor' });
  const draft = services.createDraft(input);
  const custom = services.setCustomMode(draft.draftId, draft.revision, true);
  assert.equal(custom.customMode, true);
  assert.equal(custom.revision, draft.revision);
  assert.equal(repository.getDashboard().workout_studio.draft?.customMode, true);
  const edited = services.replaceBlocks(draft.draftId, draft.revision, [...draft.blocks, { id: 'custom', type: 'work', label: 'Custom interval', durationMinutes: 5, repetitions: 1, targetFtpPercent: 85 }]);
  assert.equal(edited.blocks.length, draft.blocks.length + 1);
  assert.equal(repository.getDashboard().workout_studio.draft?.customMode, true);
});

test('ride context is bounded, persisted, and invalidates an existing draft revision', () => {
  const repository = createSyntheticCadenceRepository(storage());
  const services = createWorkoutStudioServices(repository, {}, { id: () => 'fixed', now: () => new Date('2026-08-26T12:00:00Z') });
  services.setWorkoutContext({ ftpWatts: 268, rideEnvironment: 'indoor' });
  const draft = services.createDraft(input);
  const result = services.setWorkoutContext({ ftpWatts: 285, rideEnvironment: 'outdoor' }, 'site_tool');
  assert.equal(result.draftRevision, draft.revision + 1);
  assert.equal(repository.getDashboard().profile.ftp, 285);
  assert.equal(repository.getDashboard().workout_studio.rideContext.rideEnvironment, 'outdoor');
  assert.ok(repository.getDashboard().workout_studio.draft?.validation.some((message) => message.code === 'outdoor_execution'));
  assert.throws(() => services.setWorkoutContext({ ftpWatts: 99, rideEnvironment: 'indoor' }), (error: unknown) => error instanceof WorkoutStudioError && error.code === 'invalid_draft');
});

test('complete rider context persists the goal, time, environment, recent training, and FTP atomically', () => {
  const repository = createSyntheticCadenceRepository(storage());
  const services = createWorkoutStudioServices(repository);
  services.setRiderContext({ goal: 'race_preparation', availableMinutes: 45, rideEnvironment: 'outdoor', recentTraining: 'hard', ftpWatts: 275 });
  assert.deepEqual(repository.getDashboard().workout_studio.rideContext, {
    goal: 'race_preparation',
    rideEnvironment: 'outdoor',
    recentTraining: 'hard',
    availableMinutes: 45,
    confirmedAt: repository.getDashboard().workout_studio.rideContext.confirmedAt,
  });
  assert.equal(repository.getDashboard().profile.ftp, 275);
  assert.throws(() => services.setRiderContext({ goal: 'ftp', availableMinutes: 10, rideEnvironment: 'indoor', recentTraining: 'low', ftpWatts: 275 }), (error: unknown) => error instanceof WorkoutStudioError && error.code === 'invalid_draft');
});

test('changing rider availability updates the existing draft constraint before validation', () => {
  const repository = createSyntheticCadenceRepository(storage());
  const services = createWorkoutStudioServices(repository, {}, { id: () => 'fixed' });
  services.setRiderContext({ goal: 'ftp', availableMinutes: 60, rideEnvironment: 'indoor', recentTraining: 'low', ftpWatts: 275 });
  const draft = services.createDraft(input);

  services.setRiderContext({ goal: 'ftp', availableMinutes: 30, rideEnvironment: 'indoor', recentTraining: 'low', ftpWatts: 275 });

  const updated = repository.getDashboard().workout_studio.draft!;
  assert.equal(updated.revision, draft.revision + 1);
  assert.equal(updated.constraints.availableMinutes, 30);
  assert.ok(updated.validation.some((message) => message.code === 'available_time'));
});

test('block replacement rejects invalid values without persisting a new revision', () => {
  const repository = createSyntheticCadenceRepository(storage());
  const services = createWorkoutStudioServices(repository, {}, { id: () => 'fixed' });
  services.setWorkoutContext({ ftpWatts: 268, rideEnvironment: 'indoor' });
  const draft = services.createDraft(input);

  assert.throws(
    () => services.replaceBlocks(draft.draftId, draft.revision, draft.blocks.map((block) => ({ ...block, durationMinutes: 61 }))),
    (error: unknown) => error instanceof WorkoutStudioError && error.code === 'invalid_draft',
  );
  assert.equal(repository.getDashboard().workout_studio.draft?.revision, draft.revision);
});

test('Studio inspection returns the complete planning context for an agent', () => {
  const repository = createSyntheticCadenceRepository(storage());
  const services = createWorkoutStudioServices(repository);
  services.setRiderContext({ goal: 'vo2_max', availableMinutes: 75, rideEnvironment: 'indoor', recentTraining: 'medium', ftpWatts: 290 });
  assert.deepEqual(services.inspectWorkoutStudio().planningContext, { goal: 'vo2_max', availableMinutes: 75, rideEnvironment: 'indoor', recentTraining: 'medium', ftpWatts: 290 });
});

test('intent proposal, evaluation, and bounded repair remain visible and revision-safe', () => {
  const repository = createSyntheticCadenceRepository(storage());
  const services = createWorkoutStudioServices(repository, {}, { id: () => 'collaboration', now: () => new Date('2026-08-26T12:00:00Z') });
  services.setWorkoutContext({ ftpWatts: 285, rideEnvironment: 'indoor' }, 'site_tool');
  const proposed = services.proposeFromIntent({ trainingGoal: 'threshold_variability', targetFtpPercent: 95, constraints: input.constraints }, 'site_tool');
  const edited = services.replaceBlocks(proposed.draftId, proposed.revision, proposed.blocks.map((block) => block.id === 'under' ? { ...block, repetitions: 5 } : block));
  const evaluation = services.evaluateDraft(edited.draftId, edited.revision, 'site_tool');
  assert.deepEqual(evaluation.blockingIssues.map((issue) => issue.code), ['available_time']);
  const revised = services.reviseDraft(edited.draftId, edited.revision, { objective: 'fit_constraints', priorities: ['preserve_threshold_time', 'preserve_cooldown', 'protect_upcoming_ride'] }, 'site_tool');
  assert.equal(revised.revision, edited.revision + 1);
  assert.equal(revised.metrics.durationMinutes, 60);
  assert.equal(repository.getDashboard().workout_studio.draft?.latestEvaluation?.revision, revised.revision);
  assert.ok(repository.getDashboard().activity_log.some((event) => event.action === 'evaluated' && event.actor === 'site_tool'));
  assert.ok(repository.getDashboard().activity_log.some((event) => event.action === 'repaired' && event.actor === 'site_tool'));
});
