'use client';
/* eslint-disable @next/next/no-html-link-for-pages -- vinext's next/link shim loads a duplicate React instance in this runtime. */

import { useEffect, useMemo, useRef, useState } from 'react';
import type { DashboardData } from './lib/cadence-repository';
import { canonicalSyntheticData, createBrowserCadenceRepository } from './lib/synthetic-cadence-repository';
import { createWorkoutStudioServices } from './lib/workout-studio-services';
import { registerWorkoutStudioTools } from './lib/workout-studio-webmcp';
import { serializeWorkoutJson, serializeWorkoutZwo, type StudioConstraints, type WorkoutBlock, type WorkoutTemplateId } from './lib/workout-studio';

const templates: Array<{ id: WorkoutTemplateId; index: string; name: string; detail: string }> = [
  { id: 'over_under', index: '01', name: 'Over / Under', detail: 'Threshold changes for durable climbing power' },
  { id: 'sweet_spot', index: '02', name: 'Sweet Spot', detail: 'Repeatable work with controlled training cost' },
  { id: 'endurance', index: '03', name: 'Endurance', detail: 'Aerobic volume that leaves the week intact' },
];

const defaultConstraints: StudioConstraints = { availableMinutes: 60, maxTrainingLoad: 75, cooldownMinutes: 10, preserveProtectedSession: true };
const tone = (type: WorkoutBlock['type']) => ({ warmup: 'amber', work: 'acid', recovery: 'blue', cooldown: 'mint' }[type]);
const formatDate = (value: string) => new Date(value).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

export default function WorkoutStudio() {
  const [data, setData] = useState<DashboardData>(canonicalSyntheticData);
  const [templateId, setTemplateId] = useState<WorkoutTemplateId>('over_under');
  const [name, setName] = useState('North Ridge Over-Unders');
  const [intent, setIntent] = useState('60 minutes around 95% FTP. Keep load below 75, protect Saturday, and finish with a 10-minute cooldown.');
  const [targetFtpPercent, setTargetFtpPercent] = useState(95);
  const [constraints, setConstraints] = useState(defaultConstraints);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const studioRef = useRef<HTMLElement>(null);
  const draft = data.workout_studio.draft;
  const services = () => createWorkoutStudioServices(createBrowserCadenceRepository(), {
    changed: setData,
    showStudio: () => window.setTimeout(() => studioRef.current?.focus(), 0),
    failed: setError,
  });

  useEffect(() => {
    const refreshTimer = window.setTimeout(() => setData(createBrowserCadenceRepository().getDashboard()), 0);
    return () => window.clearTimeout(refreshTimer);
  }, []);
  useEffect(() => {
    if (!document.modelContext?.registerTool) return;
    let disposed = false;
    let unregister: (() => void) | undefined;
    const studioServices = createWorkoutStudioServices(createBrowserCadenceRepository(), {
      changed: setData,
      showStudio: () => window.setTimeout(() => studioRef.current?.focus(), 0),
      failed: setError,
    });
    registerWorkoutStudioTools(document.modelContext, studioServices).then((cleanup) => { if (disposed) cleanup(); else unregister = cleanup; }).catch((caught) => setError(caught instanceof Error ? caught.message : 'Workout Studio tools could not be registered.'));
    return () => { disposed = true; unregister?.(); };
  }, []);

  const announce = (message: string) => { setToast(message); window.setTimeout(() => setToast(''), 2400); };
  const run = (operation: () => void, message: string) => { setError(''); try { operation(); announce(message); } catch (caught) { setError(caught instanceof Error ? caught.message : 'The workout could not be updated.'); } };
  const createDraft = () => run(() => { services().createDraft({ templateId, name, intent, targetFtpPercent, constraints }); }, 'Draft created and rendered');
  const editBlock = (blockId: string, field: 'durationMinutes' | 'repetitions' | 'targetFtpPercent', value: number) => {
    if (!draft) return;
    run(() => services().replaceBlocks(draft.draftId, draft.revision, draft.blocks.map((block) => block.id === blockId ? { ...block, [field]: value } : block)), `Revision ${draft.revision + 1} created`);
  };
  const validate = () => draft && run(() => { services().validateDraft(draft.draftId, draft.revision); }, `Revision ${draft.revision} validated`);
  const approve = () => draft && run(() => { services().approveDraft(draft.draftId, draft.revision); }, `Revision ${draft.revision} approved`);
  const save = () => draft && run(() => { services().saveDraft(draft.draftId); }, 'Saved to your local library');
  const download = (format: 'zwo' | 'json') => {
    if (!draft) return;
    run(() => {
      const content = format === 'zwo' ? serializeWorkoutZwo(draft) : serializeWorkoutJson(draft, data.profile.ftp);
      const blob = new Blob([content], { type: format === 'zwo' ? 'application/xml' : 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url; anchor.download = `${draft.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${format}`; anchor.click();
      URL.revokeObjectURL(url);
      services().recordExport(draft.draftId, format);
    }, `${format.toUpperCase()} download started`);
  };
  const errors = draft?.validation.filter((item) => item.severity === 'error') ?? [];
  const warnings = draft?.validation.filter((item) => item.severity === 'warning') ?? [];
  const statusCopy = !draft ? 'NO DRAFT' : draft.status === 'approved' ? 'APPROVED · EXPORT READY' : draft.status === 'validated' ? 'VALIDATED · AWAITING APPROVAL' : errors.length ? 'DRAFT · NEEDS REVISION' : 'DRAFT · READY TO VALIDATE';
  const metricCards = useMemo(() => draft ? [
    ['DURATION', `${draft.metrics.durationMinutes}`, 'MIN'], ['INTENSITY', draft.metrics.intensityFactor.toFixed(2), 'IF'], ['TRAINING LOAD', `${draft.metrics.trainingLoad}`, 'TSS'], ['THRESHOLD TIME', `${draft.metrics.timeInZoneMinutes.threshold}`, 'MIN'],
  ] : [], [draft]);

  return <main className="studio-shell">
    <header className="studio-topbar">
      <a className="studio-brand" href="/"><span>C</span> CADENCE</a>
      <nav aria-label="Workout Studio navigation"><a href="/">Dashboard</a><a className="active" href="/studio">Workout Studio</a></nav>
      <div className="studio-context"><i /> MAYA · {data.profile.ftp}W FTP · READINESS {data.readiness.score}</div>
    </header>

    <section className="studio-hero">
      <div><span className="studio-kicker">WORKOUT STUDIO / {draft ? `REVISION ${String(draft.revision).padStart(2, '0')}` : 'NEW COMPOSITION'}</span><h1>Shape the effort.<br/><em>See the consequence.</em></h1></div>
      <div className="studio-hero-note"><b>THE SHARED ARTIFACT</b><p>Every interval, edit, guardrail, and approval lives in one visible score. Cadence exports only the exact version you review.</p></div>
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
        <div className="power-scale" aria-hidden="true"><span>125%</span><span>100%</span><span>75%</span><span>50%</span></div>
        <div className="interval-score" aria-label="Visual interval timeline">{draft.blocks.map((block) => <div className={`interval-group ${tone(block.type)}`} key={block.id} style={{ flexGrow: block.durationMinutes * block.repetitions }} title={`${block.label}: ${block.repetitions} × ${block.durationMinutes} min at ${block.targetFtpPercent}% FTP`}><div className="interval-columns">{Array.from({ length: block.repetitions }, (_, index) => <i key={index} style={{ height: `${Math.max(16, (block.targetFtpPercent / 125) * 100)}%` }} />)}</div><b>{block.label}</b><small>{block.repetitions > 1 ? `${block.repetitions} × ` : ''}{block.durationMinutes}m · {block.targetFtpPercent}%</small></div>)}</div>
        <div className="score-axis"><span>0:00</span><span>{Math.round(draft.metrics.durationMinutes / 2)}:00</span><span>{draft.metrics.durationMinutes}:00</span></div>
        <div className="metrics-ribbon">{metricCards.map(([label, value, unit]) => <div key={label}><span>{label}</span><strong>{value}<i>{unit}</i></strong></div>)}<div className="zone-meter"><span>TIME IN ZONE</span><div>{Object.entries(draft.metrics.timeInZoneMinutes).map(([zone, minutes]) => <i key={zone} className={zone} style={{ flexGrow: Math.max(minutes, .5) }} title={`${zone}: ${minutes} minutes`} />)}</div><small>RECOVERY → VO₂</small></div></div>
      </> : <div className="empty-score"><span>+</span><p>The canvas is waiting for a bounded composition.</p></div>}
    </section>

    {draft && <section className="studio-workbench">
      <div className="block-editor"><div className="workbench-title"><span>03 / EDIT THE INTERVALS</span><h2>Direct manipulation</h2><p>Any edit creates a new revision and clears prior approval.</p></div><div className="block-table" role="table" aria-label="Editable workout blocks"><div className="block-row block-head" role="row"><span>BLOCK</span><span>DURATION</span><span>REPS</span><span>POWER</span><span>OUTPUT</span></div>{draft.blocks.map((block, index) => <div className="block-row" role="row" key={block.id}><span className="block-name"><i className={tone(block.type)} /> <small>{String(index + 1).padStart(2, '0')}</small><b>{block.label}</b></span><label><input aria-label={`${block.label} duration`} type="number" min="1" max="60" value={block.durationMinutes} onChange={(event) => editBlock(block.id, 'durationMinutes', Number(event.target.value))}/><i>MIN</i></label><label><input aria-label={`${block.label} repetitions`} type="number" min="1" max="12" step="1" value={block.repetitions} onChange={(event) => editBlock(block.id, 'repetitions', Number(event.target.value))}/><i>×</i></label><label><input aria-label={`${block.label} FTP percentage`} type="number" min="40" max="125" value={block.targetFtpPercent} onChange={(event) => editBlock(block.id, 'targetFtpPercent', Number(event.target.value))}/><i>%</i></label><span className="block-output">{Math.round(data.profile.ftp * block.targetFtpPercent / 100)}W · {block.durationMinutes * block.repetitions}m</span></div>)}</div></div>
      <aside className="guardrail-panel"><div className="workbench-title"><span>04 / CADENCE CHECK</span><h2>Guardrails, in the open</h2></div><div className="rider-read"><span>READINESS</span><strong>{data.readiness.score}<i>/100</i></strong><p>{data.readiness.rationale}</p></div><ul>{draft.validation.map((message) => <li className={message.severity} key={message.code}><span>{message.severity === 'ok' ? '✓' : message.severity === 'warning' ? '!' : '×'}</span><p><b>{message.code.replaceAll('_', ' ')}</b>{message.message}</p></li>)}</ul><div className="protected-card"><span>PROTECTED NEXT</span><b>{data.protected_sessions[0].day} · {data.protected_sessions[0].name}</b><small>{data.protected_sessions[0].duration_minutes} minutes · {data.protected_sessions[0].protection_reason}</small></div></aside>
    </section>}

    {draft && <section className="version-section"><div className="workbench-title"><span>05 / VERSION TRACE</span><h2>Original versus current</h2><p>The approved export can never quietly drift from this visible history.</p></div><div className="version-compare"><VersionStrip label="ORIGINAL · REV 01" blocks={draft.originalBlocks}/><span className="version-arrow">→</span><VersionStrip label={`CURRENT · REV ${String(draft.revision).padStart(2, '0')}`} blocks={draft.blocks}/></div><ol className="history-list">{draft.history.slice().reverse().map((item) => <li key={item.revision}><b>R{String(item.revision).padStart(2, '0')}</b><span>{item.source.replace('_', ' ')}</span><p>{item.blocks.length} blocks · {item.blocks.reduce((sum, block) => sum + block.durationMinutes * block.repetitions, 0)} minutes</p><time>{formatDate(item.recordedAt)}</time></li>)}</ol></section>}

    <section className="approval-dock" aria-label="Workout approval and export actions"><div><span>06 / DECISION GATE</span><h2>{draft?.status === 'approved' ? 'The reviewed revision is locked.' : 'Review the exact score before it leaves Cadence.'}</h2><p>{error || (draft?.source === 'site_tool' ? 'This draft was agent-created. Human approval is required before save or export.' : 'Validation checks the current revision. Any later edit clears approval.')}</p></div><div className="dock-actions"><button onClick={validate} disabled={!draft || errors.length > 0}>VALIDATE CURRENT</button><button className="approve-action" onClick={approve} disabled={draft?.status !== 'validated'}>APPROVE EXACT REVISION</button><button onClick={save} disabled={draft?.status !== 'approved'}>SAVE TO LIBRARY</button><button onClick={() => download('zwo')} disabled={draft?.status !== 'approved'}>.ZWO ↓</button><button onClick={() => download('json')} disabled={draft?.status !== 'approved'}>JSON ↓</button></div><div className="library-count"><strong>{data.workout_studio.library.length}</strong><span>LOCAL<br/>WORKOUTS</span></div></section>
    {(warnings.length > 0 || error) && <div className="studio-alert" role="alert">{error || warnings[0]?.message}</div>}
    {toast && <div className="studio-toast" role="status">✓ {toast}</div>}
  </main>;
}

function VersionStrip({ label, blocks }: { label: string; blocks: WorkoutBlock[] }) {
  return <div className="version-strip"><span>{label}</span><div>{blocks.map((block) => <i key={block.id} className={tone(block.type)} style={{ flexGrow: block.durationMinutes * block.repetitions }} title={block.label}/>)}</div><small>{blocks.reduce((sum, block) => sum + block.durationMinutes * block.repetitions, 0)} MIN</small></div>;
}
