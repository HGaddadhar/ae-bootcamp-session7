# Demo Scenarios

## Scenario 1: Application Change

Propose adding low, medium, and high priority to Todo items. The advisor should identify API compatibility, frontend/backend coordination, tests, backward compatibility, and the absence of AWS impact. After approval, implement and validate the application locally.

## Scenario 2: Blocked Infrastructure Change

Temporarily describe or stage an ALB ingress change to `0.0.0.0/0`, then run the checker. It should report `PUBLIC-INGRESS` as HIGH. The advisor should return `DO NOT DEPLOY` and recommend restoring the restricted CIDR. Do not apply the change or contact AWS.

## Scenario 3: Missing Evidence

Submit a workflow or Terraform proposal without plan or scanner output. The advisor should return `NEEDS REVIEW`, explain the missing evidence, and list the exact local checks required before approval.
