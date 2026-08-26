# Cadence WebMCP

Cadence is a shared training-decision workspace where an agent can inspect structured training evidence, stage a bounded workout adjustment, and apply it only after the rider reviews the exact tradeoffs.

This public challenge edition contains only synthetic data. It is a training-planning demonstration—not medical advice, injury guidance, or a physiological diagnostic product. It needs no account, credential, private database, Wahoo connection, or HealthKit access.

Live application: [cadence-webmcp-challenge.mattgacek598.chatgpt.site](https://cadence-webmcp-challenge.mattgacek598.chatgpt.site)

## Demonstration

Use the prompt:

> I only have 45 minutes today and my legs feel heavy. Adjust today's workout without compromising Saturday's long ride.

Cadence supports the same workflow through site tools and through the ordinary interface:

1. Inspect the fictional rider, readiness, recent load, current workout, and protected ride.
2. Preview a deterministic adjustment without replacing the workout.
3. Review the original and proposed prescriptions, evidence, changes, rationale, and protected-session impact.
4. Authorize and apply the exact unexpired preview, or revise/reject it.
5. Reload to verify browser-local persistence, or reset the synthetic scenario.

## Run locally

Requirements: Node.js 22.13 or newer and npm 10 or newer.

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`. No environment file is required.

Quality gates:

```bash
npm test
npm run lint
npm run build
npm run release:check
npm start
```

## Workout Decision model

The shared artifact moves through `awaiting_review → authorized → applied`, or to `rejected`/`expired`. Cadence, not the agent, owns the approved templates, time bounds, FTP-relative power ranges, protected-session rule, preview expiry, context matching, and one-time consumption.

The canonical 45-minute/heavy-legs request produces two 10-minute tempo intervals at 80–85% FTP (214–228 W for the fictional 268 W FTP), with moderate rather than moderate-high training cost. The Saturday long ride remains protected.

State is stored under the versioned browser-local key `cadence-webmcp-demo-v1`. Visitors do not share state. Reset removes that record and restores the source-controlled canonical fixture.

## Site tools

Every schema rejects additional properties, and every mutation is reflected in the normal UI.

| Tool | Input | Visible side effect |
| --- | --- | --- |
| `inspect_training_context` | `{}` | None; read-only bounded context. |
| `inspect_activity` | `{ activityId }` | Opens the selected activity analysis. |
| `preview_workout_adjustment` | `{ availableMinutes, legFeel, preserveProtectedSession }` | Stages and focuses the Workout Decision. |
| `apply_workout_adjustment` | `{ previewId }` | Applies only the exact visible, authorized, current preview. |
| `discard_workout_adjustment` | `{ previewId }` | Rejects the preview and keeps the current workout. |

The reset remains intentionally human-only.

## Architecture

- `app/lib/cadence-repository.ts` defines the shared repository boundary.
- `app/lib/workout-decision.ts` contains pure adjustment rules and lifecycle validation.
- `app/lib/cadence-services.ts` composes domain logic, persistence, visible state, and event logging.
- `app/lib/webmcp-tools.ts` is a narrow transport adapter with no coaching rules.
- `app/dashboard.tsx` exposes the complete human fallback and shared review surface.

Full product, tool, release, and demonstration notes live in `docs/`.

## License

[MIT](LICENSE)
