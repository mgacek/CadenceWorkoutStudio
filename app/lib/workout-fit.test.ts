import assert from 'node:assert/strict';
import test from 'node:test';
import { Decoder, Stream } from '@garmin/fitsdk';
import { serializeWorkoutFit } from './workout-fit.ts';
import { approveWorkoutDraft, calculateWorkoutMetrics, createTemplateBlocks, createWorkoutDraft, expandWorkoutSteps, markDraftValidated, serializeWorkoutZwo, updateWorkoutDraft } from './workout-studio.ts';

const context = { ftpWatts: 268, readinessScore: 68, readinessBand: 'moderate' as const, protectedRideName: 'North Ridge', rideEnvironment: 'indoor' as const };
const constraints = { availableMinutes: 60, maxTrainingLoad: 75, cooldownMinutes: 10, preserveProtectedSession: true };
const create = () => createWorkoutDraft({ templateId: 'over_under', constraints, source: 'human' }, context);

test('chronological sets alternate work and recovery without changing totals', () => {
  const blocks = createTemplateBlocks('over_under');
  const steps = expandWorkoutSteps(blocks);
  assert.deepEqual(steps.map((step) => step.id), ['warmup', 'over', 'under', 'recovery', 'over', 'under', 'recovery', 'over', 'under', 'recovery', 'over', 'under', 'cooldown']);
  assert.deepEqual(calculateWorkoutMetrics(steps), calculateWorkoutMetrics(blocks));
  assert.equal(blocks[1].repetitions, 4);
  assert.deepEqual(expandWorkoutSteps(createTemplateBlocks('sweet_spot')).map((step) => step.id), ['warmup', 'sweet-spot', 'recovery', 'sweet-spot', 'recovery', 'sweet-spot', 'cooldown']);
});

test('unequal repetitions and custom explicit order retain every requested step', () => {
  const blocks = createTemplateBlocks('over_under');
  blocks[1].repetitions = 2;
  assert.deepEqual(calculateWorkoutMetrics(expandWorkoutSteps(blocks)), calculateWorkoutMetrics(blocks));
  const explicit = expandWorkoutSteps(createTemplateBlocks('over_under'));
  assert.deepEqual(expandWorkoutSteps(explicit), explicit);
});

test('FIT round trips with valid CRC, cycling metadata, timed watts and chronological recovery', () => {
  const created = create();
  const approved = approveWorkoutDraft(markDraftValidated(created, created.revision, context), created.revision);
  const bytes = serializeWorkoutFit(approved, 268);
  const decoder = new Decoder(Stream.fromByteArray(bytes));
  assert.equal(decoder.checkIntegrity(), true);
  const { messages, errors } = decoder.read();
  assert.deepEqual(errors, []);
  assert.equal(messages.fileIdMesgs?.[0].type, 'workout');
  assert.equal(messages.workoutMesgs?.[0].sport, 'cycling');
  const steps = messages.workoutStepMesgs!;
  assert.equal(messages.workoutMesgs?.[0].numValidSteps, steps.length);
  assert.equal(steps.reduce((sum, step) => sum + Number(step.durationTime), 0), 3600);
  const main = steps.filter((step) => step.intensity === 'active' || step.intensity === 'recovery');
  assert.deepEqual(main.map((step) => step.wktStepName), ['Over', 'Under', 'Set recovery', 'Over', 'Under', 'Set recovery', 'Over', 'Under', 'Set recovery', 'Over', 'Under']);
  assert.equal(main[0].customTargetPowerLow, 1268);
  assert.equal(main[1].customTargetPowerLow, 1241);
  assert.equal(main[2].durationTime, 300);
  assert.ok(Number(steps[0].customTargetPowerLow) < Number(steps[10].customTargetPowerLow));
  const zwo = serializeWorkoutZwo(approved);
  const powers = [...zwo.matchAll(/SteadyState Duration="\d+" Power="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(powers, ['1.00', '0.90', '0.55', '1.00', '0.90', '0.55', '1.00', '0.90', '0.55', '1.00', '0.90']);
});

test('FIT refuses unapproved and edited revisions', () => {
  const created = create();
  assert.throws(() => serializeWorkoutFit(created, 268), /Approve/);
  const approved = approveWorkoutDraft(markDraftValidated(created, 1, context), 1);
  const edited = updateWorkoutDraft(approved, approved.blocks, context);
  assert.throws(() => serializeWorkoutFit(edited, 268), /Approve/);
});
