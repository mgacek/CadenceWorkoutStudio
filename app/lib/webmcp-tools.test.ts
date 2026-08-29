import assert from 'node:assert/strict';
import test from 'node:test';
import { cadenceToolDefinitions, registerCadenceTools } from './webmcp-tools.ts';
import { WorkoutDecisionError } from './workout-decision.ts';

test('WebMCP surface has only the five documented narrow tools', () => {
  assert.deepEqual(cadenceToolDefinitions.map((tool) => tool.name), [
    'inspect_training_context', 'inspect_activity', 'preview_workout_adjustment', 'apply_workout_adjustment', 'discard_workout_adjustment',
  ]);
  for (const tool of cadenceToolDefinitions) {
    assert.equal(tool.inputSchema.additionalProperties, false);
    assert.match(tool.description, /(does not|visibly|visible|persist|keep|change)/i);
  }
  assert.deepEqual(cadenceToolDefinitions[0].annotations, { readOnlyHint: true });
});

test('preview schema exposes exact bounded inputs and rejects extras', () => {
  const preview = cadenceToolDefinitions.find((tool) => tool.name === 'preview_workout_adjustment')!;
  assert.deepEqual(preview.inputSchema.required, ['availableMinutes', 'legFeel', 'preserveProtectedSession']);
  assert.deepEqual((preview.inputSchema.properties.availableMinutes as Record<string, unknown>), { type: 'integer', minimum: 20, maximum: 240 });
  assert.deepEqual((preview.inputSchema.properties.legFeel as Record<string, unknown>).enum, ['good', 'normal', 'heavy', 'very_heavy']);
});

test('registration wires every tool and returns lifecycle cleanup', async () => {
  const registered: Array<{ name: string; execute: (input: never) => unknown }> = [];
  const signals: AbortSignal[] = [];
  const services = {
    inspectTrainingContext: () => ({ contextVersion: 'v1' }), inspectActivity: () => ({}), previewWorkoutAdjustment: () => ({}),
    applyWorkoutAdjustment: () => ({}), discardWorkoutAdjustment: () => ({}), authorizeWorkoutAdjustment: () => ({}), recordToolFailure: () => '',
  } as never;
  const cleanup = await registerCadenceTools({ registerTool(definition, options) { registered.push(definition); signals.push(options?.signal as AbortSignal); } }, services);
  assert.equal(registered.length, 5);
  assert.ok(signals.every((signal) => signal === signals[0] && !signal.aborted));
  assert.deepEqual(await registered[0].execute({} as never), { contextVersion: 'v1' });
  cleanup();
  assert.ok(signals.every((signal) => signal.aborted));
});

test('lifecycle failures return a typed recoverable tool result', async () => {
  let apply: ((input: never) => unknown) | undefined;
  const services = {
    inspectTrainingContext: () => ({}), inspectActivity: () => ({}), previewWorkoutAdjustment: () => ({}),
    applyWorkoutAdjustment: () => { throw new WorkoutDecisionError('review_required', 'Review first.'); },
    discardWorkoutAdjustment: () => ({}), authorizeWorkoutAdjustment: () => ({}), recordToolFailure: () => '',
  } as never;
  await registerCadenceTools({ registerTool(definition) { if (definition.name === 'apply_workout_adjustment') apply = definition.execute; } }, services);
  assert.deepEqual(await apply?.({ previewId: 'preview-1' } as never), {
    error: { code: 'review_required', message: 'Review first.', recoverable: true },
  });
});
