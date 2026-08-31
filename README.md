# Cadence WebMCP

Cadence is a shared workout-composition workspace where an agent and rider shape one bounded interval score, while the rider retains exact-revision approval.

This public challenge edition contains only synthetic data. It is a training-planning demonstration—not medical advice, injury guidance, or a physiological diagnostic product. It needs no account, credential, private database, Wahoo connection, or HealthKit access.

Live application: [cadence-workout-studio.mattgacek598.chatgpt.site](https://cadence-workout-studio.mattgacek598.chatgpt.site)

Demo video: [Cadence Workout Studio on YouTube](https://www.youtube.com/watch?v=V_iMT3400vM)

## Demonstration

Use the prompt:

> Create a 60-minute over-under workout around 95% FTP, keep the training load below 75, protect Saturday's ride, and give me a 10-minute cooldown. Let me review it before exporting it.

Cadence supports the same workflow through site tools and through the ordinary interface:

1. Confirm the rider's goal, available time, environment, recent training, and FTP.
2. Create a deterministic draft from an approved Cadence template.
3. Edit the visible interval score and review live metrics, guardrails, and revision changes.
4. Validate and approve the exact current revision as the rider.
5. Export the approved indoor workout.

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
npm run typecheck
npm run build
npx playwright install chromium
npm run test:smoke
npm run release:check
npm start
```

`npm run test:smoke` builds the production app, starts it with `npm start`, and runs the canonical Studio workflow in Chromium through approval and reload verification.

## Workout Studio model

The shared artifact moves through `draft → validated → approved → exported`. Validation and approval are separate actions: Cadence checks the exact revision first, then only the rider can approve it. Any rider-context or interval edit creates a new revision and clears prior validation and approval. Cadence, not the agent, owns approved templates, time bounds, FTP-relative power ranges, load limits, cooldown rules, and the protected-session boundary.

State is browser-local and isolated per visitor. The app has no account or private backend dependency.

## Site tools

Every schema rejects additional properties, and every mutation is reflected in the normal UI.

| Tool | Purpose |
| --- | --- | --- |
| `inspect_workout_studio` | Read the visible planning context and exact draft. |
| `set_workout_context` | Confirm all five rider planning facts. |
| `propose_workout_from_intent` | Select and render a bounded approved structure. |
| `replace_workout_blocks` | Replace exact-revision structured blocks. |
| `evaluate_workout_draft` | Explain issues, changes, and repair options. |
| `revise_workout_draft` | Ask Cadence to repair the current revision. |
| `validate_workout_draft` | Validate the exact visible revision. |

Approval and export remain intentionally human-only.

## Architecture

- `app/lib/cadence-repository.ts` defines the shared repository boundary.
- `app/workout-studio.tsx` exposes the only UI: the standalone Split Studio.
- `app/lib/workout-studio.ts` contains pure composition, calculation, and guardrail rules.
- `app/lib/workout-studio-services.ts` composes domain logic, persistence, visible state, and event logging.
- `app/lib/workout-studio-webmcp.ts` is a narrow transport adapter with no workout rules.

Full product, tool, release, and demonstration notes live in `docs/`.

## License

[MIT](LICENSE)
