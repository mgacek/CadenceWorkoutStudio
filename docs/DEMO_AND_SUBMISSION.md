# Demo and submission plan

## One-sentence pitch

Cadence is a shared training-decision workspace where an agent can inspect structured training evidence, stage a bounded workout adjustment, and apply it only after the rider reviews the exact tradeoffs.

## Demonstration prompt

> I only have 45 minutes today and my legs feel heavy. Adjust today's workout without compromising Saturday's long ride.

## Three-minute video outline

### 0:00–0:20 — Problem and product

Show the Cadence dashboard, synthetic-data badge, 75-minute sweet-spot prescription, weekly load, and protected Saturday ride. State that ordinary agents would otherwise scrape and click the interface.

### 0:20–0:45 — WebMCP discovery

Show the available Cadence site tools. Explain that tools use the same visible state and application services as the human UI.

### 0:45–1:10 — Inspect

Give the demonstration prompt. Let the agent call `inspect_training_context`. Briefly show the structured readiness, current workout, weekly load, and protected session.

### 1:10–1:45 — Preview

Let the agent call `preview_workout_adjustment`. Cadence should automatically focus the Workout Decision comparison. Show the original 75-minute workout beside the bounded 45-minute proposal, with evidence and protected-session impact.

### 1:45–2:15 — Human review

Point out that the workout has not changed. Show the rider inspecting the rationale and either revising once or explicitly authorizing the proposal.

### 2:15–2:35 — Apply and verify

Let the agent call `apply_workout_adjustment`. Show the dashboard update, visible tool-activity entry, and resulting workout identifier. Reload and verify persistence.

### 2:35–2:55 — Human fallback and reset

Show that the same workflow is available manually, then reset the synthetic demo.

### 2:55–3:00 — Close

Restate the distinction: the agent supplies intent, Cadence owns the coaching boundaries, and the athlete owns the final decision.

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

WebMCP replaces fragile dashboard scraping with narrow domain tools for inspecting structured training context, staging a validated proposal, and applying the exact reviewed preview. Each call is reflected in the shared visible interface.

### Execution

Cadence is a complete responsive product with a deterministic decision engine, manual and agent-driven workflows, preview lifecycle protection, isolated persistence, synthetic fixtures, automated tests, and a public deployment.

### Potential impact

Self-coached athletes repeatedly reconcile planned work with time, fatigue, recent load, and upcoming priorities. Cadence makes that decision legible and reviewable instead of returning ungrounded chat advice.

### Creativity and ambition

The submission applies WebMCP's shared-artifact pattern to a trust-sensitive training decision. The agent does not replace the coach logic or athlete; it collaborates through a bounded decision surface with visible evidence and explicit control.

## Final description draft

Cadence transforms a static cycling recommendation into a shared workout decision. Through WebMCP, an agent can inspect the synthetic rider's structured readiness, recent load, current prescription, and protected upcoming session. It can then stage a bounded adjustment using narrow rider constraints such as available time and perceived leg feel. Cadence—not the agent—selects from approved templates, enforces FTP-relative intensity and recovery rules, and renders an original-versus-proposed comparison in the same interface the rider is reviewing. Nothing changes until the athlete authorizes the exact current preview. The applied result remains visible and verifiable after reload, while the entire workflow also works manually in browsers without WebMCP.
