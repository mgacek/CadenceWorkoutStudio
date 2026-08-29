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
    name: 'set_workout_context',
    description: 'Set and visibly show the complete rider planning context: goal, available time, environment, recent training, and FTP. This updates calculations and invalidates any prior draft approval.',
    inputSchema: {
      type: 'object',
      properties: {
        goal: { type: 'string', enum: ['endurance', 'ftp', 'vo2_max', 'recovery', 'race_preparation'] },
        availableMinutes: { type: 'integer', minimum: 20, maximum: 240 },
        ftpWatts: { type: 'integer', minimum: 100, maximum: 500 },
        rideEnvironment: { type: 'string', enum: ['indoor', 'outdoor'] },
        recentTraining: { type: 'string', enum: ['low', 'medium', 'hard'] },
      },
      required: ['goal', 'availableMinutes', 'rideEnvironment', 'recentTraining', 'ftpWatts'],
      additionalProperties: false,
    } as JsonSchema,
  },
  {
    name: 'propose_workout_from_intent',
    description: 'Ask Cadence to select an approved workout structure from the rider’s training goal, fit it to explicit constraints, and visibly render the exact proposal with rationale and rejected alternatives. This does not approve or export it.',
    inputSchema: {
      type: 'object',
      properties: {
        trainingGoal: { type: 'string', enum: ['threshold_variability', 'sustained_power', 'aerobic_endurance'] },
        name: { type: 'string', minLength: 1, maxLength: 100 },
        intent: { type: 'string', minLength: 1, maxLength: 300 },
        targetFtpPercent: { type: 'integer', minimum: 60, maximum: 105 },
        constraints: { type: 'object', properties: constraintsProperties, required: Object.keys(constraintsProperties), additionalProperties: false },
      },
      required: ['trainingGoal', 'constraints'],
      additionalProperties: false,
    } as JsonSchema,
  },
  {
    name: 'replace_workout_blocks',
    description: 'Replace the exact current draft blocks, visibly increment its revision, and invalidate prior validation or approval. This does not approve or export it.',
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
    name: 'evaluate_workout_draft',
    description: 'Evaluate the exact visible draft revision and return blocking constraints, warnings, changed blocks, protected-ride impact, and bounded repair recommendations. This does not change workout blocks or approve the draft.',
    inputSchema: {
      type: 'object', properties: { draftId: { type: 'string', minLength: 1 }, revision: { type: 'integer', minimum: 1 } }, required: ['draftId', 'revision'], additionalProperties: false,
    } as JsonSchema,
  },
  {
    name: 'revise_workout_draft',
    description: 'Ask Cadence to repair the exact current draft toward a bounded objective while honoring named priorities. Cadence chooses and visibly records the concrete block changes; this does not validate, approve, or export it.',
    inputSchema: {
      type: 'object',
      properties: {
        draftId: { type: 'string', minLength: 1 },
        revision: { type: 'integer', minimum: 1 },
        objective: { type: 'string', enum: ['fit_constraints', 'preserve_quality', 'outdoor_ready'] },
        priorities: { type: 'array', minItems: 1, maxItems: 4, uniqueItems: true, items: { type: 'string', enum: ['preserve_threshold_time', 'preserve_cooldown', 'protect_upcoming_ride', 'outdoor_execution'] } },
      },
      required: ['draftId', 'revision', 'objective', 'priorities'], additionalProperties: false,
    } as JsonSchema,
  },
  {
    name: 'validate_workout_draft',
    description: 'Validate the exact visible draft revision against FTP, readiness, available time, load, cooldown, and the protected ride. This does not approve or export it.',
    inputSchema: {
      type: 'object', properties: { draftId: { type: 'string', minLength: 1 }, revision: { type: 'integer', minimum: 1 } }, required: ['draftId', 'revision'], additionalProperties: false,
    } as JsonSchema,
  },
] as const;

export type WorkoutStudioToolName = typeof workoutStudioToolDefinitions[number]['name'];

type Registration = typeof workoutStudioToolDefinitions[number] & { execute: (input: never) => unknown };
type ModelContext = { registerTool: (registration: Registration, options?: { signal?: AbortSignal }) => void | Promise<void> };

export async function invokeWorkoutStudioTool(name: WorkoutStudioToolName, input: Record<string, unknown>, services: WorkoutStudioServices) {
  const handlers: Record<WorkoutStudioToolName, (toolInput: Record<string, unknown>) => unknown> = {
    inspect_workout_studio: () => services.inspectWorkoutStudio('site_tool'),
    set_workout_context: (toolInput) => services.setRiderContext({
      goal: String(toolInput.goal) as never,
      availableMinutes: Number(toolInput.availableMinutes),
      rideEnvironment: String(toolInput.rideEnvironment) as never,
      recentTraining: String(toolInput.recentTraining) as never,
      ftpWatts: Number(toolInput.ftpWatts),
    }, 'site_tool'),
    propose_workout_from_intent: (toolInput) => services.proposeFromIntent(toolInput as never, 'site_tool'),
    replace_workout_blocks: (toolInput) => services.replaceBlocks(String(toolInput.draftId), Number(toolInput.revision), toolInput.blocks as never, 'site_tool'),
    evaluate_workout_draft: (toolInput) => services.evaluateDraft(String(toolInput.draftId), Number(toolInput.revision), 'site_tool'),
    revise_workout_draft: (toolInput) => services.reviseDraft(String(toolInput.draftId), Number(toolInput.revision), { objective: String(toolInput.objective), priorities: toolInput.priorities } as never, 'site_tool'),
    validate_workout_draft: (toolInput) => services.validateDraft(String(toolInput.draftId), Number(toolInput.revision), 'site_tool'),
  };
  try {
    return await handlers[name](input);
  } catch (error) {
    services.recordToolFailure(name, error);
    return { error: { code: error instanceof WorkoutStudioError ? error.code : 'tool_error', message: error instanceof Error ? error.message : 'The Studio tool could not complete the request.', recoverable: true } };
  }
}

export async function registerWorkoutStudioTools(modelContext: ModelContext, services: WorkoutStudioServices) {
  const controller = new AbortController();
  try {
    for (const definition of workoutStudioToolDefinitions) {
      const execute = (input: never) => invokeWorkoutStudioTool(definition.name, input, services);
      await modelContext.registerTool({ ...definition, execute } as Registration, { signal: controller.signal });
    }
  } catch (error) {
    controller.abort();
    throw error;
  }
  return () => controller.abort();
}
