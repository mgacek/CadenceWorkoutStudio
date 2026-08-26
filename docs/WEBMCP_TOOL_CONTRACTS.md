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
