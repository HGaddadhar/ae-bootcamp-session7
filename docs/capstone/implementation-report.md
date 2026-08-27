# Capstone Implementation Report

## Project

**AI-Assisted Deployment Readiness Gate for the Todo Service**

## Problem

Terraform plans, IAM reviews, and security scanners produce valuable technical findings, but engineers still need to understand how those findings affect a proposed change. This project adds an AI-assisted review workflow that connects requirements, changed files, validation evidence, and deployment risk.

## Current Client Project

In my current client project, four engineering pods have gradually adopted different formats for pre-commit configuration, infrastructure files, IAM policies, and Lambda implementations. Teams may also build resources directly instead of using approved internal platform or worker modules. The result is inconsistent code, harder reviews, duplicated solutions, and higher operational risk.

This capstone demonstrates a common governance record for those rules. It identifies which controls apply to a change, checks deterministic policy patterns, and gives engineers a consistent review outcome. The Todo priority feature is the application change used to exercise the workflow; the reusable capability is the policy-aware review process.

## What Was Built

- A reusable `Deployment Risk Advisor` custom agent in `.github/agents/`.
- A `/deployment-risk-review` prompt in `.github/prompts/`.
- A deterministic local policy checker at `scripts/deployment-policy-check.js`.
- A root command, `npm run policy-check`, for repeatable local checks.
- Documentation for the policy rules, review workflow, and demo scenarios.
- A Todo application enhancement that supports `low`, `medium`, and `high` priorities.

## How It Works

1. An engineer proposes an application, infrastructure, or CI/CD change.
2. The advisor identifies the affected files, resources, requirements, and risks.
3. The local policy checker evaluates relevant changed files for configured violations.
4. The engineer provides test, lint, Terraform, or scanner evidence when available.
5. The advisor returns one decision:
   - `READY` when required evidence is available and no blocking finding exists.
   - `NEEDS REVIEW` when evidence is missing or a risk needs human judgment.
   - `DO NOT DEPLOY` when a high-severity policy violation is found.
6. Approved application changes may be implemented by the advisor. Infrastructure remains protected.

## Policy Controls

The local checker detects:

- Wildcard IAM actions or resources.
- Public ALB or security-group ingress using `0.0.0.0/0`.
- Possible hardcoded credentials or private keys.
- AWS credential configuration without `id-token: write`.
- Floating GitHub Actions references such as `main`, `master`, or `latest`.

The checker is intentionally deterministic and local. It complements, but does not replace, Terraform plan, Checkov, IAM analysis, Orca, or other enterprise controls.

## Safety Boundaries

The advisor may edit application source and application tests only after an explicit request. It must not modify Terraform, GitHub Actions, AWS, or deployment configuration.

The workflow does not run:

- AWS CLI commands
- Cloud APIs
- `terraform apply`
- `terraform destroy`
- Docker pushes
- Deployment actions

## Application Demonstration

The Todo priority change demonstrates the workflow without requiring AWS access:

- Create a task with `Low`, `Medium`, or `High` priority.
- Confirm the priority is displayed on the task.
- Click the priority badge to change it.
- Confirm existing todos without a priority remain supported.
- Mark tasks complete and delete tasks as before.

## Validation Evidence

The following local checks were completed:

| Check                      | Result                                                                       |
| -------------------------- | ---------------------------------------------------------------------------- |
| Backend Jest tests         | 22 tests passed                                                              |
| Backend line coverage      | 92.3%                                                                        |
| Backend lint               | Passed                                                                       |
| Frontend production build  | Passed                                                                       |
| Browser validation         | Priority create, display, update, complete, delete, and refresh flows passed |
| Policy checker             | Passed: no configured violations found                                       |
| JavaScript syntax check    | Passed                                                                       |
| Git whitespace check       | Passed                                                                       |
| AWS or deployment activity | None performed                                                               |

The root workspace test command also attempts to run frontend tests; it reports a nonzero result because the frontend currently has no test files. The backend test suite passes independently, and the frontend production build passes.

## Scope of Changes

Application changes are limited to the Todo priority feature in the backend, frontend, and backend tests. Capstone changes add the agent, prompt, policy checker, and documentation. No Terraform files, GitHub Actions workflows, or AWS resources were changed.

## Adoption

A team can adopt the workflow by copying the agent and prompt, customizing the policy rules for its platform standards, and running the checker in local review or CI. The final deployment decision remains with the responsible engineer; the AI provides structured reasoning and evidence instead of silently deploying changes.
