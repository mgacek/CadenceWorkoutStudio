# Synthetic demo data boundary

Cadence WebMCP uses one canonical fictional rider, Maya Chen. All names, activities, readiness values, goals, notes, workout prescriptions, and protected sessions are synthetic and fixed in source for a repeatable challenge demonstration. The product is a training-planning demonstration, not medical advice or a physiological diagnostic tool.

## Repository boundary

`CadenceRepository` is the typed application boundary used by the Studio and its domain services. `createSyntheticCadenceRepository` supplies:

- a fictional rider profile and FTP;
- moderate readiness and deterministic recent-training evidence;
- a protected Saturday ride;
- approved over-under, sweet-spot, and endurance templates;
- the current revisioned Workout Studio Draft and local workout library; and
- a visible human-and-agent activity log.

Pure calculation and validation helpers receive repository records as inputs and have no storage or network access. The challenge runtime does not call Wahoo, HealthKit, OAuth, a private database, or a personal-data service.

## Persistence and isolation

Browser-local storage uses the versioned key `cadence-webmcp-demo-v1`. Confirmed planning context, draft revisions, validation and approval state, provenance, and locally saved workouts persist after reload only in the current browser profile. There is no server record, cookie identity, login, shared database, or external account, so separate visitors cannot overwrite one another's demo state.

If storage is unavailable or contains invalid or incompatible data, the repository falls back to a fresh clone of the canonical fixture.

## Reset behavior

`Reset synthetic demo` is a deliberate human-only UI action. It removes the versioned browser-local record and immediately restores Maya Chen, the fixed evidence, the protected ride, templates, empty/current Studio state, and activity log. It does not call a server or third party.

## Workout Studio Draft lifecycle

Every draft has a stable identifier and monotonically increasing revision. A block edit or planning-context change increments the revision and clears prior validation and approval. Evaluation attaches findings to the exact revision without changing blocks. Repair produces a new revision and records its concrete actions. Validation succeeds only for the exact current revision; human approval locks that validated revision, and export rechecks that the approved revision still matches the current draft. Stale revision requests return typed recoverable failures.
