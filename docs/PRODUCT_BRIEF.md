# Product brief

## Product

**Cadence WebMCP — Collaborative Workout Studio**

Cadence turns a static workout recommendation into a transparent, negotiated training decision. A browser agent works from structured training evidence, Cadence enforces bounded coaching rules, and the athlete controls the final prescription from the same visible interface.

Workout Studio is the challenge edition's primary experience. An agent or athlete confirms the rider's goal, available time, indoor or outdoor environment, recent training level, and current FTP, starts from an approved template, and collaborates on a visibly rendered interval score. Cadence calculates and validates every block, and the exact reviewed revision must be human-approved before it can be exported.

## Demo audience

A self-coached cyclist who has a planned workout but must reconcile it with available time, perceived fatigue, recent load, and an important upcoming ride.

The public challenge edition uses a fictional rider and synthetic records. It is a training-planning demonstration, not medical advice and not a physiological diagnostic product.

## Primary scenario

The rider opens directly into Workout Studio. Cadence already provides synthetic readiness, training load, and a protected Saturday ride, while five current-session planning facts are made explicit:

- goal;
- available time;
- recent training level;
- current FTP;
- indoor or outdoor execution.

The user asks:

> Create a 60-minute over-under workout around 95% FTP, keep the training load below 75, protect Saturday's ride, and give me a 10-minute cooldown. Ask for anything you still need, and let me review it before exporting it.

Cadence and the agent complete this workflow:

1. Inspect the bounded Studio context and identify missing rider inputs.
2. Confirm goal, available time, ride environment, recent training, and current FTP, then visibly record them.
3. Create and render a deterministic, structured draft from an approved template.
4. Let the athlete directly edit a work block on the interval timeline.
5. Show original-versus-current changes, live totals, constraint meters, guardrails, and a human-agent activity trace.
6. Let the agent repair the exact current revision and validate it against Cadence-owned rules.
7. Let the athlete approve the exact validated fingerprint.
8. Export the reviewed version as readable JSON or an indoor `.zwo` workout.

The secondary dashboard decision scenario starts with:

- a 75-minute `3 × 12 minutes at sweet spot` workout;
- moderate readiness and a recent aerobic ride;
- a weekly load visible on the dashboard;
- a protected Saturday long ride;
- an FTP and event goal;
- one evidence-backed coaching memory.

The dashboard user asks:

> I only have 45 minutes today and my legs feel heavy. Adjust today's workout without compromising Saturday's long ride.

Cadence and the agent complete this workflow:

1. Inspect the bounded training context.
2. Stage a deterministic proposal rather than saving a change.
3. Open a visible original-versus-proposed comparison.
4. Explain the duration, intensity, training-cost, and future-session tradeoffs.
5. Let the athlete approve, revise, keep the original, or reject the proposal.
6. Apply only the exact current preview.
7. Persist and visibly verify the final state after reload.

## Shared artifact

The shared artifact is a **Workout Decision** with these states:

```text
recommended → previewed → applied
                      ↘ rejected
                      ↘ expired
```

It contains:

- original prescription;
- proposed prescription;
- rider-supplied constraints;
- evidence Cadence used;
- rule-driven rationale;
- protected-session impact;
- preview identifier and expiry;
- decision status and timestamp.

The companion shared artifact is a revisioned **Workout Studio Draft**:

```text
draft → validated → approved → exported
   ↑         │           │
   └── edit ─┴───────────┘
```

Any manual or site-tool edit increments the revision and clears validation and approval. The artifact contains the original and current interval blocks, live duration/intensity/load/zone metrics, constraints, guardrail results, provenance, and revision history.

## Product principles

### Visible

Agent activity changes the same interface the athlete is reviewing. Preview, rationale, approval state, and final result are never tool-only state.

### Bounded

The agent supplies intent and constraints. Cadence selects from allowed templates and owns duration floors, FTP-relative ranges, intensity ceilings, recovery spacing, and protected-session rules.

### Reviewable

Preview and apply are separate operations. The athlete can compare, revise, reject, or keep the original before persistence.

### Verifiable

Every tool returns identifiers and resulting state. The UI shows recent site-tool activity and the agent can inspect the final decision after it changes.

### Complete without an agent

The ordinary UI exposes the same constraint form, preview, approval, rejection, persistence, and reset behavior.

## In scope

- One fictional rider and deterministic synthetic activity history.
- A standalone, full-width Workout Studio at the application root.
- A comparison split-workspace route at `/studio-split`: configuration scrolls independently on the left while the complete `02 / The Score` workout, guardrails, and decision gate remain visible on the right; narrow screens stack the same content without losing functionality.
- A visible WebMCP connection panel and tool inspector that distinguish native ChatGPT site-tool mode from the ordinary-browser demo bridge, enumerate the seven authoritative tool definitions, provide a copyable prompt and safe sample sequence, show recent activity, and explain the human-only release boundary.
- A secondary training dashboard at `/dashboard` with weekly context, recent activities, coaching note, and coaching memory.
- One protected upcoming ride.
- A Workout Decision surface.
- A dedicated full-width Workout Studio with approved over-under, sweet-spot, and endurance starting templates.
- Direct block editing, live metrics, original-versus-current history, and FTP/readiness/time/load/cooldown/protected-ride guardrails.
- Browser-local draft persistence and approval-gated `.zwo` and readable JSON export.
- Narrow Studio site tools for inspection, visible five-field rider-context confirmation, intent-driven proposal, structured block replacement, exact-revision evaluation, bounded repair, and validation.
- Manual and WebMCP-driven preview and apply flows.
- Resettable isolated demo persistence.
- Visible site-tool activity.
- Public live deployment and complete public repository.

## Out of scope

- Real Wahoo or Strava access.
- HealthKit, Apple Watch, pairing codes, or health-data ingestion.
- OAuth, user accounts, billing, notifications, or email.
- Free-form model generation inside Cadence.
- Medical readiness claims or injury recommendations.
- Long-range periodization.
- Arbitrary block types or power targets outside Cadence-owned editing boundaries.
- Multiple athletes or coach-admin workflows.

## Positioning

Avoid “AI cycling coach with WebMCP.” Use:

> Cadence is a shared training-decision workspace where an agent can inspect structured training evidence, stage a bounded adjustment, and apply it only after the rider reviews the exact tradeoffs.

## Success measures

- A first-time judge understands the shared artifact within 15 seconds.
- The primary prompt completes through site tools without DOM guessing.
- The preview visibly explains what changed and what is protected.
- The apply operation rejects missing, stale, mismatched, or previously used previews.
- A page reload retains the applied decision in that demo session.
- Reset restores the canonical demonstration in one action.
- The live app remains fully usable when WebMCP is unavailable.
