# WebMCP tool contracts

This file is authoritative for Cadence site tools. Workout Studio registers exactly seven tools from `/` and `/studio-split`. Tool handlers adapt inputs and outputs; domain services own templates, calculations, editing boundaries, evaluation, repair, validation, and persistence.

## Shared rules

- Register tools with `document.modelContext.registerTool` only when the browser supports it.
- Give each mounted registration set one `AbortController`, pass its `signal` in every registration, and abort it during cleanup.
- Use JSON Schema with `additionalProperties: false`.
- Make descriptions state what each tool reads or changes and what becomes visible.
- Return stable draft identifiers, exact revisions, and enough resulting state to verify each call.
- Reuse the same repository and domain services as the manual UI.
- Log every call visibly with tool name, summary, timestamp, source, and outcome; never expose hidden reasoning or sensitive data.
- Reject stale revisions and unsupported inputs with typed, recoverable errors.
- Keep the page fully functional when WebMCP is unavailable.
- Never register approval, export, or reset as a site tool.

## `inspect_workout_studio`

Read the complete planning context, readiness, protected session, approved templates, editing boundaries, local-library count, and exact current visible draft.

**Input:** empty object.

**Side effects:** focuses the Studio and adds a visible site-tool activity entry; it does not modify the draft. Set `annotations.readOnlyHint` to `true`.

## `set_workout_context`

Visibly confirm the athlete's complete planning context.

**Input:**

- `goal`: `endurance`, `ftp`, `vo2_max`, `recovery`, or `race_preparation`;
- `availableMinutes`: integer from 20 through 240;
- `rideEnvironment`: `indoor` or `outdoor`;
- `recentTraining`: `low`, `medium`, or `hard`;
- `ftpWatts`: integer from 100 through 500.

**Side effects:** atomically updates the synthetic profile and visible context, records agent provenance, and increments an existing draft's revision when context changes, clearing validation and approval.

**Output:** every confirmed value, confirmation timestamp, context version, and exact current draft revision. This operation does not create, approve, or export a workout.

## `propose_workout_from_intent`

Ask Cadence to select and visibly render a deterministic workout from an approved template.

**Input:**

- `trainingGoal`: `threshold_variability`, `sustained_power`, or `aerobic_endurance`;
- optional name and descriptive intent;
- optional `targetFtpPercent` from 60 through 105;
- required constraints: available minutes, maximum training load, minimum cooldown minutes, and protected-session intent.

**Side effects:** creates or replaces the visible draft and records template-selection provenance.

**Output:** stable draft identifier, revision, exact blocks, live metrics, selection rationale, rejected alternatives, fitting actions, and `visibleView: "workout_studio"`. This operation does not approve or export the draft.

## `replace_workout_blocks`

Replace the exact current block list.

**Input:** `draftId`, current `revision`, and one through twenty structured blocks. Each block has a stable identifier, type, label, duration, repetitions, and FTP percentage; ramp blocks may include an end FTP percentage.

Cadence rejects stale revisions and values outside 1–60 minutes, 1–12 repetitions, or 40–125% FTP.

**Side effects:** increments the revision, visibly updates the score and metrics, records agent provenance, and clears validation and approval.

**Output:** updated identifier, revision, blocks, metrics, guardrail summary, and visible state.

## `evaluate_workout_draft`

Read and visibly evaluate `draftId` and the exact current `revision`.

**Side effects:** records an agent evaluation in the collaboration trace and attaches exact-revision findings to the guardrail panel. It does not change blocks, validation, approval, or export state.

**Output:** blocking issues, warnings, original-versus-current changes, protected-session impact, and bounded repair recommendations with tradeoffs.

## `revise_workout_draft`

Ask Cadence to repair `draftId` and the exact current `revision` toward `fit_constraints`, `preserve_quality`, or `outdoor_ready`.

**Input:** the outcome plus one or more named priorities: preserve threshold time, preserve cooldown, protect the upcoming ride, or adapt outdoor execution.

Cadence—not the agent—selects concrete block changes.

**Side effects:** creates a new revision, visibly records the repair and its actions, produces a fresh evaluation, and clears validation and approval.

**Output:** new revision, exact blocks and metrics, repair actions, tradeoffs, and evaluation. This operation never exports the workout.

## `validate_workout_draft`

Validate `draftId` and the exact current `revision` against confirmed FTP and ride environment, readiness, available time, load ceiling, cooldown requirement, and protected-ride boundary.

**Side effects:** successful validation records the validated revision and visibly enables human approval. It does not approve or export.

**Failures:** missing context, stale revision, or guardrail errors return typed, recoverable failures with enough current state to continue.

## Human-only actions

`Approve exact revision`, JSON download, `.zwo` download, and `Reset synthetic demo` are intentionally absent from the site-tool catalog. Human approval rechecks and locks the exact validated revision. Any later edit or context change clears approval. Export asserts that the approved revision still equals the current revision. `.zwo` is available only for indoor workouts.

## Registration shape

Keep registration in a small client adapter and place no workout rules, FTP calculations, or persistence behavior inside it:

```ts
const controller = new AbortController();

if (typeof document.modelContext?.registerTool === "function") {
  await document.modelContext.registerTool(
    {
      name: "inspect_workout_studio",
      description:
        "Read the visible synthetic Workout Studio context and exact current draft without changing it.",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false
      },
      annotations: { readOnlyHint: true },
      execute: async () => cadenceServices.inspectWorkoutStudio()
    },
    { signal: controller.signal }
  );
}

// Component cleanup:
controller.abort();
```
