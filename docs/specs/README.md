# Specs

Specs use the OpenSpec convention (requirements written with SHALL, scenarios with WHEN/THEN) but live in plain `docs/` folders. The OpenSpec CLI is not used.

| Scope | Spec | Proposed changes |
|---|---|---|
| Whole system | [system.md](system.md) | `docs/changes/` |
| auth | `modules/auth/docs/spec.md` | `modules/auth/docs/changes/` |
| geo | `modules/geo/docs/spec.md` | `modules/geo/docs/changes/` |
| pins | `modules/pins/docs/spec.md` | `modules/pins/docs/changes/` |
| web | `web/docs/spec.md` | `web/docs/changes/` |

## Rules

- Specs and docs are in English.
- A requirement lives in exactly one spec: `system.md` for rules that concern more than one module, the module's spec for everything else.
- Update the spec before the code. Workflow: `.claude/skills/spec-workflow`.
- Each module's `docs/` folder holds that module's spec and design notes. Code lives in the module's subprojects `<m>-core` and `<m>-app`, separate from `docs/`.
- Format of a spec file: `## Purpose`, then `## Requirements` with `### Requirement: <name>` and `#### Scenario: <name>` blocks.
