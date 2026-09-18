# Architecture and decision boundaries

Current source analysis at `bee76a98`, collected 2026-09-17. **Implemented** unless explicitly qualified. [Conceptual system diagram](assets/architecture.mmd) is source-derived, not a runtime trace.

## Flow and components

The React Split Studio is mounted by both root and compatibility routes. It renders planning context, editable intervals, computed metrics, review history, guardrails and human controls. A browser agent enters through seven tools registered conditionally on `document.modelContext.registerTool`; a local `window.__cadenceWebMCP` bridge supports inspection and testing. Registration uses AbortSignal cleanup, including partial failure.

`app/lib/workout-studio-webmcp.ts` declares schemas and delegates to `workout-studio-services.ts`. The same services support the ordinary UI. They load the repository, apply domain operations, persist state and update visible activity. `app/lib/workout-studio.ts` owns template selection, block bounds, calculations, repairs, validation and approval guards independently of transport. `cadence-repository.ts` defines the storage boundary; `synthetic-cadence-repository.ts` supplies canonical fictional data and origin-local storage under a fixed demo key.

The revisioned draft holds original/current blocks, constraints, metrics, history, selection rationale, evaluation, repair, validated revision and approved revision. Content edits reset validation/approval and increment the revision. Revision-addressed edits/evaluations/repairs/validation reject stale versions. Context updates invalidate an existing draft; creating a proposal replaces the active draft.

Actual statuses are `draft → validated → approved`. Export requires approval and adds an activity event; it does **not** set an `exported` status, despite the conceptual lifecycle in older prose. The UI's “fingerprint” is a readable revision summary, not a cryptographic signature. Approval is enforced by application flow and revision fields, not authentication or tamper-proof storage.

## AI contribution and allocation of authority

The external browser agent interprets user intent into structured goals, constraints and repair priorities. Cadence selects from three owned templates, calculates and repairs the draft, and exposes results for review. There is no embedded model, inference API, retrieval pipeline, model training or free-form generated workout engine in this runtime. Model identity, model cost and agent success-rate evaluation are not established by the source. Use of AI during development and the owner's contribution are **unknown**.

Schemas declare `additionalProperties: false`; service/domain functions validate supported values. The local invocation bridge does not itself run a complete JSON Schema validator. The absence of approval/export/reset tools is a designed tool boundary; it is not a claim that arbitrary browser automation or local state tampering is impossible. Inspection can append an activity event, and evaluation persists its result, even though neither changes workout blocks.

## Metrics and exports

Intensity factor is calculated as the square root of duration-weighted squared block intensity; ramp endpoints are averaged before that calculation. Training load is rounded duration-in-hours × intensity-factor² × 100. These are demo estimates, not observed ride metrics or validated physiological predictions. Protected-session protection is a fixed load ceiling of 75 when enabled. Readiness and outdoor-execution concerns can be warnings rather than blocking errors.

The timeline, FIT and ZWO paths share chronological step expansion. `workout-fit.ts` uses Garmin's SDK to encode timed cycling power steps derived from confirmed FTP. Ramps become steps of at most one minute. ZWO retains native ramps and is exposed for indoor rides. A legacy JSON serializer remains in the domain; it is no longer the visible download choice. SDK round-trip tests verify file structure, not hardware execution.

## Dependencies and operating model

- React 19.2.8, Next 16.3.3 dependencies; vinext 1.0.0-beta.8 and Vite 8.2.2 drive dev/build/start. Cloudflare and Sites Vite plugins provide hosting integration. See root `package.json`, lockfile and `vite.config.ts`.
- README requires Node ≥22.13 and npm ≥10. No application account, environment secret or private backend is required. Hosting tooling has its own build metadata; there are no D1/R2 bindings configured.
- Native tool availability depends on the hosting browser exposing the expected API. Ordinary UI and the local bridge provide fallback access.
- Local storage provides visitor isolation within browser origins, not cross-device sync, authenticated tenancy or durable cloud storage. Storage errors are caught; full workflow continuity without writable storage is not established by current tests.
- `video/` is a separate Remotion 4.0.518 project with voiceover/capture assets; it is a presentation dependency, not an application runtime service. Not built or tested in this collection.

## Decisions and tradeoffs

| Decision | Rationale supported by docs/source | Cost or limitation |
| --- | --- | --- |
| Narrow templates and tool catalog | Product brief assigns calculations and boundaries to Cadence while accepting agent intent. | Limited workout vocabulary and no open-ended coaching. |
| Shared services and visible state | One reviewable artifact for rider and agent; avoids separate tool-only results. | UI/service synchronization and provenance must stay consistent. |
| Exact-revision approval | Prevents releasing a draft approved before intervening edits. | Edits require another validation and approval cycle. |
| Synthetic, browser-local data | Reproducible challenge without private integrations. | No demonstrated real-world personalization or multi-device persistence. |
| Shared step expansion, FIT SDK | Latest commit fixes execution order and adds a workout file format. | FIT ramp approximation and device compatibility remain explicit limits. |

These choices provide an AI strategy discussion about scope, authority and reviewability. Business value and comparative superiority are hypotheses, not demonstrated outcomes.
