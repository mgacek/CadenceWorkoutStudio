# Phase 5 validation report — 2026-08-26

## Story

The rider or agent inspects the bounded synthetic context, stages a 45-minute/heavy-legs proposal, reviews the visible tradeoffs, records human authorization, applies the exact preview, reloads, and verifies the resulting workout.

## Automated gates

- `npm test`: 18 passing tests covering approved templates, input bounds, canonical output, preview identity/expiry, evidence, stale context, mismatch, rejection, expiration, authorization, one-time application, storage isolation, reset, tool schemas, and registration cleanup.
- `npm run lint`: passes.
- `npm run build`: passes and exposes only `/`.
- `npm run release:check`: scans the complete runtime source for removed integration paths, private database access, network requests, and the original personal fixture.

## Browser evidence

Validated in a fresh local in-app browser session:

| Boundary | Result | Evidence |
| --- | --- | --- |
| Initial UI | Pass | Dashboard and empty Workout Decision rendered; no error overlay. |
| WebMCP discovery | Pass | Five documented tools appeared with exact schemas and read-only annotation. |
| Inspect | Pass | Returned fictional rider, 268 W FTP, moderate readiness, current workout, recent activities, weekly load, and protected Saturday ride. |
| Preview | Pass | Returned and visibly rendered the 75 → 45 minute, sweet-spot → tempo, moderate-high → moderate proposal. |
| Unauthorized apply | Pass | Rejected with `review_required`; current workout remained unchanged. |
| Human authorization | Pass | Visible status changed to `authorized` and exact preview identity remained shown. |
| Tool apply | Pass | Returned a decision ID and changed the visible dashboard to `2 × 10 minutes at tempo`, 45 minutes. |
| Reload | Pass | Applied workout and decision persisted; browser console contained no errors. |

Unit-level failure coverage verifies revise/replace, reject, stale preview, mismatch, expiry, reuse, and reset. Final public-URL verification is recorded after deployment.

## Standalone Workout Studio verification

The later standalone Studio expansion was validated locally with 31 passing tests, lint, and a production build exposing `/`, `/studio`, and `/dashboard`. The browser discovered seven Studio tools and completed context confirmation → intent proposal → athlete edit → exact-revision evaluation → bounded Cadence repair → validation. The visible selection rationale, rejected alternatives, evaluation, repair actions, collaboration trace, and human approval gate all matched tool output; the 390 px layout had no horizontal overflow.
