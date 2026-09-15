export const WORKOUT_TEMPLATE_IDS = ['over_under', 'sweet_spot', 'endurance'] as const;
export type WorkoutTemplateId = typeof WORKOUT_TEMPLATE_IDS[number];
export const TRAINING_GOALS = ['threshold_variability', 'sustained_power', 'aerobic_endurance'] as const;
export type TrainingGoal = typeof TRAINING_GOALS[number];
export const RIDER_GOALS = ['endurance', 'ftp', 'vo2_max', 'recovery', 'race_preparation'] as const;
export type RiderGoal = typeof RIDER_GOALS[number];
export const RECENT_TRAINING_LEVELS = ['low', 'medium', 'hard'] as const;
export type RecentTrainingLevel = typeof RECENT_TRAINING_LEVELS[number];
export const REPAIR_PRIORITIES = ['preserve_threshold_time', 'preserve_cooldown', 'protect_upcoming_ride', 'outdoor_execution'] as const;
export type RepairPriority = typeof REPAIR_PRIORITIES[number];
export type WorkoutBlockType = 'warmup' | 'work' | 'recovery' | 'cooldown';
export type StudioDraftStatus = 'draft' | 'validated' | 'approved';

export type WorkoutBlock = {
  id: string;
  type: WorkoutBlockType;
  label: string;
  durationMinutes: number;
  repetitions: number;
  targetFtpPercent: number;
  endFtpPercent?: number;
};

export type StudioConstraints = {
  availableMinutes: number;
  maxTrainingLoad: number;
  cooldownMinutes: number;
  preserveProtectedSession: boolean;
};

export type WorkoutMetrics = {
  durationMinutes: number;
  intensityFactor: number;
  trainingLoad: number;
  timeInZoneMinutes: Record<'recovery' | 'endurance' | 'tempo' | 'threshold' | 'vo2', number>;
};

export type ValidationMessage = {
  code: string;
  severity: 'error' | 'warning' | 'ok';
  message: string;
};

export type WorkoutDraftEvaluation = {
  revision: number;
  evaluatedAt: string;
  summary: string;
  blockingIssues: ValidationMessage[];
  warnings: ValidationMessage[];
  changedBlocks: Array<{ blockId: string; label: string; changes: string[] }>;
  recommendations: Array<{ code: string; action: string; tradeoff: string }>;
  protectedSessionImpact: 'preserved' | 'at_risk';
};

export type WorkoutProposalSelection = {
  trainingGoal: TrainingGoal;
  rationale: string;
  rejectedAlternatives: Array<{ templateId: WorkoutTemplateId; reason: string }>;
};

export type WorkoutRepairRecord = {
  fromRevision: number;
  toRevision: number;
  objective: 'fit_constraints' | 'preserve_quality' | 'outdoor_ready';
  priorities: RepairPriority[];
  actions: string[];
};

export type WorkoutDraftSnapshot = {
  revision: number;
  recordedAt: string;
  source: 'created' | 'manual_edit' | 'agent_edit';
  blocks: WorkoutBlock[];
};

export type WorkoutStudioDraft = {
  draftId: string;
  name: string;
  intent: string;
  templateId: WorkoutTemplateId;
  source: 'human' | 'site_tool';
  status: StudioDraftStatus;
  revision: number;
  createdAt: string;
  updatedAt: string;
  validatedRevision?: number;
  approvedRevision?: number;
  approvedAt?: string;
  constraints: StudioConstraints;
  originalBlocks: WorkoutBlock[];
  blocks: WorkoutBlock[];
  history: WorkoutDraftSnapshot[];
  validation: ValidationMessage[];
  metrics: WorkoutMetrics;
  selection?: WorkoutProposalSelection;
  latestEvaluation?: WorkoutDraftEvaluation;
  lastRepair?: WorkoutRepairRecord;
  customMode?: boolean;
};

export type WorkoutLibraryItem = {
  libraryId: string;
  savedAt: string;
  draftId: string;
  revision: number;
  name: string;
  blocks: WorkoutBlock[];
  metrics: WorkoutMetrics;
};

export type WorkoutStudioState = {
  draft: WorkoutStudioDraft | null;
  library: WorkoutLibraryItem[];
  rideContext: {
    goal: RiderGoal;
    rideEnvironment: 'indoor' | 'outdoor' | null;
    recentTraining: RecentTrainingLevel;
    availableMinutes: number;
    confirmedAt?: string;
  };
};

export type StudioContext = {
  ftpWatts: number;
  readinessScore: number;
  readinessBand: string;
  protectedRideName: string;
  rideEnvironment?: 'indoor' | 'outdoor' | null;
};

export class WorkoutStudioError extends Error {
  readonly code: 'invalid_draft' | 'draft_not_found' | 'revision_mismatch' | 'validation_required' | 'approval_required';

  constructor(code: 'invalid_draft' | 'draft_not_found' | 'revision_mismatch' | 'validation_required' | 'approval_required') {
    super({
      invalid_draft: 'The workout contains values outside Cadence’s editing boundaries.',
      draft_not_found: 'No current workout draft exists.',
      revision_mismatch: 'The workout changed. Validate the exact current revision before continuing.',
      validation_required: 'Resolve validation errors and validate the exact current revision first.',
      approval_required: 'Approve the exact current revision before exporting it.',
    }[code]);
    this.name = 'WorkoutStudioError';
    this.code = code;
  }
}

const block = (id: string, type: WorkoutBlockType, label: string, durationMinutes: number, repetitions: number, targetFtpPercent: number, endFtpPercent?: number): WorkoutBlock => ({
  id, type, label, durationMinutes, repetitions, targetFtpPercent, ...(endFtpPercent === undefined ? {} : { endFtpPercent }),
});

export function assertWorkoutBlocks(blocks: WorkoutBlock[]) {
  if (!Array.isArray(blocks) || blocks.length < 1 || blocks.length > 20 || blocks.some((item) => (
    !item || typeof item !== 'object'
    || typeof item.id !== 'string' || item.id.trim().length === 0
    || !['warmup', 'work', 'recovery', 'cooldown'].includes(item.type)
    || typeof item.label !== 'string' || item.label.trim().length === 0 || item.label.length > 80
    || !Number.isFinite(item.durationMinutes) || item.durationMinutes < 1 || item.durationMinutes > 60
    || !Number.isInteger(item.repetitions) || item.repetitions < 1 || item.repetitions > 12
    || !Number.isFinite(item.targetFtpPercent) || item.targetFtpPercent < 40 || item.targetFtpPercent > 125
    || (item.endFtpPercent !== undefined && (!Number.isFinite(item.endFtpPercent) || item.endFtpPercent < 40 || item.endFtpPercent > 125))
  ))) throw new WorkoutStudioError('invalid_draft');
}

export function assertStudioConstraints(constraints: StudioConstraints) {
  if (!Number.isInteger(constraints.availableMinutes) || constraints.availableMinutes < 20 || constraints.availableMinutes > 240
    || !Number.isInteger(constraints.maxTrainingLoad) || constraints.maxTrainingLoad < 10 || constraints.maxTrainingLoad > 200
    || !Number.isInteger(constraints.cooldownMinutes) || constraints.cooldownMinutes < 5 || constraints.cooldownMinutes > 30
    || typeof constraints.preserveProtectedSession !== 'boolean') throw new WorkoutStudioError('invalid_draft');
}

export function createTemplateBlocks(templateId: WorkoutTemplateId, targetFtpPercent = 95, cooldownMinutes = 10): WorkoutBlock[] {
  if (!WORKOUT_TEMPLATE_IDS.includes(templateId)) throw new WorkoutStudioError('invalid_draft');
  if (templateId === 'over_under') return [
    block('warmup', 'warmup', 'Progressive warmup', 11, 1, 50, 75),
    block('over', 'work', 'Over', 2, 4, Math.min(105, targetFtpPercent + 5)),
    block('under', 'work', 'Under', 4, 4, Math.max(80, targetFtpPercent - 5)),
    block('recovery', 'recovery', 'Set recovery', 5, 3, 55),
    block('cooldown', 'cooldown', 'Cooldown', cooldownMinutes, 1, 50, 40),
  ];
  if (templateId === 'sweet_spot') return [
    block('warmup', 'warmup', 'Progressive warmup', 10, 1, 50, 75),
    block('sweet-spot', 'work', 'Sweet spot', 12, 3, Math.min(92, targetFtpPercent)),
    block('recovery', 'recovery', 'Easy between sets', 4, 2, 55),
    block('cooldown', 'cooldown', 'Cooldown', cooldownMinutes, 1, 50, 40),
  ];
  return [
    block('warmup', 'warmup', 'Progressive warmup', 10, 1, 50, 70),
    block('endurance', 'work', 'Endurance', 40, 1, Math.min(75, targetFtpPercent)),
    block('cooldown', 'cooldown', 'Cooldown', cooldownMinutes, 1, 50, 40),
  ];
}

/** Expand consecutive work blocks and their recovery into chronological sets.
 * Unequal repetition counts retain every requested step, in round order.
 * Other blocks (including explicitly interleaved custom blocks) keep their order.
 */
export function expandWorkoutSteps(blocks: WorkoutBlock[]): WorkoutBlock[] {
  const steps: WorkoutBlock[] = [];
  for (let index = 0; index < blocks.length;) {
    const group = [blocks[index++]];
    if (group[0].type === 'work') {
      while (index < blocks.length && blocks[index].type === 'work') group.push(blocks[index++]);
      if (blocks[index]?.type === 'recovery') group.push(blocks[index++]);
    }
    const rounds = Math.max(...group.map((item) => item.repetitions));
    for (let round = 0; round < rounds; round++) {
      for (const item of group) {
        if (round < item.repetitions) steps.push({ ...item, repetitions: 1 });
      }
    }
  }
  return steps;
}

const averageIntensity = (item: WorkoutBlock) => ((item.targetFtpPercent + (item.endFtpPercent ?? item.targetFtpPercent)) / 2) / 100;
const zoneFor = (ftpPercent: number): keyof WorkoutMetrics['timeInZoneMinutes'] => ftpPercent < 60 ? 'recovery' : ftpPercent < 80 ? 'endurance' : ftpPercent < 90 ? 'tempo' : ftpPercent <= 105 ? 'threshold' : 'vo2';

export function calculateWorkoutMetrics(blocks: WorkoutBlock[]): WorkoutMetrics {
  const timeInZoneMinutes: WorkoutMetrics['timeInZoneMinutes'] = { recovery: 0, endurance: 0, tempo: 0, threshold: 0, vo2: 0 };
  let durationMinutes = 0;
  let weightedIntensity = 0;
  for (const item of blocks) {
    const minutes = item.durationMinutes * item.repetitions;
    const intensity = averageIntensity(item);
    durationMinutes += minutes;
    weightedIntensity += minutes * intensity * intensity;
    timeInZoneMinutes[zoneFor(intensity * 100)] += minutes;
  }
  const intensityFactor = durationMinutes ? Math.sqrt(weightedIntensity / durationMinutes) : 0;
  return {
    durationMinutes: Math.round(durationMinutes * 10) / 10,
    intensityFactor: Math.round(intensityFactor * 100) / 100,
    trainingLoad: Math.round((durationMinutes / 60) * intensityFactor * intensityFactor * 100),
    timeInZoneMinutes,
  };
}

export function validateWorkoutDraft(draft: WorkoutStudioDraft, context: StudioContext): ValidationMessage[] {
  const messages: ValidationMessage[] = [];
  if (!context.rideEnvironment) messages.push({ code: 'ride_context', severity: 'error', message: 'Confirm current FTP and whether this workout will be ridden indoors or outdoors.' });
  if (!draft.blocks.length || draft.blocks.some((item) => !Number.isFinite(item.durationMinutes) || item.durationMinutes < 1 || item.durationMinutes > 60 || !Number.isInteger(item.repetitions) || item.repetitions < 1 || item.repetitions > 12 || item.targetFtpPercent < 40 || item.targetFtpPercent > 125 || (item.endFtpPercent !== undefined && (item.endFtpPercent < 40 || item.endFtpPercent > 125)))) {
    messages.push({ code: 'block_bounds', severity: 'error', message: 'Each block must be 1–60 minutes, 1–12 repetitions, and 40–125% FTP.' });
  }
  if (draft.metrics.durationMinutes > draft.constraints.availableMinutes) messages.push({ code: 'available_time', severity: 'error', message: `${draft.metrics.durationMinutes} minutes exceeds the ${draft.constraints.availableMinutes}-minute time limit.` });
  if (draft.metrics.trainingLoad > draft.constraints.maxTrainingLoad) messages.push({ code: 'training_load', severity: 'error', message: `Training load ${draft.metrics.trainingLoad} exceeds the limit of ${draft.constraints.maxTrainingLoad}.` });
  const cooldown = draft.blocks.filter((item) => item.type === 'cooldown').reduce((total, item) => total + item.durationMinutes * item.repetitions, 0);
  if (cooldown < draft.constraints.cooldownMinutes) messages.push({ code: 'cooldown', severity: 'error', message: `Cooldown is ${cooldown} minutes; the draft requires at least ${draft.constraints.cooldownMinutes}.` });
  if (draft.constraints.preserveProtectedSession && draft.metrics.trainingLoad > 75) messages.push({ code: 'protected_session', severity: 'error', message: `${context.protectedRideName} is protected; keep this workout at 75 load or below.` });
  if (context.readinessScore < 75 && draft.blocks.some((item) => item.targetFtpPercent > 105)) messages.push({ code: 'readiness_intensity', severity: 'warning', message: `Readiness is ${context.readinessBand}; power above 105% FTP should be used sparingly.` });
  if (context.rideEnvironment === 'outdoor' && draft.blocks.some((item) => item.durationMinutes <= 2 && item.repetitions > 3)) messages.push({ code: 'outdoor_execution', severity: 'warning', message: 'Outdoor execution needs uninterrupted terrain; treat short power changes as ranges when traffic or terrain intervenes.' });
  if (!messages.some((item) => item.severity === 'error')) messages.push({ code: 'within_boundaries', severity: 'ok', message: `Current revision fits time, load, FTP, cooldown, and ${context.protectedRideName} boundaries.` });
  return messages;
}

export function createWorkoutDraft(input: {
  templateId: WorkoutTemplateId;
  name?: string;
  intent?: string;
  targetFtpPercent?: number;
  constraints: StudioConstraints;
  source: 'human' | 'site_tool';
}, context: StudioContext, options: { now?: Date; id?: () => string } = {}): WorkoutStudioDraft {
  assertStudioConstraints(input.constraints);
  if (input.targetFtpPercent !== undefined && (!Number.isInteger(input.targetFtpPercent) || input.targetFtpPercent < 60 || input.targetFtpPercent > 105)) throw new WorkoutStudioError('invalid_draft');
  if (input.name !== undefined && (!input.name.trim() || input.name.length > 100)) throw new WorkoutStudioError('invalid_draft');
  if (input.intent !== undefined && (!input.intent.trim() || input.intent.length > 300)) throw new WorkoutStudioError('invalid_draft');
  const now = options.now ?? new Date();
  const id = options.id ?? (() => crypto.randomUUID());
  const blocks = createTemplateBlocks(input.templateId, input.targetFtpPercent, input.constraints.cooldownMinutes);
  const metrics = calculateWorkoutMetrics(blocks);
  const draft: WorkoutStudioDraft = {
    draftId: `draft-${id()}`,
    name: input.name?.trim() || ({ over_under: 'North Ridge Over-Unders', sweet_spot: 'Controlled Sweet Spot', endurance: 'Aerobic Foundation' }[input.templateId]),
    intent: input.intent?.trim() || 'Build a bounded workout from an approved Cadence template.',
    templateId: input.templateId,
    source: input.source,
    status: 'draft',
    revision: 1,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    constraints: structuredClone(input.constraints),
    originalBlocks: structuredClone(blocks),
    blocks,
    history: [{ revision: 1, recordedAt: now.toISOString(), source: 'created', blocks: structuredClone(blocks) }],
    validation: [],
    metrics,
  };
  draft.validation = validateWorkoutDraft(draft, context);
  return draft;
}

const templateForGoal = (goal: TrainingGoal): WorkoutTemplateId => ({
  threshold_variability: 'over_under',
  sustained_power: 'sweet_spot',
  aerobic_endurance: 'endurance',
}[goal] as WorkoutTemplateId);

const selectionForGoal = (goal: TrainingGoal): WorkoutProposalSelection => {
  const templateId = templateForGoal(goal);
  const rationale = {
    threshold_variability: 'Cadence selected over-unders because alternating threshold pressure matches the requested ability to absorb changing climbing demands.',
    sustained_power: 'Cadence selected sweet spot because long, repeatable intervals best match sustained power with controlled training cost.',
    aerobic_endurance: 'Cadence selected endurance because continuous aerobic work best matches durable volume while protecting the rest of the week.',
  }[goal];
  const reasons: Record<WorkoutTemplateId, string> = {
    over_under: 'More intensity variation than this training goal requires.',
    sweet_spot: 'More sustained threshold-adjacent work than this training goal requires.',
    endurance: 'Does not provide enough threshold-specific stimulus for this training goal.',
  };
  return {
    trainingGoal: goal,
    rationale,
    rejectedAlternatives: WORKOUT_TEMPLATE_IDS.filter((candidate) => candidate !== templateId).map((candidate) => ({ templateId: candidate, reason: reasons[candidate] })),
  };
};

function repairBlocksToConstraints(blocks: WorkoutBlock[], constraints: StudioConstraints, context: StudioContext, priorities: RepairPriority[]) {
  const repaired = structuredClone(blocks);
  const before = structuredClone(blocks);
  const cooldown = repaired.find((item) => item.type === 'cooldown');
  if (cooldown && cooldown.durationMinutes * cooldown.repetitions < constraints.cooldownMinutes) {
    cooldown.durationMinutes = Math.ceil(constraints.cooldownMinutes / cooldown.repetitions);
  }

  if (priorities.includes('outdoor_execution') && context.rideEnvironment === 'outdoor') {
    for (const item of repaired) {
      if (item.durationMinutes <= 2 && item.repetitions > 3) {
        const total = item.durationMinutes * item.repetitions;
        item.durationMinutes = total % 4 === 0 ? 4 : 3;
        item.repetitions = Math.max(1, Math.round(total / item.durationMinutes));
      }
    }
  }

  const duration = () => calculateWorkoutMetrics(repaired).durationMinutes;
  const recoveries = repaired.filter((item) => item.type === 'recovery');
  const easyBlocks = repaired.filter((item) => item.type === 'recovery' || item.type === 'warmup');
  const singleBlockCandidates = easyBlocks.flatMap((item, blockOrder) => {
    const candidates: Array<{ blocks: WorkoutBlock[]; durationMinutes: number; blockOrder: number; changeOrder: number }> = [];
    const blockIndex = repaired.findIndex((candidate) => candidate.id === item.id);
    const minimumDuration = item.type === 'warmup' ? 5 : 1;
    for (let nextDuration = Math.floor(item.durationMinutes - 1); nextDuration >= minimumDuration; nextDuration -= 1) {
      const candidateBlocks = structuredClone(repaired);
      candidateBlocks[blockIndex].durationMinutes = nextDuration;
      const candidateDuration = calculateWorkoutMetrics(candidateBlocks).durationMinutes;
      if (candidateDuration <= constraints.availableMinutes) candidates.push({ blocks: candidateBlocks, durationMinutes: candidateDuration, blockOrder, changeOrder: 0 });
    }
    for (let nextRepetitions = item.repetitions - 1; nextRepetitions >= 1; nextRepetitions -= 1) {
      const candidateBlocks = structuredClone(repaired);
      candidateBlocks[blockIndex].repetitions = nextRepetitions;
      const candidateDuration = calculateWorkoutMetrics(candidateBlocks).durationMinutes;
      if (candidateDuration <= constraints.availableMinutes) candidates.push({ blocks: candidateBlocks, durationMinutes: candidateDuration, blockOrder, changeOrder: 1 });
    }
    return candidates;
  }).sort((left, right) =>
    (constraints.availableMinutes - left.durationMinutes) - (constraints.availableMinutes - right.durationMinutes)
    || left.blockOrder - right.blockOrder
    || left.changeOrder - right.changeOrder);

  if (duration() > constraints.availableMinutes && singleBlockCandidates[0]) {
    repaired.splice(0, repaired.length, ...singleBlockCandidates[0].blocks);
  } else {
    for (const item of recoveries) {
      while (duration() > constraints.availableMinutes && item.repetitions > 1) item.repetitions -= 1;
      if (duration() > constraints.availableMinutes && item.durationMinutes > 1) item.durationMinutes -= Math.min(item.durationMinutes - 1, duration() - constraints.availableMinutes);
    }
    for (const item of repaired.filter((candidate) => candidate.type === 'warmup')) {
      if (duration() > constraints.availableMinutes && item.durationMinutes > 5) item.durationMinutes -= Math.min(item.durationMinutes - 5, duration() - constraints.availableMinutes);
    }
  }
  for (const item of repaired.filter((candidate) => candidate.type === 'work').sort((a, b) => a.targetFtpPercent - b.targetFtpPercent)) {
    while (duration() > constraints.availableMinutes && item.repetitions > 1) item.repetitions -= 1;
    if (duration() > constraints.availableMinutes && item.durationMinutes > 1) item.durationMinutes -= Math.min(item.durationMinutes - 1, duration() - constraints.availableMinutes);
  }

  const effectiveLoadLimit = constraints.preserveProtectedSession ? Math.min(constraints.maxTrainingLoad, 75) : constraints.maxTrainingLoad;
  const work = repaired.filter((item) => item.type === 'work').sort((a, b) => b.targetFtpPercent - a.targetFtpPercent);
  let attempts = 0;
  while (calculateWorkoutMetrics(repaired).trainingLoad > effectiveLoadLimit && attempts < 300) {
    const target = work.find((item) => item.targetFtpPercent > 60);
    if (!target) break;
    target.targetFtpPercent -= 1;
    if (target.endFtpPercent !== undefined) target.endFtpPercent = Math.min(target.endFtpPercent, target.targetFtpPercent);
    work.sort((a, b) => b.targetFtpPercent - a.targetFtpPercent);
    attempts += 1;
  }

  const actions = repaired.flatMap((item) => {
    const original = before.find((candidate) => candidate.id === item.id);
    if (!original) return [`Added ${item.label}.`];
    const changes = [
      original.durationMinutes !== item.durationMinutes ? `duration ${original.durationMinutes}→${item.durationMinutes} min` : '',
      original.repetitions !== item.repetitions ? `repetitions ${original.repetitions}→${item.repetitions}` : '',
      original.targetFtpPercent !== item.targetFtpPercent ? `power ${original.targetFtpPercent}→${item.targetFtpPercent}% FTP` : '',
    ].filter(Boolean);
    return changes.length ? [`Adjusted ${item.label}: ${changes.join(', ')}.`] : [];
  });
  return { blocks: repaired, actions };
}

export function previewWorkoutRepair(draft: Pick<WorkoutStudioDraft, 'blocks' | 'constraints'>, context: StudioContext, priorities: RepairPriority[]) {
  const repaired = repairBlocksToConstraints(draft.blocks, draft.constraints, context, priorities);
  return { ...repaired, metrics: calculateWorkoutMetrics(repaired.blocks) };
}

export function proposeWorkoutFromIntent(input: {
  trainingGoal: TrainingGoal;
  name?: string;
  intent?: string;
  targetFtpPercent?: number;
  constraints: StudioConstraints;
  source: 'human' | 'site_tool';
}, context: StudioContext, options: { now?: Date; id?: () => string } = {}) {
  if (!TRAINING_GOALS.includes(input.trainingGoal)) throw new WorkoutStudioError('invalid_draft');
  const selection = selectionForGoal(input.trainingGoal);
  const draft = createWorkoutDraft({ ...input, templateId: templateForGoal(input.trainingGoal) }, context, options);
  const fitted = repairBlocksToConstraints(draft.blocks, draft.constraints, context, ['preserve_cooldown', 'protect_upcoming_ride']);
  draft.blocks = fitted.blocks;
  draft.originalBlocks = structuredClone(fitted.blocks);
  draft.history[0].blocks = structuredClone(fitted.blocks);
  draft.metrics = calculateWorkoutMetrics(fitted.blocks);
  draft.validation = validateWorkoutDraft(draft, context);
  draft.selection = selection;
  return { draft, selection, fittingActions: fitted.actions };
}

export function evaluateWorkoutDraft(draft: WorkoutStudioDraft, expectedRevision: number, context: StudioContext, now = new Date()): WorkoutDraftEvaluation {
  if (draft.revision !== expectedRevision) throw new WorkoutStudioError('revision_mismatch');
  const validation = validateWorkoutDraft(draft, context);
  const blockingIssues = validation.filter((item) => item.severity === 'error');
  const warnings = validation.filter((item) => item.severity === 'warning');
  const changedBlocks = draft.blocks.flatMap((item) => {
    const original = draft.originalBlocks.find((candidate) => candidate.id === item.id);
    if (!original) return [{ blockId: item.id, label: item.label, changes: ['Added block'] }];
    const changes = [
      original.durationMinutes !== item.durationMinutes ? `Duration ${original.durationMinutes}→${item.durationMinutes} minutes` : '',
      original.repetitions !== item.repetitions ? `Repetitions ${original.repetitions}→${item.repetitions}` : '',
      original.targetFtpPercent !== item.targetFtpPercent ? `Power ${original.targetFtpPercent}→${item.targetFtpPercent}% FTP` : '',
    ].filter(Boolean);
    return changes.length ? [{ blockId: item.id, label: item.label, changes }] : [];
  });
  const recommendations = validation.flatMap((item) => {
    if (item.code === 'ride_context') return [{ code: item.code, action: 'Confirm current FTP and indoor or outdoor execution.', tradeoff: 'The workout cannot be validated without current rider context.' }];
    if (item.code === 'available_time') return [{ code: item.code, action: 'Recover time from easy recovery or warmup blocks before removing quality work.', tradeoff: 'Less easy spinning increases execution density.' }];
    if (item.code === 'training_load' || item.code === 'protected_session') return [{ code: item.code, action: 'Lower the highest work targets until load fits the ceiling.', tradeoff: 'Reduced intensity preserves freshness for the protected ride.' }];
    if (item.code === 'cooldown') return [{ code: item.code, action: 'Restore the requested cooldown before changing work intervals.', tradeoff: 'Other blocks may need to shorten to preserve total time.' }];
    if (item.code === 'outdoor_execution') return [{ code: item.code, action: 'Convert short repeated changes into longer terrain-tolerant steps.', tradeoff: 'The physiological target stays similar but the over-under rhythm becomes less precise.' }];
    return [];
  });
  if (!blockingIssues.length) recommendations.push({ code: 'validate_exact_revision', action: 'Validate this exact revision for athlete review.', tradeoff: 'Any later edit will require evaluation and validation again.' });
  return {
    revision: draft.revision,
    evaluatedAt: now.toISOString(),
    summary: blockingIssues.length ? `${blockingIssues.length} blocking constraint${blockingIssues.length === 1 ? '' : 's'} found on revision ${draft.revision}.` : `Revision ${draft.revision} fits every blocking Cadence boundary.`,
    blockingIssues,
    warnings,
    changedBlocks,
    recommendations,
    protectedSessionImpact: draft.constraints.preserveProtectedSession && draft.metrics.trainingLoad <= 75 ? 'preserved' : 'at_risk',
  };
}

export function repairWorkoutDraft(draft: WorkoutStudioDraft, expectedRevision: number, context: StudioContext, input: {
  objective: 'fit_constraints' | 'preserve_quality' | 'outdoor_ready';
  priorities: RepairPriority[];
}, now = new Date()) {
  if (draft.revision !== expectedRevision) throw new WorkoutStudioError('revision_mismatch');
  if (!['fit_constraints', 'preserve_quality', 'outdoor_ready'].includes(input.objective)
    || input.priorities.length < 1 || input.priorities.length > 4
    || new Set(input.priorities).size !== input.priorities.length
    || !input.priorities.every((priority) => REPAIR_PRIORITIES.includes(priority))) throw new WorkoutStudioError('invalid_draft');
  const priorities = input.objective === 'outdoor_ready' && !input.priorities.includes('outdoor_execution') ? [...input.priorities, 'outdoor_execution' as const] : input.priorities;
  const repaired = previewWorkoutRepair(draft, context, priorities);
  if (!repaired.actions.length) return { draft: structuredClone(draft), actions: ['No block changes were needed; the current revision already fits the requested objective.'] };
  const updated = updateWorkoutDraft(draft, repaired.blocks, context, 'agent_edit', now);
  updated.lastRepair = { fromRevision: draft.revision, toRevision: updated.revision, objective: input.objective, priorities, actions: repaired.actions };
  updated.latestEvaluation = evaluateWorkoutDraft(updated, updated.revision, context, now);
  return { draft: updated, actions: repaired.actions };
}

export function updateWorkoutDraft(draft: WorkoutStudioDraft, blocks: WorkoutBlock[], context: StudioContext, source: 'manual_edit' | 'agent_edit' = 'manual_edit', now = new Date()): WorkoutStudioDraft {
  assertWorkoutBlocks(blocks);
  const updated: WorkoutStudioDraft = {
    ...structuredClone(draft),
    status: 'draft', revision: draft.revision + 1, updatedAt: now.toISOString(), blocks: structuredClone(blocks),
    validatedRevision: undefined, approvedRevision: undefined, approvedAt: undefined,
    latestEvaluation: undefined,
    metrics: calculateWorkoutMetrics(blocks), validation: [],
  };
  updated.history.push({ revision: updated.revision, recordedAt: updated.updatedAt, source, blocks: structuredClone(blocks) });
  updated.validation = validateWorkoutDraft(updated, context);
  return updated;
}

export function markDraftValidated(draft: WorkoutStudioDraft, expectedRevision: number, context: StudioContext): WorkoutStudioDraft {
  if (draft.revision !== expectedRevision) throw new WorkoutStudioError('revision_mismatch');
  const validation = validateWorkoutDraft(draft, context);
  if (validation.some((item) => item.severity === 'error')) throw new WorkoutStudioError('validation_required');
  return { ...structuredClone(draft), status: 'validated', validatedRevision: draft.revision, approvedRevision: undefined, approvedAt: undefined, validation };
}

export function approveWorkoutDraft(draft: WorkoutStudioDraft, expectedRevision: number, now = new Date()): WorkoutStudioDraft {
  if (draft.revision !== expectedRevision || draft.validatedRevision !== expectedRevision) throw new WorkoutStudioError('revision_mismatch');
  return { ...structuredClone(draft), status: 'approved', approvedRevision: expectedRevision, approvedAt: now.toISOString() };
}

export function assertApprovedDraft(draft: WorkoutStudioDraft | null): asserts draft is WorkoutStudioDraft {
  if (!draft) throw new WorkoutStudioError('draft_not_found');
  if (draft.status !== 'approved' || draft.approvedRevision !== draft.revision) throw new WorkoutStudioError('approval_required');
}

export function serializeWorkoutJson(draft: WorkoutStudioDraft, ftpWatts: number) {
  assertApprovedDraft(draft);
  return JSON.stringify({ format: 'cadence-workout-v1', name: draft.name, ftpWatts, revision: draft.revision, metrics: draft.metrics, blocks: draft.blocks }, null, 2);
}

const xml = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
export function serializeWorkoutZwo(draft: WorkoutStudioDraft) {
  assertApprovedDraft(draft);
  const intervals = expandWorkoutSteps(draft.blocks).map((item) => {
    const duration = Math.round(item.durationMinutes * 60);
    const power = (item.targetFtpPercent / 100).toFixed(2);
    const endPower = ((item.endFtpPercent ?? item.targetFtpPercent) / 100).toFixed(2);
    if (item.type === 'warmup') return `    <Warmup Duration="${duration}" PowerLow="${power}" PowerHigh="${endPower}" />`;
    if (item.type === 'cooldown') return `    <Cooldown Duration="${duration}" PowerLow="${power}" PowerHigh="${endPower}" />`;
    return `    <SteadyState Duration="${duration}" Power="${power}" />`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<workout_file>\n  <author>Cadence WebMCP</author>\n  <name>${xml(draft.name)}</name>\n  <description>${xml(draft.intent)}</description>\n  <sportType>bike</sportType>\n  <workout>\n${intervals.join('\n')}\n  </workout>\n</workout_file>\n`;
}
