# Demo and submission plan

## One-sentence pitch

Cadence is a shared workout-composition workspace where an agent can turn athlete intent into a bounded, inspectable draft while Cadence validates the exact revision and the athlete retains final approval.

## Demonstration prompt

> Use Cadence to create a 60-minute indoor workout for a rider with an FTP of 286 watts. Target threshold variability around 95% FTP, keep training load below 75, and include a 10-minute cooldown. Create the draft and stop so I can edit it. After I say I’m done, evaluate my exact current revision, repair any constraint conflicts while preserving threshold time and the cooldown, validate the repaired revision, and leave final approval to me.

## Video source of truth

Use [`VIDEO_SCRIPT.md`](./VIDEO_SCRIPT.md) for the exact 2:42 run of show, athlete edit, tool sequence, narration, and recording guardrails. Do not maintain a second timeline here.

Published demonstration: [Cadence Workout Studio on YouTube](https://www.youtube.com/watch?v=V_iMT3400vM)

The video tells one story on the public root route: inspect → confirm context → propose → human edit → evaluate → repair → validate → human approve → export. Keep the seven-tool inspector and human-only decision gate visible enough to prove the WebMCP boundary. Do not spend runtime on alternate routes or reset.

## Required submission materials

- Working public URL accessible in ChatGPT's in-app browser or another WebMCP-enabled browser.
- Public repository containing all necessary source, assets, setup instructions, and challenge-period history.
- Detectable open-source license.
- Public YouTube video shorter than three minutes with audio.
- Text description covering WebMCP fit, user-experience improvement, newly possible human-agent collaboration, and implementation approach.
- Dated evidence that the submitted work was completed during the challenge period.
- Testing instructions and credentials; this challenge edition requires no credentials.

## Judging narrative

### WebMCP leverage

WebMCP turns the workout draft into a shared artifact. Seven narrow domain tools let an agent identify missing rider context, visibly confirm it, construct structured intervals, evaluate the athlete's exact current revision, request a bounded repair, and validate the result without scraping the timeline. Every call is reflected in the same Studio the athlete edits.

### Execution

Cadence is a complete responsive Studio with deterministic workout calculations, manual and agent-driven editing, stale-revision protection, exact-revision approval, isolated persistence, standards-based export, synthetic fixtures, automated tests, and a public deployment.

### Potential impact

Self-coached athletes repeatedly reconcile workout intent with available time, recent load, and upcoming priorities. Cadence makes that decision legible and reviewable instead of returning ungrounded chat advice.

### Creativity and ambition

The submission applies WebMCP's shared-artifact pattern to a visual workout score. The athlete can deliberately break a constraint, the agent can evaluate the exact revision, Cadence can choose a bounded repair, and the athlete can approve the checked artifact—all while authorship, diffs, guardrails, and tradeoffs remain visible.

## Final description draft

Cadence turns workout creation into a shared, reviewable artifact. Through WebMCP, an agent can inspect synthetic readiness and protected-session evidence, identify missing current facts, and visibly confirm the rider's complete planning context. It can construct a structured workout from approved templates, then collaborate on the athlete's exact current revision while Cadence—not the agent—calculates duration, intensity, load, and time in zone and enforces editing and training boundaries. Original-versus-current changes, provenance, constraint meters, and validation remain visible throughout. Only the athlete can approve or export the exact checked fingerprint, and the full workflow also works manually without WebMCP.
