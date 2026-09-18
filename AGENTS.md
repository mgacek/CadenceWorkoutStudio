# Cadence WebMCP Challenge

Build a public, synthetic-data challenge edition of Cadence centered on one visible workout-composition workflow. Treat this repository as the complete submitted product, not as an adapter for unpublished code.

## Start here

Read `docs/PRODUCT_BRIEF.md` before changing product behavior. Read `docs/WEBMCP_TOOL_CONTRACTS.md` before adding or modifying a site tool. Follow `docs/IMPLEMENTATION_PLAN.md` for sequencing and acceptance gates. Before public deployment or repository publication, complete every applicable item in `docs/PUBLIC_RELEASE_CHECKLIST.md`. Use `docs/DEMO_AND_SUBMISSION.md` when preparing the final demonstration and Devpost materials.

## Product boundary

The shared artifact is a revisioned Workout Studio Draft: confirmed rider context, original and current interval blocks, evidence, constraints, metrics, tradeoffs, validation state, provenance, and exact-revision approval state. The agent supplies intent and constraints; Cadence owns templates, calculations, editing boundaries, repairs, validation, and persistence. Approval and export remain human-only actions.

The challenge edition runs without Wahoo, HealthKit, personal athlete records, OAuth credentials, or a private backend. Use a resettable synthetic rider and isolated browser-local demo state. Preserve a normal manual interface for browsers and users without WebMCP.

## Engineering boundary

- Keep workout composition and validation logic independent of the WebMCP transport.
- Register only the seven narrow page tools documented in `docs/WEBMCP_TOOL_CONTRACTS.md`.
- Reuse the same services for site tools and the human-facing UI.
- Render every proposal, edit, evaluation, repair, validation result, and provenance event visibly.
- Reject stale draft revisions; require exact-revision validation before human approval and export.
- Never expose approval, export, or reset as an agent tool.
- Return enough structured state for an agent and human to verify each result.
- Keep public setup reproducible from the repository and `.env.example`.
- Add focused tests for domain rules, tool schemas, stale revisions, persistence, export gates, and reset behavior.

## Completion gate

Do not call the submission ready until a fresh browser session can complete inspect → confirm context → propose → edit → evaluate → repair → validate → human approve → export → reload → verify against the public deployment. The equivalent create/edit/validate/approve/export workflow must also pass through the ordinary human UI without WebMCP.

## Agent skills

### Issue tracker

Track issues and specs in GitHub Issues for `mgacek/CadenceWorkoutStudio`. Before ticket operations, read `docs/agents/issue-tracker.md`.

### Triage labels

Use the five canonical triage labels. Before triaging, read `docs/agents/triage-labels.md`.

### Domain docs

Use a single-context layout: root `CONTEXT.md` and `docs/adr/`. Before domain exploration, read `docs/agents/domain.md`.
