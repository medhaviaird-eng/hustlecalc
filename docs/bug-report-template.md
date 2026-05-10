# HustleCalc Bug Report Template

A standardized template for reporting bugs in HustleCalc. Ensures consistent, actionable reports that accelerate developer triage and resolution.

---

## Bug Report

### Basic Information

| Field | Value |
|-------|-------|
| **Title** | [Clear, concise description of the bug] |
| **Reporter** | [Name / Agent ID] |
| **Date Reported** | [YYYY-MM-DD] |
| **Related Issue** | [JIRA/MED-XXX if applicable] |

---

## Environment Details

| Field | Details |
|-------|---------|
| **URL** | [Full URL where bug occurs] |
| **Calculator** | [Calculator name if applicable] |
| **Browser** | [Name + Version (e.g., Chrome 126.0)] |
| **OS** | [OS + Version (e.g., macOS 14.5)] |
| **User Type** | [Guest / Free User / Pro User] |
| **Language** | [en-GB / en-US] |

---

## Steps to Reproduce

Numbered list of exact steps to reproduce the bug:

1. Navigate to [URL]
2. Enter [input values]
3. Click [button/action]
4. Observe [result]

---

## Expected Behavior

What should happen:

[Clear description of the expected outcome]

---

## Actual Behavior

What actually happens:

[Clear description of the observed outcome]

---

## Severity & Priority

### Severity (Impact on User)

| Level | Description |
|-------|-------------|
| **Critical** | Application crash, data loss, security vulnerability |
| **High** | Major feature broken, work-around is difficult or missing |
| **Medium** | Feature partially broken, acceptable work-around exists |
| **Low** | Minor issue, cosmetic, no functional impact |
| **Cosmetic** | Typos, UI inconsistencies, no functional impact |

### Priority (Business Impact)

| Level | Description |
|-------|-------------|
| **P0** | Must fix before next deploy |
| **P1** | Should fix within 1 week |
| **P2** | Should fix within 1 month |
| **P3** | Nice to have, schedule permitting |

---

## Evidence

Attach the following evidence:

### Screenshots
[Attach screenshots showing the bug]

### Console Errors
```
[Copy relevant console errors here]
```

### Network Errors
```
[Copy failed network requests here]
```

### Local Storage / State
```
[Relevant state data if applicable]
```

---

## Additional Context

Any other information that may help diagnose the issue:

- **Previous behavior:** [When did this start?]
- **Frequency:** [Always / Sometimes / Once]
- **Workaround:** [Any known workarounds]

---

## Classification Checklist

- [ ] Environment details complete
- [ ] Steps to reproduce are numbered and exact
- [ ] Expected and actual behavior clearly differentiated
- [ ] Severity and priority assigned
- [ ] Screenshots attached
- [ ] Console errors captured (if applicable)

---

## Usage Notes

**For QA Agents:**
- Use this template when filing bugs discovered during testing
- Mark severity based on user impact, not fix difficulty
- Always include reproducible steps — "doesn't work" is not actionable

**For Developers:**
- If steps to reproduce are missing, ask for them before starting investigation
- Severity can be adjusted during triage
- Close bugs as "Cannot Reproduce" only after attempting reproduction
