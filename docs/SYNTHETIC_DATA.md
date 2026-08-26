# Synthetic demo data boundary

Cadence WebMCP uses one canonical fictional rider, Maya Chen. All names, activities, readiness values, goals, notes, workout prescriptions, and protected sessions are synthetic and fixed in source for a repeatable challenge demonstration. The product is a training-planning demonstration, not medical advice or a physiological diagnostic tool.

## Repository boundary

`CadenceRepository` is the typed application boundary for dashboard reads and mutations. Phase 1 provides `createSyntheticCadenceRepository`, which supplies:

- a fictional rider profile and FTP;
- moderate readiness;
- deterministic recent activities and weekly load;
- a coaching note and pacing memory;
- today’s 75-minute sweet-spot workout; and
- Saturday’s protected long ride.

The dashboard reads and writes only through this boundary. Pure analysis helpers receive repository records as inputs and have no storage or network access.

## Persistence and isolation

Browser-local storage uses the versioned key `cadence-webmcp-demo-v1`. Profile edits, manually added demo activities, feedback, previews, human authorization, rejection, applied decisions, and the recent decision-activity log persist after reload only in the current browser profile. There is no server record, cookie identity, login, D1 database, or external account. Separate visitors therefore cannot overwrite one shared mutable demo rider.

If storage is unavailable or contains invalid/incompatible data, the repository falls back to a fresh clone of the canonical fixture.

## Reset behavior

`Reset demo` removes the versioned browser-local record and immediately restores a fresh canonical fixture. The reset restores Maya Chen, the fixed activities and evidence, the 75-minute workout, and the protected Saturday ride. It does not call a server or third party.

## Workout Decision lifecycle

Each preview captures the original workout, bounded constraints, approved proposed template, evidence, rationale, protected-session impact, context version, identifier, and 15-minute expiry. Applying requires the exact visible preview, unchanged context, current rule validation, prior human authorization, and one-time consumption. Reset clears the complete lifecycle and event log.
