import type { CadenceRepository, DashboardData } from './cadence-repository';
import { activity, type ActivityActor } from './workout-decision.ts';
import {
  approveWorkoutDraft,
  assertApprovedDraft,
  createWorkoutDraft,
  markDraftValidated,
  updateWorkoutDraft,
  WorkoutStudioError,
  type StudioConstraints,
  type StudioContext,
  type WorkoutBlock,
  type WorkoutTemplateId,
} from './workout-studio.ts';

const studioContext = (data: DashboardData): StudioContext => ({
  ftpWatts: data.profile.ftp,
  readinessScore: data.readiness.score,
  readinessBand: data.readiness.band,
  protectedRideName: data.protected_sessions[0]?.name ?? 'upcoming priority ride',
});

const publicDraft = (draft: NonNullable<DashboardData['workout_studio']['draft']>) => ({
  draftId: draft.draftId,
  name: draft.name,
  status: draft.status,
  revision: draft.revision,
  source: draft.source,
  blocks: draft.blocks,
  metrics: draft.metrics,
  validation: draft.validation,
  constraints: draft.constraints,
  visibleView: 'workout_studio' as const,
});

export function createWorkoutStudioServices(
  repository: CadenceRepository,
  ui: { changed?: (data: DashboardData) => void; showStudio?: (draftId?: string) => void; failed?: (message: string) => void } = {},
  options: { now?: () => Date; id?: () => string } = {},
) {
  const now = () => options.now?.() ?? new Date();
  const persist = (data: DashboardData) => {
    const saved = repository.saveDashboard(data);
    ui.changed?.(saved);
    return saved;
  };
  const log = (data: DashboardData, actor: ActivityActor, action: Parameters<typeof activity>[1], summary: string, outcome: 'success' | 'error' = 'success') => {
    data.activity_log.unshift(activity(actor, action, summary, now(), outcome));
  };
  const current = (data: DashboardData, draftId?: string) => {
    const draft = data.workout_studio.draft;
    if (!draft || (draftId && draft.draftId !== draftId)) throw new WorkoutStudioError('draft_not_found');
    return draft;
  };

  return {
    inspectWorkoutStudio(actor: ActivityActor = 'human') {
      const data = repository.getDashboard();
      if (actor === 'site_tool') {
        log(data, actor, 'inspected', 'Inspected Workout Studio context');
        persist(data);
      }
      ui.showStudio?.(data.workout_studio.draft?.draftId);
      return {
        contextVersion: data.context_version,
        rider: { ftpWatts: data.profile.ftp, readinessScore: data.readiness.score, readinessBand: data.readiness.band },
        protectedSession: data.protected_sessions[0],
        approvedTemplates: ['over_under', 'sweet_spot', 'endurance'],
        editingBoundaries: { durationMinutes: { minimum: 1, maximum: 60 }, repetitions: { minimum: 1, maximum: 12 }, ftpPercent: { minimum: 40, maximum: 125 } },
        currentDraft: data.workout_studio.draft ? publicDraft(data.workout_studio.draft) : null,
        libraryCount: data.workout_studio.library.length,
        visibleView: 'workout_studio' as const,
      };
    },
    createDraft(input: { templateId: WorkoutTemplateId; name?: string; intent?: string; targetFtpPercent?: number; constraints: StudioConstraints }, actor: ActivityActor = 'human') {
      const data = repository.getDashboard();
      const draft = createWorkoutDraft({ ...input, source: actor === 'site_tool' ? 'site_tool' : 'human' }, studioContext(data), { now: now(), id: options.id });
      data.workout_studio.draft = draft;
      log(data, actor, 'drafted', `Created ${draft.name} · revision ${draft.revision}`);
      persist(data);
      ui.showStudio?.(draft.draftId);
      return publicDraft(draft);
    },
    replaceBlocks(draftId: string, expectedRevision: number, blocks: WorkoutBlock[], actor: ActivityActor = 'human') {
      const data = repository.getDashboard();
      const draft = current(data, draftId);
      if (draft.revision !== expectedRevision) throw new WorkoutStudioError('revision_mismatch');
      const updated = updateWorkoutDraft(draft, blocks, studioContext(data), actor === 'site_tool' ? 'agent_edit' : 'manual_edit', now());
      data.workout_studio.draft = updated;
      log(data, actor, 'edited', `Edited ${updated.name} · revision ${updated.revision}`);
      persist(data);
      ui.showStudio?.(updated.draftId);
      return publicDraft(updated);
    },
    validateDraft(draftId: string, expectedRevision: number, actor: ActivityActor = 'human') {
      const data = repository.getDashboard();
      const validated = markDraftValidated(current(data, draftId), expectedRevision, studioContext(data));
      data.workout_studio.draft = validated;
      log(data, actor, 'validated', `Validated exact draft revision ${validated.revision}`);
      persist(data);
      ui.showStudio?.(validated.draftId);
      return publicDraft(validated);
    },
    approveDraft(draftId: string, expectedRevision: number) {
      const data = repository.getDashboard();
      const approved = approveWorkoutDraft(current(data, draftId), expectedRevision, now());
      data.workout_studio.draft = approved;
      log(data, 'human', 'authorized', `Approved exact workout draft revision ${approved.revision}`);
      return persist(data).workout_studio.draft!;
    },
    saveDraft(draftId: string) {
      const data = repository.getDashboard();
      const draft = current(data, draftId);
      assertApprovedDraft(draft);
      const existing = data.workout_studio.library.find((item) => item.draftId === draft.draftId && item.revision === draft.revision);
      if (!existing) data.workout_studio.library.unshift({ libraryId: `library-${options.id?.() ?? crypto.randomUUID()}`, savedAt: now().toISOString(), draftId: draft.draftId, revision: draft.revision, name: draft.name, blocks: structuredClone(draft.blocks), metrics: structuredClone(draft.metrics) });
      log(data, 'human', 'saved', `Saved ${draft.name} to the local workout library`);
      persist(data);
      return data.workout_studio.library[0];
    },
    recordExport(draftId: string, format: 'zwo' | 'json') {
      const data = repository.getDashboard();
      assertApprovedDraft(current(data, draftId));
      log(data, 'human', 'exported', `Downloaded approved ${format.toUpperCase()} workout`);
      persist(data);
    },
    recordToolFailure(toolName: string, error: unknown) {
      const data = repository.getDashboard();
      const message = error instanceof Error ? error.message : 'The Studio request failed validation.';
      log(data, 'site_tool', 'inspected', `${toolName}: ${message}`, 'error');
      persist(data);
      ui.failed?.(message);
      return message;
    },
  };
}

export type WorkoutStudioServices = ReturnType<typeof createWorkoutStudioServices>;
