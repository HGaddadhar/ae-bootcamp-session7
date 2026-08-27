# AI Deployment Readiness Gate

## Problem

Infrastructure scanners and CI checks produce useful facts, but engineers still need to connect those facts to the proposed change and decide whether it is safe to deploy.

## Current Client Project

In my current client project, four engineering pods have gradually adopted different formats and practices for files such as pre-commit configuration, Terraform, IAM policies, and serverless code. Teams may also bypass approved internal platform modules, such as shared worker modules for Lambdas. This creates inconsistent delivery patterns and makes reviews dependent on individual experience.

The goal of this project is to provide one repeatable record of platform rules and one review workflow that applies those rules consistently. The Todo priority feature is a safe application example used to exercise the workflow; the broader use case is improving consistency across teams without allowing an AI tool to change protected infrastructure.

## Solution

This capstone adds a read-only Deployment Risk Advisor to the Todo service. The advisor uses repository requirements and local static policy evidence to explain change impact, identify missing validation, and return one of three decisions:

- `READY` — required evidence is present and no blocking finding exists.
- `NEEDS REVIEW` — evidence is missing or a risk needs an engineer's decision.
- `DO NOT DEPLOY` — a high-severity policy finding blocks the change.

The advisor can implement approved application changes and tests, but it cannot modify Terraform, GitHub Actions, AWS, or deployment configuration.

## Quick Start

1. Run `node scripts/deployment-policy-check.js` for local static policy evidence.
2. Run `/deployment-risk-review` in Copilot Chat.
3. Describe the proposed change and paste the checker, test, lint, plan, or scanner output.
4. Review the decision and recommendation.

The checker never runs AWS CLI, cloud APIs, Terraform apply/destroy, Docker pushes, or deployments.

See [policy-rules.md](policy-rules.md), [review-workflow.md](review-workflow.md), and [demo-scenarios.md](demo-scenarios.md).
