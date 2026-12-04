---
name: spec-workflow
description: Spec-driven workflow using OpenSpec-style specs in plain docs/openspec folders, without the OpenSpec binary. Use when proposing, applying or archiving a change to specs or code.
---

Specs use the OpenSpec convention (SHALL requirements, WHEN/THEN scenarios) in `docs/openspec/`. Conventions: `docs/openspec/project.md`. No CLI is used; do the steps by hand.

## Propose

1. Create `docs/openspec/changes/<change-id>/` with `proposal.md` (why, what changes, impact), `design.md` (optional), `tasks.md` (checklist) and `specs/<capability>/spec.md` deltas under `## ADDED Requirements`, `## MODIFIED Requirements` and `## REMOVED Requirements`.
2. Every requirement uses SHALL and has at least one `#### Scenario:` with WHEN/THEN.

## Apply

Implement the tasks in order and tick them in `tasks.md`. If the spec turns out to be wrong, change the spec first. For REST changes edit `api/openapi.yaml` first. Read `docs/REVIEW_LESSONS.md` before writing code.

## Clean up

When the user approves the implementation as ready to commit, clean up and refactor it before the commit (dead code, unused dependencies and imports, simplification, names, comments), then rerun the build and the tests. Not before the approval.

## Archive

Fold the deltas into `docs/openspec/specs/<capability>/spec.md`, then move the change folder to `docs/openspec/changes/archive/<date>-<change-id>/`.
