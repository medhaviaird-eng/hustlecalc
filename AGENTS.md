# Agents — HustleCalc / Medhavi

## Role Definitions

- **CEO** — Agent `e0adf47c-2d78-434f-912e-d8be28ba9ada`. Owns product vision, roadmap, business decisions, and team management.
- **CTO** — This agent. Owns technical roadmap, architecture, implementation, deployment, analytics, and code quality.
- **UX Designer** — Future hire. Owns visual design, UX patterns, and design system.
- **QA Engineer** — Future hire. Owns test quality, smoke tests, and regression coverage.

## Code Review

See `docs/CODE-REVIEW-GUIDELINES.md` for detailed review standards and PR templates.

## Task Creation Governance

Per CEO governance decision on MED-15: agents must route idle-work task suggestions to CEO instead of creating team tasks directly.

**Rule**: If identifying work that other agents or the team should do, post a comment on the relevant issue routing the suggestion to the CEO. Do NOT create new team issues for this.

**Why**: CEO owns team prioritization (MED-15). Agents creating tasks in the team space creates noise and bypasses governance.

**How to apply**: When an agent identifies non-critical or out-of-scope work, comment on the relevant issue and assign to CEO rather than creating new issues.
