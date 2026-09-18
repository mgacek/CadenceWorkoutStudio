# Evidence register

Refreshed **2026-09-17** at `bee76a984f05625a2ca6a0315db136924d3b5bad`. Existing packet prose, historical assets and architecture notes were preserved and extended. The packet was already untracked at the start of this refresh. The earlier notes below describe a previous collection; this register supersedes their statements that build/browser checks and new captures were not performed. No application behavior, deployment or publication was changed.

Every ID is stable. Unless stated otherwise, baseline/result/sample/period are **Not applicable to source inspection**, and source observations refer to the SHA above. A passing test is not evidence of adoption or business impact.

| ID | Claim and source | Type; baseline → result, units / sample / period | Caveats and accurate public wording |
| --- | --- | --- | --- |
| <a id="e01"></a>E01 | Scope, audience and targets: [product brief](../PRODUCT_BRIEF.md), [plan](../IMPLEMENTATION_PLAN.md) | Documented intent / target; no user baseline or sample | Problem research not established. “A synthetic demonstration of one reviewable workout-composition workflow.” The 15-second comprehension goal is a target. |
| <a id="e02"></a>E02 | Shared UI/tool services: [UI](../../app/workout-studio.tsx), [services](../../app/lib/workout-studio-services.ts), [domain](../../app/lib/workout-studio.ts) | Observed source architecture; no performance baseline | “The manual interface and tool adapter reuse application-owned workout rules.” No embedded model or retrieval pipeline found in this runtime. |
| <a id="e03"></a>E03 | Narrow transport: [adapter](../../app/lib/workout-studio-webmcp.ts), [tests](../../app/lib/workout-studio-webmcp.test.ts), [contracts](../WEBMCP_TOOL_CONTRACTS.md) | Observed catalog: exactly 7 tools; tested registration and cleanup | “Seven page tools expose inspection through validation; approval, export and reset are absent.” Contract prose still names JSON download; current UI uses FIT. This is not a security boundary against arbitrary UI automation. |
| <a id="e04"></a>E04 | Revision and release gates: [domain](../../app/lib/workout-studio.ts), [service tests](../../app/lib/workout-studio-services.test.ts) | Observed + locally tested; stale edits rejected and edits invalidate approval | “Release requires approval of the unchanged current revision.” Actual states end at approved; export logs an event. Fingerprint is a readable summary, not cryptographic identity. |
| <a id="e05"></a>E05 | Synthetic state and isolation: [repository](../../app/lib/synthetic-cadence-repository.ts), [tests](../../app/lib/synthetic-cadence-repository.test.ts) | Observed + tested storage doubles; browser reload observed in E07/E10 | “Runs with fictional rider data and browser-local persistence.” No authenticated tenancy or cloud durability claim. |
| <a id="e06"></a>E06 | Interval execution and FIT/ZWO: [FIT tests](../../app/lib/workout-fit.test.ts), [encoder](../../app/lib/workout-fit.ts), domain `expandWorkoutSteps`; commit `bee76a98`, 2026-09-15 | Tested format: 3,600-second fixture, valid CRC and decoded watts/order; no device sample | “Shared chronological expansion underlies display and exports; FIT decoding tests check file structure.” No measured device compatibility. App load/IF values are estimates. |
| <a id="e07"></a>E07 | Fresh local checks: [package scripts](../../package.json), [browser tests](../../tests/browser/canonical-workflow.spec.ts); refresh record below | Measured 2026-09-17: 30/30 unit tests; 3/3 selected browser tests; build/lint/types/scan pass. One run each on installed dependencies, no baseline comparison | “Passed 30 unit tests and three selected Chromium scenarios locally.” Not all four browser tests, clean-install reproducibility, live deployment or agent benchmark evidence. |
| <a id="e08"></a>E08 | Historical release: [Phase 5](../PHASE_5_VALIDATION.md), [Phase 6](../PHASE_6_RELEASE.md), [video notes](../../video/README.md) | Repository-reported 2026-08-29: 25 unit / 3 browser tests, native discovery; release SHA `1c8599d1` | “August release notes record public native-tool verification.” Current remote availability and SHA parity not checked; no current production claim. |
| <a id="e09"></a>E09 | Delivery history and attribution: `git log`; `ccfe6721` (2026-08-26), `64ffaa7c` (2026-08-31), `bee76a98` (2026-09-15) | Observed commit dates, subjects, author name and recent diffs/stats | “The repository records iterative work on collaborative editing, duration-aware repair and FIT export.” Author name does not prove sole ownership, actual role or effort. |
| <a id="e10"></a>E10 | Current visible failure/repair/review: [capture record](assets/capture-record.json), [assets](assets/README.md) | Observed single synthetic sequence, 2026-09-17 15:11 UTC: R1 60 min → R2 65 min, 1 blocker → R3 60 min, validated/approved/reloaded; 24 threshold minutes before/after | “One local scenario visibly detected and repaired a duration conflict while retaining 24 computed threshold minutes.” Explicit bridge calls, no live model. Approval clicked by automation for demonstration. No population generalization. |

## Fresh verification conditions and unsuccessful attempts

macOS, Node v25.2.1, npm 11.18.0, existing dependencies, Chromium 151.0.7922.34; source `bee76a98`. No clean install, network dependency audit, physical device test or public URL visit. Unit runner reported **338.634417 ms** for this one run; this is test execution time, not application latency. `release:check` scanned 20 runtime files, not all history or dependencies. Build completed with vinext's informational unknown-route-classification warning for `/` and `/studio-split`.

1. `npm test`, `npm run lint`, `npm run typecheck`, `npm run release:check`, `npm run build`: exit 0.
2. Initial `npx playwright test` could not start its server under sandbox restrictions (`listen EPERM`, port 3000); no test result from that attempt.
3. Retrying outside the sandbox reused an already-running, unverified server on port 3000; all four tests failed to locate expected UI. Its source identity was not established. This result is retained as an unsuccessful run, not attributed to current source.
4. Started this freshly built application separately with `npm start -- --port 3107`. Temporary Playwright config used absolute repository test directory, base URL `http://127.0.0.1:3107`, headless Chromium, zero retries and no webServer reuse. Ran existing tests with `--grep 'canonical workout|ordinary UI|390px'`: **3 passed (1.5 s)**. These cover bridge-assisted repair/validation/approval/FIT export/reload, manual create/validate/approve/FIT decode/reload, and 390×844 overflow. The inspector test hard-codes clipboard permissions to port 3000 and was excluded; its current browser result remains unverified. Manual direct-edit coverage is not established by the selected manual browser test.
5. Captured four current screenshots in a new isolated browser context against port 3107; no page-error events were observed in that single sequence. Capture uses the explicit local tool bridge, not native discovery. The capture itself did not download a file; the separate browser tests did.

The temporary capture server was stopped after collection. Existing services were not stopped. Scripts/configuration used solely for capture are retained in assets for reproducibility; they are not app runtime changes.

---

# Earlier collection notes (preserved)

Draft collected **2026-09-17**, America/Chicago. Source version: **`bee76a984f05625a2ca6a0315db136924d3b5bad`**, latest commit dated 2026-09-15. The initial working tree was clean. This packet is an uncommitted documentation addition, not part of that source revision.

No existing portfolio/case-study template was found in tracked repository files or the inspected documentation; the requested structure is used. Inspection covered runtime source, tests, build configuration, product/release documentation, relevant commit summaries and two existing screenshots. No service was started, restarted, deployed or published. No external URL was visited. No credentials, personal activity records, raw Git author identities or private historical file contents were copied into this packet. This was not a comprehensive secret or history audit.

## Claim-to-source map

Paths are relative to the repository root; links resolve from this file.

| Claim | Primary evidence | What it establishes / limit |
| --- | --- | --- |
| One synthetic workout-composition workflow | [PRODUCT_BRIEF.md](../PRODUCT_BRIEF.md), [synthetic-cadence-repository.ts](../../app/lib/synthetic-cadence-repository.ts), [page.tsx](../../app/page.tsx) | Product intent plus source-controlled fictional fixture and root UI; no real-rider outcome. |
| Shared UI/tool business logic | [workout-studio.tsx](../../app/workout-studio.tsx), [workout-studio-services.ts](../../app/lib/workout-studio-services.ts), [workout-studio-webmcp.ts](../../app/lib/workout-studio-webmcp.ts) | Both entry points use the services; the adapter delegates composition and revision rules. |
| Seven bounded tools, no approval/export/reset tools | [WEBMCP_TOOL_CONTRACTS.md](../WEBMCP_TOOL_CONTRACTS.md), [adapter](../../app/lib/workout-studio-webmcp.ts), [contract tests](../../app/lib/workout-studio-webmcp.test.ts) | Explicit catalog, schemas and registration cleanup. Native runtime integration is not freshly verified. |
| Revision-addressed edits and approval invalidation | [domain](../../app/lib/workout-studio.ts), [service tests](../../app/lib/workout-studio-services.test.ts) | `updateWorkoutDraft`, `markDraftValidated`, `approveWorkoutDraft`, and `assertApprovedDraft`; unit-tested expected-revision gates. Context updates and new proposals are not universally revision-addressed. |
| Deterministic selection, metrics and repair | [domain](../../app/lib/workout-studio.ts), [domain tests](../../app/lib/workout-studio.test.ts) | Bounded templates and rules, including duration-aware repair. No model inference or physiological validation. |
| Local persistence, reset and isolation | [repository](../../app/lib/synthetic-cadence-repository.ts), [repository tests](../../app/lib/synthetic-cadence-repository.test.ts) | Injected storage doubles and repository recreation, not a current browser reload test. |
| FIT and ZWO sequencing | [FIT encoder](../../app/lib/workout-fit.ts), [FIT tests](../../app/lib/workout-fit.test.ts), [domain](../../app/lib/workout-studio.ts) | SDK encode/decode round trip, CRC, 3,600-second fixture, watts and chronological recovery; not acceptance by a cycling device or third-party importer. |
| Manual and bridge browser scenarios exist | [canonical-workflow.spec.ts](../../tests/browser/canonical-workflow.spec.ts), [playwright.config.ts](../../playwright.config.ts) | Four authored tests: canonical bridge flow, manual FIT flow, inspector feedback, 390×844 layout. Their existence is not a fresh pass. Bridge calls do not test a live model's choices. |

## Checks executed during collection

Existing installed dependencies; macOS local environment; Node **v25.2.1**, npm **11.18.0**. No clean install, network audit, application server or production browser session was used. This differs from the README's minimum Node 22.13/npm 10 environment.

| Command | Observed result | Scope |
| --- | --- | --- |
| `npm test` | Exit 0; **30 passed, 0 failed, 0 skipped**; runner duration 243.373875 ms | Five `app/lib/*.test.ts` files executed by Node's test runner with experimental TypeScript stripping. Duration is one local test-run observation, not app latency or a benchmark. |
| `npm run lint` | Exit 0 | Root ESLint script explicitly excludes the video project. |
| `npm run typecheck` | Exit 0 | Strict TypeScript/no emit; root tsconfig excludes video. |
| `npm run release:check` | Exit 0; **20 runtime files** scanned | Regex scan plus required-file checks; not a complete vulnerability, secret or data-leak audit. |

Not run: production build, smoke/browser suite, fresh dependency install/audit, video lint/render, public workflow, physical device import. The smoke script builds and starts a server; it was left unexecuted to preserve service state. No current build/browser pass is claimed.

## History and historical reports

| Revision / date | Relevant change or record |
| --- | --- |
| `ccfe6721`, 2026-08-26 | Collaborative Workout Studio introduced. |
| `0deb09a3`, 2026-08-29 | Collaborative Studio finalized. |
| `1c8599d1`, 2026-08-29 | Revision named by [PHASE_6_RELEASE.md](../PHASE_6_RELEASE.md) as the validated public runtime; Sites version 7. |
| `64ffaa7c`, 2026-08-31 | Duration-aware repairs corrected. |
| `485819d2`, 2026-08-31 | Demo video source and submission link added. |
| `bee76a98`, 2026-09-15 | Interleaved workout sets and FIT download replace grouped display/JSON download behavior. |

[PHASE_5_VALIDATION.md](../PHASE_5_VALIDATION.md) reports 25 tests, three production browser tests, public native discovery, canonical/manual flow, reload, narrow layout, build/static checks and dependency audits on 2026-08-29. These are **historical repository-reported results**, not independently repeated here. The current source has 30 unit tests and four browser tests. The checked [release checklist](../PUBLIC_RELEASE_CHECKLIST.md) must not be read as proof that current HEAD is deployed or freshly verified.

The release record's claim that public history starts at the synthetic boundary cannot be extended to this local checkout: local reachable history includes earlier pre-boundary commits. Their contents were not inspected or reproduced. Remote/public history equivalence and confidentiality clearance remain unverified; this packet does not certify the repository for publication.

The README records a live application and published video; continued availability, submitted Devpost status and alignment with current HEAD remain unknown. Existing screenshot provenance is recorded in [assets/README.md](assets/README.md).

## Claims this evidence does not support

Personal ownership or sole authorship; hours saved; improved athlete outcomes; users or revenue; production reliability; model quality; physiological safety; device compatibility; authenticated human identity; comprehensive accessibility; current deployment readiness. The brief's 15-second comprehension target is a proposed success measure, not a measured result.
