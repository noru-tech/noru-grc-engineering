#!/usr/bin/env node
/**
 * Collect normalized SDLC, Privacy Data Map, and AI Inventory signals from CI
 * artifacts and repository files, and push them to Noru using RFC 8693 OIDC
 * token exchange (NORU_TRUST_ID) or NORU_API_KEY.
 *
 * Zero external dependencies — Node 20+ built-ins only.
 *
 * Security invariants:
 * - Never sends raw source code snippets or matched secret values.
 * - Never follows HTTP redirects when exchanging credentials or posting bearer tokens.
 * - Never logs tokens, request tokens, or customer response bodies.
 * - Dry-run / fork-safe: when --dry-run is set or no credential is configured
 *   (unless --require-credential is set), writes the normalized payload report
 *   and exits 0 without making network calls.
 *
 * Exit codes:
 *   0 = succeeded (including dry-run or credential-absent skip)
 *   1 = collection, credential exchange, or API push failure
 *   2 = usage error
 */

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const DEFAULT_API_URL = "https://api.noru.tech";
const MAX_BATCH_ITEMS = 25;
const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "::1"]);
const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(SCRIPT_DIR, "..");

const USAGE = `usage: sdlc_collect_and_push.mjs --repository=<owner/repo> [options]

Options:
  --repo=<path>               Path to checked-out repository (default: .)
  --repository=<owner/repo>   Repository slug (default: GITHUB_REPOSITORY)
  --branch=<name>             Branch name (default: GITHUB_REF_NAME)
  --commit-sha=<sha>          Commit SHA (default: GITHUB_SHA)
  --workflow=<name>           Workflow name (default: GITHUB_WORKFLOW)
  --run-url=<url>             CI run URL
  --repo-scan                 Inspect repository files for SDLC posture signals
  --github-posture=<path>     Read-only GitHub posture JSON file
  --sarif-sast=<path>         SAST SARIF 2.1.0 report
  --sarif-iac=<path>          IaC SARIF 2.1.0 report
  --sarif-secrets=<path>      Secret-scanning SARIF 2.1.0 report
  --osv=<path>                OSV-Scanner JSON report
  --sbom=<path>               CycloneDX or SPDX SBOM JSON file
  --acc-manifest=<path>       agent-change-control JSON manifest
  --crisk=<path>              Change-record summary JSON report
  --threat-model=<path>       Open Threat Model (OTM) JSON or YAML file
  --test-data=<path>          Test-data sanitization JSON report
  --eol-runtimes=<path>       End-of-life runtimes JSON report
  --container-images=<path>   Container image hygiene JSON report
  --items-file=<path>         Additional canonical SDLC items JSON array
  --tests-passed              Record ci_testing summary as passing
  --provenance-verified       Record build provenance attestation as present
  --datamap=<path>            Fideslang YAML/JSON map to publish to POST /v1/privacy/datamaps
  --ai-inventory=<path>       AI inventory YAML/JSON manifest to publish to POST /v1/ai-register/inventory
  --dry-run                   Build payloads and report without making network requests
  --require-credential        Exit 1 instead of skipping when no credential is configured
  --out=<path>                Write structured JSON report to this path
  --summary=<path>            Append Markdown job summary to this path
  --quiet                     Suppress stdout text summary
  -h, --help                  Show this help
`;

export function redactSecrets(text, secrets = []) {
  let out = String(text ?? "");
  for (const secret of secrets) {
    if (typeof secret === "string" && secret.length >= 8) {
      out = out.split(secret).join("<redacted>");
    }
  }
  out = out.replace(/Bearer\s+[A-Za-z0-9._~+/=-]{12,}/gi, "Bearer <redacted>");
  out = out.replace(/\bnoru_[A-Za-z0-9]{12,}/g, "<redacted>");
  out = out.replace(/\bgh[pousr]_[A-Za-z0-9]{16,}/g, "<redacted>");
  return out;
}

export function validateApiOrigin(rawUrl) {
  const value = (rawUrl || DEFAULT_API_URL).trim();
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`NORU_API_URL='${value}' is not a valid URL`);
  }
  if (parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new Error("NORU_API_URL must be an origin without credentials, query, or fragment");
  }
  if (parsed.pathname && parsed.pathname !== "/") {
    throw new Error("NORU_API_URL must be an origin such as https://api.noru.tech, with no path");
  }
  const loopback = LOOPBACK_HOSTS.has(parsed.hostname);
  if (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && loopback)) {
    throw new Error("NORU_API_URL must use https (plain http is accepted only for loopback hosts)");
  }
  return `${parsed.protocol}//${parsed.host}`;
}

function readJsonFile(path, label) {
  if (!existsSync(path)) {
    throw new Error(`${label} not found at ${path}`);
  }
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    throw new Error(`${label} at ${path} is not valid JSON (${error.message})`);
  }
}

export function parseYamlOrJsonFile(path) {
  if (!existsSync(path)) {
    throw new Error(`manifest not found at ${path}`);
  }
  if (extname(path).toLowerCase() === ".json") {
    return JSON.parse(readFileSync(path, "utf8"));
  }
  // Delegate YAML loading to Python (PyYAML or the repository's bundled stdlib yaml_mini fallback)
  // so this script stays zero-dependency on Node.
  const loaderScript = `
import json, pathlib, sys
root = pathlib.Path(sys.argv[1])
target = pathlib.Path(sys.argv[2])
text = target.read_text(encoding="utf-8")
try:
    import yaml
    doc = yaml.safe_load(text)
except ImportError:
    sys.path.insert(0, str(root / "contract" / "lib"))
    import yaml_mini
    doc = yaml_mini.safe_load(text)
sys.stdout.write(json.dumps(doc, default=str))
`;
  const stdout = execFileSync("python3", ["-c", loaderScript, REPO_ROOT, path], {
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });
  return JSON.parse(stdout);
}

// --- Normalizers (strictly strip code/secret snippets) -----------------------

function sarifSeverity(result, ruleMap) {
  const rule = result?.ruleId ? ruleMap.get(result.ruleId) : null;
  const secScore = Number(
    result?.properties?.["security-severity"] ??
      rule?.properties?.["security-severity"] ??
      NaN,
  );
  if (Number.isFinite(secScore)) {
    if (secScore >= 9.0) return "critical";
    if (secScore >= 7.0) return "high";
    if (secScore >= 4.0) return "medium";
    return "low";
  }
  const raw = String(
    result?.properties?.severity ??
      rule?.properties?.severity ??
      result?.level ??
      rule?.defaultConfiguration?.level ??
      "warning",
  ).toLowerCase();
  if (raw === "critical") return "critical";
  if (raw === "error" || raw === "high") return "high";
  if (raw === "warning" || raw === "medium") return "medium";
  return "low";
}

export function normalizeSarif(sarif, kind) {
  const runs = Array.isArray(sarif?.runs) ? sarif.runs : [];
  const severities = { critical: 0, high: 0, medium: 0, low: 0 };
  const tools = [];
  const ruleIds = new Set();
  const artifacts = new Set();
  let totalFindings = 0;

  for (const run of runs) {
    const driver = run?.tool?.driver;
    if (driver?.name) {
      tools.push(driver.version ? `${driver.name}@${driver.version}` : driver.name);
    }
    const ruleMap = new Map();
    for (const rule of driver?.rules ?? []) {
      if (rule?.id) ruleMap.set(rule.id, rule);
    }
    for (const artifact of run?.artifacts ?? []) {
      const uri = artifact?.location?.uri;
      if (typeof uri === "string" && uri) artifacts.add(uri);
    }
    for (const result of run?.results ?? []) {
      if (Array.isArray(result?.suppressions) && result.suppressions.length > 0) {
        continue;
      }
      totalFindings += 1;
      const sev = sarifSeverity(result, ruleMap);
      severities[sev] = (severities[sev] ?? 0) + 1;
      if (typeof result?.ruleId === "string" && result.ruleId) {
        ruleIds.add(result.ruleId);
      }
      for (const loc of result?.locations ?? []) {
        const uri = loc?.physicalLocation?.artifactLocation?.uri;
        if (typeof uri === "string" && uri) artifacts.add(uri);
      }
    }
  }

  // Never include code snippets, matched secret values, or raw SARIF result bodies.
  const filesScanned = Math.max(artifacts.size, runs.length > 0 ? 1 : 0);

  if (kind === "secrets_scan") {
    return {
      kind: "secrets_scan",
      data: {
        files_scanned: filesScanned,
        possible_secrets: totalFindings,
        rule_hits: [...ruleIds].sort().slice(0, 50),
        tools: [...new Set(tools)],
      },
    };
  }
  if (kind === "iac_scan") {
    return {
      kind: "iac_scan",
      data: {
        files_scanned: filesScanned,
        misconfigurations: totalFindings,
        severities,
        rule_hits: [...ruleIds].sort().slice(0, 50),
        tools: [...new Set(tools)],
      },
    };
  }
  return {
    kind: "sast",
    data: {
      files_scanned: filesScanned,
      defects: totalFindings,
      severities,
      rule_hits: [...ruleIds].sort().slice(0, 50),
      tools: [...new Set(tools)],
    },
  };
}

function osvSeverity(vuln) {
  const dbSev = String(vuln?.database_specific?.severity ?? "").toLowerCase();
  if (dbSev === "critical") return "critical";
  if (dbSev === "high") return "high";
  if (dbSev === "moderate" || dbSev === "medium") return "medium";
  if (dbSev === "low") return "low";
  for (const entry of vuln?.severity ?? []) {
    const score = Number(entry?.score);
    if (Number.isFinite(score)) {
      if (score >= 9.0) return "critical";
      if (score >= 7.0) return "high";
      if (score >= 4.0) return "medium";
      return "low";
    }
  }
  return "medium";
}

export function normalizeOsvReport(osv) {
  const results = Array.isArray(osv?.results) ? osv.results : [];
  const lockfiles = new Set();
  const severities = { critical: 0, high: 0, medium: 0, low: 0 };
  let packages = 0;
  let vulnerablePackages = 0;
  let maliciousPackages = 0;

  for (const result of results) {
    if (result?.source?.path) lockfiles.add(result.source.path);
    for (const pkg of result?.packages ?? []) {
      packages += 1;
      const vulns = Array.isArray(pkg?.vulnerabilities) ? pkg.vulnerabilities : [];
      if (vulns.length > 0) {
        vulnerablePackages += 1;
      }
      for (const vuln of vulns) {
        if (String(vuln?.id ?? "").startsWith("MAL-")) {
          maliciousPackages += 1;
        }
        const sev = osvSeverity(vuln);
        severities[sev] = (severities[sev] ?? 0) + 1;
      }
    }
  }

  return {
    kind: "dependencies",
    data: {
      lockfiles: Math.max(lockfiles.size, results.length > 0 ? 1 : 0),
      packages: Math.max(packages, results.length > 0 ? 1 : 0),
      vulnerable_packages: vulnerablePackages,
      malicious_packages: maliciousPackages,
      severities,
      tool: "osv-scanner",
    },
  };
}

export function normalizeSbom(sbom) {
  const items = [];
  let format = "unknown";
  let specVersion = null;
  let components = [];

  if (sbom?.bomFormat === "CycloneDX" || Array.isArray(sbom?.components)) {
    format = "CycloneDX";
    specVersion = sbom?.specVersion ?? null;
    components = Array.isArray(sbom?.components) ? sbom.components : [];
  } else if (typeof sbom?.spdxVersion === "string" || Array.isArray(sbom?.packages)) {
    format = "SPDX";
    specVersion = sbom?.spdxVersion ?? null;
    components = Array.isArray(sbom?.packages) ? sbom.packages : [];
  }

  const packageCount = components.length;
  items.push({
    kind: "sbom",
    data: {
      status: packageCount > 0 ? "available" : "empty",
      packages: packageCount,
      format,
      spec_version: specVersion,
    },
  });

  if (packageCount > 0) {
    let licensed = 0;
    let unknown = 0;
    for (const comp of components) {
      const hasCdxLicense = Array.isArray(comp?.licenses) && comp.licenses.length > 0;
      const spdxLic = comp?.licenseConcluded ?? comp?.licenseDeclared;
      const hasSpdxLicense =
        typeof spdxLic === "string" &&
        spdxLic.trim() !== "" &&
        spdxLic !== "NOASSERTION" &&
        spdxLic !== "NONE";
      if (hasCdxLicense || hasSpdxLicense) {
        licensed += 1;
      } else {
        unknown += 1;
      }
    }
    items.push({
      kind: "licenses",
      data: {
        packages: packageCount,
        licensed_packages: licensed,
        unknown_licenses: unknown,
        format,
      },
    });
  }

  return items;
}

export function normalizeAccManifest(manifest) {
  const changes = Array.isArray(manifest?.changes) ? manifest.changes : [];
  const totalMerged = changes.length;
  let unreviewed = 0;
  let unresolved = 0;
  let resolved = 0;
  let directPushes = 0;
  let unresolvedDirectPushes = 0;

  for (const change of changes) {
    const violations = Array.isArray(change?.violations)
      ? change.violations
      : Array.isArray(change?.exceptions)
        ? change.exceptions
        : [];
    const hasReviewIssue = violations.some((v) => {
      const rule = String(v?.rule ?? v?.kind ?? v ?? "");
      return (
        rule.includes("approval") ||
        rule.includes("author") ||
        rule.includes("independent") ||
        rule.includes("unreviewed")
      );
    });
    const isResolved = violations.length > 0 && violations.every((v) => {
      const disp = String(v?.disposition ?? "");
      return disp === "remediated" || disp === "false_positive" || disp === "retrospectively_reviewed" || disp === "emergency_documented";
    });
    if (hasReviewIssue) {
      unreviewed += 1;
      if (isResolved) {
        resolved += 1;
      } else {
        unresolved += 1;
      }
    }
    const isDirectPush =
      change?.kind === "direct_push" ||
      violations.some((v) => String(v?.rule ?? v?.kind ?? v ?? "").includes("bypass"));
    if (isDirectPush) {
      directPushes += 1;
      if (!isResolved) {
        unresolvedDirectPushes += 1;
      }
    }
  }

  const items = [
    {
      kind: "pr_review",
      data: {
        merged_pull_requests: totalMerged,
        unreviewed_pull_requests: unreviewed,
        unresolved_unreviewed_pull_requests: unresolved,
        resolved_exceptions: resolved,
        source_tool: "agent-change-control",
      },
    },
  ];

  if (totalMerged > 0) {
    items.push({
      kind: "emergency_changes",
      data: {
        commits_checked: totalMerged,
        direct_pushes: directPushes,
        unresolved_direct_pushes: unresolvedDirectPushes,
        source_tool: "agent-change-control",
      },
    });
  }

  return items;
}

export function normalizeThreatModel(doc) {
  const threats = Array.isArray(doc?.threats)
    ? doc.threats
    : Array.isArray(doc?.risks)
      ? doc.risks
      : [];
  const mitigations = Array.isArray(doc?.mitigations) ? doc.mitigations : [];
  return {
    kind: "threat_model",
    data: {
      has_threat_model: Boolean(doc && (threats.length > 0 || doc.otmVersion || doc.project)),
      threats_total: threats.length,
      mitigations_total: mitigations.length,
      format: doc?.otmVersion ? `OTM-${doc.otmVersion}` : "manifest",
    },
  };
}

// --- Local repository posture scanner (offline, read-only) -------------------

function listFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((name) => !name.startsWith("."));
}

function detectEcosystems(repoDir) {
  const detected = new Set();
  if (existsSync(join(repoDir, "package.json"))) detected.add("npm");
  if (existsSync(join(repoDir, "pyproject.toml")) || existsSync(join(repoDir, "requirements.txt"))) {
    detected.add("pip");
  }
  if (existsSync(join(repoDir, "go.mod"))) detected.add("gomod");
  if (existsSync(join(repoDir, "Cargo.toml"))) detected.add("cargo");
  if (existsSync(join(repoDir, ".github", "workflows"))) detected.add("github-actions");
  if (existsSync(join(repoDir, "Dockerfile")) || existsSync(join(repoDir, "infra", "Dockerfile"))) {
    detected.add("docker");
  }
  if (existsSync(join(repoDir, "infra", "main.tf")) || existsSync(join(repoDir, "main.tf"))) {
    detected.add("terraform");
  }
  return [...detected].sort();
}

function scanWorkflows(repoDir) {
  const wfDir = join(repoDir, ".github", "workflows");
  if (!existsSync(wfDir)) {
    return {
      workflows: 0,
      unpinned_actions: 0,
      workflows_without_permissions: 0,
      workflows_running_untrusted_code: 0,
      has_provenance: false,
      has_source_backup: false,
      has_test_step: false,
    };
  }
  const files = readdirSync(wfDir).filter((f) => f.endsWith(".yml") || f.endsWith(".yaml"));
  let unpinnedActions = 0;
  let withoutPermissions = 0;
  let untrustedCode = 0;
  let hasProvenance = false;
  let hasSourceBackup = false;
  let hasTestStep = false;
  const usesRe = /^\s*(?:-\s+)?uses:\s*['"]?([^\s'"#]+)/gm;

  for (const file of files) {
    const text = readFileSync(join(wfDir, file), "utf8");
    if (!/^permissions:/m.test(text)) {
      withoutPermissions += 1;
    }
    if (/pull_request_target\b/.test(text) && /actions\/checkout/.test(text)) {
      untrustedCode += 1;
    }
    if (/actions\/attest-build-provenance@/.test(text)) {
      hasProvenance = true;
    }
    if (/backup|mirror/i.test(file) && /schedule:/m.test(text)) {
      hasSourceBackup = true;
    }
    if (/\b(?:bun test|npm test|vitest|pytest|go test|cargo test)\b/.test(text)) {
      hasTestStep = true;
    }
    for (const match of text.matchAll(usesRe)) {
      const ref = match[1];
      if (ref.startsWith("./") || ref.startsWith("docker://")) continue;
      const atIdx = ref.lastIndexOf("@");
      const version = atIdx >= 0 ? ref.slice(atIdx + 1) : "";
      if (!/^[0-9a-f]{40}$/.test(version)) {
        unpinnedActions += 1;
      }
    }
  }

  return {
    workflows: files.length,
    unpinned_actions: unpinnedActions,
    workflows_without_permissions: withoutPermissions,
    workflows_running_untrusted_code: untrustedCode,
    has_provenance: hasProvenance,
    has_source_backup: hasSourceBackup,
    has_test_step: hasTestStep,
  };
}

export function scanRepositoryPosture(repoDir, repository, opts = {}) {
  const items = [];
  const codeownersPaths = [
    join(repoDir, ".github", "CODEOWNERS"),
    join(repoDir, "CODEOWNERS"),
    join(repoDir, "docs", "CODEOWNERS"),
  ];
  const codeownersFile = codeownersPaths.find((p) => existsSync(p));
  const codeownersText = codeownersFile ? readFileSync(codeownersFile, "utf8") : "";
  const codeownersCoversAll = /^\*\s+@/m.test(codeownersText);
  const securityPolicy =
    existsSync(join(repoDir, "SECURITY.md")) || existsSync(join(repoDir, ".github", "SECURITY.md"));
  const hasReadme = existsSync(join(repoDir, "README.md"));
  const hasLicense = existsSync(join(repoDir, "LICENSE")) || existsSync(join(repoDir, "LICENSE.md"));
  const hasChangelog = existsSync(join(repoDir, "CHANGELOG.md"));

  items.push({
    kind: "repo_docs",
    data: {
      codeowners: Boolean(codeownersFile),
      codeowners_cover_everything: codeownersCoversAll,
      codeowners_errors: 0,
      security_policy: securityPolicy,
      readme: hasReadme,
      license: hasLicense,
      changelog: hasChangelog,
    },
  });

  items.push({
    kind: "repo_inventory",
    data: {
      repository_name: repository,
      has_owners: Boolean(codeownersFile) && codeownersCoversAll,
    },
  });

  // Dependency updates
  const detected = detectEcosystems(repoDir);
  const dependabotPath = join(repoDir, ".github", "dependabot.yml");
  const renovatePath = join(repoDir, "renovate.json");
  const updateTools = [];
  const covered = new Set();
  if (existsSync(dependabotPath)) {
    updateTools.push("dependabot");
    const text = readFileSync(dependabotPath, "utf8");
    for (const match of text.matchAll(/package-ecosystem:\s*["']?([a-z0-9_-]+)/gi)) {
      covered.add(match[1].toLowerCase());
    }
  }
  if (existsSync(renovatePath)) {
    updateTools.push("renovate");
    for (const eco of detected) covered.add(eco);
  }
  const uncovered = detected.filter((eco) => !covered.has(eco));
  if (detected.length > 0) {
    items.push({
      kind: "dependency_updates",
      data: {
        update_tools: updateTools,
        detected_ecosystems: detected,
        uncovered_ecosystems: uncovered,
      },
    });
  }

  // GitHub Actions hardening + provenance + source backup
  const wf = scanWorkflows(repoDir);
  if (wf.workflows > 0) {
    items.push({
      kind: "actions_hardening",
      data: {
        workflows: wf.workflows,
        unpinned_actions: wf.unpinned_actions,
        workflows_without_permissions: wf.workflows_without_permissions,
        workflows_running_untrusted_code: wf.workflows_running_untrusted_code,
      },
    });
  }
  if (wf.has_provenance || opts.provenanceVerified) {
    items.push({
      kind: "provenance",
      data: {
        has_provenance: true,
        mechanism: "actions/attest-build-provenance",
      },
    });
  }
  if (wf.has_source_backup) {
    items.push({
      kind: "source_backup",
      data: {
        has_source_backup: true,
      },
    });
  }
  if (opts.testsPassed) {
    items.push({
      kind: "ci_testing",
      data: {
        merged_pull_requests: 1,
        security_checked_pull_requests: 1,
        unresolved_unchecked_pull_requests: 0,
        has_test_step: wf.has_test_step,
      },
    });
  }

  // Container image pinning check (Dockerfile / infra/Dockerfile)
  const dockerfiles = [join(repoDir, "Dockerfile"), join(repoDir, "infra", "Dockerfile")].filter((p) =>
    existsSync(p),
  );
  if (dockerfiles.length > 0) {
    let images = 0;
    let floating = 0;
    for (const df of dockerfiles) {
      const text = readFileSync(df, "utf8");
      for (const match of text.matchAll(/^\s*FROM\s+(?:--platform=\S+\s+)?(\S+)/gim)) {
        const ref = match[1];
        if (ref.toLowerCase() === "scratch") continue;
        images += 1;
        if (!ref.includes("@sha256:")) floating += 1;
      }
    }
    if (images > 0) {
      items.push({
        kind: "container_images",
        data: {
          images,
          floating,
          behind: 0,
        },
      });
    }
  }

  // Runtime EOL check (.nvmrc / .node-version)
  const nodeVersionFile = [join(repoDir, ".nvmrc"), join(repoDir, ".node-version")].find((p) =>
    existsSync(p),
  );
  if (nodeVersionFile) {
    const raw = readFileSync(nodeVersionFile, "utf8").trim().replace(/^v/i, "");
    const major = Number.parseInt(raw.split(".")[0], 10);
    if (Number.isFinite(major)) {
      const isEol = major < 20;
      items.push({
        kind: "eol_runtimes",
        data: {
          statements: 1,
          end_of_life: isEol ? 1 : 0,
          runtimes: [{ runtime: "node", version: raw, eol: isEol }],
        },
      });
    }
  }

  // Test data fixture scan (checks tests/fixtures for obvious real-looking emails outside RFC 2606)
  const fixturesDir = join(repoDir, "tests", "fixtures");
  if (existsSync(fixturesDir) && statSync(fixturesDir).isDirectory()) {
    const fixtureFiles = listFiles(fixturesDir);
    let piiHits = 0;
    const emailRe = /[a-zA-Z0-9._%+-]+@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;
    const safeDomains = new Set(["example.com", "example.org", "example.net", "example.test", "test.invalid"]);
    for (const f of fixtureFiles) {
      const full = join(fixturesDir, f);
      if (!statSync(full).isFile()) continue;
      const content = readFileSync(full, "utf8");
      for (const m of content.matchAll(emailRe)) {
        if (!safeDomains.has(m[1].toLowerCase())) {
          piiHits += 1;
        }
      }
    }
    if (fixtureFiles.length > 0) {
      items.push({
        kind: "test_data",
        data: {
          files_scanned: fixtureFiles.length,
          possible_pii_hits: piiHits,
        },
      });
    }
  }

  return items;
}

export function normalizeGitHubPosture(posture) {
  const items = [];
  if (posture?.branch_rules) {
    items.push({ kind: "branch_rules", data: posture.branch_rules });
  }
  if (posture?.signed_commits) {
    items.push({ kind: "signed_commits", data: posture.signed_commits });
  }
  if (posture?.environments) {
    items.push({ kind: "environments", data: posture.environments });
  }
  if (posture?.deploy_approval) {
    items.push({ kind: "deploy_approval", data: posture.deploy_approval });
  }
  if (posture?.release_records) {
    items.push({ kind: "release_records", data: posture.release_records });
  }
  if (posture?.advisories) {
    items.push({ kind: "advisories", data: posture.advisories });
  }
  if (posture?.secrets_scanning) {
    items.push({ kind: "secrets_scanning", data: posture.secrets_scanning });
  }
  return items;
}

// --- Credential resolution (RFC 8693 OIDC token exchange or API key) ---------

async function fetchJsonNoRedirect(url, options, secrets) {
  const response = await fetch(url, { ...options, redirect: "manual" });
  if (response.status >= 300 && response.status < 400) {
    throw new Error(`HTTP redirect (${response.status}) refused to protect credentials`);
  }
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${redactSecrets(text, secrets).slice(0, 300)}`);
  }
  return text ? JSON.parse(text) : {};
}

export async function resolveCredential(scopes, env = process.env) {
  const secrets = [];
  const trustId = (env.NORU_TRUST_ID || "").trim();
  const apiKey = (env.NORU_API_KEY || "").trim();
  const origin = validateApiOrigin(env.NORU_API_URL);

  if (!trustId) {
    if (apiKey) {
      secrets.push(apiKey);
      return { source: "api_key", token: apiKey, origin, scopes: [...scopes], secrets };
    }
    return null;
  }

  let idToken = (env.NORU_ID_TOKEN || "").trim();
  if (!idToken) {
    const reqUrl = (env.ACTIONS_ID_TOKEN_REQUEST_URL || "").trim();
    const reqToken = (env.ACTIONS_ID_TOKEN_REQUEST_TOKEN || "").trim();
    if (!reqUrl || !reqToken) {
      return null;
    }
    secrets.push(reqToken);
    const parsed = new URL(reqUrl);
    if (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && LOOPBACK_HOSTS.has(parsed.hostname))) {
      throw new Error("ACTIONS_ID_TOKEN_REQUEST_URL must use https");
    }
    parsed.searchParams.set("audience", origin);
    const data = await fetchJsonNoRedirect(
      parsed.toString(),
      {
        method: "GET",
        headers: { Authorization: `bearer ${reqToken}`, Accept: "application/json" },
      },
      secrets,
    );
    if (typeof data?.value !== "string" || !data.value) {
      throw new Error("OIDC provider response did not contain a token");
    }
    idToken = data.value;
  }
  secrets.push(idToken);

  const form = new URLSearchParams({
    grant_type: "urn:ietf:params:oauth:grant-type:token-exchange",
    subject_token: idToken,
    subject_token_type: "urn:ietf:params:oauth:token-type:id_token",
    audience: trustId,
  });
  if (scopes.length > 0) {
    form.set("scope", [...new Set(scopes)].sort().join(" "));
  }
  const exchanged = await fetchJsonNoRedirect(
    `${origin}/v1/oidc/token`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: form.toString(),
    },
    secrets,
  );
  const accessToken = exchanged?.access_token;
  if (typeof accessToken !== "string" || !accessToken || String(exchanged?.token_type || "").toLowerCase() !== "bearer") {
    throw new Error("CI token exchange did not return a bearer access_token");
  }
  secrets.push(accessToken);
  return {
    source: "ci_token_exchange",
    token: accessToken,
    origin,
    trustId,
    scopes: typeof exchanged.scope === "string" ? exchanged.scope.split(" ").filter(Boolean) : [...scopes],
    secrets,
  };
}

// --- CLI parsing & execution -------------------------------------------------

function parseArgs(argv) {
  const opts = {
    repo: ".",
    repository: process.env.GITHUB_REPOSITORY || "",
    branch: process.env.GITHUB_REF_NAME || "",
    commitSha: process.env.GITHUB_SHA || "",
    workflow: process.env.GITHUB_WORKFLOW || "",
    runUrl:
      process.env.GITHUB_SERVER_URL && process.env.GITHUB_REPOSITORY && process.env.GITHUB_RUN_ID
        ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`
        : "",
    repoScan: false,
    testsPassed: false,
    provenanceVerified: false,
    dryRun: false,
    requireCredential: false,
    quiet: false,
    help: false,
  };
  for (const arg of argv) {
    if (arg === "-h" || arg === "--help") {
      opts.help = true;
    } else if (arg === "--repo-scan") {
      opts.repoScan = true;
    } else if (arg === "--tests-passed") {
      opts.testsPassed = true;
    } else if (arg === "--provenance-verified") {
      opts.provenanceVerified = true;
    } else if (arg === "--dry-run") {
      opts.dryRun = true;
    } else if (arg === "--require-credential") {
      opts.requireCredential = true;
    } else if (arg === "--quiet") {
      opts.quiet = true;
    } else if (arg.startsWith("--")) {
      const eq = arg.indexOf("=");
      if (eq === -1) {
        throw new Error(`unknown option '${arg}'`);
      }
      const key = arg.slice(2, eq);
      const value = arg.slice(eq + 1);
      const map = {
        repo: "repo",
        repository: "repository",
        branch: "branch",
        "commit-sha": "commitSha",
        workflow: "workflow",
        "run-url": "runUrl",
        "github-posture": "githubPosture",
        "sarif-sast": "sarifSast",
        "sarif-iac": "sarifIac",
        "sarif-secrets": "sarifSecrets",
        osv: "osv",
        sbom: "sbom",
        "acc-manifest": "accManifest",
        crisk: "crisk",
        "threat-model": "threatModel",
        "test-data": "testData",
        "eol-runtimes": "eolRuntimes",
        "container-images": "containerImages",
        "items-file": "itemsFile",
        datamap: "datamap",
        "ai-inventory": "aiInventory",
        out: "out",
        summary: "summary",
      };
      if (!(key in map)) {
        throw new Error(`unknown option '--${key}'`);
      }
      opts[map[key]] = value;
    } else {
      throw new Error(`unexpected positional argument '${arg}'`);
    }
  }
  return opts;
}

function dedupeByKind(items) {
  const byKind = new Map();
  for (const item of items) {
    byKind.set(item.kind, item);
  }
  return [...byKind.values()];
}

function buildSdlcItems(opts) {
  const collected = [];
  if (opts.repoScan) {
    collected.push(...scanRepositoryPosture(opts.repo, opts.repository, opts));
  }
  if (opts.githubPosture && existsSync(opts.githubPosture)) {
    collected.push(...normalizeGitHubPosture(readJsonFile(opts.githubPosture, "GitHub posture")));
  }
  if (opts.sarifSast && existsSync(opts.sarifSast)) {
    collected.push(normalizeSarif(readJsonFile(opts.sarifSast, "SAST SARIF"), "sast"));
  }
  if (opts.sarifIac && existsSync(opts.sarifIac)) {
    collected.push(normalizeSarif(readJsonFile(opts.sarifIac, "IaC SARIF"), "iac_scan"));
  }
  if (opts.sarifSecrets && existsSync(opts.sarifSecrets)) {
    collected.push(normalizeSarif(readJsonFile(opts.sarifSecrets, "Secrets SARIF"), "secrets_scan"));
  }
  if (opts.osv && existsSync(opts.osv)) {
    collected.push(normalizeOsvReport(readJsonFile(opts.osv, "OSV report")));
  }
  if (opts.sbom && existsSync(opts.sbom)) {
    collected.push(...normalizeSbom(readJsonFile(opts.sbom, "SBOM")));
  }
  if (opts.accManifest && existsSync(opts.accManifest)) {
    collected.push(...normalizeAccManifest(readJsonFile(opts.accManifest, "acc manifest")));
  }
  if (opts.crisk && existsSync(opts.crisk)) {
    collected.push({ kind: "change_record", data: readJsonFile(opts.crisk, "change-record report") });
  }
  if (opts.threatModel && existsSync(opts.threatModel)) {
    collected.push(normalizeThreatModel(parseYamlOrJsonFile(opts.threatModel)));
  }
  if (opts.testData && existsSync(opts.testData)) {
    collected.push({ kind: "test_data", data: readJsonFile(opts.testData, "test-data report") });
  }
  if (opts.eolRuntimes && existsSync(opts.eolRuntimes)) {
    collected.push({ kind: "eol_runtimes", data: readJsonFile(opts.eolRuntimes, "EOL report") });
  }
  if (opts.containerImages && existsSync(opts.containerImages)) {
    collected.push({ kind: "container_images", data: readJsonFile(opts.containerImages, "container report") });
  }
  if (opts.itemsFile && existsSync(opts.itemsFile)) {
    const extra = readJsonFile(opts.itemsFile, "items file");
    if (!Array.isArray(extra)) {
      throw new Error("--items-file must contain a JSON array");
    }
    collected.push(...extra);
  }

  return dedupeByKind(collected).map((item) => ({
    kind: item.kind,
    repository: item.repository || opts.repository,
    ...(opts.commitSha ? { commitSha: opts.commitSha } : {}),
    ...(opts.branch ? { branch: opts.branch } : {}),
    ...(opts.workflow ? { workflow: opts.workflow } : {}),
    ...(opts.runUrl ? { runUrl: opts.runUrl } : {}),
    ...(item.externalKey ? { externalKey: item.externalKey } : {}),
    ...(item.title ? { title: item.title } : {}),
    ...(item.description ? { description: item.description } : {}),
    ...(item.tags ? { tags: item.tags } : {}),
    data: item.data,
  }));
}

function renderSummaryMarkdown(report) {
  const lines = [
    `### Noru SDLC Evidence — \`${report.repository}\` (${report.status.toUpperCase()})`,
    "",
    `- **Items prepared:** ${report.items_count}`,
    `- **Created:** ${report.created} | **Updated:** ${report.updated}`,
  ];
  if (report.datamap_status) lines.push(`- **Privacy Data Map:** ${report.datamap_status}`);
  if (report.ai_inventory_status) lines.push(`- **AI Inventory:** ${report.ai_inventory_status}`);
  if (report.note) lines.push(`- **Note:** ${report.note}`);
  if (report.items.length > 0) {
    lines.push("", "| Kind | Key metrics |", "| --- | --- |");
    for (const item of report.items) {
      const compact = JSON.stringify(item.data).slice(0, 140).replace(/\|/g, "\\|");
      lines.push(`| \`${item.kind}\` | \`${compact}\` |`);
    }
  }
  lines.push("");
  return `${lines.join("\n")}\n`;
}

export async function run(argv, env = process.env) {
  let opts;
  try {
    opts = parseArgs(argv);
  } catch (error) {
    process.stderr.write(`error: ${error.message}\n${USAGE}`);
    return 2;
  }
  if (opts.help) {
    process.stdout.write(USAGE);
    return 0;
  }
  if (!opts.repository) {
    process.stderr.write("error: --repository=<owner/repo> (or GITHUB_REPOSITORY) is required\n");
    return 2;
  }

  let items;
  let datamapDoc = null;
  let aiInventoryDoc = null;
  try {
    items = buildSdlcItems(opts);
    if (opts.datamap && existsSync(opts.datamap)) {
      datamapDoc = parseYamlOrJsonFile(opts.datamap);
    }
    if (opts.aiInventory && existsSync(opts.aiInventory)) {
      aiInventoryDoc = parseYamlOrJsonFile(opts.aiInventory);
    }
  } catch (error) {
    process.stderr.write(`error: ${error.message}\n`);
    return 1;
  }

  const report = {
    status: "dry-run",
    repository: opts.repository,
    items_count: items.length,
    created: 0,
    updated: 0,
    datamap_status: datamapDoc ? "prepared" : null,
    ai_inventory_status: aiInventoryDoc ? "prepared" : null,
    note: null,
    items,
  };

  if (opts.dryRun) {
    report.note = "dry-run enabled; no network requests were made";
    finalizeOutputs(opts, report);
    return 0;
  }

  const scopes = [];
  if (items.length > 0) scopes.push("write:evidence");
  if (datamapDoc) scopes.push("write:privacy");
  if (aiInventoryDoc) scopes.push("write:ai-inventory");

  if (scopes.length === 0) {
    report.status = "skipped";
    report.note = "no SDLC artifacts, datamap, or AI inventory inputs were found";
    finalizeOutputs(opts, report);
    return 0;
  }

  let cred;
  try {
    cred = await resolveCredential(scopes, env);
  } catch (error) {
    process.stderr.write(`error: ${redactSecrets(error.message)}\n`);
    return 1;
  }

  if (!cred) {
    if (opts.requireCredential) {
      process.stderr.write("error: neither NORU_TRUST_ID (with OIDC token) nor NORU_API_KEY is available\n");
      return 1;
    }
    report.status = "skipped";
    report.note = "no NORU_TRUST_ID or NORU_API_KEY configured; skipped upload (fork-safe)";
    finalizeOutputs(opts, report);
    return 0;
  }

  try {
    // Push SDLC evidence in batches of MAX_BATCH_ITEMS (25)
    for (let i = 0; i < items.length; i += MAX_BATCH_ITEMS) {
      const batch = items.slice(i, i + MAX_BATCH_ITEMS);
      const res = await fetchJsonNoRedirect(
        `${cred.origin}/v1/sdlc/evidence/batch`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${cred.token}`,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ items: batch }),
        },
        cred.secrets,
      );
      const results = res?.data?.results ?? [];
      for (const r of results) {
        if (r?.created) report.created += 1;
        else report.updated += 1;
      }
    }

    if (datamapDoc) {
      const slug = opts.repository.toLowerCase().replace(/[^a-z0-9._-]/g, "-");
      const res = await fetchJsonNoRedirect(
        `${cred.origin}/v1/privacy/datamaps`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${cred.token}`,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            slug,
            ...(opts.branch ? { branch: opts.branch } : {}),
            ...(opts.commitSha ? { commitSha: opts.commitSha } : {}),
            manifest: datamapDoc,
          }),
        },
        cred.secrets,
      );
      report.datamap_status = res?.data?.unchanged ? "unchanged" : "published";
    }

    if (aiInventoryDoc) {
      const slug = opts.repository.toLowerCase().replace(/[^a-z0-9._-]/g, "-");
      const res = await fetchJsonNoRedirect(
        `${cred.origin}/v1/ai-register/inventory`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${cred.token}`,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            slug,
            ...(opts.branch ? { branch: opts.branch } : {}),
            ...(opts.commitSha ? { commitSha: opts.commitSha } : {}),
            manifest: aiInventoryDoc,
          }),
        },
        cred.secrets,
      );
      report.ai_inventory_status = res?.data?.unchanged ? "unchanged" : "published";
    }

    report.status = "pushed";
    finalizeOutputs(opts, report);
    return 0;
  } catch (error) {
    process.stderr.write(`error: ${redactSecrets(error.message, cred.secrets)}\n`);
    return 1;
  }
}

function finalizeOutputs(opts, report) {
  if (opts.out) {
    mkdirSync(dirname(opts.out), { recursive: true });
    writeFileSync(opts.out, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  }
  if (opts.summary) {
    mkdirSync(dirname(opts.summary), { recursive: true });
    writeFileSync(opts.summary, renderSummaryMarkdown(report), { encoding: "utf8", flag: "a" });
  }
  if (!opts.quiet) {
    process.stdout.write(
      `noru-sdlc-push [${report.status}] ${report.repository}: ${report.items_count} item(s), ` +
        `${report.created} created, ${report.updated} updated` +
        (report.note ? ` (${report.note})` : "") +
        "\n",
    );
  }
}

function invokedAsScript() {
  try {
    return import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href;
  } catch {
    return false;
  }
}

if (invokedAsScript()) {
  run(process.argv.slice(2)).then((code) => process.exit(code));
}
