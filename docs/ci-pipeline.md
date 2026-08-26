# CI Pipeline

This repository provides a reusable GitHub Actions workflow for validating and
deploying the Todo Service. The reusable workflow is defined in
`.github/workflows/golden-path-ci.yml`; a service-specific caller supplies the
trigger events and enables the stages it needs.

## What the Reusable Workflow Does

The workflow is invoked with `workflow_call`. Its inputs control tool versions
and deployment stages:

- `node_version`: Node.js version used by lint and test jobs; defaults to `20`.
- `terraform_version`: Terraform version used for infrastructure work; defaults
  to `1.7.0`.
- `run_terraform_plan`: Enables Checkov and Terraform plan jobs.
- `run_terraform_apply`: Enables the deployment of the Terraform plan.
- `build_and_push`: Enables publishing container images and updating ECS.

### `lint`

Installs dependencies with npm and runs ESLint for both
`packages/backend` and `packages/frontend`. This catches code-quality and
style problems before they reach the shared branch.

### `test`

Runs the backend Jest suite with coverage enabled. Jest is configured to fail
below the project's 80% coverage threshold. The job also writes line,
branch, function, and statement coverage to the GitHub Actions step summary.

### `security-scan`

Runs Checkov against `infra/` when `run_terraform_plan` is enabled. It fails
the workflow for HIGH-severity infrastructure findings, preventing insecure
Terraform changes from progressing.

### `terraform-plan`

Installs the requested Terraform version and creates a plan for
`infra/stacks/dev`.

For pull requests, it runs `terraform init -backend=false`, disables module
networking with mock VPC and subnet inputs, and plans with refresh disabled.
This validates the configuration without contacting AWS or requiring AWS
credentials. The normal stack default still creates networking for deployment.

For an apply-enabled run, it uses the supplied AWS role through GitHub OIDC,
initializes the S3 backend in `us-east-2`, and creates a plan using remote
state. The plan is shown in the step summary and uploaded as a
`terraform-plan` artifact for the apply job.

### `docker-build`

Runs on pull requests after `lint` and `test` succeed. It builds both the
backend and frontend Docker images without pushing them. This catches broken
Dockerfiles or image build dependencies before merge.

### `terraform-apply`

Runs only when `run_terraform_apply` is enabled and the Terraform plan has
passed. It authenticates to AWS with OIDC, downloads the exact plan artifact,
applies it to the dev stack, and adds the resulting load balancer URL to the
step summary.

### `build-and-push`

Runs after Terraform apply when `build_and_push` is enabled. It reads the ECR
repository URLs from Terraform outputs, builds and pushes both images using
the commit SHA and `latest` tags, then forces a new ECS deployment.

## Required Checks

The adoption workflow should enable `run_terraform_plan: true` so these checks
run on pull requests:

| Check            | Validates                                    | Why it is required                                                     |
| ---------------- | -------------------------------------------- | ---------------------------------------------------------------------- |
| `lint`           | Backend and frontend ESLint rules            | Keeps code consistently formatted and catches common mistakes early.   |
| `test`           | Backend Jest tests and 80% coverage          | Protects API behavior and prevents untested code from being merged.    |
| `security-scan`  | HIGH-severity Checkov findings in `infra/`   | Prevents known insecure infrastructure patterns.                       |
| `terraform-plan` | Terraform initialization and plan generation | Confirms infrastructure changes are syntactically valid and plan-able. |

Docker validation is also performed on pull requests by `docker-build`.

## Adopting the Workflow

A minimal caller at `.github/workflows/todo-service-ci.yml` can look like
this:

```yaml
name: Todo Service CI

on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read
  pull-requests: write

jobs:
  call-golden-path:
    uses: ./.github/workflows/golden-path-ci.yml
    with:
      node_version: "20"
      run_terraform_plan: true
```

For deployments from `main`, the caller must additionally request OIDC and
enable the apply and image publishing inputs:

```yaml
permissions:
  contents: read
  pull-requests: write
  id-token: write

jobs:
  call-golden-path:
    uses: ./.github/workflows/golden-path-ci.yml
    with:
      node_version: "20"
      run_terraform_plan: true
      run_terraform_apply: ${{ github.event_name == 'push' && github.ref == 'refs/heads/main' }}
      build_and_push: ${{ github.event_name == 'push' && github.ref == 'refs/heads/main' }}
    secrets:
      aws_role_arn: ${{ secrets.AWS_ROLE_ARN }}
```

The caller must declare `id-token: write` at its top level. A permission in
the reusable workflow alone does not grant the caller permission to mint an
OIDC token.

## Configuring the AWS Role Secret

1. Create an AWS IAM role trusted by GitHub's OIDC provider for the repository
   and branch or environment that may deploy.
2. Grant the role only the AWS permissions required to manage the dev stack,
   read and write Terraform state, access ECR, and update ECS.
3. In the repository, open **Settings > Secrets and variables > Actions** and
   create an Actions secret named `AWS_ROLE_ARN` containing the role ARN.
4. Forward that repository secret from the caller as
   `aws_role_arn: ${{ secrets.AWS_ROLE_ARN }}`.

The reusable workflow receives it as `secrets.aws_role_arn` and passes it to
`aws-actions/configure-aws-credentials`. Do not reference
`secrets.AWS_ROLE_ARN` directly inside the reusable workflow. Pull-request
plans do not need this secret because they use local Terraform initialization
without the remote backend; apply and publishing jobs do require it.
