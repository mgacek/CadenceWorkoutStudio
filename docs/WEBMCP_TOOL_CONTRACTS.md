# WebMCP tool contracts

This file is authoritative for Cadence site tools. Keep the surface small. Tool handlers adapt inputs and outputs; domain services own calculations, validation, preview lifecycle, and persistence.

## Shared rules

- Register tools from the current page with `document.modelContext.registerTool` when supported.
- Use JSON Schema with `additionalProperties: false`.
- Make descriptions say what the tool reads or changes, including visible side effects.
- Return stable identifiers and the state needed to verify the result.
- Use the same repository and domain services as the manual UI.
- Log each call visibly with tool name, summary, timestamp, and outcome. Exclude hidden reasoning and sensitive data.
- Keep the page fully functional when no WebMCP implementation is present.

## `inspect_training_context`

Read the bounded context required for today's workout decision.

**Side effects:** none.

**Input:** empty object.

**Output:**

```json
{
  "contextVersion": "string",
  "rider": {
    "displayName": "string",
    "ftpWatts": 268,
    "goal": "string"
  },
  "readiness": {
    "score": 68,
    "band": "moderate",
    "updatedAt": "ISO-8601"
  },
  "todayWorkout": {
    "workoutId": "string",
    "name": "string",
    "durationMinutes": 75,
    "intensityBand": "sweet_spot",
    "trainingCost": "moderate_high"
  },
  "weeklyLoad": 226,
  "recentActivities": [],
  "protectedSessions": [],
  "allowedLegFeel": ["good", "normal", "heavy", "very_heavy"],
  "allowedTimeRangeMinutes": { "minimum": 20, "maximum": 240 }
}
```

Set `annotations.readOnlyHint` to `true`.

## `inspect_activity`

Read one synthetic activity and its existing Cadence analysis.

**Side effects:** selects and visibly opens the activity analysis so the rider can inspect the same evidence.

**Input:**

```json
{
  "activityId": "string"
}
```

**Output:** activity facts, bounded analysis, and `visibleView: "activity_analysis"`.

This tool supports explanation and evidence inspection; it must not generate or modify workouts.

## `preview_workout_adjustment`

Stage a deterministic adjustment and open the visible Workout Decision comparison. This operation does not replace the current workout.

**Side effects:** creates temporary preview state, adds a visible activity-log entry, and focuses the decision workspace.

**Input:**

```json
{
  "availableMinutes": 45,
  "legFeel": "heavy",
  "preserveProtectedSession": true
}
```

Constraints:

- `availableMinutes`: integer from 20 through 240.
- `legFeel`: `good`, `normal`, `heavy`, or `very_heavy`.
- `preserveProtectedSession`: boolean.

**Output:**

```json
{
  "previewId": "string",
  "contextVersion": "string",
  "expiresAt": "ISO-8601",
  "status": "awaiting_review",
  "original": {},
  "proposed": {},
  "changes": [],
  "evidence": [],
  "rationale": [],
  "protectedSessionImpact": "preserved",
  "visibleView": "workout_decision"
}
```

The handler must reject unsupported inputs rather than interpreting free-form training or health instructions.

## `apply_workout_adjustment`

Apply the exact current preview after the rider has reviewed and authorized it.

**Side effects:** replaces today's synthetic demo workout, consumes the preview, persists the decision for the current demo session, updates the visible dashboard, and adds an activity-log entry.

**Input:**

```json
{
  "previewId": "string"
}
```

**Validation:**

- Preview exists and belongs to the current demo session.
- Preview has not expired, been rejected, or been used.
- Context version still matches the state used to create it.
- Proposed workout still passes current domain rules.
- The visible decision workspace is showing the same preview.

**Output:** applied decision identifier, resulting workout, applied timestamp, consumed preview identifier, and enough context to verify the dashboard.

Failures return a typed recoverable error such as `preview_not_found`, `preview_expired`, `context_changed`, `preview_already_used`, or `proposal_invalid`.

## `discard_workout_adjustment`

Discard the current preview while retaining the original workout.

**Side effects:** marks the preview rejected, closes or updates the comparison, and adds a visible activity-log entry.

**Input:** preview identifier.

**Output:** rejected decision state and unchanged current workout.

## Human-only reset

Keep `Reset synthetic demo` as an obvious human UI action rather than an agent tool. Resetting destroys the current session's demo changes and should remain deliberate and visible.

## Workout Studio tools

Workout Studio registers seven tools from `/` (with `/studio` retained as an alias). They confirm current rider context, propose from training intent, edit, evaluate, repair, and validate a revisioned draft, but deliberately do not expose approval or export to an agent. Those actions remain explicit human controls.

### `inspect_workout_studio`

Read the complete planning context (goal, available time, environment, recent training, and FTP), readiness, the protected session, approved templates, editing boundaries, local-library count, and the exact current visible draft. **Side effects:** focuses the Studio and adds a visible site-tool activity entry; it does not modify the workout draft.

Input is an empty object. Set `annotations.readOnlyHint` to `true`.

### `set_workout_context`

Visibly confirm the athlete's complete planning context before validation.

Input requires `goal` (`endurance`, `ftp`, `vo2_max`, `recovery`, or `race_preparation`), integer `availableMinutes` from 20 through 240, `rideEnvironment` (`indoor` or `outdoor`), `recentTraining` (`low`, `medium`, or `hard`), and integer `ftpWatts` from 100 through 500. The operation atomically updates the synthetic profile and visible Studio planning context, adds an agent-provenance event, and invalidates validation or approval on an existing draft by incrementing its revision. Output includes every confirmed value, confirmation timestamp, context version, and exact current draft revision.

This operation does not create, approve, or export a workout.

### `propose_workout_from_intent`

Ask Cadence to choose and visibly render a deterministic workout structure from `threshold_variability`, `sustained_power`, or `aerobic_endurance`.

Input includes the training goal, optional name and descriptive intent, optional target FTP percentage from 60 through 105, and required constraints: available minutes, maximum training load, minimum cooldown minutes, and protected-session intent. Cadence selects an approved template, deterministically fits it to the constraints where possible, and returns the stable draft identifier, exact blocks, live metrics, selection rationale, rejected alternatives, fitting actions, and `visibleView: "workout_studio"`.

This operation does not approve or export the draft.

### `replace_workout_blocks`

Replace the exact current block list using `draftId`, current `revision`, and one through twenty structured blocks. Each block has a stable identifier, type, label, duration, repetitions, and FTP percentage. Optional ramp-end FTP percentage is supported.

Cadence rejects stale revisions and values outside 1–60 minutes, 1–12 repetitions, or 40–125% FTP. A successful replacement increments the revision, visibly updates the score and metrics, records agent provenance, and clears prior validation and approval.

### `evaluate_workout_draft`

Read and visibly evaluate `draftId` and the exact current `revision`. Output includes blocking issues, warnings, original-versus-current changed blocks, protected-session impact, and bounded repair recommendations with their tradeoffs.

Evaluation does not change workout blocks, validation state, approval, or export. It records an agent evaluation in the visible collaboration trace and attaches the exact-revision evaluation to the guardrail panel.

### `revise_workout_draft`

Ask Cadence to repair `draftId` and the exact current `revision` toward `fit_constraints`, `preserve_quality`, or `outdoor_ready`. Input also supplies one or more named priorities: preserve threshold time, preserve cooldown, protect the upcoming ride, or adapt outdoor execution.

Cadence—not the agent—selects the concrete block changes. A successful repair returns the new revision, exact blocks and metrics, repair actions, and a fresh evaluation. It visibly records the repair, clears previous validation and approval, and never exports the workout.

### `validate_workout_draft`

Validate `draftId` and the exact current `revision` against confirmed FTP and ride environment, readiness, available time, load ceiling, cooldown requirement, and protected-ride boundary. Successful validation records the validated revision and visibly enables human approval. Missing context, stale revisions, and drafts with errors return typed recoverable failures.

### Human-only Studio actions

`Approve exact revision` and the `.zwo` and JSON download controls are intentionally not site tools. Manual approval rechecks a draft when needed, then locks its exact revision. Any later edit or rider-context change clears approval. Exporting asserts that the approved revision still equals the current revision. `.zwo` export is disabled for outdoor workouts because it is an indoor-trainer format.

## Registration shape

Use a small client module that composes existing services:

```ts
if (typeof document.modelContext?.registerTool === "function") {
  await document.modelContext.registerTool({
    name: "inspect_training_context",
    description:
      "Read the synthetic rider's bounded training context for today's visible workout decision. This does not change Cadence.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false
    },
    annotations: { readOnlyHint: true },
    execute: async () => cadenceServices.inspectTrainingContext()
  });
}
```

Do not place workout rules, FTP calculations, or persistence behavior inside the registration module.
