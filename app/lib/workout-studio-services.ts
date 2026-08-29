import type { CadenceRepository, DashboardData } from './cadence-repository';
import { studioActivity, type ActivityActor } from './activity-log.ts';
import {
  approveWorkoutDraft,
  assertApprovedDraft,
  createWorkoutDraft,
  evaluateWorkoutDraft,
  markDraftValidated,
  proposeWorkoutFromIntent,
  repairWorkoutDraft,
  updateWorkoutDraft,
  WorkoutStudioError,
  type StudioConstraints,
  type StudioContext,
  type RepairPriority,
  type RecentTrainingLevel,
  type RiderGoal,
  type TrainingGoal,
  type WorkoutBlock,
  type WorkoutTemplateId,
} from './workout-studio.ts';

export type RiderWorkoutContextInput = {
  goal: RiderGoal;
  availableMinutes: number;
  rideEnvironment: 'indoor' | 'outdoor';
  recentTraining: RecentTrainingLevel;
  ftpWatts: number;
};

const riderGoals: RiderGoal[] = ['endurance', 'ftp', 'vo2_max', 'recovery', 'race_preparation'];
const recentTrainingLevels: RecentTrainingLevel[] = ['low', 'medium', 'hard'];
const assertRiderContext = (input: RiderWorkoutContextInput) => {
  if (!riderGoals.includes(input.goal)
    || !Number.isInteger(input.availableMinutes) || input.availableMinutes < 20 || input.availableMinutes > 240
    || !['indoor', 'outdoor'].includes(input.rideEnvironment)
    || !recentTrainingLevels.includes(input.recentTraining)
    || !Number.isInteger(input.ftpWatts) || input.ftpWatts < 100 || input.ftpWatts > 500) {
    throw new WorkoutStudioError('invalid_draft');
  }
};

const studioContext = (data: DashboardData): StudioContext => ({
  ftpWatts: data.profile.ftp,
  readinessScore: data.readiness.score,
  readinessBand: data.readiness.band,
  protectedRideName: data.protected_sessions[0]?.name ?? 'upcoming priority ride',
  rideEnvironment: data.workout_studio.rideContext.rideEnvironment,
});

const bumpContextVersion = (data: DashboardData) => {
  const revision = Number(data.context_version.match(/-r(\d+)$/)?.[1] ?? 0) + 1;
  data.context_version = `synthetic-v1-r${revision}`;
};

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
  intent: draft.intent,
  templateId: draft.templateId,
  originalBlocks: draft.originalBlocks,
  history: draft.history,
  selection: draft.selection,
  latestEvaluation: draft.latestEvaluation,
  lastRepair: draft.lastRepair,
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
  const log = (data: DashboardData, actor: ActivityActor, action: Parameters<typeof studioActivity>[1], summary: string, outcome: 'success' | 'error' = 'success') => {
    data.activity_log.unshift(studioActivity(actor, action, summary, now(), outcome));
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
        planningContext: {
          goal: data.workout_studio.rideContext.goal,
          availableMinutes: data.workout_studio.rideContext.availableMinutes,
          rideEnvironment: data.workout_studio.rideContext.rideEnvironment,
          recentTraining: data.workout_studio.rideContext.recentTraining,
          ftpWatts: data.profile.ftp,
        },
        contextConfirmedAt: data.workout_studio.rideContext.confirmedAt,
        missingInputs: [
          ...(data.workout_studio.rideContext.confirmedAt ? [] : ['ftpWatts', 'rideEnvironment']),
        ],
        protectedSession: data.protected_sessions[0],
        approvedTemplates: ['over_under', 'sweet_spot', 'endurance'],
        editingBoundaries: { durationMinutes: { minimum: 1, maximum: 60 }, repetitions: { minimum: 1, maximum: 12 }, ftpPercent: { minimum: 40, maximum: 125 } },
        currentDraft: data.workout_studio.draft ? publicDraft(data.workout_studio.draft) : null,
        libraryCount: data.workout_studio.library.length,
        visibleView: 'workout_studio' as const,
      };
    },
    setWorkoutContext(input: { ftpWatts: number; rideEnvironment: 'indoor' | 'outdoor' }, actor: ActivityActor = 'human') {
      if (!Number.isInteger(input.ftpWatts) || input.ftpWatts < 100 || input.ftpWatts > 500 || !['indoor', 'outdoor'].includes(input.rideEnvironment)) {
        throw new WorkoutStudioError('invalid_draft');
      }
      const data = repository.getDashboard();
      data.profile.ftp = input.ftpWatts;
      const confirmedAt = now().toISOString();
      data.workout_studio.rideContext = { ...data.workout_studio.rideContext, rideEnvironment: input.rideEnvironment, confirmedAt };
      if (data.workout_studio.draft) {
        data.workout_studio.draft = updateWorkoutDraft(data.workout_studio.draft, data.workout_studio.draft.blocks, studioContext(data), actor === 'site_tool' ? 'agent_edit' : 'manual_edit', now());
      }
      bumpContextVersion(data);
      log(data, actor, 'context_updated', `Set ${input.ftpWatts} W FTP · ${input.rideEnvironment} ride`);
      persist(data);
      ui.showStudio?.(data.workout_studio.draft?.draftId);
      return { contextVersion: data.context_version, ftpWatts: input.ftpWatts, rideEnvironment: input.rideEnvironment, confirmedAt, draftRevision: data.workout_studio.draft?.revision ?? null, visibleView: 'workout_studio' as const };
    },
    setRiderContext(input: RiderWorkoutContextInput, actor: ActivityActor = 'human') {
      assertRiderContext(input);
      const data = repository.getDashboard();
      data.profile.ftp = input.ftpWatts;
      const confirmedAt = now().toISOString();
      data.workout_studio.rideContext = {
        goal: input.goal,
        availableMinutes: input.availableMinutes,
        rideEnvironment: input.rideEnvironment,
        recentTraining: input.recentTraining,
        confirmedAt,
      };
      if (data.workout_studio.draft) {
        const draftWithCurrentAvailability = {
          ...data.workout_studio.draft,
          constraints: { ...data.workout_studio.draft.constraints, availableMinutes: input.availableMinutes },
        };
        data.workout_studio.draft = updateWorkoutDraft(draftWithCurrentAvailability, draftWithCurrentAvailability.blocks, studioContext(data), actor === 'site_tool' ? 'agent_edit' : 'manual_edit', now());
      }
      bumpContextVersion(data);
      log(data, actor, 'context_updated', `Set ${input.goal.replaceAll('_', ' ')} goal · ${input.availableMinutes} min · ${input.rideEnvironment} · ${input.recentTraining} recent training · ${input.ftpWatts} W FTP`);
      persist(data);
      ui.showStudio?.(data.workout_studio.draft?.draftId);
      return { contextVersion: data.context_version, ...input, confirmedAt, draftRevision: data.workout_studio.draft?.revision ?? null, visibleView: 'workout_studio' as const };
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
    proposeFromIntent(input: { trainingGoal: TrainingGoal; name?: string; intent?: string; targetFtpPercent?: number; constraints: StudioConstraints }, actor: ActivityActor = 'site_tool') {
      const data = repository.getDashboard();
      const proposal = proposeWorkoutFromIntent({ ...input, source: actor === 'site_tool' ? 'site_tool' : 'human' }, studioContext(data), { now: now(), id: options.id });
      data.workout_studio.draft = proposal.draft;
      log(data, actor, 'drafted', `Cadence selected ${proposal.draft.templateId.replace('_', ' ')} for ${input.trainingGoal.replaceAll('_', ' ')} · revision 1`);
      persist(data);
      ui.showStudio?.(proposal.draft.draftId);
      return { ...publicDraft(proposal.draft), selection: proposal.selection, fittingActions: proposal.fittingActions };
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
    renameDraft(draftId: string, expectedRevision: number, name: string, actor: ActivityActor = 'human') {
      const nextName = name.trim();
      if (!nextName || nextName.length > 100) throw new WorkoutStudioError('invalid_draft');
      const data = repository.getDashboard();
      const draft = current(data, draftId);
      if (draft.revision !== expectedRevision) throw new WorkoutStudioError('revision_mismatch');
      const updated = updateWorkoutDraft(draft, draft.blocks, studioContext(data), actor === 'site_tool' ? 'agent_edit' : 'manual_edit', now());
      updated.name = nextName;
      data.workout_studio.draft = updated;
      log(data, actor, 'edited', `Renamed workout to ${nextName} · revision ${updated.revision}`);
      persist(data);
      ui.showStudio?.(updated.draftId);
      return publicDraft(updated);
    },
    setCustomMode(draftId: string, expectedRevision: number, customMode: boolean) {
      const data = repository.getDashboard();
      const draft = current(data, draftId);
      if (draft.revision !== expectedRevision) throw new WorkoutStudioError('revision_mismatch');
      draft.customMode = customMode;
      persist(data);
      return { draftId: draft.draftId, revision: draft.revision, customMode: draft.customMode, visibleView: 'workout_studio' as const };
    },
    evaluateDraft(draftId: string, expectedRevision: number, actor: ActivityActor = 'site_tool') {
      const data = repository.getDashboard();
      const draft = current(data, draftId);
      const evaluation = evaluateWorkoutDraft(draft, expectedRevision, studioContext(data), now());
      draft.latestEvaluation = evaluation;
      log(data, actor, 'evaluated', evaluation.summary);
      persist(data);
      ui.showStudio?.(draft.draftId);
      return { draftId: draft.draftId, ...evaluation, metrics: draft.metrics, constraints: draft.constraints, visibleView: 'workout_studio' as const };
    },
    reviseDraft(draftId: string, expectedRevision: number, input: { objective: 'fit_constraints' | 'preserve_quality' | 'outdoor_ready'; priorities: RepairPriority[] }, actor: ActivityActor = 'site_tool') {
      const data = repository.getDashboard();
      const result = repairWorkoutDraft(current(data, draftId), expectedRevision, studioContext(data), input, now());
      data.workout_studio.draft = result.draft;
      log(data, actor, 'repaired', result.actions.join(' '));
      persist(data);
      ui.showStudio?.(result.draft.draftId);
      return { ...publicDraft(result.draft), repairActions: result.actions };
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
