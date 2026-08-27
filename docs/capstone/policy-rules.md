# Policy Rules

The local checker is intentionally small and deterministic. It is an evidence producer, not a replacement for Checkov, IAM analysis, Orca, or Terraform plan.

| Rule               | Severity | Condition                                            | Expected response |
| ------------------ | -------- | ---------------------------------------------------- | ----------------- |
| `IAM-WILDCARD`     | HIGH     | Wildcard IAM action or resource                      | Block deployment  |
| `PUBLIC-INGRESS`   | HIGH     | `0.0.0.0/0` near ALB or security-group configuration | Block deployment  |
| `HARDCODED-SECRET` | HIGH     | Credential or private-key pattern in changed files   | Block deployment  |
| `OIDC-MISSING`     | HIGH     | AWS credentials action without `id-token: write`     | Block deployment  |
| `ACTION-UNPINNED`  | MEDIUM   | Workflow action uses `main`, `master`, or `latest`   | Require review    |

Rules are evaluated against changed files, including untracked files. A clean result means only that these configured patterns were not found; it does not prove that the deployment is safe.
