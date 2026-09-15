# Product brief

## Product

**Cadence WebMCP — Collaborative Workout Studio**

Cadence turns workout creation into a transparent collaboration between an athlete, a browser agent, and deterministic coaching rules. The agent can inspect structured context, propose and revise a workout, and ask Cadence to evaluate it. Cadence owns the templates, calculations, guardrails, and exact-revision validation. The athlete owns approval and export from the same visible interface.

The challenge edition has one product and one workflow. The public application opens directly into the Split Studio at `/`; `/studio-split` is a compatibility alias for the same experience and state.

## Demo audience

A self-coached cyclist who wants a useful workout that fits available time, current training context, and an important upcoming ride.

The public challenge edition uses a fictional rider and synthetic records. It is a training-planning demonstration, not medical advice or a physiological diagnostic product.

## Primary scenario

The rider opens Workout Studio. Cadence provides synthetic readiness, recent training evidence, and a protected Saturday ride. Five current-session planning facts are explicit: goal, available time, indoor or outdoor environment, recent training level, and FTP.

The user asks:

> Create a 60-minute over-under workout around 95% FTP, keep the training load below 75, protect Saturday's ride, and give me a 10-minute cooldown. Ask for anything you still need, and let me review it before exporting it.

Cadence and the agent complete one visible workflow:

1. Inspect the bounded Studio context and current draft.
2. Confirm the complete five-field rider context.
3. Propose and render a deterministic draft from an approved template.
4. Let the athlete directly edit a work block on the interval score.
5. Evaluate the exact revision, including changes, metrics, guardrails, and tradeoffs.
6. Let Cadence repair the exact revision toward a named outcome and validate the result.
7. Let the athlete approve the exact validated revision.
8. Export the approved revision as a `.fit` workout or, for indoor rides, `.zwo`.
9. Reload and verify that the current draft and decision state remain visible.

## Shared artifact

The shared artifact is a revisioned **Workout Studio Draft**:

```text
draft → validated → approved → exported
  ↑          │          │
  └── edit ──┴──────────┘
```

Any block edit or context change increments the revision and clears validation and approval. The artifact contains:

- confirmed rider context and constraints;
- original and current interval blocks;
- duration, intensity factor, training load, and time-in-zone metrics;
- blocking issues, warnings, and protected-session impact;
- template-selection and repair rationale;
- human and agent provenance;
- validation state and exact-revision approval fingerprint.

## Product principles

### Visible

Agent activity changes the same interface the athlete is reviewing. The proposal, score, changes, evaluation, validation, and approval state are never tool-only state.

### Bounded

The agent supplies intent and constraints. Cadence selects approved templates and owns duration, FTP-relative ranges, intensity ceilings, cooldown requirements, recovery spacing, load limits, and protected-session rules.

### Reviewable

Every mutation names the current draft revision. Evaluation is read-only, repairs show concrete actions and tradeoffs, and human approval locks only the exact validated revision.

### Verifiable

Every tool returns stable identifiers and resulting state. The UI shows the same draft, guardrail results, and recent site-tool activity.

### Complete without an agent

The ordinary UI supports context entry, template creation, direct editing, validation, approval, export, persistence, and reset without WebMCP.

## In scope

- One fictional rider and deterministic synthetic training context.
- One standalone Split Studio at `/`, with `/studio-split` as an alias.
- Approved over-under, sweet-spot, and endurance starting templates.
- Direct block editing, original-versus-current history, live metrics, and guardrails.
- A visible WebMCP inspector that lists exactly seven authoritative tools, runtime mode, safe examples, recent activity, and the human-only boundary.
- Site tools for inspection, complete context confirmation, intent-driven proposal, structured block replacement, exact-revision evaluation, bounded repair, and validation.
- Exact-revision human approval and approval-gated FIT or indoor `.zwo` export.
- Browser-local persistence and a deliberate human-only reset.
- Responsive, keyboard-accessible operation without WebMCP.
- Public live deployment and a complete public repository.

## Out of scope

- Real Wahoo, Strava, HealthKit, Apple Watch, or personal athlete data.
- OAuth, user accounts, billing, notifications, email, or a private backend.
- Free-form model generation inside Cadence.
- Medical readiness claims, injury recommendations, or physiological diagnosis.
- Long-range periodization, multiple athletes, or coach-admin workflows.
- Arbitrary block types or power targets outside Cadence-owned boundaries.
- Agent-controlled approval, export, or reset.

## Positioning

Avoid “AI cycling coach with WebMCP.” Use:

> Cadence is a shared workout-composition workspace where an agent can turn athlete intent into a bounded, inspectable draft while Cadence validates the exact revision and the athlete retains final approval.

## Success measures

- A first-time judge understands the shared draft and human release boundary within 15 seconds.
- The primary prompt completes through the seven site tools without DOM guessing.
- The exact proposal, edit, evaluation, repair, and validation are visible in the interface.
- Stale draft revisions fail deterministically.
- Approval and export are impossible until the exact current revision validates.
- A reload retains the current browser-local state; reset restores the canonical synthetic demo.
- The live app remains fully usable when WebMCP is unavailable.

## Workout execution and files

Consecutive work blocks form a set. Repetitions run in round order, with the following recovery block interleaved between sets (for example, Over → Under → Recovery, then repeat). Unequal repetition counts preserve every requested step in round order. Explicit custom block order is retained. The timeline and workout exports share this expansion.

FIT exports contain timed cycling power steps in watts based on the confirmed FTP. Warmup and cooldown ramps are approximated by steps of at most one minute; `.zwo` retains native ramps. Garmin's official FIT SDK encodes the files. Approval and export remain human-only.
