# Code Review Guidelines

## Purpose

Code reviews ensure code quality, share knowledge across the team, catch bugs early, and maintain consistency across the HustleCalc codebase.

## For Authors

### Before Requesting Review

- Self-review your diff first — catch your own obvious issues
- `npm run build` and `npm run typecheck` pass locally
- PR description explains *why* the change was made, not just *what* changed
- UI changes include screenshots or description of visual impact

### PR Size

- **Ideal**: Under 400 lines changed
- **Acceptable**: Under 800 lines changed
- **Needs justification**: Over 800 lines

Large PRs are harder to review thoroughly. Break large features into smaller, incremental PRs.

### Commit Style

Follow conventional commits:
```
feat(scope): add new feature
fix(scope): resolve bug or issue
refactor(scope): improve code without behavior change
chore(scope): maintenance, dependencies, tooling
security(scope): security-related changes
```

## For Reviewers

### What to Check

1. **Correctness** — Does the code do what it claims? Are edge cases handled?
2. **Security** — No secrets, credentials, or sensitive data in code
3. **Performance** — No obvious bottlenecks, unnecessary re-renders, or N+1 queries
4. **Maintainability** — Code is readable, functions are focused, naming is clear
5. **Tests** — New logic has appropriate test coverage
6. **Consistency** — Follows existing patterns in the codebase

### What NOT to Block On

- Stylistic preferences not covered by linting/formatting
- Personal taste differences
- Trivial suggestions that would take longer to explain than fix

### Comment Conventions

Use these prefixes for clarity:

| Prefix | Meaning |
|--------|---------|
| `nit:` | Minor suggestion, non-blocking |
| `question:` | Seeking understanding, not requesting change |
| `suggestion:` | Improvement idea, happy to discuss |
| `blocking:` | Must be addressed before approval |
| `praise:` | Highlighting good work |

### Approval Criteria

A PR can be merged when:
- All `blocking:` comments are resolved
- CI passes (build, typecheck, tests)
- At least one approval from a team member

## Security Requirements (Non-Negotiable)

These always block approval:

- Secrets, API keys, or credentials in code
- SQL injection vulnerabilities
- XSS vulnerabilities
- CSRF vulnerabilities without justification
- Insecure direct object references
- Missing authentication/authorization checks

## Special Cases

### Database Migrations

- Must be reviewed by CTO before merge
- Must include rollback strategy
- Must not cause data loss without explicit justification

### Dependency Changes

- New packages: justified with clear rationale
- Major version upgrades: reviewed for breaking changes
- Security-sensitive packages: priority review

### Production Infrastructure

- Changes to Vercel config, DNS, or deployment: require explicit testing confirmation
- Rate limiting or security header changes: require security review