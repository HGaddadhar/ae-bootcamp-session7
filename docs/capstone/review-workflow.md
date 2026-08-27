# Review Workflow

```text
Proposed change
      |
      v
Identify affected files and controls
      |
      v
Run local policy checker and permitted validation
      |
      v
Combine evidence with project requirements
      |
      v
READY / NEEDS REVIEW / DO NOT DEPLOY
```

## Responsibilities

- **Static checker:** Finds configured patterns in changed files and exits nonzero for HIGH findings.
- **Terraform plan and security scanners:** Provide infrastructure and security facts when available.
- **Deployment Risk Advisor:** Interprets all available evidence, highlights uncertainty, and explains the decision.
- **Engineer:** Approves application changes and owns any deployment decision.

## Safety Boundary

The capstone performs local analysis only. It does not run AWS CLI, cloud APIs, `terraform apply`, `terraform destroy`, Docker pushes, or deployment actions. Application edits are allowed only after an explicit request; infrastructure and delivery configuration remain protected.
