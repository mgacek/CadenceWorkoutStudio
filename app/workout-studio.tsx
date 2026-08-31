'use client';
/* eslint-disable @next/next/no-html-link-for-pages -- vinext's next/link shim loads a duplicate React instance in this runtime. */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DashboardData } from './lib/cadence-repository';
import { canonicalSyntheticData, createBrowserCadenceRepository } from './lib/synthetic-cadence-repository';
import { createWorkoutStudioServices } from './lib/workout-studio-services';
import { invokeWorkoutStudioTool, registerWorkoutStudioTools, type WorkoutStudioToolName } from './lib/workout-studio-webmcp';
import { calculateWorkoutMetrics, serializeWorkoutJson, serializeWorkoutZwo, type RecentTrainingLevel, type RiderGoal, type StudioConstraints, type TrainingGoal, type WorkoutBlock, type WorkoutTemplateId } from './lib/workout-studio';
import WorkoutStudioWebMcpInspector from './workout-studio-webmcp-inspector';

const templates: Array<{ id: WorkoutTemplateId; index: string; name: string; detail: string }> = [
  { id: 'over_under', index: '01', name: 'Over / Under', detail: 'Threshold changes for durable climbing power' },
  { id: 'sweet_spot', index: '02', name: 'Sweet Spot', detail: 'Repeatable work with controlled training cost' },
  { id: 'endurance', index: '03', name: 'Endurance', detail: 'Aerobic volume that leaves the week intact' },
];

const splitGoals: Array<{ id: RiderGoal; label: string; detail: string }> = [
  { id: 'endurance', label: 'Endurance', detail: 'Build aerobic durability' },
  { id: 'ftp', label: 'FTP', detail: 'Raise sustainable power' },
  { id: 'vo2_max', label: 'VO₂ Max', detail: 'Develop aerobic ceiling' },
  { id: 'recovery', label: 'Recovery', detail: 'Absorb recent work' },
  { id: 'race_preparation', label: 'Race Preparation', detail: 'Practice event demands' },
];
const splitRecommendation = (goal: RiderGoal, recentTraining: RecentTrainingLevel) => {
  const goalRecommendation: Record<RiderGoal, { templateId: WorkoutTemplateId; trainingGoal: TrainingGoal; targetFtpPercent: number }> = {
    endurance: { templateId: 'endurance', trainingGoal: 'aerobic_endurance', targetFtpPercent: 70 },
    ftp: { templateId: 'over_under', trainingGoal: 'threshold_variability', targetFtpPercent: 95 },
    vo2_max: { templateId: 'over_under', trainingGoal: 'threshold_variability', targetFtpPercent: 105 },
    recovery: { templateId: 'endurance', trainingGoal: 'aerobic_endurance', targetFtpPercent: 55 },
    race_preparation: { templateId: 'sweet_spot', trainingGoal: 'sustained_power', targetFtpPercent: 90 },
  };
  if (goal === 'recovery') return goalRecommendation.recovery;
  if (recentTraining === 'hard') return { templateId: 'endurance' as const, trainingGoal: 'aerobic_endurance' as const, targetFtpPercent: 65 };
  if (recentTraining === 'medium' && ['ftp', 'vo2_max', 'race_preparation'].includes(goal)) return { templateId: 'sweet_spot' as const, trainingGoal: 'sustained_power' as const, targetFtpPercent: 88 };
  return goalRecommendation[goal];
};

const defaultConstraints: StudioConstraints = { availableMinutes: 60, maxTrainingLoad: 75, cooldownMinutes: 10, preserveProtectedSession: true };
const demoPrompt = 'Ask me for my current FTP and whether I’m riding indoors or outdoors. Then ask Cadence to create a 60-minute workout for threshold variability around 95% FTP, keep the training load below 75, protect Saturday’s ride, and include a 10-minute cooldown. Stop and let me edit the draft. After I say I’m done, evaluate my exact current revision, ask Cadence to repair any constraint conflicts, validate the repaired revision, and leave final approval to me.';
const tone = (type: WorkoutBlock['type']) => ({ warmup: 'amber', work: 'acid', recovery: 'blue', cooldown: 'mint' }[type]);
export default function WorkoutStudio() {
  const [data, setData] = useState<DashboardData>(canonicalSyntheticData);
  const [templateId, setTemplateId] = useState<WorkoutTemplateId>('over_under');
  const [name, setName] = useState('North Ridge Over-Unders');
  const [intent, setIntent] = useState('60 minutes around 95% FTP. Keep load below 75, protect Saturday, and finish with a 10-minute cooldown.');
  const [targetFtpPercent, setTargetFtpPercent] = useState(95);
  const [constraints, setConstraints] = useState(defaultConstraints);
  const [ftpWatts, setFtpWatts] = useState(canonicalSyntheticData.profile.ftp);
  const [rideEnvironment, setRideEnvironment] = useState<'indoor' | 'outdoor'>('indoor');
  const [splitGoal, setSplitGoal] = useState<RiderGoal>('ftp');
  const [recentTraining, setRecentTraining] = useState<RecentTrainingLevel>('low');
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [siteToolMode, setSiteToolMode] = useState<'checking' | 'connected' | 'manual' | 'error'>('checking');
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [sampleRunning, setSampleRunning] = useState(false);
  const [inspectorActionStatus, setInspectorActionStatus] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);
  const studioRef = useRef<HTMLElement>(null);
  const draft = data.workout_studio.draft;
  const applyDashboard = useCallback((next: DashboardData) => {
    setData(next);
    setFtpWatts(next.profile.ftp);
    setRideEnvironment(next.workout_studio.rideContext.rideEnvironment ?? 'indoor');
    setSplitGoal(next.workout_studio.rideContext.goal);
    setRecentTraining(next.workout_studio.rideContext.recentTraining);
    setConstraints((current) => ({ ...current, availableMinutes: next.workout_studio.rideContext.availableMinutes }));
    if (next.workout_studio.draft) {
      setTemplateId(next.workout_studio.draft.templateId);
      setName(next.workout_studio.draft.name);
      setTargetFtpPercent(next.workout_studio.draft.blocks.find((block) => block.type === 'work')?.targetFtpPercent ?? 95);
    }
  }, []);
  const services = useCallback(() => createWorkoutStudioServices(createBrowserCadenceRepository(), {
    changed: applyDashboard,
    showStudio: () => window.setTimeout(() => {
      if (!document.querySelector('[aria-modal="true"]')) studioRef.current?.focus();
    }, 0),
    failed: setError,
  }), [applyDashboard]);

  useEffect(() => {
    const refreshTimer = window.setTimeout(() => {
      const next = createBrowserCadenceRepository().getDashboard();
      applyDashboard(next);
    }, 0);
    return () => window.clearTimeout(refreshTimer);
  }, [applyDashboard]);
  useEffect(() => {
    if (!document.modelContext?.registerTool) {
      const modeTimer = window.setTimeout(() => setSiteToolMode('manual'), 0);
      return () => window.clearTimeout(modeTimer);
    }
    let disposed = false;
    let unregister: (() => void) | undefined;
    const studioServices = services();
    registerWorkoutStudioTools(document.modelContext, studioServices).then((cleanup) => {
      if (disposed) cleanup();
      else {
        unregister = cleanup;
        setSiteToolMode('connected');
      }
    }).catch((caught) => {
      setSiteToolMode('error');
      setError(caught instanceof Error ? caught.message : 'Workout Studio tools could not be registered.');
    });
    return () => { disposed = true; unregister?.(); };
  }, [services]);
  useEffect(() => {
    const cadenceWindow = window as typeof window & { __cadenceWebMCP?: { invoke: (name: WorkoutStudioToolName, input?: Record<string, unknown>) => Promise<unknown> } };
    const bridge = { invoke: (toolName: WorkoutStudioToolName, input: Record<string, unknown> = {}) => invokeWorkoutStudioTool(toolName, input, services()) };
    cadenceWindow.__cadenceWebMCP = bridge;
    return () => { if (cadenceWindow.__cadenceWebMCP === bridge) delete cadenceWindow.__cadenceWebMCP; };
  }, [services]);

  const announce = (message: string) => { setToast(message); window.setTimeout(() => setToast(''), 2400); };
  const copyDemoPrompt = async () => {
    try {
      await navigator.clipboard.writeText(demoPrompt);
      setInspectorActionStatus({ tone: 'success', message: 'Prompt copied · ready to paste into ChatGPT' });
    } catch {
      setInspectorActionStatus({ tone: 'error', message: 'The prompt could not be copied. Try again from a secure browser context.' });
    }
  };
  const openInspector = () => {
    setInspectorActionStatus(null);
    setInspectorOpen(true);
  };
  const closeInspector = useCallback(() => {
    setInspectorActionStatus(null);
    setInspectorOpen(false);
  }, []);
  const resetDemo = () => {
    const next = createBrowserCadenceRepository().reset();
    setData(next);
    setTemplateId('over_under');
    setName('North Ridge Over-Unders');
    setIntent('60 minutes around 95% FTP. Keep load below 75, protect Saturday, and finish with a 10-minute cooldown.');
    setTargetFtpPercent(95);
    setConstraints(defaultConstraints);
    setFtpWatts(next.profile.ftp);
    setRideEnvironment('indoor');
    setSplitGoal('ftp');
    setRecentTraining('low');
    setError('');
    setInspectorOpen(false);
    announce('Synthetic demo reset');
  };
  const runSampleToolSequence = async () => {
    setSampleRunning(true);
    setInspectorActionStatus(null);
    setError('');
    try {
      const studioServices = services();
      await invokeWorkoutStudioTool('set_workout_context', { goal: 'ftp', availableMinutes: 60, rideEnvironment: 'indoor', recentTraining: 'low', ftpWatts: 286 }, studioServices);
      const proposal = await invokeWorkoutStudioTool('propose_workout_from_intent', {
        trainingGoal: 'threshold_variability',
        name: 'North Ridge Agent Over-Unders',
        intent: 'A 60-minute threshold-variability workout around 95% FTP with a protected Saturday ride and a 10-minute cooldown.',
        targetFtpPercent: 95,
        constraints: { availableMinutes: 60, maxTrainingLoad: 75, cooldownMinutes: 10, preserveProtectedSession: true },
      }, studioServices) as { draftId?: string; revision?: number; error?: unknown };
      if (!proposal.draftId || !proposal.revision || proposal.error) throw new Error('The sample draft could not be created.');
      await invokeWorkoutStudioTool('evaluate_workout_draft', { draftId: proposal.draftId, revision: proposal.revision }, studioServices);
      setInspectorActionStatus({ tone: 'success', message: 'Safe WebMCP sample rendered · human approval still required' });
    } catch (caught) {
      setError('');
      setInspectorActionStatus({ tone: 'error', message: caught instanceof Error ? caught.message : 'The sample tool sequence could not complete.' });
    } finally {
      setSampleRunning(false);
    }
  };
  const run = (operation: () => void, message: string) => { setError(''); try { operation(); announce(message); } catch (caught) { setError(caught instanceof Error ? caught.message : 'The workout could not be updated.'); } };
  const recommendSplitDraft = (nextGoal: RiderGoal, nextRecentTraining: RecentTrainingLevel, nextFtpWatts: number, nextRideEnvironment: 'indoor' | 'outdoor', nextConstraints: StudioConstraints) => {
    setSplitGoal(nextGoal);
    setRecentTraining(nextRecentTraining);
    setFtpWatts(nextFtpWatts);
    setRideEnvironment(nextRideEnvironment);
    setConstraints(nextConstraints);
    if (!Number.isInteger(nextConstraints.availableMinutes) || nextConstraints.availableMinutes < 20 || nextConstraints.availableMinutes > 240 || !Number.isInteger(nextFtpWatts) || nextFtpWatts < 100 || nextFtpWatts > 500) return;
    const recommendation = splitRecommendation(nextGoal, nextRecentTraining);
    setTemplateId(recommendation.templateId);
    setTargetFtpPercent(recommendation.targetFtpPercent);
    const goalCopy = splitGoals.find((candidate) => candidate.id === nextGoal)?.label ?? nextGoal;
    const nextIntent = `${nextConstraints.availableMinutes}-minute ${templates.find((template) => template.id === recommendation.templateId)?.name.toLowerCase()} workout for ${goalCopy}, adapted to ${nextRecentTraining} recent training and an ${nextRideEnvironment} ride while protecting Saturday.`;
    run(() => {
      const studioServices = services();
      studioServices.setRiderContext({ goal: nextGoal, availableMinutes: nextConstraints.availableMinutes, rideEnvironment: nextRideEnvironment, recentTraining: nextRecentTraining, ftpWatts: nextFtpWatts });
      studioServices.proposeFromIntent({ trainingGoal: recommendation.trainingGoal, name, intent: nextIntent, targetFtpPercent: recommendation.targetFtpPercent, constraints: nextConstraints }, 'human');
    }, `Cadence recommended ${recommendation.templateId.replace('_', ' ')} for ${goalCopy}`);
  };
  const selectSplitTemplate = (nextTemplateId: WorkoutTemplateId) => {
    const nextTargetFtpPercent = ({ over_under: 95, sweet_spot: 88, endurance: 70 } as const)[nextTemplateId];
    setTemplateId(nextTemplateId);
    setTargetFtpPercent(nextTargetFtpPercent);
    const nextIntent = `${constraints.availableMinutes}-minute ${templates.find((template) => template.id === nextTemplateId)?.name.toLowerCase()} workout selected by the rider for an ${rideEnvironment} ride.`;
    run(() => { services().createDraft({ templateId: nextTemplateId, name, intent: nextIntent, targetFtpPercent: nextTargetFtpPercent, constraints }); }, `${nextTemplateId.replace('_', ' ')} structure rendered`);
  };
  const selectSplitCustom = () => run(() => {
    const studioServices = services();
    const currentDraft = draft ?? studioServices.createDraft({ templateId, name, intent, targetFtpPercent, constraints });
    studioServices.setCustomMode(currentDraft.draftId, currentDraft.revision, true);
  }, 'Custom interval controls enabled');
  const addSplitBlock = () => {
    if (!draft) return;
    const customBlock: WorkoutBlock = { id: `custom-${draft.revision + 1}-${draft.blocks.length + 1}`, type: 'work', label: 'Custom interval', durationMinutes: 5, repetitions: 1, targetFtpPercent: 85 };
    run(() => { services().replaceBlocks(draft.draftId, draft.revision, [...draft.blocks, customBlock]); }, 'Custom interval added');
  };
  const removeSplitBlock = (blockId: string) => {
    if (!draft || draft.blocks.length <= 1) return;
    run(() => { services().replaceBlocks(draft.draftId, draft.revision, draft.blocks.filter((block) => block.id !== blockId)); }, 'Interval removed');
  };
  const renameSplitDraft = () => {
    if (!draft || !name.trim() || draft.name === name.trim()) return;
    run(() => { services().renameDraft(draft.draftId, draft.revision, name); }, 'Workout name updated');
  };
  const editBlock = (blockId: string, field: 'durationMinutes' | 'repetitions' | 'targetFtpPercent', value: number) => {
    if (!draft) return;
    run(() => services().replaceBlocks(draft.draftId, draft.revision, draft.blocks.map((block) => block.id === blockId ? { ...block, [field]: value } : block)), `Revision ${draft.revision + 1} created`);
  };
  const validate = () => draft && run(() => {
    services().validateDraft(draft.draftId, draft.revision);
  }, `Revision ${draft.revision} validated for review`);
  const approve = () => draft && run(() => {
    services().approveDraft(draft.draftId, draft.revision);
  }, `Revision ${draft.revision} approved`);
  const download = (format: 'zwo' | 'json') => {
    if (!draft) return;
    run(() => {
      const content = format === 'zwo' ? serializeWorkoutZwo(draft) : serializeWorkoutJson(draft, data.profile.ftp);
      const blob = new Blob([content], { type: format === 'zwo' ? 'application/xml' : 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url; anchor.download = `${draft.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${format}`; anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
      services().recordExport(draft.draftId, format);
    }, `${format.toUpperCase()} download started`);
  };
  const errors = draft?.validation.filter((item) => item.severity === 'error') ?? [];
  const warnings = draft?.validation.filter((item) => item.severity === 'warning') ?? [];
  const durationOverage = draft ? Math.max(0, draft.metrics.durationMinutes - draft.constraints.availableMinutes) : 0;
  const showSplitRepairChooser = Boolean(draft && durationOverage > 0 && errors.some((item) => item.code === 'available_time'));
  const primaryRepairBlock = draft?.blocks.find((block) => block.type === 'recovery' && (block.repetitions > 1 || block.durationMinutes > 1))
    ?? draft?.blocks.find((block) => block.type === 'warmup' && block.durationMinutes > 5)
    ?? draft?.blocks.filter((block) => block.type === 'work').sort((left, right) => left.targetFtpPercent - right.targetFtpPercent)[0];
  const primaryRepairDuration = primaryRepairBlock
    ? Math.max(primaryRepairBlock.type === 'warmup' ? 5 : 1, primaryRepairBlock.durationMinutes - Math.ceil(durationOverage / primaryRepairBlock.repetitions))
    : undefined;
  const alternateRepairBlock = draft?.blocks
    .filter((block) => block.type === 'work' && block.durationMinutes > Math.ceil(durationOverage / block.repetitions))
    .sort((left, right) => left.targetFtpPercent - right.targetFtpPercent)[0];
  const alternateRepairDuration = alternateRepairBlock
    ? Math.max(1, alternateRepairBlock.durationMinutes - Math.ceil(durationOverage / alternateRepairBlock.repetitions))
    : undefined;
  const alternateRepairMetrics = draft && alternateRepairBlock && alternateRepairDuration !== undefined
    ? calculateWorkoutMetrics(draft.blocks.map((block) => block.id === alternateRepairBlock.id ? { ...block, durationMinutes: alternateRepairDuration } : block))
    : undefined;
  const applyPrimarySplitRepair = () => draft && run(() => {
    services().reviseDraft(draft.draftId, draft.revision, {
      objective: 'fit_constraints',
      priorities: ['preserve_threshold_time', 'preserve_cooldown', 'protect_upcoming_ride'],
    }, 'human');
  }, `Cadence fit revision ${draft.revision + 1} to the ${draft.constraints.availableMinutes}-minute limit`);
  const applyAlternateSplitRepair = () => {
    if (!draft || !alternateRepairBlock || alternateRepairDuration === undefined) return;
    run(() => {
      services().replaceBlocks(draft.draftId, draft.revision, draft.blocks.map((block) => block.id === alternateRepairBlock.id ? { ...block, durationMinutes: alternateRepairDuration } : block));
    }, `Kept the warmup and shortened ${alternateRepairBlock.label.toLowerCase()}`);
  };
  const splitDecisionCopy = !draft ? 'Configure your workout to begin' : draft.status === 'approved' ? `Approved R${String(draft.revision).padStart(2, '0')} · revision locked` : draft.status === 'validated' ? `Checked R${String(draft.revision).padStart(2, '0')} · awaiting you` : errors.length ? `Draft R${String(draft.revision).padStart(2, '0')} · needs revision` : `Draft R${String(draft.revision).padStart(2, '0')} · ready for validation`;
  const splitDecisionDetail = !draft ? 'Choose a training goal to create a bounded first revision.' : draft.status === 'approved' ? 'Export only this exact approved fingerprint.' : draft.status === 'validated' ? 'Cadence has checked this exact revision. Approval remains a human action.' : errors.length ? 'Resolve the blocking Cadence Checks before validation.' : 'Validate the exact revision, then approve it as the athlete.';
  const statusCopy = !draft ? 'NO DRAFT' : draft.status === 'approved' ? 'APPROVED · EXPORT READY' : draft.status === 'validated' ? 'CHECKED · AWAITING APPROVAL' : errors.length ? 'DRAFT · NEEDS REVISION' : 'DRAFT · READY FOR VALIDATION';
  const metricCards = useMemo(() => draft ? [
    { label: 'DURATION', value: `${draft.metrics.durationMinutes}`, unit: 'MIN', ceiling: draft.constraints.availableMinutes },
    { label: 'INTENSITY', value: draft.metrics.intensityFactor.toFixed(2), unit: 'IF' },
    { label: 'TRAINING LOAD', value: `${draft.metrics.trainingLoad}`, unit: 'TSS', ceiling: draft.constraints.maxTrainingLoad },
    { label: 'THRESHOLD TIME', value: `${draft.metrics.timeInZoneMinutes.threshold}`, unit: 'MIN' },
  ] : [], [draft]);
  const collaborationEvents = data.activity_log;
  const recommendedSplitTemplate = splitRecommendation(splitGoal, recentTraining).templateId;
  const latestAgentEvent = collaborationEvents.find((event) => event.actor === 'site_tool');
  const currentEvaluation = draft && draft.latestEvaluation?.revision === draft.revision ? draft.latestEvaluation : undefined;
  const currentRepair = draft && draft.lastRepair?.toRevision === draft.revision ? draft.lastRepair : undefined;
  const approvalFingerprint = draft ? `R${String(draft.revision).padStart(2, '0')} · ${draft.metrics.durationMinutes} MIN · ${draft.metrics.trainingLoad} LOAD · ${(data.workout_studio.rideContext.rideEnvironment ?? 'UNSET').toUpperCase()}` : 'NO REVIEWED REVISION';
  const blockDiff = (block: WorkoutBlock) => {
    if (!draft) return '';
    const original = draft.originalBlocks.find((candidate) => candidate.id === block.id);
    if (!original) return 'NEW BLOCK';
    const changes = [
      original.durationMinutes !== block.durationMinutes ? `${original.durationMinutes}→${block.durationMinutes}m` : '',
      original.repetitions !== block.repetitions ? `${original.repetitions}→${block.repetitions} reps` : '',
      original.targetFtpPercent !== block.targetFtpPercent ? `${original.targetFtpPercent}→${block.targetFtpPercent}%` : '',
    ].filter(Boolean);
    return changes.join(' · ');
  };
  const changedBlocks = draft?.blocks.flatMap((block) => {
    const change = blockDiff(block);
    return change ? [{ id: block.id, label: block.label, change }] : [];
  }) ?? [];
  const inspector = <WorkoutStudioWebMcpInspector open={inspectorOpen} mode={siteToolMode} events={data.activity_log} runningSample={sampleRunning} actionStatus={inspectorActionStatus} onClose={closeInspector} onCopyPrompt={copyDemoPrompt} onRunSample={runSampleToolSequence}/>;

  return <main className="split-studio-shell">
    <header className="split-topbar">
      <a className="studio-brand" href="/"><span>C</span> CADENCE | WORKOUT STUDIO</a>
      <div className="studio-topbar-actions">
        <span className="studio-demo-badge"><i />SYNTHETIC DEMO</span>
        <button type="button" className="studio-reset" onClick={resetDemo}>RESET</button>
        <button type="button" className={`split-tool-status ${siteToolMode}`} onClick={openInspector} aria-haspopup="dialog"><i />{siteToolMode === 'connected' ? 'WEBMCP · 7 TOOLS' : siteToolMode === 'checking' ? 'CHECKING WEBMCP' : 'WEBMCP · INSPECT'}</button>
      </div>
    </header>
    <div className="split-workspace">
      <aside className="split-controls" aria-label="Workout configuration">
        <div className="split-intro"><span>PLAN WITH CONTEXT</span><h1>Shape the effort.</h1><p>Set context and constraints, then let Cadence recommend your next workout.</p></div>

        <section className="split-config-section"><div className="split-section-heading"><div><b>RIDER CONTEXT</b><p>Goal, time, environment, recent training, and FTP shape the live recommendation.</p></div></div><div className="split-context-grid split-planning-context">
          <fieldset className="split-context-group split-goal"><legend>GOAL</legend>{splitGoals.map((goal) => <button type="button" key={goal.id} className={splitGoal === goal.id ? 'selected' : ''} onClick={() => recommendSplitDraft(goal.id, recentTraining, ftpWatts, rideEnvironment, constraints)}>{goal.label.toUpperCase()}<small>{goal.detail}</small></button>)}</fieldset>
          <label className="split-available"><span>AVAILABLE TIME</span><div><input aria-label="Split available minutes" type="number" min="20" max="240" value={constraints.availableMinutes} onChange={(event) => recommendSplitDraft(splitGoal, recentTraining, ftpWatts, rideEnvironment, { ...constraints, availableMinutes: Number(event.target.value) })}/><i>MIN</i></div></label>
          <fieldset className="split-context-group split-environment"><legend>ENVIRONMENT</legend><button type="button" className={rideEnvironment === 'indoor' ? 'selected' : ''} onClick={() => recommendSplitDraft(splitGoal, recentTraining, ftpWatts, 'indoor', constraints)}>INDOOR<small>.zwo ready</small></button><button type="button" className={rideEnvironment === 'outdoor' ? 'selected' : ''} onClick={() => recommendSplitDraft(splitGoal, recentTraining, ftpWatts, 'outdoor', constraints)}>OUTDOOR<small>terrain aware</small></button></fieldset>
          <fieldset className="split-context-group split-recent"><legend>RECENT TRAINING</legend><button type="button" className={recentTraining === 'hard' ? 'selected' : ''} onClick={() => recommendSplitDraft(splitGoal, 'hard', ftpWatts, rideEnvironment, constraints)}>HARD<small>high accumulated load</small></button><button type="button" className={recentTraining === 'medium' ? 'selected' : ''} onClick={() => recommendSplitDraft(splitGoal, 'medium', ftpWatts, rideEnvironment, constraints)}>MEDIUM<small>some work absorbed</small></button><button type="button" className={recentTraining === 'low' ? 'selected' : ''} onClick={() => recommendSplitDraft(splitGoal, 'low', ftpWatts, rideEnvironment, constraints)}>LOW<small>room for quality</small></button></fieldset>
          <label className="split-ftp"><span>CURRENT FTP</span><div><input aria-label="Split current FTP" type="number" min="100" max="500" value={ftpWatts} onChange={(event) => recommendSplitDraft(splitGoal, recentTraining, Number(event.target.value), rideEnvironment, constraints)}/><i>W</i></div></label>
        </div></section>

        <section className="split-config-section split-recommendation"><div className="split-section-heading"><div><b>CADENCE RECOMMENDATION</b><p>Cadence recommends {templates.find((template) => template.id === recommendedSplitTemplate)?.name} for {splitGoals.find((goal) => goal.id === splitGoal)?.label.toLowerCase()} after {recentTraining} recent training. Choose another structure anytime.</p></div></div><div className="split-template-list">{templates.map((template) => <button key={template.id} className={`${!draft?.customMode && templateId === template.id ? 'selected' : ''} ${recommendedSplitTemplate === template.id ? 'recommended' : ''}`} onClick={() => selectSplitTemplate(template.id)}><b>{template.name}</b><small>{template.detail}</small>{recommendedSplitTemplate === template.id && <em>CADENCE PICK</em>}</button>)}<button type="button" className={draft?.customMode ? 'selected custom' : 'custom'} onClick={selectSplitCustom}><b>Custom</b><small>Add or remove bounded intervals</small></button></div><div className="split-form-grid split-name-only"><label className="wide"><span>WORKOUT NAME</span><input value={name} maxLength={100} onChange={(event) => setName(event.target.value)} onBlur={renameSplitDraft}/></label></div></section>

        {draft && <section className={`split-config-section split-blocks ${draft.customMode ? 'custom' : ''}`}><div className="split-section-heading"><div><b>INTERVAL EDITOR</b><p>{draft.customMode ? 'Custom mode · edit, add, or remove bounded intervals.' : 'Every edit creates a revision and updates the right pane.'}</p></div>{draft.customMode && <button type="button" className="split-add-block" onClick={addSplitBlock}>ADD INTERVAL +</button>}</div>{draft.blocks.map((block, index) => <div className={`split-block-row ${blockDiff(block) ? 'changed' : ''}`} key={block.id}><div><i className={tone(block.type)} /><small>{String(index + 1).padStart(2, '0')}</small><b>{block.label}</b>{blockDiff(block) && <em>{blockDiff(block)}</em>}</div><label><input aria-label={`Split ${block.label} duration`} type="number" min="1" max="60" value={block.durationMinutes} onChange={(event) => editBlock(block.id, 'durationMinutes', Number(event.target.value))}/><span>MIN</span></label><label><input aria-label={`Split ${block.label} repetitions`} type="number" min="1" max="12" value={block.repetitions} onChange={(event) => editBlock(block.id, 'repetitions', Number(event.target.value))}/><span>×</span></label><label><input aria-label={`Split ${block.label} FTP percentage`} type="number" min="40" max="125" value={block.targetFtpPercent} onChange={(event) => editBlock(block.id, 'targetFtpPercent', Number(event.target.value))}/><span>%</span></label>{draft.customMode && <button type="button" className="split-remove-block" disabled={draft.blocks.length <= 1} onClick={() => removeSplitBlock(block.id)} aria-label={`Remove ${block.label}`}>×</button>}</div>)}</section>}

        <section className="split-config-section split-trace"><div className="split-section-heading"><div><b>HUMAN + AGENT TRACE</b><p>Complete authorship on this shared workout.</p></div></div>{collaborationEvents.map((event) => <div key={event.id}><span className={event.actor}>{event.actor === 'site_tool' ? 'AGENT' : 'ATHLETE'}</span><b>{event.action.replace('_', ' ')}</b><p>{event.summary}</p></div>)}</section>
      </aside>

      <section className="split-preview" ref={studioRef} tabIndex={-1} aria-label="Live workout preview">
        <div className="split-preview-head"><span><i />LIVE WORKOUT</span><div><code>{approvalFingerprint}</code><span className={`split-score-status ${draft?.status ?? 'draft'}`}>{statusCopy}</span></div></div>
        <div className="split-workout-title"><div><h3>{draft?.name ?? 'The canvas is waiting.'}</h3></div>{draft?.selection && <span>CADENCE SELECTED · {draft.templateId.replace('_', ' ')}</span>}</div>
        {draft ? <><div className="split-score" aria-label="Split live visual interval timeline">{draft.blocks.map((block) => <div className={`split-interval ${tone(block.type)} ${blockDiff(block) ? 'changed' : ''}`} key={block.id} tabIndex={0} aria-label={block.label + ", " + block.durationMinutes * block.repetitions + " minutes at " + Math.round(data.profile.ftp * block.targetFtpPercent / 100) + " watts"} style={{ flexGrow: block.durationMinutes * block.repetitions }}><div>{Array.from({ length: block.repetitions }, (_, index) => <i key={index} style={{ height: `${Math.max(14, block.targetFtpPercent / 125 * 100)}%` }}/>)}</div>{blockDiff(block) && <em>{blockDiff(block)}</em>}<b>{block.label}</b><small>{block.repetitions > 1 ? `${block.repetitions}×` : ''}{block.durationMinutes}m · {block.targetFtpPercent}% · {Math.round(data.profile.ftp * block.targetFtpPercent / 100)}W</small></div>)}</div><div className="split-score-axis"><span>0:00</span><span>{Math.round(draft.metrics.durationMinutes / 2)}:00</span><span>{draft.metrics.durationMinutes}:00</span></div><div className="split-metrics">{metricCards.map((metric) => <div className={metric.ceiling && Number(metric.value) > metric.ceiling ? 'over' : ''} key={metric.label}><span>{metric.label}</span><b>{metric.value}<small>{metric.unit}</small></b>{metric.ceiling && <i><em style={{ width: `${Math.min(100, Number(metric.value) / metric.ceiling * 100)}%` }}/></i>}</div>)}</div><div className="split-review-grid">
          <section className="split-revision-review"><span>REVISION REVIEW</span><div className="split-review-lead"><b>{currentRepair ? `CADENCE REPAIR · R${String(currentRepair.fromRevision).padStart(2, '0')}→R${String(currentRepair.toRevision).padStart(2, '0')}` : latestAgentEvent ? `AGENT · ${latestAgentEvent.action.replace('_', ' ')}` : draft.source === 'site_tool' ? 'AGENT-CREATED DRAFT' : 'ATHLETE-CREATED DRAFT'}</b><p>{currentEvaluation?.summary ?? latestAgentEvent?.summary ?? 'The current workout is ready for athlete review.'}</p></div>{currentRepair && <div className="split-review-actions">{currentRepair.actions.slice(0, 2).map((action) => <p key={action}>{action}</p>)}</div>}{changedBlocks.length > 0 ? <ul className="split-change-list">{changedBlocks.slice(0, 3).map((change) => <li key={change.id}><i>Δ</i><p><b>{change.label}</b>{change.change}</p></li>)}</ul> : <p className="split-no-change">No interval changes from the starting revision.</p>}{currentEvaluation?.recommendations[0] && <div className="split-tradeoff"><b>TRADEOFF</b><p>{currentEvaluation.recommendations[0].tradeoff}</p></div>}</section>
          <section className="split-cadence-check"><span>CADENCE CHECK</span><ul>{draft.validation.map((message) => <li className={message.severity} key={message.code}><i>{message.severity === 'ok' ? '✓' : message.severity === 'warning' ? '!' : '×'}</i><p><b>{message.code.replaceAll('_', ' ')}</b>{message.message}</p></li>)}</ul></section>
        </div></> : <div className="split-empty-score"><span>+</span><b>Build the first revision</b><p>The score will update here without moving the editor.</p></div>}
        {showSplitRepairChooser && draft ? <section className="split-repair-chooser" aria-labelledby="split-repair-heading">
          <div className="split-repair-intro"><span>CHOOSE A REPAIR</span><p id="split-repair-heading">Cadence found the smallest changes that recover {durationOverage} minute{durationOverage === 1 ? '' : 's'} while keeping the cooldown and Saturday protected.</p></div>
          <button type="button" className="split-repair-option primary" onClick={applyPrimarySplitRepair}>
            <span>PRIMARY RECOMMENDATION</span><b>PRESERVE WORKOUT INTENT</b><p>{primaryRepairBlock && primaryRepairDuration !== undefined ? `${primaryRepairBlock.label} · ${primaryRepairBlock.durationMinutes}→${primaryRepairDuration} min` : `Fit the workout to ${draft.constraints.availableMinutes} minutes`}.</p><strong>{draft.constraints.availableMinutes} MIN · QUALITY BLOCK PROTECTED</strong><em>APPLY PRIMARY FIX</em>
          </button>
          <button type="button" className="split-repair-option" onClick={applyAlternateSplitRepair} disabled={!alternateRepairBlock || alternateRepairDuration === undefined}>
            <span>ALTERNATIVE</span><b>KEEP THE WARMUP</b><p>{alternateRepairBlock && alternateRepairDuration !== undefined ? `${alternateRepairBlock.label} · ${alternateRepairBlock.durationMinutes}→${alternateRepairDuration} min` : 'No bounded work-block alternative is available.'}</p><strong>{alternateRepairMetrics ? `${alternateRepairMetrics.durationMinutes} MIN · ${durationOverage} FEWER QUALITY MINUTES` : 'EDIT THE INTERVALS MANUALLY'}</strong><em>APPLY ALTERNATIVE</em>
          </button>
        </section> : <div className="split-decision"><div><span>{splitDecisionCopy}</span><p>{splitDecisionDetail}</p>{draft && <code>{approvalFingerprint}</code>}</div><div><button className="validate" onClick={validate} disabled={!draft || errors.length > 0 || draft.status !== 'draft'}>VALIDATE EXACT REVISION</button><button className="approve" onClick={approve} disabled={!draft || draft.status !== 'validated'}>APPROVE EXACT REVISION</button><button className="download-primary" onClick={() => download('zwo')} disabled={draft?.status !== 'approved' || data.workout_studio.rideContext.rideEnvironment !== 'indoor'}>.ZWO ↓</button><button onClick={() => download('json')} disabled={draft?.status !== 'approved'}>JSON ↓</button></div></div>}
      </section>
    </div>
    {(warnings.length > 0 || error) && !inspectorOpen && <div className="studio-alert" role="alert">{error || warnings[0]?.message}</div>}
    {toast && !inspectorOpen && <div className="studio-toast" role="status">✓ {toast}</div>}
    {inspector}
  </main>;
}
