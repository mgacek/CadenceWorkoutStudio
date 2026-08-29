# Phase 0 audit — 2026-08-26

> Historical baseline record. It documents the product that existed before the challenge implementation; it is not a description of the submitted product. See `PRODUCT_BRIEF.md` for the current Split Studio.

## Repository and runtime baseline

- Branch: `main` at `e8b7246` (`Polish Cadence dashboard UI`) before challenge-edition changes.
- History: nine challenge-period commits dated 2026-08-25 through 2026-08-26. There were no other local branches, tags, or configured remotes.
- Runtime: Node.js `v25.2.1`, npm `11.18.0`, Next.js `16.2.6` through Vinext `1.0.0-beta.3`, Vite `8.0.13`, React `19.2.6`, the OpenAI Sites Vite plugin, and the Cloudflare Vite plugin.
- Original Sites configuration: `.openai/hosting.json` referenced the private Cadence project `[redacted private project id]` and its `DB` D1 binding. No Sites operation was performed against it. Phase 1 clears that project ID and binding locally; a later release phase must link a new challenge-specific Site.
- Original application routes: `/`, `/api/dashboard`, five `/api/wahoo/*` routes, and four `/api/healthkit/*` routes.

## Baseline command results

Run before Phase 1 edits on 2026-08-26:

| Command | Result |
| --- | --- |
| `npm run build` | Passed. The build exposed `/` plus ten API routes and reported the API routes as dynamically classified. |
| `npm run lint` | Passed with no findings. |
| `npm test` | Failed because the copied repository had no `test` script. Existing TypeScript test files were present but not wired into npm. |

## Integration and sensitive-data inventory

| Surface | Original data or capability | Original path | Phase 1 disposition |
| --- | --- | --- | --- |
| Sites project | Original private Cadence Site ID and D1 binding | `.openai/hosting.json` | Cleared; no save, deployment, storage change, or access change was made. |
| Cloudflare D1 | Rider profile, activities, readiness, coaching analyses and memory | `app/api/dashboard/route.ts`, `app/lib/database.ts`, `db/`, `drizzle/` | Removed from the challenge runtime and package dependencies. |
| Wahoo OAuth | PKCE authorization, refresh/access tokens, user lookup, workout import, disconnect | `app/api/wahoo/*`, `app/lib/wahoo.ts`, D1 connection/detail tables | Routes, library, environment keys, UI controls, and schema removed. |
| HealthKit bridge | Pairing codes, device tokens, HRV/resting-heart-rate uploads, device connection state | `app/api/healthkit/*`, `app/lib/healthkit.ts`, `ios/CadenceHealthBridge/`, D1 tables | Web routes, bridge source, UI controls, and schema removed. |
| Site identity | `oai-authenticated-user-id` request header and `site_user_id` records | `app/lib/database.ts`, integration routes and schema | Removed. The challenge has no login or shared server record. |
| External hosts | `api.wahooligan.com` and the original private `chatgpt.site` callback/base URL | Wahoo library/routes and iOS bridge | Removed from the working tree. |
| Environment values | `WAHOO_CLIENT_ID`, `WAHOO_TOKEN_KEY` | `.env.example`, Cloudflare environment typing | Removed. `.env.example` now documents that Phase 1 needs no values. |
| Local ignored secret | `ios/CadenceHealthBridge/Secrets.xcconfig` containing a Sites access-token setting | Ignored working-tree file | Deleted without copying its value. It was not tracked by Git. |
| Generated/local assets | `.DS_Store` and Xcode `xcuserdata` state containing a local username | iOS and API directories | Deleted from the copied working tree; none were tracked. |
| Telemetry | No telemetry SDK, endpoint, or key was found | Repository-wide source and dependency scan | None to remove. |
| Generated public assets | `public/favicon.svg`, `public/og.png` | `public/` | The favicon was retained. The unused social-preview image was removed before final submission. |

The original D1 schema could store names, age, FTP, goals, activities, Wahoo token material and raw workout JSON, HealthKit device identity, HRV, and resting heart rate. No database export or local database file was found in the copied repository.

## Working-tree and history review

- The working tree contained no `.env`, database dump, activity export, token cache, or tracked secret file. The ignored iOS secret file described above was removed.
- All 181 objects reachable from the single branch were included in the path/key-name review. Tracked environment history contains only placeholder values for the two Wahoo keys.
- History contains the original private Site hostname/project identifier, integration implementation, the display name `[redacted rider name]`, and health/training field names. Those are provenance from the copied Cadence application, not challenge runtime data. This repository must remain private until the full Phase 6 secret/personal-data scan determines whether history rewriting or identifier rotation is required.
- No actual credential value was found in the tracked revisions inspected during this phase. This audit does not replace the final public-release scan required by `PUBLIC_RELEASE_CHECKLIST.md`.

## Retained product surface

| Existing dashboard surface | Challenge scenario role |
| --- | --- |
| Today/readiness card | Shows the fictional rider’s bounded readiness context. |
| Recommended-workout card and modal | Shows the original 75-minute sweet-spot prescription that Phase 2 will adapt. |
| Weekly load | Gives recent training-cost context for a bounded adjustment. |
| Coach note and coaching memory | Supplies visible evidence and one evidence-backed pacing pattern. |
| Activity timeline and analysis modal | Lets a person inspect the same synthetic evidence later exposed through WebMCP. |
| Rider profile | Supplies fictional FTP and event goal; local edits remain isolated to one browser. |
| Protected-session line | Makes Saturday’s long ride visible before Workout Decision work begins. |
| Reset action | Restores the canonical synthetic context for repeatable demos. |

Profile editing, local activity entry, activity analysis, feedback, and workout viewing are retained because they work entirely against the synthetic repository and preserve useful existing behavior. Wahoo/HealthKit controls and empty integration states are not retained.

## Phase 0 gate

Every original integration, data store, environment value, external host, callback, generated/local asset, and sensitive-data path is accounted for above. Baseline command results are recorded, and every retained dashboard surface maps to the challenge scenario. Phase 0 is complete.
