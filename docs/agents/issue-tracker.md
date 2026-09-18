# Issue tracker: GitHub

Issues and specs live in GitHub Issues for `mgacek/CadenceWorkoutStudio`.
Use the `gh` CLI with `--repo mgacek/CadenceWorkoutStudio`.

## Ticket operations

- Create: `gh issue create --title "..." --body-file <file>`.
- Read: `gh issue view <number> --comments`; fetch labels when relevant.
- List: `gh issue list --state open --json number,title,body,labels,assignees`.
- Comment: `gh issue comment <number> --body-file <file>`.
- Label: `gh issue edit <number> --add-label "..."` or `--remove-label "..."`.
- Close: `gh issue close <number> --comment "..."`.

Add the explicit `--repo` flag to these commands. For multiline bodies,
write the exact text to a temporary file and pass `--body-file`.

When a skill says "publish to the issue tracker", create a GitHub issue.
When it says "fetch the relevant ticket", read the issue and its comments.

## Pull requests as a triage surface

PRs as a request surface: no.

GitHub shares issue and PR numbers. If a reference is ambiguous,
resolve its type before acting.

## Wayfinding operations

- Map: one issue labelled `wayfinder:map`, with Notes, Decisions-so-far,
  and Fog sections.
- Child tickets: link as GitHub sub-issues. If unavailable, use a task
  list in the map and `Part of #<map>` in each child.
- Child labels: `wayfinder:research`, `wayfinder:prototype`,
  `wayfinder:grilling`, or `wayfinder:task`.
- Blocking: use native GitHub issue dependencies. If unavailable,
  record `Blocked by: #<number>` in the child.
- Frontier: choose the first open, unassigned child in map order whose
  blockers are all closed.
- Claim: assign the ticket to the driving developer.
- Resolve: comment with the result, close the child, and append a
  concise finding and link to the map's Decisions-so-far.
