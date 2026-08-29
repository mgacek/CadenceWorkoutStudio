import type { ReturnTypeOfCadenceServices } from './webmcp-types';
import { WorkoutDecisionError } from './workout-decision.ts';

type JsonSchema = Record<string, unknown>;

const emptySchema: JsonSchema = { type: 'object', properties: {}, additionalProperties: false };
const previewIdSchema: JsonSchema = {
  type: 'object',
  properties: { previewId: { type: 'string', minLength: 1 } },
  required: ['previewId'],
  additionalProperties: false,
};

export const cadenceToolDefinitions = [
  {
    name: 'inspect_training_context',
    description: "Read the synthetic rider's bounded training context for today's visible workout decision. This does not change Cadence.",
    inputSchema: emptySchema,
    annotations: { readOnlyHint: true },
  },
  {
    name: 'inspect_activity',
    description: 'Read one synthetic activity and visibly open its existing Cadence analysis. This selects a view but does not change training data.',
    inputSchema: {
      type: 'object', properties: { activityId: { type: 'string', minLength: 1 } }, required: ['activityId'], additionalProperties: false,
    },
  },
  {
    name: 'preview_workout_adjustment',
    description: 'Stage a bounded workout proposal and visibly open the original-versus-proposed Workout Decision. This does not replace the current workout.',
    inputSchema: {
      type: 'object',
      properties: {
        availableMinutes: { type: 'integer', minimum: 20, maximum: 240 },
        legFeel: { type: 'string', enum: ['good', 'normal', 'heavy', 'very_heavy'] },
        preserveProtectedSession: { type: 'boolean' },
      },
      required: ['availableMinutes', 'legFeel', 'preserveProtectedSession'],
      additionalProperties: false,
    },
  },
  {
    name: 'apply_workout_adjustment',
    description: 'Apply the exact visible, unexpired preview after human authorization; consumes it, persists the workout, and visibly updates Cadence.',
    inputSchema: previewIdSchema,
  },
  {
    name: 'discard_workout_adjustment',
    description: 'Reject the exact visible preview, keep the original workout, and visibly record that decision in Cadence.',
    inputSchema: previewIdSchema,
  },
] as const;

type Registration = typeof cadenceToolDefinitions[number] & { execute: (input: never) => unknown };
type ModelContext = { registerTool: (registration: Registration, options?: { signal?: AbortSignal }) => void | Promise<void> };

export async function registerCadenceTools(modelContext: ModelContext, services: ReturnTypeOfCadenceServices) {
  const handlers: Record<string, (input: Record<string, unknown>) => unknown> = {
    inspect_training_context: () => services.inspectTrainingContext('site_tool'),
    inspect_activity: (input) => services.inspectActivity(String(input.activityId), 'site_tool'),
    preview_workout_adjustment: (input) => services.previewWorkoutAdjustment(input as never, 'site_tool'),
    apply_workout_adjustment: (input) => services.applyWorkoutAdjustment(String(input.previewId), 'site_tool'),
    discard_workout_adjustment: (input) => services.discardWorkoutAdjustment(String(input.previewId), 'site_tool'),
  };
  const controller = new AbortController();
  try {
    for (const definition of cadenceToolDefinitions) {
      const execute = async (input: never) => {
        try {
          return await handlers[definition.name](input);
        } catch (error) {
          services.recordToolFailure(definition.name, error);
          return { error: {
            code: error instanceof WorkoutDecisionError ? error.code : 'tool_error',
            message: error instanceof Error ? error.message : 'The site tool could not complete the request.',
            recoverable: true,
          } };
        }
      };
      await modelContext.registerTool({ ...definition, execute }, { signal: controller.signal });
    }
  } catch (error) {
    controller.abort();
    throw error;
  }
  return () => controller.abort();
}
