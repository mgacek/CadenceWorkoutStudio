# Demo and submission plan

## One-sentence pitch

Cadence is a shared workout canvas where an agent and athlete construct an interval session together while Cadence enforces the training boundaries and preserves human approval.

## Demonstration prompt

> Create a 60-minute over-under workout around 95% FTP, keep the training load below 75, protect Saturday's ride, and give me a 10-minute cooldown. Ask for anything you still need, and let me review it before exporting it.

## Three-minute video outline

For the ready-to-record 2:42 narration, exact athlete edit, tool sequence, and recording guardrails, use [`VIDEO_SCRIPT.md`](./VIDEO_SCRIPT.md).

### 0:00–0:20 — Problem and product

Open directly into Workout Studio. Show the `ChatGPT connected` panel, seven-tool count, visual interval score, synthetic readiness and protected-ride guardrails, context card, and approval lock. State that the public site remains fully usable in manual mode and becomes a shared agent workspace when opened in ChatGPT's built-in browser.

### 0:20–0:45 — WebMCP discovery

Open the `WebMCP · 7 tools` inspector. Show that its catalog matches the tools discovered by the browser, point out the native-versus-local runtime status, and run the safe sample if demonstrating without an agent. Explain that native registration and the local inspector share the same execution adapter and application services. Close on the human decision gate: neither path can approve or export.

### 0:45–1:10 — Inspect and complete context

Give the demonstration prompt. Let the agent call `inspect_workout_studio`, read the visible goal, available time, environment, recent training, and FTP planning context, confirm any missing values with the rider, then call `set_workout_context`. Show that the complete context update is visible in Studio.

### 1:10–1:40 — Create and edit together

Let the agent call `propose_workout_from_intent` with `threshold_variability`. Cadence selects over-unders, visibly explains why it rejected the other structures, and renders every interval with live duration, intensity, load, and zone totals. Have the athlete change one repetition directly so the score, diff marker, and duration ceiling update immediately.

### 1:40–2:10 — Agent repair and validation

Let the agent call `evaluate_workout_draft` on the exact current revision. Show the time violation, changed block, protected-ride impact, and recommended tradeoff. Then call `revise_workout_draft` with `fit_constraints`, preserving threshold time, cooldown, and Saturday. Cadence shortens easy recovery, visibly records the repair, and the agent calls `validate_workout_draft` on the new revision.

### 2:10–2:35 — Human approval and export

Point out the exact revision fingerprint. The athlete—not the agent—approves it, which rechecks and locks that revision before downloading readable JSON or an indoor-only `.zwo` file.

### 2:35–2:55 — Human fallback and reset

Show that every creation and editing action is also available manually, briefly visit the secondary training dashboard, then reset the synthetic demo.

### 2:55–3:00 — Close

Restate the distinction: the agent helps compose, Cadence owns the training boundaries, and the athlete approves the exact artifact.

## Required submission materials

Prepare and verify:

- Working public live URL accessible in ChatGPT's in-app browser or WebMCP-enabled Chrome.
- Public repository containing all necessary source, assets, and instructions.
- Detectable open-source license.
- Public YouTube video shorter than three minutes with audio.
- Text description covering WebMCP fit, user-experience improvement, newly possible human-agent collaboration, and implementation approach.
- Clear dated evidence that the project and WebMCP work were completed during the submission period.
- Testing instructions and any required credentials; the recommended challenge edition requires none.

## Judging narrative

### WebMCP leverage

WebMCP turns the workout itself into a shared artifact. Narrow domain tools let an agent identify missing rider context, visibly confirm it, construct structured intervals, repair the athlete's current revision, and validate the result without scraping the timeline. Every call is reflected in the same Studio the athlete edits.

### Execution

Cadence is a complete responsive Studio with deterministic workout calculations, manual and agent-driven editing, revision and approval protection, isolated persistence, standards-based export, synthetic fixtures, automated tests, and a public deployment.

### Potential impact

Self-coached athletes repeatedly reconcile planned work with time, fatigue, recent load, and upcoming priorities. Cadence makes that decision legible and reviewable instead of returning ungrounded chat advice.

### Creativity and ambition

The submission applies WebMCP's shared-artifact pattern to a visual workout score. The athlete can deliberately break a constraint, the agent can repair the exact revision, and Cadence can validate the result—all while authorship, diffs, guardrails, and approval remain visible.

## Final description draft

Cadence turns workout creation into a shared, reviewable artifact. Through WebMCP, an agent can inspect synthetic readiness and protected-session evidence, identify missing current facts, and visibly confirm the rider's FTP and indoor or outdoor environment. It can construct a structured workout from approved templates, then collaborate on the athlete's exact current revision while Cadence—not the agent—calculates duration, intensity, load, and time in zone and enforces editing and safety boundaries. Original-versus-current changes, provenance, constraint meters, and validation remain visible throughout. Only the athlete can approve or export the exact checked fingerprint, and the full workflow also works manually without WebMCP.
