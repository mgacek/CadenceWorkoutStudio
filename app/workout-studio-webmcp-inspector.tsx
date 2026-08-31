'use client';

import { useEffect, useRef } from 'react';
import type { StudioActivity } from './lib/activity-log';
import { workoutStudioToolDefinitions } from './lib/workout-studio-webmcp';

const sampleCode = `await window.__cadenceWebMCP.invoke(
  "set_workout_context",
  {
    goal: "ftp",
    availableMinutes: 60,
    rideEnvironment: "indoor",
    recentTraining: "low",
    ftpWatts: 286
  }
);

await window.__cadenceWebMCP.invoke(
  "propose_workout_from_intent",
  {
    trainingGoal: "threshold_variability",
    targetFtpPercent: 95,
    constraints: {
      availableMinutes: 60,
      maxTrainingLoad: 75,
      cooldownMinutes: 10,
      preserveProtectedSession: true
    }
  }
);`;

export default function WorkoutStudioWebMcpInspector({
  open,
  mode,
  events,
  runningSample,
  actionStatus,
  onClose,
  onCopyPrompt,
  onRunSample,
}: {
  open: boolean;
  mode: 'checking' | 'connected' | 'manual' | 'error';
  events: StudioActivity[];
  runningSample: boolean;
  actionStatus: { tone: 'success' | 'error'; message: string } | null;
  onClose: () => void;
  onCopyPrompt: () => void;
  onRunSample: () => void;
}) {
  const dialog = useRef<HTMLElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const handleDialogKeys = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key !== 'Tab') return;
      const focusable = Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled), [href], input, textarea, select, [tabindex]:not([tabindex="-1"])') ?? []);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleDialogKeys);
    const focusTimer = window.setTimeout(() => closeButton.current?.focus(), 0);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleDialogKeys);
      previousFocus?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;
  const connected = mode === 'connected';

  return <div className="webmcp-inspector-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section ref={dialog} className="webmcp-inspector" role="dialog" aria-modal="true" aria-labelledby="webmcp-inspector-title">
      <header className="webmcp-inspector-head">
        <div><span>BUILT FOR YOUR AGENT</span><h2 id="webmcp-inspector-title">The workout speaks <em>WebMCP.</em></h2><p>Your agent brings rider intent. Cadence turns it into a visible, bounded workout—and leaves approval and export to the athlete.</p></div>
        <button ref={closeButton} type="button" onClick={onClose} aria-label="Close WebMCP tools">×</button>
      </header>

      <div className={`webmcp-runtime ${mode}`}><span><i />{connected ? 'Native page tools are registered with this browser' : mode === 'checking' ? 'Checking this browser for native page tools' : 'Local inspector ready · native agent tools require a WebMCP-enabled browser'}</span><b>{workoutStudioToolDefinitions.length} available</b></div>

      <div className="webmcp-inspector-body">
        <div className="webmcp-tool-catalog" aria-label="Cadence WebMCP tools">
          {workoutStudioToolDefinitions.map((tool, index) => {
            const readOnly = 'annotations' in tool && tool.annotations?.readOnlyHint;
            return <article key={tool.name}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              <div><code>{tool.name}</code><p>{tool.description}</p></div>
              <small className={readOnly ? 'read-only' : ''}>{readOnly ? 'READ ONLY' : tool.name.startsWith('validate') || tool.name.startsWith('evaluate') ? 'CHECK' : 'VISIBLE CHANGE'}</small>
            </article>;
          })}
        </div>

        <aside className="webmcp-inspector-rail">
          <section><span>TRY A PAGE TOOL</span><pre><code>{sampleCode}</code></pre><div className="inspector-actions"><button type="button" onClick={onCopyPrompt}>COPY PROMPT</button><button className="run-sample" type="button" onClick={onRunSample} disabled={runningSample}>{runningSample ? 'RUNNING…' : 'RUN SAFE SAMPLE'}</button></div>{actionStatus && <div className={`inspector-status ${actionStatus.tone}`} role={actionStatus.tone === 'error' ? 'alert' : 'status'}>{actionStatus.tone === 'error' ? '!' : '✓'} {actionStatus.message}</div>}<small>The sample confirms 286 W indoor context, constructs a bounded draft, and evaluates it. It never approves or exports.</small></section>
          <section className="inspector-boundary"><span>HUMAN DECISION GATE</span><b>Agents can shape the workout.<br/>Only you can release it.</b><p>Approval is bound to the exact visible revision. Any subsequent edit clears it.</p></section>
          <section className="inspector-activity"><span>COMPLETE ACTIVITY</span>{events.length ? events.map((event) => <div key={event.id}><i className={event.actor}>{event.actor === 'site_tool' ? 'A' : 'H'}</i><p><b>{event.action.replaceAll('_', ' ')}</b>{event.summary}</p><small>{event.outcome}</small></div>) : <p className="inspector-empty">Run the sample or ask your agent to inspect the Studio.</p>}</section>
        </aside>
      </div>
    </section>
  </div>;
}
