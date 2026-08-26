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
  const draft = services.createDraft(input);
  const edited = services.replaceBlocks(draft.draftId, 1, draft.blocks.map((block) => block.id === 'under' ? { ...block, targetFtpPercent: 93 } : block));
  assert.equal(edited.revision, 2);
  assert.throws(() => services.validateDraft(draft.draftId, 1), (error: unknown) => error instanceof WorkoutStudioError && error.code === 'revision_mismatch');
  assert.throws(() => services.saveDraft(draft.draftId), (error: unknown) => error instanceof WorkoutStudioError && error.code === 'approval_required');
});
