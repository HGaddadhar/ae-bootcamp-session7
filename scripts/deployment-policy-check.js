#!/usr/bin/env node

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const root = path.resolve(__dirname, "..");

function gitFiles(args) {
  try {
    return execFileSync("git", args, { cwd: root, encoding: "utf8" })
      .split(/\r?\n/)
      .filter(Boolean);
  } catch {
    return [];
  }
}

function changedFiles() {
  const tracked = gitFiles(["diff", "--name-only", "HEAD", "--"]);
  const untracked = gitFiles(["ls-files", "--others", "--exclude-standard"]);
  return [...new Set([...tracked, ...untracked])];
}

function readText(file) {
  try {
    return fs.readFileSync(path.join(root, file), "utf8");
  } catch {
    return "";
  }
}

function addFinding(findings, severity, rule, file, message) {
  findings.push({ severity, rule, file, message });
}

const findings = [];
const files = changedFiles();

for (const file of files) {
  const isInfrastructure = file.startsWith("infra/");
  const isWorkflow = file.startsWith(".github/workflows/");
  const isApplication = file.startsWith("packages/");
  if (!isInfrastructure && !isWorkflow && !isApplication) continue;

  const text = readText(file);
  if (!text) continue;

  if (
    isInfrastructure &&
    (/^\s*(Action|NotAction)\s*:\s*["']?\*["']?/m.test(text) ||
      /^\s*(Resource|NotResource)\s*:\s*["']?\*["']?/m.test(text))
  ) {
    addFinding(
      findings,
      "HIGH",
      "IAM-WILDCARD",
      file,
      "Wildcard IAM action or resource detected.",
    );
  }

  if (
    isInfrastructure &&
    /0\.0\.0\.0\/0/.test(text) &&
    /alb|ingress|security.?group/i.test(text)
  ) {
    addFinding(
      findings,
      "HIGH",
      "PUBLIC-INGRESS",
      file,
      "Public ingress detected in ALB or security-group configuration.",
    );
  }

  if (
    /(AWS_SECRET_ACCESS_KEY|AWS_ACCESS_KEY_ID|BEGIN (RSA|OPENSSH) PRIVATE KEY|password\s*[:=]\s*["'][^"']+)/i.test(
      text,
    )
  ) {
    addFinding(
      findings,
      "HIGH",
      "HARDCODED-SECRET",
      file,
      "Possible credential or private key detected.",
    );
  }

  if (
    isWorkflow &&
    /aws-actions\/configure-aws-credentials/i.test(text) &&
    !/id-token:\s*write/i.test(text)
  ) {
    addFinding(
      findings,
      "HIGH",
      "OIDC-MISSING",
      file,
      "AWS credentials action is used without id-token: write.",
    );
  }

  if (isWorkflow && /uses:\s*[^\s]+@(main|master|latest)\b/i.test(text)) {
    addFinding(
      findings,
      "MEDIUM",
      "ACTION-UNPINNED",
      file,
      "Workflow action uses a floating branch or latest tag.",
    );
  }
}

console.log(`Checked ${files.length} changed file(s).`);
if (findings.length === 0) {
  console.log("PASS: no configured policy violations found.");
  process.exit(0);
}

for (const item of findings) {
  console.log(`${item.severity} [${item.rule}] ${item.file}: ${item.message}`);
}
process.exit(findings.some((item) => item.severity === "HIGH") ? 1 : 0);
