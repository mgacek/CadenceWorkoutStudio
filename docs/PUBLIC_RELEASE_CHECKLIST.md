# Public release checklist

Complete this checklist before making the challenge repository public or deploying the final submission.

## Repository and history

- [x] Preserve commits created after the challenge start.
- [x] Record the original Cadence baseline and the WebMCP-specific extension commits.
- [x] Review every branch and tag that will become public.
- [x] Scan the complete Git history for secrets and personal data.
- [x] Remove or rewrite compromised history before publication, then rotate any exposed credential.
- [x] Confirm the working tree contains no `.env`, token cache, database dump, device identifier, pairing record, or personal activity export.
- [x] Add an open-source `LICENSE` file and verify GitHub detects it in the repository About section.

## Integrations and data

- [x] Remove Wahoo OAuth routes, callbacks, secrets, UI prompts, and production host assumptions from the challenge runtime.
- [x] Remove HealthKit pairing, sync, exchange, device identity, and background-sync paths from the challenge runtime.
- [x] Remove private database URLs, auth configuration, telemetry keys, and production-only environment names.
- [x] Replace personal names, activities, health metrics, goals, notes, and timestamps with fictional synthetic data.
- [x] Verify screenshots, fixtures, tests, logs, comments, and Git history do not contain personal data.
- [x] Ensure judges can complete the full demo without a third-party account.

## Reproducibility

- [x] Document supported runtime and package-manager versions.
- [x] Provide install, development, test, build, and production-start commands.
- [x] Provide `.env.example` only for truly optional or deployer-owned values.
- [x] Verify a clean checkout can run without private infrastructure.
- [x] Document the synthetic data model and reset behavior.
- [x] Document every site tool, input, side effect, and example prompt.
- [x] Link the live application from the repository.

## Product safety

- [x] Label all rider and activity data as synthetic.
- [x] Describe the app as a training-planning demonstration, not medical guidance.
- [x] Keep rider context, workout intent, blocks, and repair priorities within the documented Studio schemas and Cadence-owned boundaries.
- [x] Reject health emergencies, injury diagnosis, medication, and arbitrary medical instructions as unsupported product scope.
- [x] Reject stale revisions and require exact-revision validation before human approval or export.
- [x] Show every proposal, edit, repair, validation result, and approval-state change in the normal UI.

## Final live verification

- [x] Public URL loads without login or credentials.
- [x] Site tools appear after a fresh reload in ChatGPT's in-app browser.
- [x] Primary prompt completes through WebMCP tools.
- [x] Manual UI completes the same flow without WebMCP.
- [x] Current draft, validation, and approval state persist after reload in the same isolated session.
- [x] Reset restores the canonical synthetic scenario.
- [x] Concurrent visitors do not overwrite one another's demo state.
- [x] Build, type checks, tests, and production smoke checks pass at the deployed revision.
