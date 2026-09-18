# Domain docs

## Layout and reading rules

This repo uses a single-context layout:

- `CONTEXT.md` at the repository root holds domain terminology.
- `docs/adr/` holds architecture decision records.

Before exploring the domain, read `CONTEXT.md` and ADRs relevant to the
area of work. Follow the existing product-document reading rules in
`AGENTS.md` as well.

If domain files are absent, proceed silently. The domain-modeling skill
creates them lazily when terminology or decisions are resolved.

## Vocabulary

Use glossary terms in issue titles, proposals, hypotheses, and tests.
When a needed concept is absent, reconsider the term or note the gap
for domain-modeling.

## Decision conflicts

Explicitly flag proposals that contradict an existing ADR, naming the
ADR and explaining why its decision should be reconsidered.
