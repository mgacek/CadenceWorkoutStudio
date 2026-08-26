import type { Activity, CadenceRepository, DashboardData } from './cadence-repository';
import {
  activity,
  assertCurrentPreview,
  createWorkoutDecision,
  type ActivityActor,
  type RiderConstraints,
  WorkoutDecisionError,
} from './workout-decision.ts';
import { summarizeWeek } from './training.ts';

const publicWorkout = (workout: DashboardData['today_workout']) => ({
  workoutId: workout.workout_id,
  name: workout.name,
  durationMinutes: workout.duration_minutes,
  intensityBand: workout.intensity_band,
  trainingCost: workout.training_cost,
  intervals: workout.intervals,
  targetPowerWatts: workout.target_power_watts,
});

const publicActivity = (item: Activity) => ({
  activityId: item.id,
  title: item.title,
  date: item.activity_date,
  durationMinutes: item.duration_minutes,
  trainingLoad: item.training_load,
  avgPowerWatts: item.avg_power,
  notes: item.notes,
});

export function inspectTrainingContext(data: DashboardData) {
  return {
    contextVersion: data.context_version,
    rider: { displayName: data.profile.name, ftpWatts: data.profile.ftp, goal: data.profile.goal },
    readiness: { score: data.readiness.score, band: data.readiness.band, updatedAt: data.readiness.updated_at },
    todayWorkout: publicWorkout(data.today_workout),
    weeklyLoad: summarizeWeek(data.activities, data.readiness.updated_at.slice(0, 10)).totalLoad,
    recentActivities: data.activities.map(publicActivity),
    protectedSessions: data.protected_sessions.map((item) => ({
      sessionId: item.session_id,
      day: item.day,
      name: item.name,
      durationMinutes: item.duration_minutes,
      protectionReason: item.protection_reason,
    })),
    allowedLegFeel: ['good', 'normal', 'heavy', 'very_heavy'],
    allowedTimeRangeMinutes: { minimum: 20, maximum: 240 },
  };
}

export function createCadenceServices(
  repository: CadenceRepository,
  ui: { visiblePreviewId?: () => string | undefined; showDecision?: (previewId: string) => void; showActivity?: (activityId: string) => void; changed?: (data: DashboardData) => void; failed?: (message: string) => void } = {},
  options: { now?: () => Date; id?: () => string } = {},
) {
  const now = () => options.now?.() ?? new Date();
  const persist = (data: DashboardData) => {
    const saved = repository.saveDashboard(data);
    ui.changed?.(saved);
    return saved;
  };
  const log = (data: DashboardData, actor: ActivityActor, action: Parameters<typeof activity>[1], summary: string) => {
    data.activity_log.unshift(activity(actor, action, summary, now()));
  };

  return {
    inspectTrainingContext(actor: ActivityActor = 'human') {
      const data = repository.getDashboard();
      if (actor === 'site_tool') {
        log(data, actor, 'inspected', 'Read the bounded training context', now());
        persist(data);
      }
      return inspectTrainingContext(data);
    },
    recordToolFailure(toolName: string, error: unknown) {
      const data = repository.getDashboard();
      const message = error instanceof Error ? error.message : 'The request failed validation.';
      data.activity_log.unshift(activity('site_tool', 'inspected', `${toolName}: ${message}`, now(), 'error'));
      persist(data);
      ui.failed?.(message);
      return message;
    },
    inspectActivity(activityId: string, actor: ActivityActor = 'human') {
      const data = repository.getDashboard();
      const item = data.activities.find((candidate) => candidate.id === activityId);
      if (!item) throw new WorkoutDecisionError('proposal_invalid', 'Synthetic activity not found.');
      log(data, actor, 'inspected', `Opened ${item.title}`, now());
      persist(data);
      ui.showActivity?.(activityId);
      return { ...publicActivity(item), analysis: data.analyses[0], visibleView: 'activity_analysis' as const };
    },
    previewWorkoutAdjustment(constraints: RiderConstraints, actor: ActivityActor = 'human') {
      const data = repository.getDashboard();
      const decision = createWorkoutDecision(data, constraints, { now: now(), id: options.id });
      data.workout_decision = decision;
      log(data, actor, 'previewed', `Staged ${decision.proposed.duration_minutes}-minute ${decision.proposed.intensity_band.replace('_', ' ')} proposal`, now());
      persist(data);
      ui.showDecision?.(decision.previewId);
      return {
        previewId: decision.previewId,
        contextVersion: decision.contextVersion,
        expiresAt: decision.expiresAt,
        status: decision.status,
        original: publicWorkout(decision.original),
        proposed: publicWorkout(decision.proposed),
        changes: decision.changes,
        evidence: decision.evidence,
        rationale: decision.rationale,
        protectedSessionImpact: decision.protectedSessionImpact,
        visibleView: 'workout_decision' as const,
      };
    },
    authorizeWorkoutAdjustment(previewId: string) {
      const data = repository.getDashboard();
      const decision = assertCurrentPreview(data, previewId, { now: now(), visiblePreviewId: ui.visiblePreviewId?.() });
      decision.status = 'authorized';
      decision.authorizedAt = now().toISOString();
      log(data, 'human', 'authorized', 'Authorized the exact visible proposal', now());
      return persist(data).workout_decision!;
    },
    applyWorkoutAdjustment(previewId: string, actor: ActivityActor = 'human') {
      const data = repository.getDashboard();
      const decision = assertCurrentPreview(data, previewId, {
        now: now(),
        visiblePreviewId: ui.visiblePreviewId?.(),
        requireAuthorization: true,
      });
      data.today_workout = structuredClone(decision.proposed);
      decision.status = 'applied';
      decision.appliedAt = now().toISOString();
      log(data, actor, 'applied', `Applied ${decision.proposed.name}`, now());
      persist(data);
      return {
        decisionId: decision.decisionId,
        resultingWorkout: publicWorkout(data.today_workout),
        appliedAt: decision.appliedAt,
        consumedPreviewId: previewId,
        contextVersion: data.context_version,
        status: decision.status,
      };
    },
    discardWorkoutAdjustment(previewId: string, actor: ActivityActor = 'human', disposition: 'keep_original' | 'reject' = 'reject') {
      const data = repository.getDashboard();
      const decision = assertCurrentPreview(data, previewId, { now: now(), visiblePreviewId: ui.visiblePreviewId?.() });
      decision.status = 'rejected';
      decision.rejectedAt = now().toISOString();
      log(data, actor, 'rejected', disposition === 'keep_original' ? 'Kept the original workout' : 'Rejected the staged proposal', now());
      persist(data);
      return { decision, currentWorkout: publicWorkout(data.today_workout) };
    },
  };
}
