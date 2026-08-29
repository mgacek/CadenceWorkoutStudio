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
const demoPrompt = 'Ask me for my current FTP and whether I’m riding indoors or outdoors. Then design a 60-minute workout for threshold variability around 95% FTP, keep the training load below 75, protect Saturday’s ride, and include a 10-minute cooldown. Let me edit it, evaluate my changes, and repair any constraint conflicts before I approve it.';
const tone = (type: WorkoutBlock['type']) => ({ warmup: 'amber', work: 'acid', recovery: 'blue', cooldown: 'mint' }[type]);
const formatDate = (value: string) => new Date(value).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

export default function WorkoutStudio({ variant = 'editorial' }: { variant?: 'editorial' | 'split' }) {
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
  const studioRef = useRef<HTMLElement>(null);
  const draft = data.workout_studio.draft;
  const applyDashboard = useCallback((next: DashboardData) => {
    setData(next);
    setFtpWatts(next.profile.ftp);
    setRideEnvironment(next.workout_studio.rideContext.rideEnvironment ?? 'indoor');
    if (variant === 'split') {
      setSplitGoal(next.workout_studio.rideContext.goal);
      setRecentTraining(next.workout_studio.rideContext.recentTraining);
      setConstraints((current) => ({ ...current, availableMinutes: next.workout_studio.rideContext.availableMinutes }));
      if (next.workout_studio.draft) {
        setTemplateId(next.workout_studio.draft.templateId);
        setName(next.workout_studio.draft.name);
        setTargetFtpPercent(next.workout_studio.draft.blocks.find((block) => block.type === 'work')?.targetFtpPercent ?? 95);
      }
    }
  }, [variant]);
  const services = useCallback(() => createWorkoutStudioServices(createBrowserCadenceRepository(), {
    changed: applyDashboard,
    showStudio: () => window.setTimeout(() => studioRef.current?.focus(), 0),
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
      announce('Prompt copied · paste it into ChatGPT');
    } catch {
      setError('The prompt could not be copied. Select the prompt text and copy it manually.');
    }
  };
  const closeInspector = useCallback(() => setInspectorOpen(false), []);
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
      announce('Safe WebMCP sample rendered · human approval still required');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The sample tool sequence could not complete.');
    } finally {
      setSampleRunning(false);
    }
  };
  const run = (operation: () => void, message: string) => { setError(''); try { operation(); announce(message); } catch (caught) { setError(caught instanceof Error ? caught.message : 'The workout could not be updated.'); } };
  const confirmContext = () => run(() => { services().setWorkoutContext({ ftpWatts, rideEnvironment }); }, `Ride context confirmed · ${ftpWatts} W · ${rideEnvironment}`);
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
  const createDraft = () => run(() => { services().createDraft({ templateId, name, intent, targetFtpPercent, constraints }); }, 'Draft created and rendered');
  const editBlock = (blockId: string, field: 'durationMinutes' | 'repetitions' | 'targetFtpPercent', value: number) => {
    if (!draft) return;
    run(() => services().replaceBlocks(draft.draftId, draft.revision, draft.blocks.map((block) => block.id === blockId ? { ...block, [field]: value } : block)), `Revision ${draft.revision + 1} created`);
  };
  const approve = () => draft && run(() => {
    const studioServices = services();
    if (draft.status === 'draft') studioServices.validateDraft(draft.draftId, draft.revision);
    studioServices.approveDraft(draft.draftId, draft.revision);
  }, `Revision ${draft.revision} checked and approved`);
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
  const showSplitRepairChooser = variant === 'split' && Boolean(draft && durationOverage > 0 && errors.some((item) => item.code === 'available_time'));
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
  const splitDecisionCopy = !draft ? 'Configure your workout to begin' : draft.status === 'approved' ? `Approved R${String(draft.revision).padStart(2, '0')} · revision locked` : draft.status === 'validated' ? `Checked R${String(draft.revision).padStart(2, '0')} · awaiting you` : errors.length ? `Draft R${String(draft.revision).padStart(2, '0')} · needs revision` : `Draft R${String(draft.revision).padStart(2, '0')} · ready for approval`;
  const splitDecisionDetail = !draft ? 'Choose a training goal to create a bounded first revision.' : draft.status === 'approved' ? 'Export only this exact approved fingerprint.' : draft.status === 'validated' ? 'Cadence has checked this exact revision. Approval remains a human action.' : errors.length ? 'Resolve the blocking Cadence Checks before approval.' : 'Cadence Check is clear. Approval rechecks and locks this exact revision.';
  const statusCopy = !draft ? 'NO DRAFT' : draft.status === 'approved' ? 'APPROVED · EXPORT READY' : draft.status === 'validated' ? 'CHECKED · AWAITING APPROVAL' : errors.length ? 'DRAFT · NEEDS REVISION' : 'DRAFT · READY FOR APPROVAL';
  const metricCards = useMemo(() => draft ? [
    { label: 'DURATION', value: `${draft.metrics.durationMinutes}`, unit: 'MIN', ceiling: draft.constraints.availableMinutes },
    { label: 'INTENSITY', value: draft.metrics.intensityFactor.toFixed(2), unit: 'IF' },
    { label: 'TRAINING LOAD', value: `${draft.metrics.trainingLoad}`, unit: 'TSS', ceiling: draft.constraints.maxTrainingLoad },
    { label: 'THRESHOLD TIME', value: `${draft.metrics.timeInZoneMinutes.threshold}`, unit: 'MIN' },
  ] : [], [draft]);
  const collaborationEvents = data.activity_log.filter((event) => ['context_updated', 'drafted', 'edited', 'evaluated', 'repaired', 'validated', 'authorized', 'saved', 'exported'].includes(event.action)).slice(0, 7);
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
  const inspector = <WorkoutStudioWebMcpInspector open={inspectorOpen} mode={siteToolMode} events={data.activity_log} runningSample={sampleRunning} onClose={closeInspector} onCopyPrompt={copyDemoPrompt} onRunSample={runSampleToolSequence}/>;

  if (variant === 'split') return <main className="split-studio-shell">
    <header className="split-topbar">
      <a className="studio-brand" href="/"><span>C</span> CADENCE | WORKOUT STUDIO</a>
      <div className="studio-topbar-actions">
        <span className="studio-demo-badge"><i />SYNTHETIC DEMO</span>
        <button type="button" className="studio-reset" onClick={resetDemo}>RESET</button>
        <button type="button" className={`split-tool-status ${siteToolMode}`} onClick={() => setInspectorOpen(true)} aria-haspopup="dialog"><i />{siteToolMode === 'connected' ? 'WEBMCP · 7 TOOLS' : siteToolMode === 'checking' ? 'CHECKING WEBMCP' : 'WEBMCP · INSPECT'}</button>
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

        <section className="split-config-section split-trace"><div className="split-section-heading"><div><b>HUMAN + AGENT TRACE</b><p>Recent authorship on this shared workout.</p></div></div>{collaborationEvents.slice(0, 4).map((event) => <div key={event.id}><span className={event.actor}>{event.actor === 'site_tool' ? 'AGENT' : 'ATHLETE'}</span><b>{event.action.replace('_', ' ')}</b><p>{event.summary}</p></div>)}</section>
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
        </section> : <div className="split-decision"><div><span>{splitDecisionCopy}</span><p>{splitDecisionDetail}</p>{draft && <code>{approvalFingerprint}</code>}</div><div><button className="approve" onClick={approve} disabled={!draft || errors.length > 0 || (draft.status !== 'draft' && draft.status !== 'validated')}>APPROVE EXACT REVISION</button><button className="download-primary" onClick={() => download('zwo')} disabled={draft?.status !== 'approved' || data.workout_studio.rideContext.rideEnvironment !== 'indoor'}>.ZWO ↓</button><button onClick={() => download('json')} disabled={draft?.status !== 'approved'}>JSON ↓</button></div></div>}
      </section>
    </div>
    {(warnings.length > 0 || error) && <div className="studio-alert" role="alert">{error || warnings[0]?.message}</div>}
    {toast && <div className="studio-toast" role="status">✓ {toast}</div>}
    {inspector}
  </main>;

  return <main className="studio-shell">
    <header className="studio-topbar">
      <a className="studio-brand" href="/"><span>C</span> CADENCE | WORKOUT STUDIO</a>
      <nav aria-label="Workout Studio navigation"><a href="/dashboard">Training context</a><a className="active" href="/">Workout Studio</a><a href="/studio-split">Split studio</a></nav>
      <div className="studio-topbar-actions">
        <span className="studio-demo-badge"><i />SYNTHETIC DEMO</span>
        <button type="button" className="studio-reset" onClick={resetDemo}>RESET</button>
        <div className="studio-context"><i /> {data.workout_studio.rideContext.confirmedAt ? `${data.profile.ftp}W · ${(data.workout_studio.rideContext.rideEnvironment ?? '').toUpperCase()} · READY ${data.readiness.score}` : 'RIDE CONTEXT NEEDED'}</div>
      </div>
    </header>

    <section className="studio-hero">
      <div><span className="studio-kicker">WORKOUT STUDIO / {draft ? `REVISION ${String(draft.revision).padStart(2, '0')}` : 'NEW COMPOSITION'}</span><h1>Shape the effort.<br/><em>See the consequence.</em></h1></div>
      <div className="studio-hero-note"><b>THE SHARED ARTIFACT</b><p>Every interval, edit, guardrail, and approval lives in one visible score. Cadence exports only the exact version you review.</p></div>
    </section>

    <section className={`webmcp-bridge ${siteToolMode}`} aria-labelledby="webmcp-heading">
      <button type="button" className="bridge-status" onClick={() => setInspectorOpen(true)} aria-haspopup="dialog"><span><i />{siteToolMode === 'connected' ? 'CHATGPT CONNECTED' : siteToolMode === 'checking' ? 'CHECKING SITE TOOLS' : siteToolMode === 'error' ? 'SITE TOOLS UNAVAILABLE' : 'MANUAL MODE'}</span><strong>{siteToolMode === 'connected' ? '7' : '—'}</strong><small>{siteToolMode === 'connected' ? 'VIEW STRUCTURED PAGE TOOLS' : 'OPEN THE LOCAL TOOL INSPECTOR'}</small></button>
      <div className="bridge-copy"><span>WEBMCP / TWO WAYS TO RIDE</span><h2 id="webmcp-heading">{siteToolMode === 'connected' ? 'ChatGPT can work in this Studio.' : 'Workout Studio works on its own.'}</h2><p>{siteToolMode === 'connected' ? 'Ask ChatGPT in the conversation beside this page. Its structured actions will appear here while every interval remains manually editable.' : 'Build and export manually in any browser. For agent collaboration, open this same URL in the ChatGPT Desktop built-in browser.'}</p><div className="bridge-pulse"><i />{siteToolMode === 'connected' ? latestAgentEvent ? `Latest agent action · ${latestAgentEvent.action.replace('_', ' ')} · ${latestAgentEvent.summary}` : 'Waiting for your instruction in ChatGPT' : siteToolMode === 'checking' ? 'Detecting browser support…' : 'Manual controls remain fully available'}</div></div>
      <div className="bridge-instructions"><span>{siteToolMode === 'connected' ? 'PASTE INTO CHATGPT' : 'TRY WITH CHATGPT DESKTOP'}</span><p>{demoPrompt}</p><div><button type="button" onClick={() => setInspectorOpen(true)}>VIEW 7 TOOLS</button><button type="button" onClick={copyDemoPrompt}>COPY PROMPT <b>↗</b></button></div></div>
    </section>

    <section className="ride-context-panel" aria-labelledby="ride-context-heading">
      <div className="context-number">00</div>
      <div className="context-copy"><span>RIDER INPUT · SHARED WITH THE AGENT</span><h2 id="ride-context-heading">What are we building for?</h2><p>Confirm the two facts that change every power target and execution cue. An agent can ask you for these and update the same visible state through WebMCP.</p></div>
      <label><span>CURRENT FTP</span><div><input aria-label="Current FTP" type="number" min="100" max="500" value={ftpWatts} onChange={(event) => setFtpWatts(Number(event.target.value))}/><i>WATTS</i></div></label>
      <fieldset><legend>RIDE ENVIRONMENT</legend><button type="button" className={rideEnvironment === 'indoor' ? 'selected' : ''} onClick={() => setRideEnvironment('indoor')}><b>INDOOR</b><small>Trainer · exact power · .zwo ready</small></button><button type="button" className={rideEnvironment === 'outdoor' ? 'selected' : ''} onClick={() => setRideEnvironment('outdoor')}><b>OUTDOOR</b><small>Terrain-aware · flexible power ranges</small></button></fieldset>
      <button className="confirm-context" onClick={confirmContext}>{data.workout_studio.rideContext.confirmedAt ? 'UPDATE CONTEXT' : 'CONFIRM CONTEXT'} <span>→</span></button>
      <div className={`context-state ${data.workout_studio.rideContext.confirmedAt ? 'confirmed' : ''}`}><i>{data.workout_studio.rideContext.confirmedAt ? '✓' : '!'}</i><span><b>{data.workout_studio.rideContext.confirmedAt ? 'CONTEXT LOCKED TO THIS DRAFT' : 'REQUIRED BEFORE VALIDATION'}</b><small>{data.workout_studio.rideContext.confirmedAt ? `${data.profile.ftp} W · ${data.workout_studio.rideContext.rideEnvironment}` : 'Approval stays unavailable until confirmed.'}</small></span></div>
    </section>

    <section className="studio-composer" aria-label="Workout intent and constraints">
      <div className="composer-copy"><span>01 / STARTING POINT</span><h2>Compose from a bounded idea</h2><p>Choose an approved structure. You or an agent can shape it; Cadence owns the math and boundaries.</p></div>
      <div className="template-rail">{templates.map((template) => <button key={template.id} className={templateId === template.id ? 'selected' : ''} onClick={() => { setTemplateId(template.id); setName(template.id === 'over_under' ? 'North Ridge Over-Unders' : template.name); }}><small>{template.index}</small><b>{template.name}</b><span>{template.detail}</span></button>)}</div>
      <div className="intent-grid">
        <label className="intent-name"><span>WORKOUT NAME</span><input value={name} onChange={(event) => setName(event.target.value)} /></label>
        <label className="intent-brief"><span>INTENT</span><textarea value={intent} onChange={(event) => setIntent(event.target.value)} /></label>
        <label><span>AVAILABLE</span><div><input type="number" min="20" max="240" value={constraints.availableMinutes} onChange={(event) => setConstraints({ ...constraints, availableMinutes: Number(event.target.value) })}/><i>MIN</i></div></label>
        <label><span>AROUND</span><div><input type="number" min="60" max="105" value={targetFtpPercent} onChange={(event) => setTargetFtpPercent(Number(event.target.value))}/><i>% FTP</i></div></label>
        <label><span>LOAD CEILING</span><div><input type="number" min="10" max="200" value={constraints.maxTrainingLoad} onChange={(event) => setConstraints({ ...constraints, maxTrainingLoad: Number(event.target.value) })}/><i>TSS</i></div></label>
        <label><span>COOLDOWN</span><div><input type="number" min="5" max="30" value={constraints.cooldownMinutes} onChange={(event) => setConstraints({ ...constraints, cooldownMinutes: Number(event.target.value) })}/><i>MIN</i></div></label>
        <label className="protect-switch"><input type="checkbox" checked={constraints.preserveProtectedSession} onChange={(event) => setConstraints({ ...constraints, preserveProtectedSession: event.target.checked })}/><span><b>Protect Saturday</b><small>{data.protected_sessions[0].name}</small></span></label>
        <button className="compose-button" onClick={createDraft}>BUILD THE DRAFT <span>↗</span></button>
      </div>
    </section>

    <section className="score-stage" ref={studioRef} tabIndex={-1} aria-labelledby="score-heading">
      <div className="score-heading"><div><span>02 / THE SCORE</span><h2 id="score-heading">{draft?.name ?? 'No workout on the canvas'}</h2><p>{draft?.intent ?? 'Select a starting point and build a draft to open the interval score.'}</p></div><span className={`score-status ${draft?.status ?? 'empty'}`}>{statusCopy}</span></div>
      {draft ? <>
        {draft.selection && <div className="selection-readout"><div><span>CADENCE SELECTED</span><b>{draft.templateId.replace('_', ' ')}</b></div><p>{draft.selection.rationale}</p><details><summary>{draft.selection.rejectedAlternatives.length} alternatives considered</summary>{draft.selection.rejectedAlternatives.map((alternative) => <small key={alternative.templateId}><b>{alternative.templateId.replace('_', ' ')}</b>{alternative.reason}</small>)}</details></div>}
        <div className="power-scale" aria-hidden="true"><span>125%</span><span>100%</span><span>75%</span><span>50%</span></div>
        <div className="interval-score" aria-label="Visual interval timeline">{draft.blocks.map((block) => { const diff = blockDiff(block); return <div className={`interval-group ${tone(block.type)} ${diff ? 'changed' : ''}`} key={block.id} style={{ flexGrow: block.durationMinutes * block.repetitions }} title={`${block.label}: ${block.repetitions} × ${block.durationMinutes} min at ${block.targetFtpPercent}% FTP`}><div className="interval-columns">{Array.from({ length: block.repetitions }, (_, index) => <i key={index} style={{ height: `${Math.max(16, (block.targetFtpPercent / 125) * 100)}%` }} />)}</div>{diff && <span className="timeline-diff">{diff}</span>}<b>{block.label}</b><small>{block.repetitions > 1 ? `${block.repetitions} × ` : ''}{block.durationMinutes}m · {block.targetFtpPercent}% · {Math.round(data.profile.ftp * block.targetFtpPercent / 100)}W</small></div>; })}</div>
        <div className="score-axis"><span>0:00</span><span>{Math.round(draft.metrics.durationMinutes / 2)}:00</span><span>{draft.metrics.durationMinutes}:00</span></div>
        <div className="metrics-ribbon">{metricCards.map((metric) => <div className={metric.ceiling && Number(metric.value) > metric.ceiling ? 'over-ceiling' : ''} key={metric.label}><span>{metric.label}</span><strong>{metric.value}<i>{metric.unit}</i></strong>{metric.ceiling && <div className="ceiling-meter"><i style={{ width: `${Math.min(100, Number(metric.value) / metric.ceiling * 100)}%` }}/><small>CEILING {metric.ceiling}</small></div>}</div>)}<div className="zone-meter"><span>TIME IN ZONE</span><div>{Object.entries(draft.metrics.timeInZoneMinutes).map(([zone, minutes]) => <i key={zone} className={zone} style={{ flexGrow: Math.max(minutes, .5) }} title={`${zone}: ${minutes} minutes`} />)}</div><small>RECOVERY → VO₂</small></div></div>
      </> : <div className="empty-score"><span>+</span><p>The canvas is waiting for a bounded composition.</p></div>}
    </section>

    {draft && <section className="studio-workbench">
      <div className="block-editor"><div className="workbench-title"><span>03 / EDIT THE INTERVALS</span><h2>Direct manipulation</h2><p>Any edit creates a new revision and clears prior approval.</p></div><div className="block-table" role="table" aria-label="Editable workout blocks"><div className="block-row block-head" role="row"><span>BLOCK</span><span>DURATION</span><span>REPS</span><span>POWER</span><span>OUTPUT</span></div>{draft.blocks.map((block, index) => <div className={`block-row ${blockDiff(block) ? 'changed' : ''}`} role="row" key={block.id}><span className="block-name"><i className={tone(block.type)} /> <small>{String(index + 1).padStart(2, '0')}</small><b>{block.label}</b>{blockDiff(block) && <em>{blockDiff(block)}</em>}</span><label><input aria-label={`${block.label} duration`} type="number" min="1" max="60" value={block.durationMinutes} onChange={(event) => editBlock(block.id, 'durationMinutes', Number(event.target.value))}/><i>MIN</i></label><label><input aria-label={`${block.label} repetitions`} type="number" min="1" max="12" step="1" value={block.repetitions} onChange={(event) => editBlock(block.id, 'repetitions', Number(event.target.value))}/><i>×</i></label><label><input aria-label={`${block.label} FTP percentage`} type="number" min="40" max="125" value={block.targetFtpPercent} onChange={(event) => editBlock(block.id, 'targetFtpPercent', Number(event.target.value))}/><i>%</i></label><span className="block-output">{Math.round(data.profile.ftp * block.targetFtpPercent / 100)}W · {block.durationMinutes * block.repetitions}m</span></div>)}</div></div>
      <aside className="guardrail-panel"><div className="workbench-title"><span>04 / CADENCE CHECK</span><h2>Guardrails, in the open</h2></div><div className="rider-read"><span>READINESS · {(data.workout_studio.rideContext.rideEnvironment ?? 'context unset').toUpperCase()}</span><strong>{data.readiness.score}<i>/100</i></strong><p>{data.readiness.rationale}</p></div><ul>{draft.validation.map((message) => <li className={message.severity} key={message.code}><span>{message.severity === 'ok' ? '✓' : message.severity === 'warning' ? '!' : '×'}</span><p><b>{message.code.replaceAll('_', ' ')}</b>{message.message}</p></li>)}</ul>{draft.latestEvaluation && <div className="evaluation-readout"><span>AGENT EVALUATION · R{String(draft.latestEvaluation.revision).padStart(2, '0')}</span><b>{draft.latestEvaluation.summary}</b>{draft.latestEvaluation.recommendations.slice(0, 2).map((recommendation) => <p key={recommendation.code}><strong>{recommendation.action}</strong><small>{recommendation.tradeoff}</small></p>)}</div>}{draft.lastRepair && <div className="repair-readout"><span>CADENCE REPAIR · R{String(draft.lastRepair.fromRevision).padStart(2, '0')}→R{String(draft.lastRepair.toRevision).padStart(2, '0')}</span>{draft.lastRepair.actions.map((action) => <p key={action}>{action}</p>)}</div>}<div className="protected-card"><span>PROTECTED NEXT</span><b>{data.protected_sessions[0].day} · {data.protected_sessions[0].name}</b><small>{data.protected_sessions[0].duration_minutes} minutes · {data.protected_sessions[0].protection_reason}</small></div></aside>
    </section>}

    {draft && <section className="version-section"><div className="workbench-title"><span>05 / VERSION TRACE</span><h2>Original versus current</h2><p>The approved export can never quietly drift from this visible history.</p></div><div className="version-compare"><VersionStrip label="ORIGINAL · REV 01" blocks={draft.originalBlocks}/><span className="version-arrow">→</span><VersionStrip label={`CURRENT · REV ${String(draft.revision).padStart(2, '0')}`} blocks={draft.blocks}/></div><ol className="history-list">{draft.history.slice().reverse().map((item) => <li key={item.revision}><b>R{String(item.revision).padStart(2, '0')}</b><span>{item.source.replace('_', ' ')}</span><p>{item.blocks.length} blocks · {item.blocks.reduce((sum, block) => sum + block.durationMinutes * block.repetitions, 0)} minutes</p><time>{formatDate(item.recordedAt)}</time></li>)}</ol></section>}

    <section className="collaboration-trace" aria-labelledby="collaboration-heading"><div className="workbench-title"><span>06 / HUMAN + AGENT TRACE</span><h2 id="collaboration-heading">Every hand on the workout.</h2><p>WebMCP actions and athlete edits share one visible, attributable history.</p></div>{collaborationEvents.length ? <ol>{collaborationEvents.map((event) => <li key={event.id}><span className={event.actor}>{event.actor === 'site_tool' ? 'AGENT' : 'ATHLETE'}</span><b>{event.action.replace('_', ' ')}</b><p>{event.summary}</p><time>{formatDate(event.timestamp)}</time></li>)}</ol> : <div className="trace-empty">Confirm ride context or ask an agent to inspect the Studio. The collaboration trace will appear here.</div>}</section>

    <section className="approval-dock" aria-label="Workout approval and export actions"><div><span>DECISION GATE</span><h2>{draft?.status === 'approved' ? 'The reviewed revision is locked.' : 'Review the exact score before it leaves Cadence.'}</h2><p>{error || (draft?.source === 'site_tool' ? 'This draft was agent-created. Human approval is required before export.' : 'Cadence rechecks the current revision when you approve it. Any later edit clears approval.')}</p><code className="approval-fingerprint">{approvalFingerprint}</code></div><div className="dock-actions"><button className="approve-action" onClick={approve} disabled={!draft || errors.length > 0 || (draft.status !== 'draft' && draft.status !== 'validated')}>APPROVE EXACT REVISION</button><button onClick={() => download('zwo')} disabled={draft?.status !== 'approved' || data.workout_studio.rideContext.rideEnvironment !== 'indoor'}>{data.workout_studio.rideContext.rideEnvironment === 'outdoor' ? '.ZWO INDOOR' : '.ZWO ↓'}</button><button onClick={() => download('json')} disabled={draft?.status !== 'approved'}>JSON ↓</button></div></section>
    {(warnings.length > 0 || error) && <div className="studio-alert" role="alert">{error || warnings[0]?.message}</div>}
    {toast && <div className="studio-toast" role="status">✓ {toast}</div>}
    {inspector}
  </main>;
}

function VersionStrip({ label, blocks }: { label: string; blocks: WorkoutBlock[] }) {
  return <div className="version-strip"><span>{label}</span><div>{blocks.map((block) => <i key={block.id} className={tone(block.type)} style={{ flexGrow: block.durationMinutes * block.repetitions }} title={block.label}/>)}</div><small>{blocks.reduce((sum, block) => sum + block.durationMinutes * block.repetitions, 0)} MIN</small></div>;
}
