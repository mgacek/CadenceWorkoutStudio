import assert from 'node:assert/strict';
import test from 'node:test';
import { registerWorkoutStudioTools, workoutStudioToolDefinitions } from './workout-studio-webmcp.ts';

test('Workout Studio exposes four narrow tools and keeps approval human-only', () => {
  assert.deepEqual(workoutStudioToolDefinitions.map((tool) => tool.name), ['inspect_workout_studio', 'create_workout_draft', 'replace_workout_blocks', 'validate_workout_draft']);
  assert.equal(workoutStudioToolDefinitions.some((tool) => /approve|save|export/.test(tool.name)), false);
  for (const tool of workoutStudioToolDefinitions) assert.equal(tool.inputSchema.additionalProperties, false);
  assert.deepEqual(workoutStudioToolDefinitions[0].annotations, { readOnlyHint: true });
});

test('Studio registration wires all tools and cleanup', async () => {
  const names: string[] = [];
  let cleanups = 0;
  const services = { inspectWorkoutStudio: () => ({}), createDraft: () => ({}), replaceBlocks: () => ({}), validateDraft: () => ({}), recordToolFailure: () => '' } as never;
  const cleanup = await registerWorkoutStudioTools({ registerTool(definition) { names.push(definition.name); return () => { cleanups += 1; }; } }, services);
  assert.deepEqual(names, workoutStudioToolDefinitions.map((tool) => tool.name));
  cleanup();
  assert.equal(cleanups, 4);
});
