import type { DashboardData, WorkoutSummary } from './cadence-repository';

export const PREVIEW_TTL_MS = 15 * 60 * 1000;
export const ALLOWED_LEG_FEEL = ['good', 'normal', 'heavy', 'very_heavy'] as const;
export type LegFeel = typeof ALLOWED_LEG_FEEL[number];
export type DecisionStatus = 'awaiting_review' | 'authorized' | 'applied' | 'rejected' | 'expired';
export type ActivityActor = 'human' | 'site_tool';

export type RiderConstraints = {
  availableMinutes: number;
  legFeel: LegFeel;
  preserveProtectedSession: boolean;
};

export type DecisionActivity = {
  id: string;
  actor: ActivityActor;
  action: 'previewed' | 'authorized' | 'applied' | 'rejected' | 'inspected' | 'reset' | 'drafted' | 'edited' | 'evaluated' | 'repaired' | 'validated' | 'saved' | 'exported' | 'context_updated';
  summary: string;
  outcome: 'success' | 'error';
  timestamp: string;
};

export type WorkoutDecision = {
  decisionId: string;
  previewId: string;
  contextVersion: string;
  createdAt: string;
  expiresAt: string;
  status: DecisionStatus;
  authorizedAt?: string;
  appliedAt?: string;
  rejectedAt?: string;
  original: WorkoutSummary;
  proposed: WorkoutSummary;
  constraints: RiderConstraints;
  changes: string[];
  evidence: string[];
  rationale: string[];
  protectedSessionImpact: 'preserved' | 'not_preserved';
};

export type DecisionErrorCode =
  | 'invalid_constraints'
  | 'preview_not_found'
  | 'preview_expired'
  | 'context_changed'
  | 'preview_already_used'
  | 'preview_rejected'
  | 'preview_mismatch'
  | 'review_required'
  | 'proposal_invalid';

export class WorkoutDecisionError extends Error {
  readonly code: DecisionErrorCode;

  constructor(code: DecisionErrorCode, message: string) {
    super(message);
    this.name = 'WorkoutDecisionError';
    this.code = code;
  }
}

const watts = (ftp: number, minimum: number, maximum: number) => ({
  minimum: Math.round(ftp * minimum),
  maximum: Math.round(ftp * maximum),
});

export function validateConstraints(value: RiderConstraints): RiderConstraints {
  if (!Number.isInteger(value.availableMinutes) || value.availableMinutes < 20 || value.availableMinutes > 240) {
    throw new WorkoutDecisionError('invalid_constraints', 'Available time must be a whole number from 20 through 240 minutes.');
  }
  if (!ALLOWED_LEG_FEEL.includes(value.legFeel)) {
    throw new WorkoutDecisionError('invalid_constraints', 'Leg feel must be good, normal, heavy, or very heavy.');
  }
  if (typeof value.preserveProtectedSession !== 'boolean') {
    throw new WorkoutDecisionError('invalid_constraints', 'Protected-session intent must be true or false.');
  }
  return value;
}

export function proposeWorkout(original: WorkoutSummary, constraints: RiderConstraints, ftp: number): WorkoutSummary {
  validateConstraints(constraints);
  const available = Math.min(original.duration_minutes, constraints.availableMinutes);

  if (constraints.legFeel === 'very_heavy' || available < 30) {
    const duration = Math.min(30, available);
    return {
      workout_id: `template-recovery-spin-${duration}`,
      name: `${duration}-minute recovery spin`,
      duration_minutes: duration,
      intensity_band: 'recovery',
      training_cost: 'low',
      intervals: 'Continuous easy spinning',
      target_power_watts: watts(ftp, 0.5, 0.6),
    };
  }

  if (constraints.legFeel === 'heavy') {
    const duration = available >= 45 ? 45 : available;
    return {
      workout_id: `template-tempo-2x10-${duration}`,
      name: '2 × 10 minutes at tempo',
      duration_minutes: duration,
      intensity_band: 'tempo',
      training_cost: 'moderate',
      intervals: '2 × 10 min · 5 min easy between',
      target_power_watts: watts(ftp, 0.8, 0.85),
    };
  }

  if (available < original.duration_minutes) {
    const duration = Math.max(35, available);
    return {
      workout_id: `template-sweet-spot-2x10-${duration}`,
      name: '2 × 10 minutes at sweet spot',
      duration_minutes: duration,
      intensity_band: 'sweet_spot',
      training_cost: 'moderate',
      intervals: '2 × 10 min · 5 min easy between',
      target_power_watts: watts(ftp, 0.88, 0.92),
    };
  }

  return structuredClone(original);
}

export function createWorkoutDecision(
  data: DashboardData,
  constraints: RiderConstraints,
  options: { now?: Date; id?: () => string } = {},
): WorkoutDecision {
  validateConstraints(constraints);
  const now = options.now ?? new Date();
  const id = options.id ?? (() => crypto.randomUUID());
  const proposed = proposeWorkout(data.today_workout, constraints, data.profile.ftp);
  const protectedSessionImpact = constraints.preserveProtectedSession ? 'preserved' : 'not_preserved';
  const evidence = [
    `Readiness ${data.readiness.score}/100 (${data.readiness.band})`,
    `${data.activities[0]?.title ?? 'Recent activity'} · ${data.activities[0]?.training_load ?? 0} load`,
    `${data.protected_sessions[0]?.day ?? 'Upcoming'} ${data.protected_sessions[0]?.name ?? 'priority session'}`,
    data.memories[0]?.insight ?? 'No coaching memory available',
  ];
  const rationale = constraints.legFeel === 'very_heavy'
    ? ['Very heavy legs move today to an approved recovery template.', 'Low training cost creates space before the protected ride.']
    : constraints.legFeel === 'heavy'
      ? ['Heavy legs move intensity below sweet spot while retaining useful aerobic work.', 'Two tempo blocks fit the time limit without carrying high training cost into Saturday.']
      : ['Available time is reduced with an approved condensed template.', 'Intensity remains inside the current FTP-relative coaching range.'];

  return {
    decisionId: `decision-${id()}`,
    previewId: `preview-${id()}`,
    contextVersion: data.context_version,
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + PREVIEW_TTL_MS).toISOString(),
    status: 'awaiting_review',
    original: structuredClone(data.today_workout),
    proposed,
    constraints: structuredClone(constraints),
    changes: [
      `Duration ${data.today_workout.duration_minutes} → ${proposed.duration_minutes} minutes`,
      `Intensity ${data.today_workout.intensity_band.replace('_', ' ')} → ${proposed.intensity_band.replace('_', ' ')}`,
      `Training cost ${data.today_workout.training_cost.replace('_', ' ')} → ${proposed.training_cost.replace('_', ' ')}`,
    ].filter((change, index) => index === 0 || !change.includes('sweet spot → sweet spot')),
    evidence,
    rationale,
    protectedSessionImpact,
  };
}

export function assertCurrentPreview(
  data: DashboardData,
  previewId: string,
  options: { now?: Date; visiblePreviewId?: string; requireAuthorization?: boolean } = {},
) {
  const decision = data.workout_decision;
  if (!decision || decision.previewId !== previewId) throw new WorkoutDecisionError('preview_not_found', 'That preview does not exist in this demo session.');
  if (decision.status === 'applied') throw new WorkoutDecisionError('preview_already_used', 'That preview has already been applied.');
  if (decision.status === 'rejected') throw new WorkoutDecisionError('preview_rejected', 'That preview was rejected. Create a new preview to continue.');
  const now = options.now ?? new Date();
  if (now.getTime() >= new Date(decision.expiresAt).getTime()) throw new WorkoutDecisionError('preview_expired', 'That preview expired. Create and review a new one.');
  if (decision.contextVersion !== data.context_version) throw new WorkoutDecisionError('context_changed', 'Training context changed after this preview was created.');
  if (options.visiblePreviewId !== undefined && options.visiblePreviewId !== previewId) throw new WorkoutDecisionError('preview_mismatch', 'The visible Workout Decision is not showing this preview.');
  if (options.requireAuthorization && !decision.authorizedAt) throw new WorkoutDecisionError('review_required', 'Review and authorize the visible proposal before applying it.');
  const regenerated = proposeWorkout(decision.original, decision.constraints, data.profile.ftp);
  if (JSON.stringify(regenerated) !== JSON.stringify(decision.proposed)) throw new WorkoutDecisionError('proposal_invalid', 'The staged proposal no longer passes current workout rules.');
  return decision;
}

export function activity(actor: ActivityActor, action: DecisionActivity['action'], summary: string, now = new Date(), outcome: DecisionActivity['outcome'] = 'success'): DecisionActivity {
  return { id: crypto.randomUUID(), actor, action, summary, outcome, timestamp: now.toISOString() };
}
