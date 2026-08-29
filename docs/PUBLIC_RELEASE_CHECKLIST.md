# Public release checklist

Complete this checklist before making the challenge repository public or deploying the final submission.

## Repository and history

- [ ] Preserve commits created after the challenge start.
- [ ] Record the original Cadence baseline and the WebMCP-specific extension commits.
- [ ] Review every branch and tag that will become public.
- [ ] Scan the complete Git history for secrets and personal data.
- [ ] Remove or rewrite compromised history before publication, then rotate any exposed credential.
- [ ] Confirm the working tree contains no `.env`, token cache, database dump, device identifier, pairing record, or personal activity export.
- [ ] Add an open-source `LICENSE` file and verify GitHub detects it in the repository About section.

## Integrations and data

- [ ] Remove Wahoo OAuth routes, callbacks, secrets, UI prompts, and production host assumptions from the challenge runtime.
- [ ] Remove HealthKit pairing, sync, exchange, device identity, and background-sync paths from the challenge runtime.
- [ ] Remove private database URLs, auth configuration, telemetry keys, and production-only environment names.
- [ ] Replace personal names, activities, health metrics, goals, notes, and timestamps with fictional synthetic data.
- [ ] Verify screenshots, fixtures, tests, logs, comments, and Git history do not contain personal data.
- [ ] Ensure judges can complete the full demo without a third-party account.

## Reproducibility

- [ ] Document supported runtime and package-manager versions.
- [ ] Provide install, development, test, build, and production-start commands.
- [ ] Provide `.env.example` only for truly optional or deployer-owned values.
- [ ] Verify a clean checkout can run without private infrastructure.
- [ ] Document the synthetic data model and reset behavior.
- [ ] Document every site tool, input, side effect, and example prompt.
- [ ] Link the live application from the repository.

## Product safety

- [ ] Label all rider and activity data as synthetic.
- [ ] Describe the app as a training-planning demonstration, not medical guidance.
- [ ] Keep rider context, workout intent, blocks, and repair priorities within the documented Studio schemas and Cadence-owned boundaries.
- [ ] Reject health emergencies, injury diagnosis, medication, and arbitrary medical instructions as unsupported product scope.
- [ ] Reject stale revisions and require exact-revision validation before human approval or export.
- [ ] Show every proposal, edit, repair, validation result, and approval-state change in the normal UI.

## Final live verification

- [ ] Public URL loads without login or credentials.
- [ ] Site tools appear after a fresh reload in ChatGPT's in-app browser.
- [ ] Primary prompt completes through WebMCP tools.
- [ ] Manual UI completes the same flow without WebMCP.
- [ ] Current draft, validation, and approval state persist after reload in the same isolated session.
- [ ] Reset restores the canonical synthetic scenario.
- [ ] Concurrent visitors do not overwrite one another's demo state.
- [ ] Build, type checks, tests, and production smoke checks pass at the deployed revision.
