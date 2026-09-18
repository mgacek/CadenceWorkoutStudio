# Cadence — portfolio brief

Draft for review; not published portfolio content. Collected 2026-09-17 at `bee76a984f05625a2ca6a0315db136924d3b5bad`.

**Portfolio angle:** designing bounded agent capabilities around a shared, revisioned artifact, with deterministic application rules and a human approval boundary. This supports AI strategy and application engineering positioning without implying model development or measured business impact.

## Problem and intended users

The product brief frames workout composition as a collaboration problem: a self-coached cyclist needs a workout that fits available time, FTP-relative effort, cooldown requirements, and an upcoming priority ride. An agent needs structured ways to inspect and change that workout; the rider needs to see and approve the same version. Challenge judges and developers evaluating browser-agent workflows are a secondary demonstration audience, inferred from submission documentation.

The repository is a synthetic-data challenge edition, not a deployed coaching service for real athletes. The problem framing is documented intent, not validated customer research.

## Evidence labels

- **Implemented:** present in the inspected source; not automatically proven in a running browser.
- **Verified:** supported by an executed check, with its date and scope specified.
- **Planned:** documented intent or an explicitly outstanding deliverable.
- **Unknown:** evidence is absent or insufficient.

## Current capabilities

| Capability | Current evidence |
| --- | --- |
| Single Split Studio at `/`, with `/studio-split` alias | Implemented React UI with context controls, templates, interval editing, metrics, guardrails, revision review, activity trace, validation, approval and download controls. |
| Agent workflow | Implemented seven-tool adapter for inspect, context, propose, replace, evaluate, repair and validate; shared services with the UI. Catalog and registration behavior verified in current unit tests. |
| Bounded composition | Implemented over-under, sweet-spot and endurance templates; deterministic selection, metrics, evaluation and repairs. Verified by current domain/service tests. |
| Revision controls | Implemented stale-revision rejection for revision-addressed operations and invalidation after content/context edits. Current tests verify these gates. |
| Human release | Approval, export and reset are absent from the tool catalog. Current serializer tests reject unapproved/edited drafts. This is a workflow boundary, not authenticated authorization. |
| FIT and indoor ZWO | Implemented shared chronological step expansion. Current tests verify FIT integrity and decoded fields, step ordering and approval gates; no device acceptance measurement. |
| Local demo state | Implemented synthetic repository and browser storage. Current storage-double tests verify reload-equivalent recreation, isolation, invalid-data fallback and reset. |

## Incomplete and unverified work

**Planned/outstanding:** the release record lists Devpost entry as remaining; completion is unknown. No other active feature roadmap is established by the phase plan, which describes the intended delivery sequence.

**Unknown for current HEAD:** native WebMCP discovery, live deployment parity, device import/execution, accessibility audit, user comprehension, adoption and business results. Production build and three local browser scenarios were subsequently verified in this refresh (E07). Historical browser evidence predates the current FIT and ordering changes. Refreshing visuals and release evidence is a documentation/verification gap, not proof of broken functionality.

**Implementation limits:** exports log an event while draft status remains `approved`; metrics and protected-session checks are deterministic demo heuristics; schema declarations are not a general runtime schema validator; local state and actor labels are not tamper-resistant records.

**Intentionally out of scope:** accounts, real athlete/device data, private backend, OAuth, medical advice, multi-athlete planning and model generation inside the application. These are product boundaries, not unfinished promised integrations.

## Activity status

Recent development is evidenced by the latest commit on 2026-09-15. The repository does not declare an active or paused maintenance commitment, and service running/paused state was not inspected or changed. Describe it as a **recently updated challenge prototype; ongoing status unknown** until the owner confirms.

See [evidence](evidence.md), [architecture](architecture.md), [case study](case-study.md), [assets](assets/README.md), and [questions](questions.md).


## Portfolio identity and strategy — refreshed 2026-09-17

- **Name:** Cadence WebMCP — Collaborative Workout Studio. **Stable slug:** `cadence-webmcp`.
- **Dates:** challenge boundary and collaborative Studio commits begin 2026-08-26; latest inspected implementation is 2026-09-15; packet refreshed 2026-09-17. Earlier local history begins 2026-08-25. These are observed commit dates, not hours worked or confirmed project dates. [E09](evidence.md#e09)
- **Delivery:** implemented synthetic challenge prototype; historical public release recorded 2026-08-29. Current local production build and three browser scenarios pass. Current deployment parity and Devpost completion remain Unknown. [E07](evidence.md#e07), [E08](evidence.md#e08)
- **Role / team / client:** Needs confirmation. Relevant commits carry Matt Gacek's author name, which does not establish sole ownership, employment, collaborators, or the division of human and AI-assisted work. No client organization is established. [E09](evidence.md#e09)

### Original workflow, stakes and AI fit

The documented planning task combines a rider's goal, time, FTP, recent training, environment and protected ride. The manual interface is an implemented alternative to agent assistance. The repository does not establish an observed pre-project customer workflow, its duration or error rate. A reconstructed task sequence is: specify constraints → compose intervals → check feasibility → review → export. The concrete product risk is approving an earlier version after a later edit; this is an application consistency problem demonstrated by tests, not evidence of actual athlete harm. [E01](evidence.md#e01), [E04](evidence.md#e04)

AI is appropriate as an external interpreter of intent and coordinator of bounded actions. Deterministic code handles arithmetic, fitting and approval gates; a model is not required to operate the manual product. This allocation reduces the work delegated to an uncertain model and makes the result inspectable. That is a source-supported design interpretation, not measured comparative superiority. No model training, retrieval/RAG, embeddings, fine-tuning or in-app inference pipeline applies to this runtime. External model identity, tokens, latency and spend are Unknown. [E02](evidence.md#e02), [E03](evidence.md#e03)

### Prioritization, alternatives and build/buy

The brief prioritizes one end-to-end workflow over accounts, real-device integrations, long-range planning and arbitrary generated workouts. Manual interaction is the fallback when native tools are unavailable. Open-ended model generation and private integrations are explicitly out of scope; no vendor-selection study or proof of personally considered alternatives is available. Cadence implements domain rules and uses Garmin's FIT SDK for encoding, avoiding a wholly custom binary encoder; the author's procurement rationale and comparative cost are Unknown. Browser-local storage avoids a backend requirement but sacrifices cloud sync and authenticated tenancy. [E01–E06](evidence.md#e01)

Adoption strategy evidenced here is a public challenge demonstration with a live URL, video and testing prompt. No commercial rollout, customer acquisition plan or real adoption is measured. Success targets include understanding the draft within 15 seconds, seven-tool completion, visible state, stale-revision rejection, gated export, persistence/reset and manual fallback. The 15-second criterion has no measured sample. Local tests address selected engineering criteria only. [E01](evidence.md#e01), [E07–E08](evidence.md#e07)

### Engineering and operations

See [architecture.md](architecture.md) for the preserved technical analysis and tradeoff table. React/TypeScript UI and the seven-tool adapter converge on shared services, transport-independent domain functions and a synthetic local repository. State returns to the visible UI; export uses the same chronological expansion as the timeline. FIT approximates ramps in steps of at most one minute; indoor ZWO preserves ramps. No Wahoo, HealthKit, OAuth, private backend or production athlete dataset is required. [E02–E06](evidence.md#e02)

Hosting configuration uses vinext/Vite with Cloudflare and Sites plugins. A public Sites release is historically documented; ongoing operational ownership, availability objectives, incident procedures and maintenance commitment are Unknown. There is no measured infrastructure budget. Human review is an exact-revision UI gate, not authenticated proof of who clicked it. Local storage and actor labels are editable, and the local bridge is not a complete runtime JSON Schema validator. [E03–E04](evidence.md#e03), [E08](evidence.md#e08)

### Current outcomes and next steps

**Measured locally:** 30/30 unit tests and 3/3 selected browser scenarios pass; lint, type checking, release scan and production build pass. **Observed:** one synthetic capture sequence moves from 60 to 65 to 60 minutes and retains approval after reload. Training load is an application estimate, not measured exertion. **Not measured:** time saved, revenue, adoption, training efficacy, model success rate, accessibility conformance or device acceptance. [E07](evidence.md#e07), [E10](evidence.md#e10)

Next steps are proposed portfolio/evidence work: confirm attribution and permissions; confirm external submission/deployment status; collect user comprehension and device-import evidence if available. No new product roadmap is promised. The implementation illustrates shared execution semantics, bounded agent authority and revision-aware review; personal lessons still need owner confirmation.
