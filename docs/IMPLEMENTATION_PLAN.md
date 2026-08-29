# Implementation plan

Complete phases in order. Each phase ends at a checkable gate; record corresponding work in dated commits.

## Phase 0 — Baseline and public-data audit

Inventory runtime routes, data stores, environment variables, external hosts, personal fixtures, telemetry, and generated assets. Inspect the working tree and Git history for credentials or personal data. Record baseline build, lint, and test results.

**Gate:** Every retained product surface and data path is accounted for, and the challenge runtime has a documented public-data boundary.

## Phase 1 — Synthetic product boundary

Introduce a typed repository used by UI and domain services. Supply one fictional rider, readiness, recent training evidence, FTP, protected ride, and resettable browser-local state. Remove runtime dependence on private services and credentials.

**Gate:** A clean install runs the complete Studio without external accounts or private environment variables; reset reproduces the canonical state.

## Phase 2 — Revisioned workout domain

Model a Workout Studio Draft with context, constraints, original and current blocks, metrics, guardrails, provenance, validation, and approval state. Implement deterministic template selection, editing boundaries, evaluation, repair, validation, exact-revision invalidation, persistence, and export gates as transport-independent services.

**Gate:** Domain tests cover valid composition, boundary failures, stale revisions, validation invalidation, exact-revision approval, persistence, and reset.

## Phase 3 — Split Studio interface

Make the full-width Split Studio the application root and retain `/studio-split` as an alias. Keep configuration independently scrollable on the left and the complete score, guardrails, and decision gate visible on the right; stack the same functionality on narrow screens. Add context controls, approved templates, direct block editing, live metrics, changes, provenance, validation, approval, and export.

**Gate:** A person completes create → edit → validate → approve → export → reload → verify without WebMCP on desktop and narrow layouts.

## Phase 4 — WebMCP transport

Implement exactly the seven contracts in `WEBMCP_TOOL_CONTRACTS.md`. Register them only when `document.modelContext.registerTool` is available, reuse the UI's services, synchronize visible state and provenance, and use an `AbortSignal` to clean up each mounted registration set. Expose the same catalog through the ordinary-browser demo bridge for local inspection.

**Gate:** A fresh ChatGPT in-app browser discovers all seven tools; the canonical prompt uses them without DOM manipulation; every call produces documented visible state; approval and export remain human-only.

## Phase 5 — End-to-end verification and polish

Run static checks, unit and contract tests, a production build, release scans, responsive checks, and the complete canonical workflow. Verify stale-revision recovery, validation invalidation after edits, approval/export gates, persistence, reset, and ordinary-browser operation.

**Gate:** inspect → confirm context → propose → edit → evaluate → repair → validate succeeds from a reset state, then a human can approve and export the exact revision. The equivalent manual flow also passes.

## Phase 6 — Public release and submission

Complete `PUBLIC_RELEASE_CHECKLIST.md`, publish the complete repository with challenge-period history and a detectable license, deploy from the recorded revision, prepare the sub-three-minute demonstration, and rerun the workflow against the submitted URL in a fresh session.

**Gate:** Public source reproduces the submitted app, the live URL needs no credentials, native discovery exposes exactly seven tools, the video tells the same single-product story, and every submission claim has evidence.
