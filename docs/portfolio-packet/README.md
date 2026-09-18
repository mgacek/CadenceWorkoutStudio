# Cadence portfolio packet

**Complete documentation draft; not published.** Updated 2026-09-17 against source `bee76a98`. Existing prose, architecture notes, Mermaid source and historical screenshots were retained; missing metadata, evidence IDs, current visuals and transfer instructions were added.

The strongest angle for **AI Strategist** roles is the allocation of authority: an agent interprets intent, deterministic application rules own composition and validation, and the rider approves an exact revision. For **AI Engineer** roles, emphasize the shared domain/services, seven narrow tools, stale-revision handling, visible repair and tested file exports. This is application engineering around an external agent; it does not demonstrate model training or RAG.

Collected: product/contracts/release documentation, implementation and tests, recent history, fresh local checks, four current synthetic UI captures and two source-derived diagrams. Measured locally: **30 unit tests and three selected Chromium scenarios passed**, with build, lint, type checking and runtime release scan passing. All limitations and unsuccessful browser attempts are retained in the evidence register. No app behavior, deployment or publication was changed.

## Read and transfer checklist

- [x] [brief.md](brief.md): identity, strategy, scope, engineering, outcomes and unknowns.
- [x] [case-study.md](case-study.md): publication draft and proposed YAML metadata.
- [x] [evidence.md](evidence.md): stable E01–E10 IDs, source links, test conditions and caveats.
- [x] [questions.md](questions.md): attribution/permission blockers and optional improvements.
- [x] [assets/README.md](assets/README.md): six primary visuals, provenance, captions, alt text and reproduction steps.
- [x] [architecture.md](architecture.md): preserved technical supplement.

**Ready for portfolio implementation as a draft; needs attribution and publication-permission answers before public release.** No required visual is missing. Current native WebMCP discovery and live deployment parity are unverified. Historical images are explicitly marked. Adoption, business impact, device compatibility and personal motivations remain Unknown or Not measured. Do not turn test counts or a single synthetic scenario into impact claims.

## Later destination mapping

1. Copy this entire packet to `docs/projects/cadence-webmcp/` in the destination portfolio; keep evidence and asset provenance alongside it.
2. Convert the reviewed case study to `content/projects/cadence-webmcp.mdx`. Confirm role/client metadata, remove editorial placement notes and replace internal E references with suitable public citations.
3. Export approved visuals into `public/images/projects/cadence-webmcp/`. Render the crop-safe SVG cover as `01-cover.webp`; the proposed metadata path is not an existing file. Retain originals here and use manifest alt text.
4. Repository-relative evidence links currently resolve in this project. On transfer, rewrite them to approved source URLs pinned to the recorded revision, or include reviewed source excerpts. Do not copy private history or temporary browser traces.
5. Check live/video links and owner permissions before publishing. Keep `featured: false` until the owner chooses otherwise.

For the smallest next step, answer the two publication blockers in [questions.md](questions.md): actual responsibilities/collaborators and permission/public organization label. Unmeasured outcomes can stay explicitly unmeasured.
