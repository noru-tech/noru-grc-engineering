# Changelog

All notable changes to this project are documented here. This project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html). Every plugin in the marketplace shares
one version number; the release workflow fails if they disagree.

## Unreleased

- Add `scripts/sdlc_collect_and_push.mjs`, `.github/actions/noru-sdlc-push`, and
  `.github/workflows/reusable-sdlc.yml` to normalize SARIF 2.1.0, OSV-Scanner, CycloneDX/SPDX SBOM,
  change-control, threat model, repository posture, privacy data map, and AI inventory inputs and
  push them to Noru (`POST /v1/sdlc/evidence/batch`, `POST /v1/privacy/datamaps`,
  `POST /v1/ai-register/inventory`) using RFC 8693 OIDC token exchange (`POST /v1/oidc/token`) with
  fork-safe dry-run/skip behavior and loopback test coverage (`scripts/test_sdlc_push.py`).
- Send `externalKey` alongside the content marker in `evidence-push` upload forms for idempotent
  re-uploads.
- Document CI/CD SDLC evidence ingestion in `docs/sdlc-evidence.md`.

## 0.17.1 — 2026-12-11

- `privacy-datamap` bundles TypeScript 6.0.3 (was 6.0.2) for static analysis. The upstream tarball
  integrity and every shipped file's SHA-256 are re-recorded in `INTEGRITY.json`.
- This repository's own `compliance.yml` runs `change-control` on agent-change-control 0.8.0, and
  the workflow example in `docs/ci-mode.md` shows `v0.8.0`. acc 0.8.0 leaves its input and output
  formats unchanged.

## 0.17.0 — 2026-10-16

- `change-control` takes agent-change-control's `ACC012`. Each branch update acc holds against (a
  direct push, a force push or a deletion of a protected branch that no merged change accounts for)
  becomes a record of its own, kind `direct_push`, keyed `update-<branch>-<id>`, with the bypass set;
  acc decided it whole, so `bypass_used` is its only separation, in the collector and the validator
  alike. A branch whose updates acc could not read in full gets one record for a person to settle.
  New bypass kinds: `direct_push`, `branch_deletion`.
- `export/acc.mjs --statement` stages acc's in-toto Statement in `.noru/artifacts/` as
  `acc-<opens>_<closes>.intoto.json` and records its SHA-256, for `evidence-push` to draft and a
  person to sign. It never edits `.noru/evidence-push.yml`, and it refuses a per-change JSONL stream
  or a Statement that is not acc's.
- GitLab: `export/acc.mjs` is tested on a GitLab manifest written by acc, and the README gives the
  GitLab recipe (acc's GitLab collector with this piece's GitLab exporter for deployments and
  settings).
- This repository's own `compliance.yml` runs `change-control` on agent-change-control 0.7.0,
  installed from its release with the archive's SHA-256 pinned in the workflow and its build
  attestation verified against acc's release workflow at that tag, keeping the GitHub exporter's
  records for deployments and settings.
- The `noru-ci` action README no longer says MCP-backed pieces cannot push from a headless runner.

## 0.16.1 — 2026-10-15

- Add client-independent privacy Python runtime discovery for existing installations on
  Windows, macOS and Linux. Route nested processes through the resolved runtimes and preserve
  nonzero errors when prerequisite checks or analysis fail. Node, Git and Python remain prerequisites;
  the plugin never bundles, downloads or installs these tools.

## 0.16.0 — 2026-10-15

- Add read-only investigation status, small summary pages, entity detail lookup and explicit
  candidate-mode assertions. Preserve source-scoped gap decisions across unrelated structural
  additions; clarify investigation checkpoints, dependency registries and open-content errors.
  Align non-personal system proposal schema with implementation and accept string cache paths.
  Retain authenticated open-content assessments across policy refreshes when their structural
  observations and source evidence remain unchanged, without retaining privacy classifications.

- Give multi-use processing declarations unique per-use names and reject duplicate names during
  review and validation. Preserve single-use names and recognize unchanged legacy expansions as
  mechanical renames rather than processing-scope removals.

- Preserve structural provenance for newly projected supplemental members and calculate applied
  candidate source digests from an offline observation of the resulting manifest inputs.
  Decode quoted-string escapes in the install-free YAML reader so rendered structural shapes
  retain their values when reloaded.

- Resolve literal, unconditional C# Compile links while preserving investigation for conditional
  and multiply-owned sources.

- Preserve evidence-bound gap resolutions across unrelated dataset edits; support shared semantic
  reasoning and grouped migration submissions without removing per-finding accounting. Project system
  activities and explicit non-personal reviews, refresh composite signatures and add recoverable
  candidate application. Reuse modeled .NET runtime links and supply typed serialization/device
  contract suggestions for agent investigation without adding publication gates.

- Add compact privacy investigation output with a shared field/gap page limit, deduplicated
  evidence and facts, shared instructions and page-scoped uncertainty templates. Keep full output
  available for compatibility; scan instructions use compact output during enrichment.

## 0.15.0 — 2026-10-15

- CI without a stored key. With `trust-id` (the `noru-ci` action and the GitLab `noru-ci.yml`
  component) or `NORU_TRUST_ID`, `scripts/ci_check.py` requests the job's OIDC ID token (GitHub
  Actions' runner endpoint, or GitLab's `NORU_ID_TOKEN` from `id_tokens`) and exchanges it once, at
  Noru's CI token exchange, for a 15-minute token carrying only the piece's read scopes, plus its
  write scopes when the run includes `push`. The token reaches exactly the steps `NORU_API_KEY`
  reaches. A trust record wins over a key that is also present, and the report's `credential` says
  the key went unused; a job with no ID token skips `state`, `diff` and `push` as one without a key
  does; a refused exchange is a tooling error that names Noru's reason. New: `scripts/ci_credential.py`;
  the GitLab component gains `trust-id` and `api-origin` and an `id_tokens` entry.
- `ci_check.py`'s redaction now also covers Noru tokens whose random part contains `_` or `-`, and
  any JWT, and every child process loses the variables that would let it request an ID token.

## 0.14.0 — 2026-10-15

- Fix: `privacy-datamap` reconcile no longer stops with "evidence path must identify current
  repository source, never a migration" when a migration-coverage gap cites a migration the collector
  lists among its migration sources but no file-name pattern recognises, such as a data migration
  written in TypeScript. Such a source is never evidence: the gap is reported with none, as for any
  other migration. Regression since 0.13.0.

- GitLab CI/CD components. `templates/gitlab/noru-ci.yml` and `templates/gitlab/noru-review.yml` are
  the GitLab counterparts of the `noru-ci` and `noru-review` actions, with `spec: inputs:`, included
  with `include: remote` from a release tag of this repository. The job clones the toolkit at the same
  tag (`toolkit-version`, optionally pinned to a commit with `toolkit-sha`), installs nothing, needs
  no credential for the offline checks, and saves its reports as artifacts whether it passes or
  fails. `NORU_API_KEY` is never an input; `state`, `diff` and `push` read it from a masked CI/CD
  variable. The review job runs in merge request pipelines only, with no `diff` or `push`.
- GitLab merge request reports. `ci_check.py --code-quality=<path>` (and `ci_review.py
  --code-quality=<path>`) writes every finding as a GitLab Code Quality report, which merge requests
  show on every tier, fingerprinted on what the finding is and never on its line.
  `ci_check.py --security-report=<path> [--security-findings=include|omit]` writes a SAST report
  (schema 15.2.0) of the open security findings the committed manifest records, for a piece that
  declares `createSecurityFinding`; GitLab shows it in the merge request on Ultimate. A manifest whose
  inputs declare `reaches_forge_alert_store: false` (`findings-ingest`) never fills one. Neither file
  changes an exit code. The JSON report records both under `gitlab`.
- `scripts/gitlab_mr_note.py` writes the result to the merge request as one note, found again by a
  hidden marker and its own author and updated in place on every run. It uses
  `NORU_GITLAB_NOTE_TOKEN` (the job token cannot create notes), sent only to `CI_API_V4_URL` over
  https, never through a redirect, and scrubbed from its output. Without the token or a merge request
  it is skipped with exit 0, and it never changes the job's exit code.
- `scripts/publish_gitlab_components.py` builds the component project the GitLab CI/CD Catalog needs
  — `templates/`, README, LICENSE, `DISTRIBUTION.json` naming the source commit, and a
  `.gitlab-ci.yml` with the `release` job — and the `release` workflow pushes it with the tag
  `X.Y.Z` once `GITLAB_COMPONENT_PROJECT` and `GITLAB_COMPONENT_TOKEN` are configured. Until then the
  job is skipped and publishes nothing; `--check` asserts both.
- `ci_check.py` and `ci_review.py` no longer pass a GitLab job token (`CI_JOB_TOKEN`) or the note
  token to any step. `test_ci_mode.py` runs every case under a GitHub Actions environment and again
  under a GitLab CI one. New test script: `scripts/test_gitlab_ci.py`.

- New piece, `dev-agents`: the coding agents, MCP servers and plugins a repository's development
  process depends on, as suppliers — deliberately separate from `ai-inventory`, which is about the
  AI the product calls. Agents come from an agent-change-control manifest (ACP 0.3 or 0.4) at
  `.noru/.cache/acc-manifest.json`, with their vendor and the changes each authored in the window;
  MCP servers and plugins from the tracked `.mcp.json`, `.claude/settings.json`, `.cursor/mcp.json`,
  `.vscode/mcp.json` and `.gemini/settings.json`, each server recorded by its command's name or its
  host only — never env, headers, args or a URL. An agent's vendor is proposed from acc's vendor
  registry; an MCP server's or plugin's publisher is never guessed. Per-operator counts are computed
  only with `--operator-counts`, and written only to `.noru/.cache/dev-agents.operators.json`. Push
  is one `createVendor` per supplier, one `createEvidence` for the window and a
  `linkEvidenceToControl` per control chosen from the queue snapshot.
- New piece, `threat-model`: the threats in a committed Open Threat Model (`*.otm.json`) become
  risks in Noru's register, one per threat on each component or dataflow, keyed on the project, the
  element and the threat, each with an owner, a rationale and an expiry measured from when the model
  was observed. Risks are linked to controls chosen from the organization's own (`linkRiskToControl`;
  a new risk in the same push), created or updated by externalId after a read-first probe, and
  resolved when the model no longer names them. Providers, vector stores, datasets, systems and
  resources that ai-inventory, privacy-datamap or iac-scan found and no component of the model names
  are reported as undeclared, and each must be added to the model or decided out of scope. New tools
  in the contract: `createRisk`, `updateRisk`, `linkRiskToControl`, `getRiskControlMappings`.

## 0.13.0 — 2026-10-14

- Add explicit scoped uncertainty acceptance for investigated fields and coverage findings. Preserve
  unknown meaning, reviewer attribution and map impact through review, sealing and Fides export;
  reopen changed evidence and retain acceptance history. Supply a batch command and review templates.

- Permit evidenced, reviewed open content through classification and sealing without requiring
  bounded values; preserve residual uncertainty in exported descriptions and retain evidence checks.

- Keep collector gaps in the agent investigation queue even when all fields are classified. Supply
  supplemental-model fallback steps and require actionable evidence investigations instead of
  plugin-development outcomes
  without clearing structural, semantic or approval gates.

- Model supported authentication-ticket and RabbitMQ header structures independently of database
  records, using pinned framework contracts and retaining open-content and customization gaps.
- Trace injected default propagators through referenced projects and evidenced SDK initialization;
  retain blockers for custom overrides, conditional activation and unsupported header decoding.
- Discover Aspire YARP forwarding runtimes and source-defined routes separately from provisioners;
  permit evidenced supplemental provisioned systems without labeling them external recipients.
- Count enrichment-discovered storage gaps as technical blockers across the shared review gates.
  Allow evidenced known-open record structure to resolve extraction without accepting its meaning.
- Resolve explicitly scoped runtime findings against evidenced systems and flows; reopen them on
  structural changes without requiring a fabricated dataset or accepting privacy meaning.

- Privacy: add a pinned ASP.NET Identity 10.0.12 field contract and provisional default Identity tables. Configuration and framework model diagnostics still require evidence-backed investigation.
- Privacy: discover C# web, worker, Aspire and MAUI runtime entrypoints from lexical source evidence and project boundaries.

- Honor evidence-bound extraction-gap dispositions consistently across review, validation, sealing,
  export, publication preflight and CI. Preserve observed diagnostics, resolution history and active
  blockers; reopen stale or incomplete evidence instead of clearing acceptance safeguards.
- Replace migration directory-proximity coverage with explicit context/configuration adapters and
  separate datastore-identity and current-schema checks, including cross-project EF models.

- Discover .NET entities through explicit model-builder registrations and bounded source extension
  calls, retaining provenance and diagnosing cycles, ambiguity and conditional bindings. Separate
  CLR, storage and serialization facts, source/adapter-backed inheritance and entity relationships.
- Carry stable categorized .NET diagnostics and all grouped source occurrences through collection
  and canonical review; show extraction counts separately from classification and acceptance.
  Add synthetic feature tests and a repeatable multi-repository before/after comparison tool.

- Apply bounded, explicitly registered EF configurations for stored names, exclusions, backing
  and typed shadow fields, simple owned-object columns and enum-to-string conversions. Keep
  conditional mappings, custom converters and unsupported configuration as review gaps.

- Recover source-defined inherited fields with origin evidence and Identity custom user fields;
  leave unavailable framework definitions and ambiguous inheritance as explicit gaps.

- Trace literal PostgreSQL registrations across project references and straight-line Aspire
  PostgreSQL database wiring, keeping ambiguous or dynamic connections unresolved.

- Keep C# declarations when diagnostic strings use interpolation or raw literals; resolve
  source-declared enums while retaining gaps for malformed literals and ambiguous types.

- Resolve Entity Framework global namespace imports from separate C# files within the same
  project, retaining import evidence on extracted datastore relationships.

- Discover .NET projects and relevant dependencies, extract bounded C# persisted model fields,
  and trace modeled Entity Framework, MongoDB, DynamoDB and literal typed SQL relationships.
  Report unresolved configuration and extraction gaps with source evidence; preserve nested
  member review and C# source freshness. Support SQL schema-qualified names, .NET review routing
  and .NET AI dependency signatures without running target code.

- New piece, `findings-ingest`: SARIF 2.1.0 and OSV-Scanner JSON reports your CI writes and does
  not upload anywhere become reviewed security findings, through the same `createSecurityFinding`
  upsert as `iac-scan`, and findings no input reports any more are closed. The committed
  `.noru/findings-ingest.inputs.json` names each report, its format and class, and declares
  `reaches_forge_alert_store: false`; the collector and validator refuse anything else, because a
  result something else already imports would be filed twice. A missing report stops the run rather
  than closing everything. Findings are keyed on the input, rule, file and logical location (or the
  advisory and package), never on a line number or a content fingerprint, and no result message or
  snippet is ever recorded. A class or a finding may only be filed against a risk in the queue
  snapshot, and no finding carries a due date: the queue records the due date of the linked risk's
  treatment as Noru holds it (new queue tool `getRiskTreatments`), and `--as-of` reports an open
  finding past it.

- `change-control` can take its change history from an agent-change-control manifest instead of its
  own exporter: `scripts/export/acc.mjs --manifest=acc-manifest.json [--forge-export=…]` writes the
  same `.noru/.cache/change-events.json`, offline, with acc's verdict on each change. ACC002, ACC003
  and ACC001 then decide `approver_is_author`, `merged_without_independent_approval` and
  `agent_change_without_independent_human`, and ACC005, when acc assessed it, decides `bypass_used`
  (new bypass kind `ruleset_bypass`). An acc `unknown` is a violation a person must disposition.
  `deployer_is_author` stays computed here. The manifest records `source.input` and
  `source.acc_manifest_sha256`, and each change's verdicts under `acc`.

  **Migrating:** nothing changes for a manifest built from the forge exporter; its derived digest
  is the same. A manifest rebuilt from acc can show more violations than before in one case: an
  agent's change approved only by the person who ran the agent is, to acc, also a self-approval
  without independent approval. Disposition the new exceptions, or keep the forge exporter. Keep
  the exporters for laptop use, and pass `--forge-export` for deployments and branch settings.
- Confirmation by a reviewed plan. On a pull request, `write-reviewed-plan` stores the plan the
  diff step built, with a digest of what it does and a summary for reviewers, for the workflow to
  upload. After the merge, `fetch-reviewed-plan` (or `reviewed-plan`), `acc-manifest` and
  `publish-workflow` make the push write that plan or nothing: it refuses unless the pull request
  came from this repository, its plan came from the declared workflow and the merge did not change
  that workflow, acc found the merge independently approved, the merge changed the manifest, and
  the plan rebuilt after the merge has the same digest. A merge with no reviewed plan (a fork, a
  direct push) skips the push. `scripts/reviewed_plan.py` holds the digest, the checks and the
  fetch. Merge approval alone is still never permission to publish, and `/repo-enforcement:apply`
  is unchanged.

- Run the publication half from CI. A new `state` step builds `.noru/.cache/noru-state.json` from
  the read tools a piece declares in its `piece.json` (new required `state` field), with the
  connection taken from `getMcpCapabilities`. With `NORU_API_KEY` in the job environment, the `push`
  step now executes an MCP piece's confirmed call list through `scripts/mcp_exec.mjs` and reports it
  written only with a receipt (`.noru/.cache/<piece>.receipt.json`) that says every call succeeded.
  The executor refuses an edited call list, a plan bound to another endpoint or organization, and
  missing scopes or tools before the first write, sends the key only to `NORU_API_URL` (https), and
  stops at the first failing call. `ai-inventory` and `privacy-datamap` declare that a person has to
  build their snapshot and keep reading one passed with `state:`.
- The contract's non-goal is now "no credential handling in a piece": the toolkit's executor is the
  MCP client in CI and reads the key at the point of use, as the REST path already does.
- Fix `change-control`'s `:push`, which dropped `depends_on` from the call list, so a
  `linkEvidenceToControl` call carried a null `evidenceId` with no instruction to fill it in.
- Let an agent renew a `privacy-datamap` collection a person signed, and nothing else. The
  interpretation block gains `owner_kind`, `operator` (a named person), `policy_ref` and `renews`;
  the grant comes from a committed `.noru/interpretation-policy.yml` (new
  `contract/interpretation-policy.schema.json`). The validator refuses an agent's claim on a new or
  changed collection, on a privacy declaration, or on a collection an agent renewed last, and caps it
  at 90 days (45 for special-category data) or the grant's shorter `max_days`. A policy that grants
  anything but renewals, or grants anything in `change-control`, `audit-pack` or `review-signoff`,
  is invalid. CI mode reads the base manifest and the policy from the base revision and passes them
  as `--base` and `--interpretation-policy`; a base it cannot read refuses every agent's claim.
- Contract requirement 8 now reads "someone who can be asked": a person, or an agent with a named
  person as operator where a piece declares `interpretation.agent_owners`. Invalid fixtures may
  carry validator `args`, and a piece that admits agents must ship one for each refusal.

## 0.12.2 — 2026-10-14

- Explain recursive member coverage in privacy reviews without assigning child categories to
  containers. Reject resolved demographic classifications that contradict declared delivery or
  queue-state meaning; retain uncertainty rather than guessing a replacement category.

- Separate privacy scan progress into collection, agent investigation, missing source facts,
  human approval and publication. Show known JSON members and extraction limitations, record
  user corrections for reconsideration, and support explicit local-code routing scope.
- Discover literal Python store/schema bindings without executing target code, keeping distinct
  stores and their same-named tables separate on a fresh scan.

## 0.12.1 — 2026-10-13

- Clarify privacy classification guidance for invoice events, mixed individual/company values,
  broad categories and unconstrained content. Add contextual examples and regression coverage for
  preserving processing purposes, subjects and native flows through acceptance and export.

## 0.12.0 — 2026-10-13

- Resolve every wildcard in static workspace package export targets, preserve literal dollar
  sequences in module substitutions, and report unsupported multi-wildcard TypeScript paths.

- Require cited semantic-review dimensions for privacy decisions, remove automatic maintenance-timestamp classifications, and reject loss of established personal association when taxonomy fit remains unresolved. Separate scalar extraction resolution from unresolved privacy meaning, keep sensitive findings visible in blocked reviews, and clarify consistent modeled/runtime scope and purpose-specific flows.

- Register current, source-bound supplemental field citations as freshness dependencies when projecting investigated shapes, without changing existing reviewed fingerprints.

- Preserve nested shape evidence across repeated refinements and accepted-cache restoration, require explicit composite openness, validate complete classification batches after member aggregation, retain every distinct question in grouped privacy reviews, and apply one evidenced gap disposition to every identical observation atomically.

- Privacy investigation can model source-evidenced nested members and primitive arrays before classification, with atomic application and source-bound invalidation.

- Integrate compiler-backed TypeScript evidence, contextual decision records, bounded agent
  investigation and mandatory recursive classification review in the existing analysis cache.
  Field names are hints only. Fresh mode ignores previous classifications without a second
  authoritative artifact. Preserve the manifest, accepted-lock and Fides artifact layout.
  Bundle the pinned compiler with license and integrity metadata; scans remain offline and
  install-free. Add independent synthetic application evaluation and stale/bypass regression tests.
  Revalidate current evidence before diff and push; cached parsed manifests cannot authorize delivery.
  Validate standalone schema fixtures explicitly without allowing them to produce accepted exports.

- Exclude migration files from classification across supported languages and common migration
  conventions. Migration-only stores require current schema evidence instead of replay fallback.


- Defer recognized object/array shapes before scalar-name classification, and require contextual
  review for token/secret names that can refer to people or machines. Add synthetic regression
  cases. Expand agent guidance for identity linkage, taxonomy meaning, security sensitivity and
  incomplete nested modeling; these checks do not establish semantic correctness.


- Resolve corporate/person geography and identity names contextually in the privacy plugin, and
  exclude unbound test-module schema fixtures without repository-specific collector patches.

- Make field-level privacy classification policy explicit in the plugin: distinguish identifiers,
  person-linked attributes/events and operational metadata; prohibit blanket person-table fallbacks
  and private replacement policies. Require contextual investigation of maintenance timestamps and
  review for activity, access state and session identifiers. Add collector regression coverage.

- Ask privacy-review questions only when answers change the exported map. Require a concrete mapped
  property or inclusion decision in the impact, and retain non-impacting unknowns as local notes.

- Support exact, fingerprinted migration-support declarations that reinclude helper source files
  in collection and change discovery without overriding configured or explicit migration history.

- Exclude test, fixture and example schemas from production privacy structure, with excluded paths
  retained in coverage. Do not treat migration mentions in source filenames or documentation as
  database migration boundaries; genuine migration-only stores still require a current schema.

- Scope repeat privacy investigations to changed structure, supporting evidence, discovery and
  unresolved decisions. Reuse unaffected analysis, bound searches at explicit missing facts, and
  reserve broad manual audits for explicit requests while retaining automatic source discovery.

- Exclude recognized database migrations from privacy structure, runtime and change discovery;
  use current schemas and report migration-only boundaries as coverage gaps instead of replaying history.
- Add contextual classification examples and agent guidance distinguishing person/record identifiers,
  personal/product names, address components and individual events from operational metadata.

- Clarify that deleting the privacy analysis cache loses unaccepted work, and that the committed
  lock includes a compact snapshot of accepted privacy meaning.

- Represent supplemental storage as datasets in the main privacy manifest and external services as
  systems with native ingress/egress. Preview structural proposals without changing acceptance and
  remove the separate stores-file contract.
- Consolidate reusable privacy analysis and preview observations in one compact cache, deduplicate
  repeated reasoning, and write atomically. Render candidate YAML and detailed evidence on demand;
  retain one concise privacy review report and require explicit Fides export.
- Focus reviews on categories, subjects, purposes, sharing and human decisions. Require activity
  categories and recorded runtime, storage, recipient, infrastructure and structural-boundary
  investigations. Support transient processing without artificial dataset references.
- Compare accepted privacy meaning with proposals and manifest edits. Require evidence-backed
  explanations for disappeared scope, personal-to-non-personal changes, collections filtered from
  export, and narrowed activity categories, subjects, purposes or recipients. Block unexplained
  sealing and unsealed semantic narrowing at export; ignore ordering and citation-only changes.
- Read sharing destinations according to their declared shapes: system-level resource objects and
  declaration-level system-key strings. Keep approval provenance separate from data descriptions
  and require review of identifier continuity and unavailable deployment evidence.

## 0.11.0 — 2026-10-08

- Add provider-neutral privacy CI checks and an opt-in REST publisher with explicit source
  metadata, dependency-free export parsing, and offline regression tests.

## 0.10.0 — 2026-10-02

### Added

- One marketplace for every Noru plugin: `compliance-assistant` (from
  `noru-tech/compliance-assistant`) is now listed in the Claude Code and Codex marketplaces as a
  `git-subdir` source pinned to its 0.1.1 release commit. `/plugin install
  compliance-assistant@noru-grc-engineering` and `codex plugin add
  compliance-assistant@noru-grc-engineering` work after the one `marketplace add`. It keeps its own
  version.
- `.github/plugin/marketplace.json` for GitHub Copilot CLI, which reads it before
  `.claude-plugin/marketplace.json`. It is the Claude marketplace with the external source written
  as a `github` source, because Copilot CLI rejects a marketplace that contains `git-subdir`.
  Install guide: `docs/clients/copilot-cli.md`.
- `docs/plugin-directory-submission.md`: the values to submit for each plugin to the Anthropic
  plugin directory, and the results of the directory's own validation tooling run against these
  manifests.
- `docs/findings/`: a page for every finding kind the hub reports, named for the kind the tool
  prints — the rule in one sentence, why it matters, controls (none mapped: the repository ships no
  control catalogue), a failing and a passing example run against the repository's own fixtures,
  and how to fix it or record a disposition. Covers the CI-mode kinds, the repository-enforcement
  rules (`needs_review`, `missing_interpretation`, `tooling`, `invalid_baseline`,
  `expired_exception`, `stale_baseline_entry`) and, on one page, the GitHub ruleset verification
  kinds. `test_ci_mode.py` fails if a CI-mode kind has no page; `test_repo_enforcement.py` fails if
  an enforcement rule has none.
- `llms.txt` at the repository root, in the llmstxt.org format: the one-sentence summary, install
  lines for the three marketplaces, the three actions at `@v0`, the CI exit codes, and links to the
  key docs.
- `docs/openssf-best-practices.md`: prepared answers to the OpenSSF Best Practices passing-level
  criteria, with evidence, and what still blocks the badge.
- README: a "Common questions" section, and links to the findings index.

### Changed

- Every human-readable finding line now ends with a link to its page. `ci_check.py`,
  `check_expiry.py` and `check_policy.py` text output appends
  ` (see https://github.com/noru-tech/noru-grc-engineering/blob/main/docs/findings/<kind>.md)`;
  the `noru-ci` job summary links each kind; the `enforce` action's annotations append the same
  suffix for the rule they name, `expired_exception` and `stale_baseline_entry` included. The base
  URL is defined once per language (`scripts/finding_docs.py`, `actions/enforce/dist/enforce.js`)
  and a test asserts the two agree. JSON reports are unchanged: repository enforcement fingerprints
  every key of a finding, so a new field would re-key every accepted baseline entry. The Marketplace
  actions pick this up at the next release.

- Both marketplaces list plugins sorted by name, which the Anthropic directory's I1 invariant
  expects.
- `check_repo.py` checks an external marketplace entry for a `noru-tech` https URL, a relative
  path, a ref, a full commit sha, an identical pointer in every marketplace, and no local plugin of
  the same name. It exempts that entry from the shared-version and manifest rules and checks that
  the Copilot CLI file mirrors the Claude one. The release workflow skips external entries when it
  asserts the shared version.

### Fixed

- **Repository enforcement fails closed (security-relevant).** A required piece whose check could
  not run was reported as a pass: `enforce.py` turned only findings into violations, and
  `ci_check.py` reports a check it could not run as status `error`, often with no finding. A strict
  policy requiring `iac-scan` in a checkout with no `iac-scan` queue printed
  `Repository enforcement: PASS` and the `enforce` action exited `0`. Now every required piece
  whose check errored (collector cannot run, crash, timeout, non-JSON report, or a broken gate
  whose own finding its `fail_on` omits) carries a `tooling` violation: `FAIL`, exit `1`, an
  annotation in the action, and never acceptable through a ratchet baseline. The verdict is
  `enforce.py`'s; the action inherits it. Repositories using the default setup policy, which
  requires `iac-scan`, now fail the gate unless the job provides the `iac-scan` queue or the policy
  stops requiring it. `test_repo_enforcement.py` reproduces both cases.
- **The default enforcement policy no longer requires `iac-scan` (#69).** `configure.mjs` wrote
  `iac-scan: required: true`, but `iac-scan` builds its manifest from Noru's queue
  (`.noru/.cache/iac-queue.json`), and the installed PR workflow is offline, holds no Noru
  credential and never has that file. With enforcement failing closed, every repository set up with
  the defaults failed every pull request on an `iac-scan/tooling` violation it could not baseline.
  New setups write `required: false` with a comment saying what the job needs before it can be
  `true`. A committed `.noru/enforcement.yml` changes only when setup is re-planned and applied (the
  plan shows it as an update) or edited by hand. In ratchet mode that changes the policy digest, so
  re-bind the baseline's `policy_digest` in the same PR. `test_repo_enforcement.py` now runs the default
  policy with no queue in the checkout and asserts every required piece runs.
- **`next_review_due` is aged.** `check_expiry.py` (and so the expiry step of every action) read
  only `expires_at` and `expiry_date`, so a procedural claim bounded by a review date instead —
  `interpretation.next_review_due` in `ai-inventory`, a record's `next_review_due` in
  `governance-records` — was reported as advisory `unbounded`, and a review date years in the past
  never failed the build. Read in place of `expires_at`, it is now `expired` once past (exit `4`),
  `expiring` inside the warning window, and its window counts against `--max-age-days`. Findings
  carry `field: interpretation.next_review_due` (or `next_review_due`); no field is added to any
  finding. `test_ci_mode.py` reproduces it for both pieces.

## 0.9.1 — 2026-10-01

### Added

- `.github/workflows/codeql.yml`: CodeQL static analysis of the JavaScript, Python and workflow
  code on every pull request, on main and weekly; results go to code scanning.
- Repository health files: `CITATION.cff`, `KNOWN-LIMITATIONS.md` (an index of limitations
  already stated in `docs/verification.md`, `docs/ci-mode.md`, `docs/repository-enforcement.md`
  and the contract's non-goals), `.github/CODEOWNERS`, issue forms for bug reports and feature
  requests, a pull request template, and Dependabot for the GitHub Actions the workflows pin.
  `check_repo.py` fails when `CITATION.cff` does not name the current release and its changelog
  date, and the release runbook now bumps it.
- `SECURITY.md` names GitHub private vulnerability reporting as the preferred channel, states that
  the latest 0.x release is supported, and covers the generated Marketplace repositories.
- An OpenSSF Scorecard workflow (`.github/workflows/scorecard.yml`): weekly, on every push to
  `main` and on branch protection changes, publishing to scorecard.dev and uploading SARIF to code
  scanning, with write access only on its one job.

### Changed

- GitHub Actions dependencies move to their latest majors: `actions/checkout` 7.0.1,
  `actions/setup-node` 7.0.0 and `actions/setup-python` 7.0.0, in this repository's workflows, in
  the installed `templates/github/noru-grc-review.yml` and `repo-enforcement` workflow (checkout
  was pinned to 4.2.2 there), and in the documented examples. None of the workflows uses an input
  these majors changed; re-running `/repo-enforcement:setup` offers existing installs the update.
- The three GitHub Actions carry one Marketplace description each, at most 125 characters, and
  one branding family: `gray-dark` with `check-circle` (`noru-ci`), `shield` (`noru-review`) and
  `lock` (`enforce`, previously `shield` on `purple`).
- Every third-party action in this repository's workflows is pinned to a full commit SHA, at the
  same major version as before (`actions/checkout` v5, `actions/setup-node` v5,
  `actions/setup-python` v6). `check_repo.py` now fails on an unpinned action, a missing top-level
  `permissions:`, or a top-level write grant in any workflow under `.github/workflows/`.
- The README and the Claude Code marketplace description open with one canonical sentence. The
  README gains a release, CI and OpenSSF Scorecard badge, moves Install to the top, and adds
  "What it is not" and "Trust" sections. No plugin is renamed.
- Each Marketplace mirror README now opens with the action's description, a quick start copied
  from the in-tree `## Usage` example on `@v0` with how to pin a full commit SHA, and the exact
  `permissions:` it needs and why, before the distribution note. Every mirror also ships a
  `SECURITY.md` pointing at private vulnerability reporting on this repository.
  `publish_actions.py --check` asserts the new README head, the `SECURITY.md`, one shared branding
  color and a distinct icon per action.

## 0.9.0 — 2026-09-09

- Add framework-independent connection relationship proposals and manifest bindings, with per-edge
  evidence dependencies, separate unresolved connection identities, and explicit schema bindings
  that take precedence over directory grouping. Automatic client/import tracing remains unsupported.


### Changed

- Keep unresolved discovery answers reviewable while blocking acceptance, including answers relabeled
  as analysed with outstanding questions. Track supplemental-store finding evidence independently.
  Correct TypeScript escaped-line-continuation fingerprints and advance the normalizer to v2.

- Add a stdlib TypeScript syntax fingerprint with declaration selectors and explicit unsupported-
  syntax gaps. Proposal evidence now reconciles per field, activity and relationship; formatting,
  unrelated documentation and citation movement preserve supported analysis. Broad discovery still
  queues new code/configuration scope and blocks unreviewed acceptance/export. Removed or ambiguous
  evidence remains unresolved without discarding unaffected proposals.

- Add `--candidate` privacy collection, reconciliation and review. Proposed connection mappings now
  produce corrected observations before acceptance, with current-evidence validation and isolated
  preview artifacts. Candidate runs preserve accepted files and normal review outputs, require
  complete enrichment, and cannot seal or export.

- Privacy scan drift now compares structural facts independently of citations, file counts and
  classification lookup values. Accepted manifests can register scoped processing-code dependencies;
  changed evidence produces investigations with previous/current fingerprints, while baseline and
  taxonomy maintenance remain distinct from confirmed structural changes. Repeated scans preserve
  enrichment bound to the same source and baseline. Sealing recollects live structure, and export
  revalidates current evidence. Unreadable or oversized schema sources are explicit coverage gaps.

- Privacy review uses explicit decision IDs and concise decision summaries, leaving detailed
  rationale in evidence. Evidence-backed activities no longer need artificial confirmation questions;
  remaining questions identify their decision impact. Acceptance instructions and evidence links
  appear once rather than repeating for every group.

- Privacy review now separates a concise data map, a grouped human decision queue and a full
  evidence record. Shared reasoning and technical-field coverage are collapsed in review, processing
  activities remain distinct, questions name the evidence needed to resolve them, and structural
  errors defer privacy decisions until corrected.

- Privacy scans now require agent enrichment for queued fields, system processing and supplemental
  store coverage. A deterministic review gate checks proposal completeness, citation locations and
  taxonomy values, and renders proposals and coverage questions separately from accepted decisions.
  Completion distinguishes collected structure, incomplete enrichment, review readiness and acceptance.

## 0.8.1 — 2026-09-08

### Changed

- `privacy-datamap` now records established non-personal fields as compact collection-level names
  while retaining the complete cited schema in derived facts and the accepted lock. Validation and
  structure digests cover both representations, reconciliation carries unchanged decisions forward,
  and the Fides export removes non-personal branches, empty collections and empty datasets while
  repairing system references.
- The privacy scan workflow now analyzes its bounded proposal queue from repository context and
  presents personal, non-personal, ambiguous and special-category proposals for grouped
  collection-level approval.
- Drizzle extraction now retains fields following inline or block comments, and generic identifiers
  and state flags (`id`, `uuid`, `status`, `enabled`, `is_active`) require contextual proposals
  instead of being treated as globally non-personal.
- Bootstrap reconciliation now treats invalid manifests as having no accepted semantic baseline,
  runtime discovery excludes test and fixture paths, and a compact collection/family review report
  is emitted beside the detailed proposal cache.
- SQL migration replay now ignores Drizzle statement delimiters and inventory-neutral table
  constraints, while multiline check expressions remain constraint bodies instead of becoming
  fields. Replay limitations block coverage only for migration-only datastores; canonical-backed
  migrations remain historical observations without producing misleading current gaps. Validation
  directs accepted non-personal decisions into `non_personal_fields`.
- `privacy-datamap` can include object stores, queues, search indexes and third-party stores through
  a committed, evidence-backed supplemental datastore contract. Every field requires its own typed
  or payload citation; provider client calls alone never invent fields.
- Tracked Drizzle configuration now links static schema and migration-output paths across physical
  directories. The canonical schema remains current-state authority, generated SQL remains cited
  history, and unrelated stores are never merged from table-name overlap alone.

## 0.8.0 — 2026-09-07

### Changed

- `privacy-datamap` now normalizes file-shaped schema observations into logical current-state
  datastores, parses common Drizzle table declarations, prefers declarative schemas over migration
  history, and replays a documented safe SQL migration subset. Unsupported or conflicting
  structure is reported as coverage instead of becoming a guessed partial dataset.
- Privacy systems now require runtime or deployment evidence; package manifests alone no longer
  turn libraries and tooling packages into applications, and repositories without a confident
  runtime boundary receive one conservative root system.
- Privacy reconciliation can carry reviewed fields from file-derived identities to unique,
  evidence-supported logical identities, while surfacing ambiguous matches for review. Normalized
  key collisions fail before a manifest is written.

## 0.7.5 — 2026-09-07

### Changed

- The rationale for vendoring no framework catalogue, in `SECURITY.md` and `contract/README.md`,
  is stated generically: framework catalogues carry terms that forbid redistribution, and a
  vendored copy drifts the moment the framework moves. It no longer names one framework and its
  licence as the example.

## 0.7.4 — 2026-09-07

### Added

- Each action README is a full Marketplace listing: about, usage, examples, inputs, outputs,
  runner assumptions, versioning and where to get support, in the shape of the well-known
  actions people already read.
- The distribution check validates `branding.icon` against the 257 Feather icons GitHub accepts
  and `branding.color` against the nine Marketplace colors, so an unlisted value fails before a
  release instead of on the listing form.

## 0.7.3 — 2026-09-07

### Fixed

- The `noru-ci` and `noru-review` action descriptions fit the GitHub Marketplace limit of 125
  characters, which the listing form enforced and the distribution check now enforces first.
- The enforce action README has a copyable workflow example. The distribution check now
  requires the usage example in each action's own README, not just in the generated mirror
  banner, so an action can no longer be published without one.

## 0.7.2 — 2026-09-07

### Changed

- Copyable `uses:` examples reference the GitHub Marketplace repositories at the floating major
  tag (`noru-tech/noru-review-action@v0`, `noru-tech/noru-ci-action@v0`) instead of the in-tree
  path at an exact version, so documentation no longer goes stale between releases. The
  repository check rejects an in-tree path or an exact version in a copyable example.

## 0.7.1 — 2026-09-05

### Added

- The three GitHub Actions are published to the GitHub Marketplace as `noru-tech/noru-ci-action`,
  `noru-tech/noru-review-action` and `noru-tech/noru-enforce-action`. The `release` workflow
  mirrors each action and the toolkit it runs into its distribution repository on every tag, tags
  and releases it there, and is safe to re-run; `scripts/publish_actions.py --check` proves every
  action runs from that layout. The in-tree `uses:` paths keep working unchanged.

### Fixed

- `actions/enforce` locates the toolkit by walking up from its own directory instead of assuming
  it sits two levels below the suite, so the same runtime works from a root-level checkout.

## 0.7.0 — 2026-09-04

### Added

- `repo-enforcement` turns the suite's committed review artifacts into an optional GitHub merge
  boundary. It installs an always-running offline PR check, safely merges CODEOWNERS, supports
  strict and exact-fingerprint ratchet adoption, and plans/applies a dedicated repository ruleset
  through an expiring, state-bound confirmation flow.
- Every last-mile piece now declares generic CI validation, drift-check, and watch-path metadata.
  The released enforcement action consumes a generated registry, and repository checks reject any
  drift between that registry and the piece declarations.
- Read-only verification detects disabled or weakened rulesets, bypass actors, rebound check
  integrations, missing or changed workflow pins, absent CODEOWNERS protection, and inherited
  organization policy. GitHub administration remains separate from Noru publication.
- The ratchet baseline now has a derived worklist grouped by owner and piece plus exact-item
  inspection. The guided work command routes remediation through the owning piece, requires the
  stale acceptance to be removed in the same reviewed PR, and keeps post-merge Noru publication
  separate.

## 0.6.0 — 2026-09-04

### Added

- `privacy-datamap` now records accepted machine observations in a committed lock and reconciles
  later scans per field. Unchanged classifications carry forward, line movement is citation-only,
  exact additions remain deterministic, and only new or materially changed ambiguous fields enter
  the non-authoritative agent proposal queue.
- Pre-lock privacy manifests have an explicit migration path, and CI drift reports include the same
  granular reconciliation counts used by the agent workflow without invoking a model.

## 0.5.0 — 2026-09-03

### Added

- `/noru:review` performs deterministic branch triage, discovers the independently installed piece
  subset, runs selected local scans and validators without invoking a push, optionally prepares
  read-only diffs, and keeps unavailable and failed pieces visible in one partial-result report.
- `/noru:status` reports live blockers, control and evidence gaps, expiry, findings, accepted risks,
  Privacy Inbox work, special-category processing, assessments and due sign-offs using only the read
  tools exposed by `getMcpCapabilities`; missing scopes degrade only their section.
- The developer onboarding path now separates credential-free pull-request checks from reviewed,
  protected publication and calls out the current MCP/headless execution boundary.
- `/noru:doctor` warns when tracked code or workflows indicate multiple possible privacy data-map
  publishers or repeated source-slug declarations, reporting only signal type and `file:line`. Its
  regression fixture mirrors the Noru monorepo's current privacy-sync workflow so one workflow with
  several signals remains one publisher.
- The `noru-review` GitHub action and copyable pull-request template detect affected pieces, run one
  consolidated credential-free review, support warning and enforcement modes, and cannot expose a
  diff or push step even when a repository accidentally provides a Noru key.
- Marketplace documentation now exposes the executable compatibility contract—runtime, generated
  artifacts, scopes and write transport—and repository checks keep every independently installed
  plugin on the same credential-free MCP server declaration.

### Changed

- Diff plans are short-lived and bound to the target organization, MCP endpoint, repository
  provenance, piece version and required scopes as well as the exact manifest bytes. Push refreshes
  the connection identity and refuses a plan that has moved contexts.
- Codex marketplace metadata now names local and Noru read/write effects explicitly, and every
  default prompt states that it must not write to Noru.

- The `noru` hub now routes broad, read-only repository reviews across every shipped piece, cites
  the local signals behind its recommendations, and distinguishes relevant work from work that
  needs Noru, forge or user context.
- Repository checks now keep the hub's routing catalogue aligned with every `piece.json` and keep
  the copyable `noru-ci` action examples pinned to the current marketplace version.

## 0.4.1 — 2026-09-02

A publication-readiness and collector-correctness patch: both marketplace clients now receive
complete, valid plugin metadata, and repository scans agree with CI about which files exist and
whether an entry point actually ran.

### Fixed

**The `change-control` marketplace listing no longer ships placeholder copy.** Its Claude Code and
Codex manifests now describe the forge export, segregation-of-duties checks and reviewed Noru write;
`check_repo.py` rejects unfinished `TODO`, `TBD` and `CHANGE_ME` text in public marketplace metadata
so another placeholder cannot pass the release gate. The native Claude marketplace validation is
also documented as a separate pre-publication check. Codex manifests no longer declare the
unsupported `commands` field; the command files remain in their conventional root directories for
discovery, and the repository check rejects unsupported `commands` or `hooks` declarations.

**Every collector was one symlink away from passing without scanning anything.** Each script
decides whether to run `main()` by comparing `import.meta.url` against `process.argv[1]`, and the
two were compared raw. Node resolves `import.meta.url` to the realpath and percent-encodes it,
while `process.argv[1]` keeps the path as it was typed — so on macOS, where `/tmp` and `/var` are
symlinks to `/private/tmp` and `/private/var`, running a collector from a temporary directory made
the comparison false. `main()` then never ran: the script fell off the end and exited `0` having
printed nothing, written no derived facts and written no manifest. A CI job that scanned from such
a path passed. That is the one failure a compliance scanner must not have, because nothing in the
exit code or the log distinguishes it from a clean scan — the drift gate cannot fail on a manifest
that was never compared, and the absence of evidence reads as evidence of absence. A repository
path containing a space or a non-ASCII character broke the same comparison for a second,
independent reason: one side was encoded and the other was not.

Both sides are now reduced to one form before being compared. A `process.argv[1]` that is not a
path at all — `node -e`, or the module being imported by another script — is treated as "not
invoked directly" rather than as an error. This lands in all 31 entry points, not only the
collectors: every piece's `collect.mjs`, `diff.mjs` and `push.mjs`, the two `change-control`
exporters, `noru`'s `doctor.mjs` and `context.mjs`, and the three templates under
`scripts/templates/` that a scaffolded piece inherits — fixing the collectors alone would have left
the same silent pass in every `:push` and every scaffolded piece.

**`privacy-datamap` scans the files git tracks, not the files on disk.** The collector walked the
working tree behind a fixed list of directory names, so anything a project ignores for its own
reasons — worktrees, scratch checkouts, unpacked archives, generated fixtures — was mapped as
though it were source. CI scans an `actions/checkout` and a developer scans a working tree, so the
two disagreed permanently: the committed manifest could match one environment or the other and
never both, and every extra dataset was keyed off a path that is not in the repository at all. The
file list now comes from `git ls-files`, which is the set CI checks out and which honours
`.gitignore`, `.git/info/exclude` and the user's global excludes without this collector
reimplementing any of them. A tracked file that an ignore rule also matches stays in scope; an
index entry that is not on disk (a sparse checkout, a pending deletion) does not, and neither does
a schema file that has been written but not yet staged — it is not in the checkout either, and
mapping it would put the same disagreement back in a smaller form. `vendor/`, `dist/` and the rest
of the built-in list stay excluded even when committed.

Scanning a directory that is not a work tree still reads the disk, because an exported tarball is a
legitimate thing to scan — but the scan now says which of the two questions it answered, in the
summary and as `coverage.enumerated_by` in the derived facts. It is deliberately outside
`derived_digest`: the same files enumerated two ways are the same repository, so an export and a
checkout of one commit do not read as drift.

**A Drizzle schema was invisible and unreported.** There is no Drizzle parser — the README is
honest about the five formats that are read — but there was no *marker* either, so the coverage
check that exists to catch exactly this reported nothing and the build stayed green. A repository
whose records are defined in `pgTable(...)` produced an empty data map, and an empty data map and a
repository with no personal data in it are the same file. `pgTable(`, `mysqlTable(` and
`sqliteTable(` now raise a coverage candidate, which is exit `6` where nothing else parsed.

**`ai-inventory` and `iac-scan` scan the files git tracks, not the files on disk.** The same defect
as above, in the two other collectors that walked the working tree, and in
`scripts/templates/collect.mjs.tmpl` — which is where all three got it. Each filtered its traversal
through its own fixed list of directory names, so any directory a project ignores for its own
reasons was read as though it were source, and a scan on a working tree and a scan on an
`actions/checkout` disagreed permanently. Both now enumerate with `git ls-files`, lstat-filtered to
regular files so sparse-checkout entries, symlinks and submodule gitlinks drop out, with the
built-in directory list still applied on top; a directory with no git still reads the disk, and the
scan reports which of the two it did as `coverage.enumerated_by` and in the summary, outside
`derived_digest` in both pieces.

What each was getting wrong is worth stating separately, because the consequence differs. In
`ai-inventory`, every ignored copy of the tree contributed its own provider refs, model ids and
Article 50 trigger sites, so the inventory cited call sites that are on one machine only — and a
disclosure gap attributed to a path nobody else has is a finding no one can act on. In `iac-scan` it
is sharper still: a finding is keyed on the check and the **file** it fired against, so an ignored
copy did not double a count, it opened a *distinct* finding against a resource at a path that is not
in the repository, which the piece then pushed to Noru and which nobody could close by editing
anything.

**A piece scaffolded from the template hashed its own version into `derived_digest`.** The template
kept `digestOf` as a hash of the whole derived object, while every shipped collector excludes
`generated_by` from it. A new piece therefore started with the bug that was fixed everywhere else:
bump the plugin version and every committed manifest reports drift, in repositories where nothing
has moved. `generated_by` and `coverage` are both excluded now, and
`test_scaffold_template_scans_what_ci_checks_out` stamps the template and asserts it — the existing
`test_digest_ignores_the_collectors_own_version` covers every plugin but cannot reach a template.

### Upgrading

**If a scan of yours has ever produced no output, re-run it.** A collector invoked through a
symlinked path — most easily a `/tmp` or `/var` working directory on macOS — reported success
without writing anything, so any green build whose scan step printed nothing was not a passing
scan. Nothing needs re-pinning and no manifest changes because of this fix; the scans that were
already running are unaffected.

**Re-run `:scan` on any repository whose working tree holds ignored copies of its own schema.** The
file list changed, so `derived_digest` changes with it and the committed manifest reports drift
once. What comes back is smaller and describes the repository rather than the machine it was
scanned on. **A build that passed before can now fail with exit `6`** on a repository whose only
schema is Drizzle: that map was empty before and is now reported as the blind spot it always was.

**Re-run `:scan` for `ai-inventory` and `iac-scan` on any repository whose working tree holds
ignored copies of itself.** The file list changed, so `derived_digest` changes with it and the
committed manifest reports drift once; re-scan, review what is left, and commit. For `iac-scan`,
findings that were only ever raised against an ignored copy will stop reproducing and
`:diff` will plan to close them — that is the correct outcome, and the reason it is worth reading
the close list rather than approving it blind.

## 0.4.0 — 2026-08-30

A ninth piece, a policy gate, and the first release in which this repository runs its own gates.
Nothing here forces a re-scan: the hashed input to `derived_digest` is unchanged from 0.3.0, and
every schema change is a new file rather than a new field on an existing one.

### Upgrading

**Move the CI examples to `noru-ci@v0.4.0`.** Unlike the 0.3.0 bump this one is safe to defer.
Manifests written by 0.4.0 plugins still validate against v0.3.0's collectors for the eight pieces
that existed then, so a stale pin costs you the new checks rather than giving you a permanent
failure. `change-control` is the exception: it is new, and the old action does not know it.

**One build that passed before can now fail: exit 6, on a repository whose schema `privacy-datamap`
cannot parse.** If your records are defined only in Mongoose, ActiveRecord or another of the nine
shapes the collector finds a marker for but cannot read, the empty map it used to produce is now a
broken gate rather than a clean pass — and `--mode warn` does not suppress it, because a check that
saw nothing has no finding to warn about. Annotate what it found, or exclude the path.

**The policy gate is opt-in and ships no default policy.** With no `.noru/privacy-baseline.yml` the
step reports `skipped`, never `pass`, and gates nothing until you commit one.

### Added

- `evidence-push` verifies uploaded artifacts end to end. Before sending, `push.mjs` recomputes the
  SHA-256 of the bytes on disk and refuses the upload if the manifest's `sha256` no longer matches —
  a file edited after `:scan` is caught rather than silently pushed. It sends that digest as
  `expectedDigest`, which Noru rejects with `400 DIGEST_MISMATCH` if the bytes it received disagree,
  and on success compares the digest Noru computed over what it stored against the digest sent.
  A push now fails loudly rather than quietly storing an artifact that is not the one on disk.

  No manifest change is required: `sha256` was already a required field on every upload. What is new
  is that nothing trusts the stamp — it is recomputed on both sides of the transfer.

  Servers that do not yet return an `integrity` block are treated as older deployments, not as
  failures; only a *different* digest fails the push.

**A privacy policy gate.** The drift gate asks whether anybody looked at a schema change; it never
asked whether the answer was allowed to be yes. `.noru/privacy-baseline.yml` is the agreed taxonomy
— permitted categories, purposes and subjects, combinations forbidden only in combination, and
categories confined to one store — and `scripts/check_policy.py` evaluates a manifest against it as
a fourth offline CI step, exiting **7**. Noru holds the truth; the committed file is a floor pinned
from it so the gate runs with no credential on a fork pull request. No baseline is reported as
`skipped`, never `pass`: this ships no default policy.

**`--base-ref` and `--gate-on-new`.** A policy finding now says whether *this* branch introduced it,
by comparing the committed manifest against the one at the merge base. A team with a backlog can
gate on what it is adding while it burns the rest down. A delta that cannot be computed — a
`depth: 1` clone — is reported and gates everything, because failing open would quietly disable the
gate on most CI configurations.

**A coverage assertion.** `privacy-datamap` reads five schema formats, and a repository whose schema
lives only in Mongoose or ActiveRecord produced an empty map that every check passed cleanly. The
collector now looks for the marker that says "a schema is defined here" in the nine shapes it cannot
parse. Parsed nothing while finding one is exit **6** — a broken gate, which warn mode does not
suppress. Parsed something and still missed something is advisory.

**`change-control`, the ninth piece.** Who wrote each change, who approved it, who merged it, who
deployed it, for one window — with the branch protection that was supposed to keep those apart. Its
manifest **records** what happened rather than asserting it was correct: a self-approved change is a
fact, and what the validator refuses is an *unowned* one. It also names what a conventional
change-management control cannot see — an agent wrote the change and the only approver was the person
who ran the agent.

Because who approved a pull request is a forge setting rather than a file, the credentialed half is a
separate exporter (`scripts/export/{github,gitlab}.mjs`) and the collector stays offline, exactly as
`review-signoff` reads its review queue. On a fork pull request there is no token, so CI mode reports
the piece as `skipped`.

### Fixed

**The coverage check no longer fires on a schema that describes a format.** Running it against this
repository matched all ten files in `contract/`, none of which holds personal data. The JSON Schema
and Zod markers are gone: a marker earns its place when it means "a stored record is defined here",
not merely "a shape is described here". A check that fires on every repository with a schema
directory is one somebody turns off.

**An unreadable forge setting is no longer reported as a false one.** GitHub and GitLab both answer
404 for a branch with no protection *and* for a token that may not ask. The exporters were mapping
both to `protected: false`, which states something untrue where the honest answer is "nobody here
could find out"; they now omit the fields instead.

**`check_repo.py` rejects YAML 1.1 boolean words in a manifest.** `verification.md` had carried the
loader divergence as an open gap with the note "no fixture is written that way" — and then one was:
`change-control` named an approval's date field `on`, which PyYAML reads as the boolean key `True`
and the bundled loader reads as the string `"on"`. Every local run passed; the CI matrix caught it.
The field is now `reviewed_on`, and a bare `yes`/`no`/`on`/`off`/`y`/`n` used as a key or an
unquoted value is a build failure anywhere the two loaders both read. GitHub Actions workflows are
exempt, because `on:` is GitHub's own required syntax.

**A 403 on an optional read no longer kills an export.** Found on the first live API call this
repository made: GitHub answers `403 Resource not accessible by integration` — not 404 — when a
token may not read branch protection, which is exactly what the Actions token gets. The optional
probes now tolerate it and say which of the two happened; a 403 on the pull requests themselves
still fails, because an export missing those is not an export. The exporters' HTTP layer is now
covered by a test against a stdlib server, which is how this would have been caught.

### Dogfooding

[`.github/workflows/compliance.yml`](./.github/workflows/compliance.yml) runs this repository's own
gates and is the worked example a customer copies. What this repository can and cannot honestly
dogfood is written into it, including the one that does not work: `ai-inventory` reports nine
providers here because this repository's source *is* a detector and the collector matches its own
pattern tables. That is in [`docs/verification.md`](./docs/verification.md) under Known gaps.

## 0.3.0 — 2026-08-28

Two changes here alter behaviour users can see, and both are safe to take together.

### Upgrading

**Re-run `:scan` once and commit the new `derived_digest`.** The hashed input changed, so every
piece reports drift on a manifest that was accurate a moment earlier. Nothing is wrong with those
manifests; confirm nothing else moved and commit.

**Move your CI pin to `@v0.3.0`.** `noru-ci@v0.2.0` runs `0.2.0`'s collectors, which still hash
`generated_by`, so pinning the old action against manifests written by `0.3.0` plugins produces a
digest that can never match — a permanent exit `3` reporting drift where there is none. The examples
in the README and in [`docs/ci-mode.md`](./docs/ci-mode.md) move with this release for the same
reason.

### A note on versions

Each collector's `VERSION` tracks the release again, after being pinned at `0.1.0` through `0.2.0`
because it was part of the derived digest. It is not any more, so `generated_by` in a manifest now
says which release wrote it and costs nothing.

### Changed

- `privacy-datamap`'s push is now declared **`server_upsert` keyed on `slug`**, and the
  `idempotency.gap` is gone (#15). The behaviour was always an upsert — everything the manifest
  names is created or updated in place on its `fides_key`, and anything it no longer names is
  soft-archived rather than deleted — but only "identical content is a no-op" was documented, and
  requirement 4 wants a citation a reader can open, not a claim about code they cannot see. The
  behaviour is now published in the `Idempotency/Upsert Behavior` section of
  `https://api.noru.tech/llms.txt`, so the stronger claim is provable.

  This makes it the first piece here whose push is both `single_call` and `server_upsert` — the
  shape `contract/README.md` requirement 4 describes and has until now admitted no piece achieved.

  The piece README gains the two consequences that follow from replace-not-merge, because they are
  the ones that bite: dropping a table removes it from the map (intended, but a partial scan pushed
  over a good one will archive what it failed to find), and `fides_key` is half the upsert key, so
  renaming one archives the old record rather than renaming it.

### Fixed

- `piece.json` and `diff.mjs` each carried the operation's idempotency and nothing compared them.
  They disagreed the moment the declaration moved to `server_upsert` and the plan kept emitting
  `server_dedupe`. The plan is what a human reads before confirming a write, so a plan that
  misstates how the write settles is worse than one that says nothing. `test_idempotency.py` now
  asserts the two agree.

- **The collector's own version is no longer part of the derived digest** (#17). `generated_by` was
  inside the object every `digestOf()` hashes, so bumping a plugin changed the digest of every
  repository that had already run `:scan` — a plugin upgrade was indistinguishable from a schema
  change, reporting drift where nothing drifted and failing CI mode with exit `3` on upgrade day.
  It stays in the derived facts and in the manifest as provenance; it is simply not hashed. The
  digest answers one question — has the repository changed? — and the version of the tool that read
  it is not a fact about the repository.

  **Breaking, once.** Every digest changes with this release, because the hashed input changed.
  On upgrading, each piece will report drift on a manifest that was accurate a moment earlier.
  Re-run `:scan`, confirm nothing else moved, and commit the new `derived_digest`. This is the last
  time a version bump will do that, which is the point of the change.

  Asserted for all seven collectors rather than the one it was found in, since they carry a
  byte-identical `digestOf()` and fixing one is not fixing the property. The test also checks that
  an absent `generated_by` hashes the same as a present one, so the exclusion cannot be
  inconsistent.

  This also removes the reason the `0.2.0` release pinned every collector's `VERSION` constant at
  `0.1.0` while the distribution moved to `0.2.0`. Bumping it is now free, and can happen whenever
  the next release does.

## 0.2.0 — 2026-08-27

The release that adds `audit-pack`, `iac-scan`, `governance-records`, `review-signoff` and
`privacy-datamap`, and CI mode. The first release with a tag: `0.1.0` was published to the
marketplace but never tagged, which is why `noru-ci@v0.2.0` in the README and in
[`docs/ci-mode.md`](./docs/ci-mode.md) resolves for the first time here.

### A note on versions

The plugin manifests, the marketplace entries and the skills move to `0.2.0`. The `VERSION`
constant inside each collector deliberately **stays at `0.1.0`**.

Those are two different things. The first is what you install. The second is stamped into every
manifest as `generated_by: <piece>@<version>` and is part of the derived digest, so bumping it would
change the digest of every repository that has already run `:scan` — making a plugin upgrade
indistinguishable from a schema change, reporting drift where nothing drifted, and failing CI mode
with exit `3` for every user on upgrade day. That the two are entangled at all is a design problem
rather than a policy, and it is tracked in #17.

### Added

- `privacy-datamap` carries over `references/classification-guide.md` from
  `noru-tech/privacy-taxonomy` — the last thing in that repository the new piece still needed. The
  skill and the `:scan` command had been pointing at it since it was written; the file was not
  there. Every one of the 68 taxonomy keys it recommends was checked against the vendored snapshot
  before it landed, since a guide that suggests a key the validator rejects is worse than no guide.

  Rewritten for where it now sits: `classification.json` holds the names that mean the same thing in
  every schema and the collector applies it mechanically, so the guide is only for the judgement
  half — the names that need context (`name`, `id`, `role`, `title`, `notes`), the `data_use` and
  `data_subjects` the collector cannot know, and where Article 9 data arrives without looking like
  it (a free-text `reason` on a leave request, a `tags` array on a membership row).
- `scripts/check_repo.py` fails when a piece's prose points at a `references/` file that does not
  exist. The skill and the commands are instructions an agent follows literally: a missing guide
  sends it looking, and the likeliest outcome is that it classifies without the guidance and never
  mentions it could not find the file. This is how the gap above went unnoticed through three
  changes.
- `privacy-datamap` renders `.fides/datamap.yml`, the deliverable declared in its `outputs[]`, and
  gets its skill and commands. The export is gated the way `audit-pack` gates its bundle: only ever
  written from a manifest whose `derived_digest` matches the repository as it stands right now. A
  Fides file that looks authoritative and describes a schema that has moved on is worse than no
  file, because nobody re-reads one that already exists.

  The projection to plain Fideslang now lives in one place, `scripts/lib/fides.mjs`, used by both
  the renderer and the plan builder — so the export and the payload `ingestDatamap` receives are the
  same content by construction rather than by discipline, and a test asserts it. Built separately
  they would drift, and the failure would be silent: a data map handed to an auditor saying
  something different from the one in the compliance record.

  **Fixed: `structure_digest` was reaching Noru.** Adding it to the manifest in the previous change
  put it on the wire too, because the leak check was a denylist of the three review fields that
  existed when it was written. It is now an allowlist taken from Fideslang's own resource model — an
  external vocabulary this piece cannot quietly grow — so the next review field is caught by what
  the wire looks like rather than by somebody remembering two places. Both directions are
  mutation-tested.
- `privacy-datamap` puts the **fourth expiry anchor** to work — the one added to
  `contract/README.md` in this same release and documented there as unused. Every collection now
  carries a `structure_digest`: a hash of its field *names*, not their categories, so resolving a
  classification keeps the signature and adding, removing or renaming a column breaks it. The
  validator recomputes it rather than trusting the stamp, so editing the fields and editing the
  digest by hand fail the same check.

  That anchor settles a question the other pieces each had to answer differently. `expires_at` is
  now required and measured from `decided_at` — the plain reading, "how long since a person last
  looked" — which is honest here and is not elsewhere: the objection to `decided_at` is that a late
  signature extends what a claim covers, and here it cannot, because the coverage is pinned by
  digest rather than by date. A signature cannot outlive the structure it was given for. Ordinary
  data may stand for 365 days, GDPR Article 9 and Article 10 data for 183.

  `--as-of=YYYY-MM-DD` turns an already-expired claim into an error, matching `review-signoff` and
  `iac-scan`. Nothing reads the clock by itself, so the validator stays deterministic.

  Five new invalid fixtures, and a cross-language test: the digest has a JavaScript implementation
  in the collector and a Python one in the validator, which is exactly the pair that silently
  diverges. If they ever disagree, every collection reads as "changed shape since it was signed"
  for ever and re-running `:scan` does not help — so the agreement is asserted directly, and
  mutation-tested by changing one side's separator.
- `privacy-datamap` — the collector, the manifest shape and the validator. It reads SQL DDL, Prisma,
  Django/SQLAlchemy models, protobuf and GraphQL SDL into datasets, collections and fields, each
  carrying the `file:line` that produced it. The README lists what it does *not* read yet
  (OpenAPI, TypeORM, Mongoose, ActiveRecord, Ecto, GORM, TS/Zod DTOs), because an empty data map
  from an unsupported format looks exactly like a repository with no personal data in it.

  **Structure is derived, meaning is judged.** That a column named `email` exists at
  `db/schema.sql:12` is a parse; what it means is a lookup or a judgement. The collector classifies
  only by exact match against a bundled table of 107 rules whose every value was checked against
  the vendored taxonomy, and raises everything else as `needs_review: true` rather than inferring.
  That is what lets a collector whose job is classification be deterministic, and a manifest
  carrying an unresolved flag cannot be pushed — a confidently wrong data category is worse than a
  gap, because the gap gets reviewed and the wrong answer gets signed.

  The claim unit is the **collection**: one interpretation block per table rather than per column,
  because five hundred blocks on a five-hundred-column schema is a form nobody fills in. Special
  category data (GDPR Article 9, and Article 10 criminal-offence data) is collected into its own
  list so the highest-risk thing in the map is never something a reviewer has to go looking for.

  The validator checks every `data_categories`, `data_use` and `data_subjects` value against the
  vendored Fideslang snapshot with did-you-mean hints, requires a citation and an interpretation on
  every claim, and rejects a `dataset_references` entry naming a dataset the manifest does not
  define — a dangling edge in the map, which would otherwise render as a system reading from a
  store nothing describes.

  Nineteen collector assertions, each mutation-tested: making the classifier guess, shifting a
  citation by one line, letting the collector overwrite a reviewed manifest, and dropping the
  special-category flag are all caught.
- `privacy-datamap` — the piece skeleton, its declaration and its push. Supersedes
  [`noru-tech/privacy-taxonomy`](https://github.com/noru-tech/privacy-taxonomy), whose skill name it
  keeps, so `/privacy-datamap` and "generate a Fides data map for this repo" go on working; the
  plugin name and the install path change. **It collects nothing yet** — the collector and the
  manifest schema land next, and the valid fixture still carries the scaffold's generic shape.

  What is real is the push, and it is the first one in this repository that requirement 4 describes
  literally: `mode: single_call`, one operation, `ingestDatamap`, carrying `slug` + `commitSha` +
  `branch`. Nothing to fan out over — the tool takes the whole data map for a source, so a
  repository with four hundred fields is one write.

  Its idempotency is declared `server_dedupe`, not `server_upsert`, and the gap is written down.
  The published tool description says "identical content is a no-op", which covers re-running CI on
  an unchanged repository. It does not say what happens when the same slug is pushed with *changed*
  content, which is the ordinary case, and `llms.txt` documents no datamap endpoint and no
  idempotency rule for one. So `:diff` reads `getPrivacyDataMap` and `listPrivacyDatasets` first and
  reports the change set rather than asserting what the server will do with it.

  The piece's own bookkeeping — `refs`, `interpretation`, `needs_review` — is stripped before
  anything is sent: it is how a human reviews the manifest in a pull request, and a Fides manifest
  carrying it is one no other Fides tool can read. The payload is hashed over a key-sorted
  canonical form, because a JSON object is not guaranteed to come back with its key order intact and
  hashing the unsorted form would make every second run look like a change.

  Its idempotency test asserts the single call, the argument names taken from the published tool
  schema, the provenance, and that a second run is a no-op. Two further assertions — that no
  bookkeeping reaches the wire, and that key order alone is not a change — **report themselves
  skipped**, because the fixture has no collections yet and they would otherwise pass whether or not
  the code did anything. They activate on their own once the schema and fixture carry real content.
- `audit-pack` — `:scan` / `:diff` / `:push`. Assembles what an auditor asks for, for one framework
  over one window: the controls in scope with what is expected of each and what is actually linked,
  the local artifacts an integration cannot reach, the other pieces' committed manifests, and a
  workpaper per control. Draws a **reproducible** sample seeded from the population file's own
  digest, so anyone holding that file can redraw it; enforces a floor on sample size for the
  population it came from. The rendered pack under `.noru/audit-pack/` is a local deliverable and is
  only ever built from a manifest that validated against the same repository state; what lands in
  Noru is the tested conclusion for each control, one workpaper to one record to one control.
- `iac-scan` — `:scan` / `:diff` / `:push`. Reads Terraform, CloudFormation, Kubernetes and
  pipeline configuration and proposes a security finding for each bundled rule that fires, keyed on
  the rule and the resource rather than the line so moving a block is not a new problem. Lands
  through the documented idempotent upsert on `(source, externalId)` — the first piece with no
  client-side probe anywhere — and **closes** the findings whose rules no longer fire with the same
  call, scoped to the repository's own slug so two repositories under one source cannot close each
  other's work. Records a citation and never a copy: one rule fires on lines that hold credentials,
  so no matched text reaches the manifest.
- `contract/audit-pack.schema.json`, `contract/iac-scan.schema.json`.
- `getOrganizationRisks` and `getSecurityFindings` added to the published-tool list in
  `contract/piece.schema.json`, checked against the tool list the MCP server publishes.
- `outputs[]` in `contract/piece.schema.json` — the optional declaration of what a piece renders
  for a human *besides* the manifest: the path, what it is for, why it is not the manifest, and the
  assertion that it is only ever rendered from a manifest that validated against the repository
  state it describes. `audit-pack` declares its bundle under `.noru/audit-pack/` there. This closes
  the gap `contract/README.md` had already written down under "what `:push` means for a piece that
  assembles" — a produced artifact was undeclared, so nothing could check it. `check_item_2` now
  requires every declared path to appear in the piece README and to not be the manifest itself; a
  deliverable that is written into someone else's repository at run time cannot be opened from
  here, but the declaration drifting away from the documentation can be caught, and that is the
  failure that actually happens.
- `getPrivacyDataMap`, `listPrivacyDatasets` and `ingestDatamap` added to the published-tool list in
  `contract/piece.schema.json`, each confirmed against the tool list the MCP server publishes rather
  than from memory. `getPrivacyTaxonomy` was already listed.
- A fourth expiry anchor in `contract/README.md`, documented and not yet used: a claim *about a
  structure* the collector already digests may carry that digest beside its dates and lapse when
  the structure changes, not only when the calendar says so. Stronger than a date, because signing
  again renews a date and cannot renew a digest.
- `contract/README.md` now says where the line between a bundled **vocabulary** (required by
  requirement 3) and a bundled **catalogue** (forbidden by requirement 9) falls, because
  `ai-inventory` ships 85 vendored Fideslang categories and the distinction was folklore. The test
  is whether the file says what someone must do. Where Noru publishes the same vocabulary, the
  bundled copy is the offline floor and Noru is the truth.
- `governance-records` — `:scan` / `:diff` / `:push`. Reads the governance documents a repository
  already holds (minutes, ISMS scope, statement of applicability, internal audit plan, report and
  checklist, finding records, corrective action plans), extracts who was present, what was decided
  and what was assigned to whom with a `file:line` citation for every fact, and files each record as
  attributed evidence over MCP against the expectations Noru says are unmet. Writes no policy text:
  Noru already owns the authoring half of governance.
- `review-signoff` — `:scan` / `:diff` / `:push`. The recurring "a human attests to machine output"
  pattern — access reviews, rule reviews, hardening baselines, asset reconciliation, physical access,
  vendor security reviews. Hashes the export that was reviewed, reconciles confirmed against
  exceptions, and lands a named, dated sign-off whose expiry is set on the evidence record itself.
  Its queue has two halves: expectations with nothing linked, and sign-offs Noru reports as expiring
  or expired.
- `contract/governance-records.schema.json`, `contract/review-signoff.schema.json`.
- **CI mode.** `scripts/ci_check.py` runs any piece headless — `scan → validate → expiry`, and
  optionally `diff → push` — driven entirely by that piece's `piece.json`, so a piece scaffolded
  tomorrow works with no change to the orchestrator. Two conditions fail a build and **both are
  computed from the repository and a calendar, with no network and no credential**, so the checks
  work on a pull request from a fork: the committed manifest no longer matching the repository
  (exit `3`, with a readable account of what the collector found that the manifest names nowhere),
  and an interpretation whose expiry has passed or that is outside the review cadence the pipeline
  declared (exit `4`). Documented exit codes distinguish each condition from a tooling failure, and
  `--mode=warn` reports the identical findings without failing, so a team can adopt it before
  gating on it. `--output=json --quiet` throughout; no TTY.
- `scripts/check_expiry.py` — the expiry half on its own, over a manifest or a validated document.
  Reports `expired`, `cadence`, `expiring`, `unbounded` and `unparsable`, and compares a
  record-level expiry (`expiry_date`) the same way it compares `interpretation.expires_at`.
- `.github/actions/noru-ci` — the published GitHub Action wrapping it, with a job summary, outputs
  for `status` / `exit-code` / `drift` / `expired`, and `require-yaml-loader` so a runner image that
  changes which YAML parser is importable fails the build instead of quietly switching parser under
  a compliance gate. It installs nothing. [`docs/ci-mode.md`](./docs/ci-mode.md) documents the exit
  codes, warn-only adoption, the opt-in push job, and the GitLab and plain-shell recipes for anyone
  not on GitHub.
- `scripts/test_ci_mode.py` — constructs both failure conditions in a throwaway repository and
  asserts each one really fails with its own exit code and message, that they are distinguishable
  when both fire, that warn-only reports the same findings and exits `0`, that a check which could
  not run is never reported as a pass, and that `NORU_API_KEY` never reaches a step that does not
  push. Runs in CI under both YAML loaders and against a freshly scaffolded piece.
- The `ci` workflow dogfoods the action on this repository: it gates a repository whose manifest is
  true, then asserts the drift gate fails with exit `3`, warn-only mode does not, and an expired
  interpretation fails with exit `4`.
- `review-signoff`'s validator takes `--as-of=YYYY-MM-DD`, which turns an already-expired sign-off
  into an error. Nothing in any validator reads the clock by itself, so this stays deterministic and
  the check is explicit where it belongs — in CI, or before a release.
- `ai-inventory` now detects **EU AI Act Article 50 triggers and whether the disclosure or content
  marking each one requires is actually present in the code**. Detecting that a system qualifies was
  never the useful half. The check reports `present` (the notice or mark is emitted from the same
  file as the model call), `unclear` (something disclosure-shaped exists but nothing ties it to this
  surface) or `absent`, and an `absent` finding must record `searched` — where the check looked —
  because a notice rendered by a design system, a CMS, a mobile client or another repository is
  invisible to a repository scan.
- `ai-inventory` screens for seven of the eight Article 5(1) prohibited practices and reports which
  practices it screened even when it finds nothing, so that "the screen ran and found nothing" is
  distinguishable from silence. The collector never writes `determination: indicated`: a pattern
  match proposes `needs_legal_review` with `needs_review: true`, and only a person decides.
- `scripts/test_collectors.py` — a new gate asserting what the collectors actually detect, rather
  than only that they are deterministic, offline and contract-clean. It runs the real collector over
  purpose-built repositories and pins each disclosure state, the marking-is-not-a-label rule, the
  emotion-recognition-is-biometric rule, and the collector's refusal to assert. Wired into `ci` and
  `release`.

### Changed

- The Fideslang snapshot is now **canonical in one place**, `contract/lib/taxonomy/`, alongside
  `yaml_mini.py` and for the same reason. `ai-inventory` keeps its verbatim copy of
  `data_categories.json` — an installed plugin cannot read a file from outside its own directory —
  and `scripts/check_vendored_lib.py` grew a third arm that fails the build if a copy drifts,
  is missing, or is declared with no canonical to copy from. `--fix` re-copies it.

  The arm is driven by each piece's own `validator.vocabulary` list rather than by a table kept in
  the checker, so declaring the file is what opts a piece into the check and a piece vendors only
  the vocabulary its validator actually loads. `ai-inventory` loads data categories and nothing
  else, so that is all it carries.

  `data_uses.json` (56 entries) and `data_subjects.json` (15) join the canonical directory although
  no piece loads them yet. The refresh recipe regenerates all three from one upstream revision in
  one pass, and a snapshot that holds only what today's pieces happen to need is a snapshot that
  needs a second procedure the moment one of them needs more. The `Used by` column in
  `contract/lib/taxonomy/SOURCE.md` says which are live.

  Two refresh recipes existed for this same pinned upstream commit, one here and one in
  `noru-tech/privacy-taxonomy`, and they had already diverged in wording. There is one now.
- `contract/README.md` now records what `:push` means for a piece that **assembles** rather than
  collects — the artifact stays local and the judgements inside it land — along with two gaps the
  first such piece exposed: a read-only piece cannot satisfy a mandatory `push`, and a piece that
  produces an output for a human has nowhere to declare it. It also records that expiry now has
  three different **anchors** in use (a declared cadence, the day the world was observed, and the end
  of the period a conclusion covers), and that a new piece should say which anchor it uses before it
  says how long the window is.
- `scripts/check_repo.py`, `scripts/test_collectors.py` and `scripts/test_idempotency.py` cover
  both new pieces. The collector tests assert the two claims each piece rests on: that `iac-scan`
  never writes a matched line anywhere, and that following `audit-pack`'s written redraw recipe
  reproduces its sample exactly.
- `tests/fixture-repo/` gained infrastructure and pipeline configuration, a change-ticket population
  to sample, and a queue snapshot for each new piece.
- `contract/README.md` — requirement 8 now spells out the two ways a claim may satisfy the expiry
  rule, after building a piece at each end of it.
- `scripts/test_idempotency.py` enumerates pieces from disk and **fails** when a piece has no
  idempotency test registered, instead of quietly covering a subset while reporting "every piece".
  Its summary line now names the pieces it actually exercised.
- `scripts/check_repo.py` — vocabulary/schema sync entries for both new pieces, and a `keys`
  comparison mode that pins the *declaration order* of the `ai-inventory` finding categories against
  the vocabulary, because that order is meaning rather than formatting.

### Changed — `ai-inventory` findings (breaking to the manifest format)

- **`classifications[]` is replaced by `findings`**, an ordered block of four distinct categories:
  `prohibited_practices`, `transparency_obligations`, `role_and_risk`, `standards_alignment`. A
  manifest that writes them in another order is a validator error. The order is the substance: the
  first two are already enforceable, the third serves a later date, and a reader acts on what they
  read first. A `.noru/ai-inventory.yml` written before this change will not validate; re-run
  `:scan` against the new schema.
- Article 5 findings carry the practice, its point of Article 5(1), a determination, and an `action`
  — required unless the determination is `no_indication`, because a prohibition that produces a row
  in a table and no instruction has failed at the only thing it was for. Article 5 findings and
  missing Article 50 disclosures are lifted above everything else in `:scan`, `:diff` and validator
  output, and carried in `--output=json` under `alerts` so CI can fail on them.
- `role_and_risk` requires `enforceable_from`, the date the obligations that follow from the tier
  start to apply, so a finding serving a future deadline cannot be presented as one due today. It
  also carries the article driving the role and the article driving the tier, an Annex III screen,
  and the Article 6(3) assessment where the conclusion is not-high-risk — including the profiling
  answer, which the validator gates on: Article 6(3) does not permit that conclusion for a system
  that performs profiling of natural persons.
- The tier vocabulary drops `limited_risk` and `minimal_risk`. They are commentary shorthand rather
  than terms of the Regulation, and the transparency duties they usually stand for now have their
  own category. `prohibited` is gone from the tier list for the same reason.

### Fixed

- **The bundled YAML loader no longer truncates prose containing a `#`.** It stripped comments line
  by line before assembling a block scalar, so a `#` preceded by a space ended the line even inside
  a `>` or `|` block: a rationale reading `tracked in ticket #4412 until the rollout completes`
  loaded as `tracked in ticket rollout completes` on any machine without PyYAML, and intact on one
  with it. Nothing downstream could detect it — the manifest still validated and the sentence still
  read as a complete one. Issue numbers, `C#` and a `#` in a URL fragment all hit it.

  Block scalars are now resolved while the document is still raw text, where their extent is
  knowable, so their content escapes comment stripping entirely. The rest of the construct came with
  it: indentation is detected from the first content line, folding respects blank and more-indented
  lines, and the chomping (`-`, `+`) and explicit-indentation indicators are honoured in either
  order. Checked against PyYAML 6.0.3 over 660 block-scalar documents and every manifest and fixture
  in the repository.

- **A piece's identity no longer depends on which YAML loader parsed its manifest.** The two
  loaders a validator may use — PyYAML where it is importable, the bundled fallback otherwise —
  disagreed on the whitespace inside a folded (`>`) block scalar, so the same manifest produced two
  different plans depending on the machine: push from a laptop without PyYAML, push again from CI
  with it, and the second push filed a duplicate instead of skipping.

  This was first fixed in each piece, by normalising every manifest-sourced free-text field before
  it reached a rendered body, a content digest or a planned argument. It is now fixed in the loader
  instead, and the normalisation is gone: the bundled fallback reads a block scalar exactly as
  PyYAML does, so there is nothing left for the pieces to defend themselves against. The pieces
  render manifest prose as written again — a `|` block keeps its line breaks in an evidence body
  rather than being flattened to one line.

  `scripts/test_idempotency.py::test_loader_independence` no longer simulates the difference by
  re-spacing prose. It parses the same manifest bytes with both loaders — in one interpreter, the
  fallback forced by hiding PyYAML behind a stub that raises on import — and compares the resulting
  plans for every declared piece, against an empty organization and against one the plan has already
  been pushed into. Having two loaders to compare means having PyYAML, so it reports itself skipped
  where there is none rather than passing while checking nothing; the CI matrix runs a leg with it.
  `scripts/test_validators.py` pins the fallback loader's output to PyYAML's on every machine, and
  re-checks that pin against PyYAML itself wherever it is importable.

  **Migration — nothing moves for anything pushed from a machine that had PyYAML**, which includes
  every push from CI. Each piece's whole plan is byte-identical to what the released code produced
  under PyYAML. What does move is the opposite case: for an organization only ever pushed from a
  machine *without* PyYAML, the markers of `ai-inventory`, `audit-pack`, `governance-records` and
  `review-signoff` records change, because the prose they digest is now the complete text rather
  than the truncated, re-spaced text that loader used to return. The next push files a **new**
  evidence record beside the old one, which then has to be retired by hand; `:diff` names it before
  it happens, with a reason reading "covers this system but the content changed". `evidence-push` is
  unaffected — its marker is the artifact's own digest, never prose. Of the four, only
  `ai-inventory` has been released.

- The `ai-inventory` documentation no longer implies that the EU AI Act requires an organization to
  keep an AI register. It does not. Articles 49 and 71 are registration into a public Commission
  database by providers of Annex III high-risk systems, and by deployers only where they are public
  authorities or EU bodies; a private-sector deployer has no registration duty. The piece README now
  states what the Regulation does ask for and why an inventory is still worth keeping.

## 0.1.0

First public release.

### The contract

- `contract/piece.schema.json` — the declaration every piece ships at `plugins/<piece>/piece.json`,
  covering all nine requirements.
- `contract/README.md` — the requirements, how each is enforced, and the non-goals.
- `contract/ai-inventory.schema.json`, `contract/evidence-push.schema.json` — the manifest schemas.
- The shared **interpretation block** (`owner` / `decided_at` / `expires_at` / `rationale` /
  `refs[]`). An unattributed claim is a validator error, not a warning.
- Three idempotency kinds — `server_upsert`, `server_dedupe`, `client_probe` — where the last is
  recorded as a gap with the server-side change that would close it, rather than presented as a
  design.

### Plugins

- `noru` — hub: `connect`, `doctor`, `context`, and the canonical plan/diff helpers every piece
  vendors.
- `ai-inventory` — `:scan` / `:diff` / `:push`. Deterministic offline discovery of model and
  provider SDK usage, model ids, retrieval sources, eval suites and human-oversight points; lands in
  Noru as assets, vendors and evidence over MCP. EU AI Act, ISO 42001 and NIST AI RMF classification
  is emitted as *suggestions with citations*, never as assertions.
- `evidence-push` — `:scan` / `:diff` / `:push`. Works Noru's own evidence queue
  (`getOrganizationControls` + `getControlContext`), matches local artifacts against it, and uploads
  over `POST /v1/evidence/upload` with `controlMappings`. REST rather than MCP because file upload
  is a deliberate omission from the MCP surface.

### Tooling

- `scripts/scaffold-piece.mjs` — stamps a piece that passes the contract test unmodified.
- `scripts/contract_test.py` — executes requirements 1–9 against every plugin.
- `scripts/test_idempotency.py` — drives every piece end to end and asserts a second push is a no-op.
- `scripts/test_validators.py`, `scripts/check_repo.py`, `scripts/check_vendored_lib.py`,
  `scripts/jsonschema_mini.py`.
- Two CI workflows: `ci` (syntax, hygiene, tests across Node 18/20/22 and Python 3.9/3.12/3.13, and
  a scaffolded-piece smoke test) and `release` (version consistency across every manifest).

### Known gaps

- Noru's published API documents no idempotency key for evidence creation or file upload, so both
  pieces fall back to a client-side content-marker probe rather than assuming one. Recorded in each
  `piece.json`.
- Both pieces are `mode: keyed_upsert` rather than a single ingest call, because the published API
  offers no single ingest operation for these artifacts. Both declare `collapses_to`.
- These pieces are reviewed and internally consistent, not field-tested against a live
  organization. See [Maturity](./docs/verification.md#maturity).
