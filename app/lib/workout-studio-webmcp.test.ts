import assert from 'node:assert/strict';
import test from 'node:test';
import { invokeWorkoutStudioTool, registerWorkoutStudioTools, workoutStudioToolDefinitions } from './workout-studio-webmcp.ts';

test('Workout Studio exposes seven narrow tools and keeps approval human-only', () => {
  assert.deepEqual(workoutStudioToolDefinitions.map((tool) => tool.name), ['inspect_workout_studio', 'set_workout_context', 'propose_workout_from_intent', 'replace_workout_blocks', 'evaluate_workout_draft', 'revise_workout_draft', 'validate_workout_draft']);
  assert.equal(workoutStudioToolDefinitions.some((tool) => /approve|save|export/.test(tool.name)), false);
  for (const tool of workoutStudioToolDefinitions) assert.equal(tool.inputSchema.additionalProperties, false);
  assert.deepEqual(workoutStudioToolDefinitions[0].annotations, { readOnlyHint: true });
  assert.deepEqual(workoutStudioToolDefinitions[1].inputSchema.required, ['goal', 'availableMinutes', 'rideEnvironment', 'recentTraining', 'ftpWatts']);
});

test('Studio registration wires all tools and cleanup', async () => {
  const names: string[] = [];
  const signals: AbortSignal[] = [];
  const services = { inspectWorkoutStudio: () => ({}), setRiderContext: () => ({}), proposeFromIntent: () => ({}), replaceBlocks: () => ({}), evaluateDraft: () => ({}), reviseDraft: () => ({}), validateDraft: () => ({}), recordToolFailure: () => '' } as never;
  const cleanup = await registerWorkoutStudioTools({ registerTool(definition, options) { names.push(definition.name); signals.push(options?.signal as AbortSignal); } }, services);
  assert.deepEqual(names, workoutStudioToolDefinitions.map((tool) => tool.name));
  assert.equal(signals.length, 7);
  assert.ok(signals.every((signal) => signal === signals[0] && !signal.aborted));
  cleanup();
  assert.ok(signals.every((signal) => signal.aborted));
});

test('Studio registration aborts tools already registered when a later registration fails', async () => {
  const signals: AbortSignal[] = [];
  const services = { inspectWorkoutStudio: () => ({}), setRiderContext: () => ({}), proposeFromIntent: () => ({}), replaceBlocks: () => ({}), evaluateDraft: () => ({}), reviseDraft: () => ({}), validateDraft: () => ({}), recordToolFailure: () => '' } as never;
  await assert.rejects(() => registerWorkoutStudioTools({
    registerTool(_definition, options) {
      signals.push(options?.signal as AbortSignal);
      if (signals.length === 3) throw new Error('registration failed');
    },
  }, services), /registration failed/);
  assert.equal(signals.length, 3);
  assert.ok(signals.every((signal) => signal.aborted));
});

test('native registration and the local inspector share the same visible tool executor', async () => {
  let received: unknown;
  const services = {
    inspectWorkoutStudio: () => ({}),
    setRiderContext: (input: unknown, actor: unknown) => { received = { input, actor }; return { visibleView: 'workout_studio' }; },
    proposeFromIntent: () => ({}), replaceBlocks: () => ({}), evaluateDraft: () => ({}), reviseDraft: () => ({}), validateDraft: () => ({}), recordToolFailure: () => '',
  } as never;
  const context = { goal: 'ftp', availableMinutes: 60, rideEnvironment: 'indoor', recentTraining: 'low', ftpWatts: 286 };
  const result = await invokeWorkoutStudioTool('set_workout_context', context, services);
  assert.deepEqual(received, { input: context, actor: 'site_tool' });
  assert.deepEqual(result, { visibleView: 'workout_studio' });
});
