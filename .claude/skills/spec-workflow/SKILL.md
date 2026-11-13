---
name: spec-workflow
description: Spec-driven workflow using OpenSpec-style specs in plain docs/ folders, without the OpenSpec binary. Use when proposing, applying or archiving a change to specs or code.
---

Specs use the OpenSpec convention (SHALL requirements, WHEN/THEN scenarios) in `docs/` folders. See `docs/specs/README.md` for where each spec lives. No CLI is used; do the steps by hand.

## Propose

1. Pick the scope and its docs folder: `docs/` (system), `modules/<name>/docs/` or `web/docs/`.
2. Create `<docs>/changes/<change-id>/` with:
   - `proposal.md`: why, what changes, impact
   - `tasks.md`: checklist of implementation steps
   - `spec-delta.md`: requirements under `## ADDED Requirements`, `## MODIFIED Requirements` and `## REMOVED Requirements`
3. Every requirement uses SHALL and has at least one `#### Scenario:` with WHEN/THEN.

## Apply

Implement the tasks in order and tick them off in `tasks.md`. If the spec turns out to be wrong, change the spec first. For REST changes, edit the OpenAPI file first.

## Archive

Merge the delta into the scope's spec (`docs/specs/system.md` or `<module>/docs/spec.md`), then move the change folder to `<docs>/changes/archive/<date>-<change-id>/`.
