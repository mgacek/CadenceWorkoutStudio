# Implementation plan

Complete phases in order. Each phase ends at a checkable gate; record the corresponding work in dated commits.

## Phase 0 — Baseline and public-data audit

1. Inventory runtime routes, data stores, environment variables, external hosts, OAuth callbacks, personal fixtures, telemetry, and generated assets.
2. Inspect the working tree and Git history for credentials or personal data.
3. Record the current build, lint, and test results.
4. Identify the smallest existing dashboard slice needed for the challenge workflow.

**Gate:** An audit document accounts for every integration and sensitive-data path, the baseline commands and results are recorded, and every retained product surface maps to the challenge scenario.

## Phase 1 — Synthetic product boundary

1. Add a typed `CadenceRepository` or equivalent boundary used by both UI and domain services.
2. Implement a synthetic demo repository with a fictional rider, activities, readiness, coaching note, memory, current workout, and protected Saturday ride.
3. Remove runtime dependence on Wahoo, HealthKit, OAuth, pairing, personal records, and private databases.
4. Replace integration controls with a clear “Synthetic challenge demo” indicator and one reset action.
5. Preserve current visual quality while removing empty or misleading integration UI.

**Gate:** A clean install runs the existing dashboard with no private environment variables or external accounts; network inspection shows no Wahoo, HealthKit, OAuth, or private-data calls; reset reproduces the canonical state.

## Phase 2 — Workout Decision domain

1. Model original workout, rider constraints, proposed workout, protected session, evidence, rationale, preview identity, expiry, and decision status.
2. Implement deterministic adjustment rules as pure domain logic.
3. Support narrow inputs: available minutes, leg feel, and optional protected-session intent.
4. Select only from approved workout templates and FTP-relative ranges.
5. Implement preview creation, preview expiry, stale-input detection, one-time application, rejection, and reset.
6. Add unit tests for every rule boundary and failure state.

**Gate:** Given the canonical prompt inputs, the domain returns the expected 45-minute bounded proposal; missing, invalid, stale, mismatched, expired, and reused previews fail deterministically; tests cover all transitions.

## Phase 3 — Human-facing decision workspace

1. Add a visible Workout Decision panel or route.
2. Render original and proposed workouts side by side.
3. Show evidence, changed fields, training-cost difference, protected-session impact, and plain-language rationale.
4. Add manual constraint input, preview, approve, revise, keep-original, reject, and reset controls.
5. Add a compact recent-activity log that distinguishes human UI events from site-tool events.
6. Preserve keyboard access, clear focus movement, loading states, and error recovery.

**Gate:** A person completes preview → revise or reject → preview → approve → reload → verify without WebMCP; automated interaction tests cover the primary path and failure recovery.

## Phase 3B — Workout Studio

1. Make the dedicated full-width Studio the application root, with the training dashboard available at `/dashboard` and `/studio` retained as an alias.
2. Render approved templates as an editable interval score with live duration, intensity factor, training load, and time-in-zone totals.
3. Treat edits as revisioned state and show original-versus-current history.
4. Require visible confirmation of goal, available time, recent training, current FTP, and indoor/outdoor execution; validate those inputs with readiness, load, cooldown, and protected-session boundaries.
5. Require exact-revision human approval before `.zwo`/JSON export.
6. Show original-versus-current block highlights, constraint meters, an approval fingerprint, and a visible human-agent collaboration trace.
7. Add focused domain, persistence, tool-contract, responsive, and interaction verification.
8. Add intent-driven template selection, exact-revision evaluation, and bounded outcome-based repair with visible rationale and tradeoffs.
9. Provide `/studio-split` as an alternate evaluation layout with an independently scrolling configuration rail, a persistent live score and decision pane, and a stacked small-screen fallback; keep it on the same Studio state and service layer.

**Gate:** A person or site tool creates a bounded draft, the athlete edits a block, the exact current revision passes Cadence Check, human approval rechecks and locks it for export, reload retains the current draft, and narrow/mobile layouts remain usable.

## Phase 4 — WebMCP transport

1. Implement the contracts in `WEBMCP_TOOL_CONTRACTS.md`.
2. Register tools only when `document.modelContext.registerTool` exists.
3. Reuse the exact domain and repository services used by the UI.
4. Synchronize tool calls into React state and the visible activity log.
5. Unregister or safely refresh registrations when page state or component lifecycle requires it.
6. Add contract tests for tool names, descriptions, input schemas, side-effect descriptions, and output shapes.
7. Expose the authoritative tool catalog in a visible inspector with runtime status, a safe local sample runner, recent provenance, and the human-only approval boundary; route native registration and local inspection through the same execution adapter.

**Gate:** ChatGPT's in-app browser discovers the documented tools after a fresh reload; the primary prompt uses tools rather than DOM manipulation; each call produces the documented visible state; the non-WebMCP UI remains functional.

## Phase 5 — End-to-end verification and polish

1. Test the live production build in a fresh browser session.
2. Verify inspect → preview → review → apply → reload → inspect.
3. Verify revise, reject, keep-original, stale-preview, and reset paths.
4. Make the shared artifact visually understandable within one viewport where practical.
5. Remove unused tools, generic navigation helpers, dead integration code, placeholder claims, and hidden demo state.
6. Verify responsive layout and reduced-motion behavior.

**Gate:** The primary flow succeeds three consecutive times from a reset state in the in-app browser; each failure path produces a visible, recoverable result; build, static checks, tests, and production smoke checks pass.

## Phase 6 — Public release and submission

1. Complete `PUBLIC_RELEASE_CHECKLIST.md`.
2. Publish the complete repository with preserved challenge-period history and a detectable open-source license.
3. Deploy from the public source and record the exact revision.
4. Complete the video and submission materials in `DEMO_AND_SUBMISSION.md`.
5. Re-run the end-to-end flow against the submitted URL from a fresh session.

**Gate:** The public repository reproduces the submitted app, the live URL is accessible without private credentials, the video is public and under three minutes, and every required submission field has an evidence-backed answer.
