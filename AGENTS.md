# Cadence WebMCP Challenge

Build a public, synthetic-data challenge edition of Cadence centered on one visible workout-decision workflow. Treat this repository as the complete submitted product, not as an adapter for unpublished code.

## Start here

Read `docs/PRODUCT_BRIEF.md` before changing product behavior. Read `docs/WEBMCP_TOOL_CONTRACTS.md` before adding or modifying any site tool. Follow `docs/IMPLEMENTATION_PLAN.md` for sequencing and acceptance gates. Before public deployment or repository publication, complete every applicable item in `docs/PUBLIC_RELEASE_CHECKLIST.md`. Use `docs/DEMO_AND_SUBMISSION.md` when preparing the final demonstration and Devpost materials.

## Product boundary

The shared artifact is a workout decision: original prescription, proposed prescription, evidence, tradeoffs, and approval state. The agent supplies rider intent and constraints; Cadence owns workout templates, calculations, safety boundaries, preview validation, and persistence.

The challenge edition runs without Wahoo, HealthKit, personal athlete records, OAuth credentials, or a private backend. Use a resettable synthetic rider and isolated demo state. Preserve a normal manual interface for browsers and users without WebMCP.

## Engineering boundary

- Keep coaching and adjustment logic independent of the WebMCP transport.
- Register narrow page tools that reuse the same services as the human-facing UI.
- Render every staged proposal and applied change visibly.
- Require an unexpired preview identifier before applying an adjustment.
- Return enough structured state for an agent and human to verify each result.
- Keep public setup reproducible from the repository and `.env.example`.
- Add focused tests for domain rules, tool schemas, stale previews, persistence, and reset behavior.

## Completion gate

Do not call the submission ready until a fresh browser session can complete the documented inspect → preview → review → apply → reload → verify flow against the public deployment and the same flow passes through the ordinary human UI without WebMCP.
