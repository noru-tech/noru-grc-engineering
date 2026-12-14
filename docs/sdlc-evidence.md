# SDLC, Privacy Data Map, and AI Inventory Evidence in CI/CD

`scripts/sdlc_collect_and_push.mjs` and `.github/actions/noru-sdlc-push` turn CI/CD security,
change-control, repository posture, privacy data map, and AI inventory artifacts into structured
Noru evidence using short-lived OIDC tokens (`POST /v1/oidc/token`).

## Endpoints and scopes

| Endpoint | Scope | Purpose |
| --- | --- | --- |
| `POST /v1/oidc/token` | _(OIDC trust record)_ | Exchanges the CI OIDC ID token (`NORU_TRUST_ID`) for a 15-minute scoped bearer token |
| `POST /v1/sdlc/evidence/batch` | `write:evidence` | Idempotently upserts up to 25 structured SDLC evidence records per batch |
| `POST /v1/privacy/datamaps` | `write:privacy` | Publishes `.fides/datamap.yml` to the Privacy Data Map |
| `POST /v1/ai-register/inventory` | `write:ai-inventory` | Publishes `.noru/ai-inventory.yml` to the AI Register |
| `GET /v1/sdlc/coverage` | `read:controls` | Queries current SDLC control coverage across enabled frameworks |

## Supported CI inputs

- **SARIF 2.1.0** (`--sarif-sast`, `--sarif-iac`, `--sarif-secrets`): normalized to counts, severities, and rule IDs only. Source code snippets and matched secret strings are never read or uploaded.
- **OSV-Scanner JSON** (`--osv`): normalized to lockfile, package, vulnerability, and malware counts.
- **CycloneDX / SPDX JSON SBOM** (`--sbom`): emits both `sbom` and `licenses` evidence items.
- **Change control** (`--acc-manifest`, `--crisk`): emits `pr_review`, `emergency_changes`, and `change_record` summaries with exception-resolution counts.
- **Threat models** (`--threat-model`): reads Open Threat Model (OTM) JSON or YAML manifests.
- **Repository posture** (`--repo-scan`): inspects `CODEOWNERS`, `SECURITY.md`, `dependabot.yml` / `renovate.json`, workflow pinning and `permissions:`, Dockerfile digest pinning, runtime version files, and test fixtures offline.
- **Privacy & AI manifests** (`--datamap`, `--ai-inventory`): parses YAML or JSON using Python 3 stdlib (`yaml_mini` fallback when PyYAML is absent) and publishes them alongside the SDLC batch.

## Fork-safe dry run

Run locally or on pull requests without any Noru credential:

```bash
node scripts/sdlc_collect_and_push.mjs \
  --repo=. \
  --repository=acme/payments \
  --repo-scan \
  --sarif-sast=sast.sarif \
  --osv=osv.json \
  --sbom=sbom.cdx.json \
  --datamap=.fides/datamap.yml \
  --ai-inventory=.noru/ai-inventory.yml \
  --dry-run \
  --out=sdlc-report.json
```

When neither `NORU_TRUST_ID` nor `NORU_API_KEY` is configured (and `--require-credential` is not
passed), the script skips network requests and exits `0`, making pull-request and fork runs safe by
default.

## Configuring OIDC trust in Noru

1. In Noru, open **Settings → Developer → CI trust** and create a trust record bound to your
   repository, branch (e.g. `refs/heads/main`), and optional environment, granting `write:evidence`
   (plus `write:privacy` and `write:ai-inventory` if publishing data maps and AI inventories).
2. Store the trust record id as a repository variable (for example `vars.NORU_TRUST_ID`).
3. Grant `permissions: id-token: write` only on the publish job (never at top-level workflow scope,
   and never on `pull_request_target`).

For a complete worked example repository demonstrating both Noru Code and CI/CD evidence collection,
see <https://github.com/noru-tech/sdlc-blueprint>.
