import type { WorkoutStudioServices } from './workout-studio-services';
import { WorkoutStudioError } from './workout-studio.ts';

type JsonSchema = Record<string, unknown>;
const blockProperties = {
  id: { type: 'string', minLength: 1 },
  type: { type: 'string', enum: ['warmup', 'work', 'recovery', 'cooldown'] },
  label: { type: 'string', minLength: 1, maxLength: 80 },
  durationMinutes: { type: 'number', minimum: 1, maximum: 60 },
  repetitions: { type: 'integer', minimum: 1, maximum: 12 },
  targetFtpPercent: { type: 'number', minimum: 40, maximum: 125 },
  endFtpPercent: { type: 'number', minimum: 40, maximum: 125 },
};
const constraintsProperties = {
  availableMinutes: { type: 'integer', minimum: 20, maximum: 240 },
  maxTrainingLoad: { type: 'integer', minimum: 10, maximum: 200 },
  cooldownMinutes: { type: 'integer', minimum: 5, maximum: 30 },
  preserveProtectedSession: { type: 'boolean' },
};

export const workoutStudioToolDefinitions = [
  {
    name: 'inspect_workout_studio',
    description: 'Read the visible Workout Studio context, editing boundaries, current exact draft, and approved templates. This does not change the workout.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false } as JsonSchema,
    annotations: { readOnlyHint: true },
  },
  {
    name: 'create_workout_draft',
    description: 'Create and visibly render a revisioned workout draft from one approved Cadence template. This does not approve, save, or export it.',
    inputSchema: {
      type: 'object',
      properties: {
        templateId: { type: 'string', enum: ['over_under', 'sweet_spot', 'endurance'] },
        name: { type: 'string', minLength: 1, maxLength: 100 },
        intent: { type: 'string', minLength: 1, maxLength: 300 },
        targetFtpPercent: { type: 'integer', minimum: 60, maximum: 105 },
        constraints: { type: 'object', properties: constraintsProperties, required: Object.keys(constraintsProperties), additionalProperties: false },
      },
      required: ['templateId', 'constraints'],
      additionalProperties: false,
    } as JsonSchema,
  },
  {
    name: 'replace_workout_blocks',
    description: 'Replace the exact current draft blocks, visibly increment its revision, and invalidate prior validation or approval. This does not save or export it.',
    inputSchema: {
      type: 'object',
      properties: {
        draftId: { type: 'string', minLength: 1 }, revision: { type: 'integer', minimum: 1 },
        blocks: { type: 'array', minItems: 1, maxItems: 20, items: { type: 'object', properties: blockProperties, required: ['id', 'type', 'label', 'durationMinutes', 'repetitions', 'targetFtpPercent'], additionalProperties: false } },
      },
      required: ['draftId', 'revision', 'blocks'], additionalProperties: false,
    } as JsonSchema,
  },
  {
    name: 'validate_workout_draft',
    description: 'Validate the exact visible draft revision against FTP, readiness, available time, load, cooldown, and the protected ride. This does not approve, save, or export it.',
    inputSchema: {
      type: 'object', properties: { draftId: { type: 'string', minLength: 1 }, revision: { type: 'integer', minimum: 1 } }, required: ['draftId', 'revision'], additionalProperties: false,
    } as JsonSchema,
  },
] as const;

type Registration = typeof workoutStudioToolDefinitions[number] & { execute: (input: never) => unknown };
type ModelContext = { registerTool: (registration: Registration) => void | (() => void) | Promise<void | (() => void)> };

export async function registerWorkoutStudioTools(modelContext: ModelContext, services: WorkoutStudioServices) {
  const handlers: Record<string, (input: Record<string, unknown>) => unknown> = {
    inspect_workout_studio: () => services.inspectWorkoutStudio('site_tool'),
    create_workout_draft: (input) => services.createDraft(input as never, 'site_tool'),
    replace_workout_blocks: (input) => services.replaceBlocks(String(input.draftId), Number(input.revision), input.blocks as never, 'site_tool'),
    validate_workout_draft: (input) => services.validateDraft(String(input.draftId), Number(input.revision), 'site_tool'),
  };
  const unregister: Array<() => void> = [];
  for (const definition of workoutStudioToolDefinitions) {
    const execute = async (input: never) => {
      try {
        return await handlers[definition.name](input);
      } catch (error) {
        services.recordToolFailure(definition.name, error);
        return { error: { code: error instanceof WorkoutStudioError ? error.code : 'tool_error', message: error instanceof Error ? error.message : 'The Studio tool could not complete the request.', recoverable: true } };
      }
    };
    const cleanup = await modelContext.registerTool({ ...definition, execute } as Registration);
    if (typeof cleanup === 'function') unregister.push(cleanup);
  }
  return () => unregister.forEach((cleanup) => cleanup());
}
