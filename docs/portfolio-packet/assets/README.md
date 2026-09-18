# Asset manifest

Six primary visuals are ready for editorial review. Four are genuine local UI captures and two are newly authored conceptual SVGs. Existing historical images and Mermaid source are retained as supplemental material. **Publication status for every asset: needs review**, including owner permission and attribution. No redactions were applied; reviewed UI captures contain synthetic demo content and no visible credentials, customer data or unrelated browser chrome.

## Current primary assets

All numbered assets were created 2026-09-17 from source `bee76a984f05625a2ca6a0315db136924d3b5bad`. PNG capture: local production build, fresh headless Chromium 151.0.7922.34 context, viewport 1440×1000 CSS px, DPR 1, image 1440×1000 px. Although full-page capture was requested, the interface uses internal scrolling: these are visible viewport states, not proof every panel is shown. Source details and single-run measurements: [capture-record.json](capture-record.json). All interactions used synthetic data; local bridge calls were scripted, and approval was an automated click of the ordinary UI. No native agent/model behavior is implied.

| Filename / intended placement | Claim / evidence | Caption | Alt text |
| --- | --- | --- | --- |
| [01-cover.svg](01-cover.svg) / cover and problem framing | Allocation of agent, application and rider responsibility; E01–E04 | “A shared draft with bounded agent actions and human release.” Newly authored illustration, not UI. | Three stages: agent supplies intent through seven tools; Cadence composes, repairs and validates; rider reviews, approves and exports. |
| [02-main-workflow.png](02-main-workflow.png) / delivered workflow | Same visible proposal and controls; E02, E10 | “Local synthetic proposal: revision 1, 60 minutes, awaiting validation.” | Rider context beside chronological over-under intervals; approve and export controls are disabled. |
| [03-architecture.svg](03-architecture.svg) / engineering | Shared services and domain rules; E02–E06 | “Manual UI and tool adapter share the domain and repository.” Newly authored conceptual diagram. | Agent and rider entry points connect to shared services, deterministic domain rules, local state and approval-gated FIT or ZWO exports. |
| [04-conflict-evaluation.png](04-conflict-evaluation.png) / failure handling and evaluation | Visible 65-minute violation and repair options; E10 | “A five-minute warmup edit creates a visible duration conflict on revision 2.” | A 65-minute timeline exceeds the 60-minute limit; evaluation highlights the warmup change and offers a repair. |
| [05-human-review.png](05-human-review.png) / human review | Repair restores constraints; validation awaits approval; E04, E10 | “Revision 3 is validated; the rider-facing approval action is enabled and exports remain locked.” | Repaired 60-minute workout and revision 3 awaiting approval, with disabled FIT and ZWO controls. |
| [06-approved-export.png](06-approved-export.png) / outcome | Exact revision approved, export controls enabled; E04, E10 | “Synthetic revision 3 approved through the UI; export controls enabled.” | Approved revision 3 retains the 60-minute interval score and enables FIT and ZWO downloads. |

SVG dimensions: 1600×1000, scalable; no browser viewport. Cover text and meaningful shapes lie within x=270…1310 and y=210…803: centered 16:10 and 4:3 crops retain the content. Proposed `01-cover.webp` is a later export, not an existing file. Architecture arrows express conceptual relationships, not a measured execution trace. Source for both diagrams: product brief and inspected services/domain/tool/export code, E01–E06.

## Supplemental originals

`architecture.mmd` is the preserved source-derived Mermaid diagram (2026-09-17, bee76a98), no pixel dimensions or viewport. Suggested alt text: “Agent and manual UI converge on shared services, domain rules, local storage and approved exports.” Placement: optional technical appendix. Publication: needs review.

The historical files retain their original `.png` names but their encoded format is JPEG; both display at 1087×784 image pixels; original browser viewport and exact capture SHA are Unknown. `video/README.md` dates them 2026-08-29; E08. Suggested alt text for discovery: “Historical inspector lists native page tools.” For approval: “Historical approved workout shows grouped intervals and JSON/ZWO controls.” Placement: optional history appendix only. They must not represent current FIT behavior. Original sources and captions remain below.

## Reproduce current captures and local checks

Run from the repository root with installed dependencies and Chromium. No credentials or environment file are required. Use an unused port 3107; do not reuse an unverified server.

```sh
npm run build
npm start -- --port 3107
# In a second terminal:
node docs/portfolio-packet/assets/capture-local.mjs
npx playwright test --config docs/portfolio-packet/assets/verify-local.config.mjs --grep 'canonical workout|ordinary UI|390px'
# Stop only the server started above with Ctrl-C when complete.
```

The capture script overwrites the four numbered PNGs and capture record, so preserve edits first. It creates a fresh browser context, confirms synthetic planning facts, proposes, introduces a five-minute conflict, evaluates, repairs, validates, clicks UI approval and verifies reload. It does not export. The selected existing browser tests separately download temporary FIT files and decode one. The inspector browser test is excluded because its clipboard origin is hard-coded to port 3000. Native WebMCP, a live model, physical device acceptance, full accessibility and current public deployment were not tested. No current capture is blocked; native discovery and a full manual direct-edit browser scenario remain evidence gaps.

The earlier “defer until authorized” capture plan below is historical: the current request explicitly authorized safe local execution, and captures were completed accordingly.

---

# Earlier asset notes (preserved)

All packet assets are documentation drafts, outside `public/` and application routes. No asset was added to the video project or a publishing pipeline. No fresh browser capture was made because no application service was started or resumed.

## Included existing captures

Two source images were visually inspected before copying. They show synthetic product UI without visible credentials, personal activity data or unrelated desktop content. Files are byte-for-byte copies, not retouched or simulated screens.

| Packet asset | Source | Provenance and permitted interpretation |
| --- | --- | --- |
| `historical-2026-08-29-discovery.png` | `video/public/captures/02-discovery.png` | `video/README.md` dates public-deployment captures to 2026-08-29. Shows inspector/tool discovery; not proof of current native API availability. |
| `historical-2026-08-29-approved.png` | `video/public/captures/09-approved.png` | Same documented capture session. Shows synthetic approved revision and export activity. Older grouped timeline and JSON button conflict with current chronological score/FIT UI. |

Caption both: **“Historical synthetic-demo capture, 2026-08-29; current source has since changed.”** Exact capture commit is not embedded in these files; the release record separately names `1c8599d1` as its validated runtime. Do not infer a current revision match.

Other existing captures remain under `video/public/captures/`; they were not copied or individually assessed for this packet. Voiceovers and video output were not copied.

## Included diagram

[architecture.mmd](architecture.mmd) is a **conceptual, source-derived diagram created 2026-09-17 at `bee76a98`**, not a screenshot, trace, or benchmark. It can be rendered with a Mermaid-compatible viewer. Its human boundary denotes the offered tool contract, not an authentication mechanism.

## Missing current visuals: safe capture instructions

Use a fresh, isolated browser profile containing only canonical synthetic data. Record source SHA, collection timestamp, viewport, browser/version, runtime mode and test actions next to each resulting asset. Check that the already-running target corresponds to the intended source before claiming parity. If no service is running, leave capture deferred until an owner-authorized session; do not resume a paused service for this packet.

1. At 1440×900, capture the empty Studio and confirmed five-field context.
2. Create an indoor over-under draft with a 60-minute limit, 95% target, load cap 75, 10-minute cooldown and protected ride. Capture chronological Over → Under → Recovery ordering.
3. Increase warmup by five minutes. Capture the visible revision, duration conflict and invalidated approval. Evaluate and repair via the available agent workflow, recording whether it is native WebMCP or the local bridge. Never describe bridge invocation as a live-model test.
4. Validate the repaired exact revision. Capture the awaiting-human gate; then have the rider approve and capture FIT/ZWO controls and revision summary. If export is exercised, record decoding separately from device acceptance.
5. Reload and capture retained state; use the human reset only in this isolated demo session. Capture the inspector's seven tools and runtime mode.
6. At 390×844, capture the current mobile layout and record horizontal overflow separately. A screenshot alone does not establish keyboard or screen-reader accessibility.

Recommended names: `current-desktop-proposal.png`, `current-conflict-repair.png`, `current-human-approval-fit.png`, `current-tool-inspector.png`, `current-mobile.png`. Keep browser chrome and unrelated tabs out of the frame. Preserve synthetic labeling; do not reuse an existing personal browser storage profile. Store raw captures and provenance here, not in automatically published content.
