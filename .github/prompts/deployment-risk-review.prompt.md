---
name: Deployment Risk Review
description: "Review deployment readiness and, when requested, implement application-only changes using requirements and supplied scan evidence."
argument-hint: "Describe the proposed change and paste any Terraform plan, Checkov, IAM, or Orca output."
agent: "Deployment Risk Advisor"
tools: [read, search, edit, execute]
---

Review the proposed deployment change using the repository files and the evidence supplied below.

Before making a decision, if the change affects infrastructure or delivery configuration, run the local static policy check:

```bash
node scripts/deployment-policy-check.js
```

Treat any `HIGH` policy finding as `DO NOT DEPLOY`. Treat missing checker or plan evidence as `NEEDS REVIEW`. The checker is static and local; it must not access AWS or change files.

## Proposed Change

${input:change:What infrastructure or CI/CD change is being proposed?}

## Available Evidence

Paste the output from any tools that were already run. Do not invent missing results.

```text
${input:evidence:Paste Terraform plan, Checkov, IAM, Orca, test, or policy results here}
```

## Review Scope

Read the relevant files, especially:

- `docs/functional-requirements.md`
- `context/iac-requirements.md`
- `context/ci-requirements.md`
- `infra/**` when the change affects Terraform
- `.github/workflows/**` when the change affects CI/CD

Assess the change across:

- Security exposure, including public network access, IAM permissions, secrets, and OIDC
- Reliability, availability, health checks, and rollback safety
- Operational impact, observability, and required approvals
- Cost impact, especially networking and always-on resources
- Compliance with the documented functional requirements

Return exactly this structure:

### Decision

Choose one: `READY`, `NEEDS REVIEW`, or `DO NOT DEPLOY`.

### Evidence Summary

| Source | What it proves | Result |
| ------ | -------------- | ------ |

Include `Not provided` when evidence is missing.

### Change Impact

- Affected files and resources:
- Functional requirements:
- Security:
- Reliability and operations:
- Cost:
- Rollback:

### Findings

List findings from highest to lowest severity. For each finding include:

- Severity: `HIGH`, `MEDIUM`, or `LOW`
- Evidence:
- Why it matters:
- Recommended action:

### Final Recommendation

Give the smallest next step, list any missing evidence, and state your confidence as `HIGH`, `MEDIUM`, or `LOW`.

If explicitly asked to implement an approved application change, edit only application source and application tests. Never create or modify `infra/`, `.github/workflows/`, AWS, or deployment configuration. You may run local read-only validation such as tests, lint, `git diff`, `terraform init -backend=false`, `terraform validate`, `terraform plan -refresh=false`, and Checkov. Never run `terraform apply`, `terraform destroy`, AWS CLI commands, cloud APIs, Docker pushes, or deployment actions. Do not claim that a tool was run when its output was not supplied.
