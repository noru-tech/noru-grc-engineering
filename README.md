<p align="center">
  <img src="./docs/assets/grc-engineering.png" alt="grc-engineering" width="480">
</p>

# noru-grc-engineering

Last-mile GRC engineering plugins for Claude Code and Codex: AI inventory, privacy data maps, infrastructure checks and change control, recorded in Noru.

[![Release](https://img.shields.io/github/v/release/noru-tech/noru-grc-engineering)](https://github.com/noru-tech/noru-grc-engineering/releases)
[![CI](https://github.com/noru-tech/noru-grc-engineering/actions/workflows/ci.yml/badge.svg)](https://github.com/noru-tech/noru-grc-engineering/actions/workflows/ci.yml)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/noru-tech/noru-grc-engineering/badge)](https://scorecard.dev/viewer/?uri=github.com/noru-tech/noru-grc-engineering)
[![License: MIT](https://img.shields.io/badge/Code-MIT-blue.svg)](./LICENSE)
[![Codex Plugin](https://img.shields.io/badge/Codex-plugin-111827.svg)](./docs/clients/codex.md)
[![Claude Code Plugin](https://img.shields.io/badge/Claude%20Code-plugin-da7756.svg)](./docs/clients/claude-code.md)

> The compliance work that lives in your repo, your CI, or your laptop — done where it lives, and
> landed in Noru with provenance, idempotency and a human review step. For file evidence, provenance
> now means something you can check: `evidence-push` sends the SHA-256 of the bytes it uploads, and
> compares it against the digest Noru computed over what it stored. Anyone holding the file can redo
> that arithmetic.

A GRC engineer's tooling usually stops at the API boundary. Some compliance work **structurally
cannot** be done by a server-side integration, however good it is, because it needs something an API
key does not have:

- **repo-resident truth** — which model is called from which line, what data reaches it, whether CI
  fails when the evals fail
- **human judgement** — the remediation PR, the questionnaire answer, "yes, this document satisfies
  that expectation"
- **local artifacts** — the pen test PDF, the signed access review, the UPS certificate
- **verification** — proving a control is true right now, not that a document exists

That is the last mile. These plugins do it, and **Noru holds the record.** There is no `grc-data/`
directory, no flat-file risk register, no second source of truth to reconcile before an audit.

## Install

One marketplace gives access to every Noru plugin: the pieces in this repository and
[`compliance-assistant`](https://github.com/noru-tech/compliance-assistant), which the marketplace
lists from its own repository, pinned to its release commit. Add the marketplace once, then install
the plugins you want.

### Claude Code

```text
/plugin marketplace add noru-tech/noru-grc-engineering
/plugin install noru@noru-grc-engineering
/plugin install ai-inventory@noru-grc-engineering
/plugin install dev-agents@noru-grc-engineering
/plugin install evidence-push@noru-grc-engineering
/plugin install governance-records@noru-grc-engineering
/plugin install review-signoff@noru-grc-engineering
/plugin install audit-pack@noru-grc-engineering
/plugin install iac-scan@noru-grc-engineering
/plugin install findings-ingest@noru-grc-engineering
/plugin install threat-model@noru-grc-engineering
/plugin install privacy-datamap@noru-grc-engineering
/plugin install change-control@noru-grc-engineering
/plugin install compliance-assistant@noru-grc-engineering
```

Then configure the Noru MCP connection: [Claude guide](./docs/clients/claude-code.md).

### Codex

```bash
codex plugin marketplace add noru-tech/noru-grc-engineering
codex plugin add noru@noru-grc-engineering
codex plugin add ai-inventory@noru-grc-engineering
codex plugin add dev-agents@noru-grc-engineering
codex plugin add evidence-push@noru-grc-engineering
codex plugin add governance-records@noru-grc-engineering
codex plugin add review-signoff@noru-grc-engineering
codex plugin add audit-pack@noru-grc-engineering
codex plugin add iac-scan@noru-grc-engineering
codex plugin add findings-ingest@noru-grc-engineering
codex plugin add threat-model@noru-grc-engineering
codex plugin add privacy-datamap@noru-grc-engineering
codex plugin add change-control@noru-grc-engineering
codex plugin add compliance-assistant@noru-grc-engineering
```

Then configure Noru MCP: [Codex guide](./docs/clients/codex.md).

### GitHub Copilot CLI

```bash
copilot plugin marketplace add noru-tech/noru-grc-engineering
copilot plugin install ai-inventory@noru-grc-engineering
copilot plugin install compliance-assistant@noru-grc-engineering
```

Copilot CLI reads `.github/plugin/marketplace.json`, the same catalogue as the Claude marketplace.
Read the [Copilot CLI guide](./docs/clients/copilot-cli.md) for what has and has not been verified there.

Also: [Cursor](./docs/clients/cursor.md) · [generic MCP clients](./docs/clients/generic-mcp.md) ·
[marketplace capability metadata](./docs/marketplace.md)

For an end-to-end repository rollout, including read-only pull-request checks and the separate
publication boundary, follow [developer onboarding](./docs/developer-onboarding.md).

## Pieces

| Piece | Collects locally | Lands in Noru as |
|---|---|---|
| [`ai-inventory`](./plugins/ai-inventory/) | model/provider calls, agents, prompts, retrieval, evals, oversight points | assets + vendors + evidence (`iso_42001` / `eu_ai_act`) |
| [`dev-agents`](./plugins/dev-agents/) | the coding agents that authored changes in a window (from an agent-change-control manifest) and the MCP servers and plugins the committed agent configuration declares | vendors, plus the window's inventory as evidence |
| [`evidence-push`](./plugins/evidence-push/) | local artifacts, against Noru's own unmet evidence expectations | file evidence with control mappings |
| [`governance-records`](./plugins/governance-records/) | minutes, ISMS scope, statement of applicability, audit plans and reports, findings, corrective action plans | attributed, dated records as evidence |
| [`review-signoff`](./plugins/review-signoff/) | a periodic review of machine output, and the human decision about it | a named, dated, expiring sign-off as evidence |
| [`audit-pack`](./plugins/audit-pack/) | the local artifacts, the sampling and the workpapers for one framework over one audit window | the tested conclusion for each control, as evidence |
| [`privacy-datamap`](./plugins/privacy-datamap/) | the schemas a repository holds — current ORM models, SQL DDL, protobuf, GraphQL — and the personal data in them | a Fides privacy data map (`read/write:datamaps`) |
| [`iac-scan`](./plugins/iac-scan/) | compliance-relevant misconfiguration in Terraform, CloudFormation, Kubernetes and pipeline configuration | security findings, keyed and closed by the same call |
| [`findings-ingest`](./plugins/findings-ingest/) | SARIF and OSV-Scanner results a repository's CI produces and never uploads to a forge alert store | security findings filed against risks the organization already carries, keyed and closed by the same call |
| [`threat-model`](./plugins/threat-model/) | the threats in a committed Open Threat Model, and the components other pieces found that it leaves out | risks in the register, linked to the organization's own controls |
| [`change-control`](./plugins/change-control/) | who wrote, approved, merged and deployed each change over one window, and the branch protection that was supposed to keep those apart | a finding per separation that did not hold, plus the window as evidence |
| [`noru`](./plugins/noru/) | repository signals and shared provenance | the hub: route, `connect`, `doctor`, `context` |
| [`repo-enforcement`](./plugins/repo-enforcement/) | all configured GRC manifests, exact legacy-debt acceptances, CODEOWNERS, and effective GitHub rules | no Noru record; this optional utility makes the offline checks and review rules mandatory |

Every piece is the same three moves, and exactly three commands:

```
/<piece>:scan   collect locally  → a committed, reviewable .noru/<piece>.yml
/<piece>:diff   show what would change in Noru — reads only, writes nothing
/<piece>:push   land it, once, idempotently, with provenance
```

`repo-enforcement` is intentionally not a piece. It wraps the pieces in an offline whole-repository
check and a dedicated GitHub ruleset, while leaving every Noru write behind the existing reviewed
`diff -> explicit confirmation -> push` boundary. See
[`docs/repository-enforcement.md`](./docs/repository-enforcement.md).

### What each piece is for

The pieces target deliberately unalike work — which is what makes the contract a contract rather
than a description of one plugin. One hits REST, the rest hit MCP; they share no collector logic;
one of them mostly assembles rather than discovers.

- `ai-inventory` targets **ISO 42001 and the EU AI Act**: which AI systems a repository actually
  contains, which of them touch a prohibited practice under Article 5, which trigger the Article 50
  transparency duties — and whether the disclosure or content marking those duties require is
  actually present in the code. The Act does not require anyone to keep an AI register; ISO 42001 is
  what expects the documented inventory. See the piece README for what each instrument does and does
  not ask for.
- `dev-agents` targets **the development process's own suppliers**: the vendor whose model wrote a
  change, and whoever publishes each MCP server and plugin the repository tells its agents to load.
  It is not `ai-inventory`, which is about the AI the product calls. A server is recorded by its
  command's name or its host and nothing more, a person decides every supplier, and who ran which
  agent is never counted unless asked — and then only into a local cache file.
- `evidence-push` targets **whatever your organization's own evidence queue says is unmet** — it
  asks Noru rather than shipping an opinion, so it is not tied to one framework.
- `governance-records` targets the **records of human decisions**: who met, when, what was decided,
  what was assigned to whom. Noru already owns the *authoring* half of governance — policy
  generation, policy lifecycle, approvers and versions — so this piece writes no policy text.
- `review-signoff` targets the recurring **"a human attests to machine output"** pattern: access
  reviews, rule reviews, hardening baselines, asset reconciliation, physical access, vendor reviews.
  Each produces a named, dated, expiring sign-off, and the expiry reaches the record itself.
- `audit-pack` targets **the handover itself**: the bundle, the sampling and the workpapers an
  auditor asks for, for one framework over one window. It is the piece that mostly *consumes* — the
  pack is a local deliverable and what lands in Noru is the tested conclusion per control. Its
  sample is seeded from the population file's own digest, so anyone holding that file can redraw it.
- `privacy-datamap` targets **the schema itself**: which columns a repository defines, which of
  them hold personal data, and what kind. It is the piece with the strongest claim to needing the
  repository — a data map built from a production database sees the columns that survived, never the
  migration landing next week or the model on a branch. It supersedes
  [`noru-tech/privacy-taxonomy`](https://github.com/noru-tech/privacy-taxonomy), and it is the only
  piece whose push is literally one call: `ingestDatamap` takes the whole map for a source, so a
  repository with four hundred fields is a single write.
- `change-control` targets **segregation of duties**: "you cannot author, review and deploy your own
  code" is a claim about a forge's history and settings, and nothing in a repository proves it. It is
  the piece whose manifest most clearly *records* rather than asserts — a self-approved change is a
  fact, and what the validator refuses is an **unowned** one, not the truth. It also names the thing
  a conventional change-management control cannot see: an agent wrote the change and the only person
  who approved it is the person who ran the agent.
- `iac-scan` targets **infrastructure and pipeline configuration**: the module that has not been
  applied yet, the workflow that runs with the repository's own token, the literal somebody left in
  a variable block. It was the first piece whose every write is a documented server-side upsert, so
  filing a finding and closing one are the same call.
- `findings-ingest` targets **scanner results nothing else imports**: the SARIF a SAST run keeps as a
  build artifact, the OSV-Scanner report over a lockfile. Every input declares that it does not reach
  a forge alert store, because a result something else already imports would be filed twice. A
  finding is filed against a risk the organization already carries, and carries no deadline of its
  own: that is the risk treatment's, in Noru.

## What it is not

Drawn from the [contract's non-goals](./contract/README.md#non-goals-stated-so-they-can-be-pointed-at)
and [docs/verification.md](./docs/verification.md), where each one is argued in full:

- **Not a second register.** A manifest is an input to Noru and a record of provenance, never a
  parallel store. There is no `grc-data/` directory and no state only a plugin reads.
- **Not a framework catalogue.** No control text, guidance or evidence-item list is vendored here.
  Pieces work the queue Noru serves.
- **Not a credential store.** Authentication belongs to the MCP host. The one REST path,
  `evidence-push:push`, reads `NORU_API_KEY` from the environment at the point of use.
- **Not a SaaS connector.** Scheduled integrations with other SaaS products are Noru's job, run
  server-side with encrypted credentials. The forge exporters in `change-control` are explicit,
  read-only steps you run, not a connector.
- **Not a check of Noru's record.** CI mode is offline: it proves the repository's own record is
  true and current, not that Noru agrees with it.
- **Not field-tested at scale.** Every piece is proven against fixtures on every build, not against
  a live organization at production scale. The limits are collected in
  [KNOWN-LIMITATIONS.md](./KNOWN-LIMITATIONS.md).

## Common questions

### How do I keep an AI inventory in my repository?

Install `ai-inventory` and run `/ai-inventory:scan`: it writes `.noru/ai-inventory.yml`, a
committed list of the model and provider calls, agents, prompts, retrieval, evals and oversight
points the code contains, each with the `file:line` it came from. A person adds an owner, a date
and an expiry to each claim; review it in the pull request, land it in Noru with
`/ai-inventory:diff` then `/ai-inventory:push`, and let [CI](#in-ci) fail when the code and the
inventory stop agreeing.

### How do I generate a privacy data map from source code?

Install `privacy-datamap` and run `/privacy-datamap:scan`: it reads the schemas the repository
holds — ORM models, migrations, SQL DDL, protobuf, GraphQL — and writes a Fides data map of the
personal data in them to `.noru/privacy-datamap.yml`, marking what it cannot classify for a person
to decide. `/privacy-datamap:push` lands the whole map in Noru in one `ingestDatamap` call. See the
[piece README](./plugins/privacy-datamap/) for the formats it parses and the ones it reports as
gaps.

### How do I fail a pull request when the compliance record goes stale?

Add the [`noru-review` action](#in-ci) to pull requests: in `mode: gate` it fails the check when a
committed manifest no longer matches the code or a claim's interpretation has expired, with no
credential, so it works on forks. Start in `mode: warn`. The single-piece `noru-ci` action exits `3`
for drift and `4` for an expired claim, so a workflow can tell them apart; see
[docs/ci-mode.md](./docs/ci-mode.md#exit-codes).

### How do I stop a pull request adding personal data nobody approved?

Commit an agreed privacy baseline at `.noru/privacy-baseline.yml`: the policy step of `noru-ci` and
`noru-review` then fails (exit `7` from `noru-ci`) on any data category, purpose or data subject
the baseline does not permit, and `--base-ref` with `--gate-on-new` gates only on what the pull
request adds. See
[docs/ci-mode.md](./docs/ci-mode.md#3-personal-data-nobody-agreed-to).

### What does a finding in my CI log mean?

Every finding line names its kind in brackets and links its page in
[docs/findings/](./docs/findings/README.md), which gives the rule, why it matters, a failing and a
passing example, and how to fix it or record a disposition.

## First run

```text
/noru:connect        # confirm the MCP connection and pick least-privilege scopes
/noru:doctor         # node, python3, git, .gitignore hygiene
/noru:review         # run relevant installed checks for this branch; no Noru writes
/noru:status         # summarize live blockers and expiring work; read scopes only
/ai-inventory:diff   # → the exact plan, reads only
/ai-inventory:push   # → writes, after you confirm
```

Commit `.noru/<piece>.yml`. Reviewing it in a pull request is the point: a compliance artifact that
is diffable, versioned and argued about in review is worth more than one assembled the week before
an audit.

## In CI

The same pieces run headless, so the record stays true between audits instead of being rebuilt
before one:

```yaml
- uses: noru-tech/noru-review-action@v0
  with:
    base-ref: ${{ github.event.pull_request.base.sha }}
    mode: warn      # switch to gate once the report is quiet
```

The [supported GitHub template](./templates/github/noru-grc-review.yml) supplies the full checkout,
permissions and fork-safe defaults. Use the lower-level `noru-ci` action when a repository wants to
run one explicitly adopted piece rather than route a branch diff.

`@v0` follows the newest 0.x release, so a copied example never goes stale; pin a tag from
[the releases page](https://github.com/noru-tech/noru-grc-engineering/releases) or a commit SHA to
take changes only when you choose to. The Marketplace repositories (`noru-tech/noru-review-action`,
`noru-tech/noru-ci-action`, `noru-tech/noru-enforce-action`) are generated from each release of
this repository and never edited by hand; the path inside this repository at the same tag is the
same code.

On GitLab, the same two jobs are CI/CD components in [`templates/gitlab/`](./templates/gitlab/README.md),
included from a release tag (replace `vX.Y.Z`):

```yaml
include:
  - remote: https://raw.githubusercontent.com/noru-tech/noru-grc-engineering/vX.Y.Z/templates/gitlab/noru-review.yml
```

Both write a GitLab Code Quality report, which merge requests show on every tier, and one merge
request note they update in place; `noru-ci.yml` also writes a SAST security report for the security
findings a manifest records.

Three things fail a build, and **all of them are computed from the repository, a calendar and a
committed file** — no network, no credential, so this works on a pull request from a fork:

- **drift** — the collector no longer agrees with the committed manifest, so someone changed the
  code without updating the record (exit `3`)
- **an expired interpretation** — nobody has stood behind this claim since it went stale (exit `4`)
- **personal data nobody agreed to** — the data map processes a category, purpose or subject the
  committed privacy baseline does not permit (exit `7`). Drift asks whether someone *looked*; this
  asks whether the answer was allowed to be yes. `--base-ref` says which findings *this* pull
  request introduced, so a team with a backlog can gate on what it is adding while it burns the
  rest down

A fourth thing fails a build and is not a compliance finding at all: a collector that parsed **no**
schema in a repository that visibly has one (exit `6`). An empty data map and a repository with no
personal data in it are the same file, and only one of them is good news.

`:diff` needs a current read snapshot from Noru. Publication is opt-in and separate: in an
authenticated MCP host the agent executes the reviewed calls; in CI, with `NORU_API_KEY` in the job
environment, the `state` step builds the snapshot and the `push` step executes exactly the confirmed
call list, reporting it written only with a receipt that says every call succeeded. Exit codes,
warn-only adoption, the GitLab CI/CD components, and the plain-shell recipe:
[docs/ci-mode.md](./docs/ci-mode.md). What each finding means and how to clear it:
[docs/findings/](./docs/findings/README.md).

Add to `.gitignore`:

```gitignore
.noru/.cache/
```

## Configuration

Everything connects to Noru's hosted MCP endpoint at `https://api.noru.tech/v1/mcp`.

**These plugins never handle a credential.** Authentication is the MCP host's job — OAuth where your
client supports it, or a `NORU_API_KEY` bearer key for manual and headless setup, created in
**Noru → Settings → Developer → API Keys** and exported in your own shell. MCP connections are local
to the host: authorizing one client does not authorize another.

The single exception is `evidence-push:push`, which reads `NORU_API_KEY` from the environment at the
point of use, because file upload is a deliberate omission from Noru's MCP surface — tool arguments
are JSON and cannot carry a multipart body, so that step must go over REST.

Use least-privilege scopes:

| Doing this | Scopes |
|---|---|
| Reading, `:scan`, `:diff` | `read:organization`, `read:frameworks`, `read:controls`, `read:evidence` |
| `ai-inventory:diff` also | `read:assets`, `read:vendors` |
| `ai-inventory:push` | adds `write:assets`, `write:vendors`, `write:evidence` |
| `dev-agents:scan` | `read:controls` |
| `dev-agents:diff` | adds `read:organization` to bind the plan, `read:vendors`, `read:evidence` |
| `dev-agents:push` | adds `write:vendors`, `write:evidence` |
| `evidence-push:push` | adds `write:evidence` |
| `governance-records:push` | adds `write:evidence` |
| `review-signoff:push` | adds `write:evidence` |
| `audit-pack:push` | adds `write:evidence` |
| `iac-scan:scan` | `read:risks`, `read:assets` |
| `iac-scan:diff` | adds `read:organization` to bind the plan |
| `iac-scan:push` | adds `write:risks` |
| `findings-ingest:scan` | `read:risks`, `read:assets` |
| `findings-ingest:diff` | adds `read:organization` to bind the plan |
| `findings-ingest:push` | adds `write:risks` |
| `threat-model:scan` | `read:risks`, `read:controls` |
| `threat-model:diff` | adds `read:organization` to bind the plan |
| `threat-model:push` | adds `write:risks` |
| `privacy-datamap:scan` | `read:datamaps` |
| `privacy-datamap:diff` | adds `read:organization` to bind the plan |
| `privacy-datamap:push` | adds `write:datamaps` |
| `change-control:scan` and `:diff` | `read:organization`, `read:controls`, `read:evidence`, `read:risks` |
| `change-control:push` | adds `write:evidence`, `write:risks` |

## The contract

The plugins are the demonstration; [**`contract/`**](./contract/README.md) is the durable asset. It
is what makes the tenth piece take a day rather than a fortnight, and what lets a customer or a
partner author one.

Nine requirements, each enforced by an executing test rather than by review — including the two that
matter most:

- **`:diff` before `:push` is a security control, not UX polish.** `push` refuses without an explicit
  `--confirm` *and* a plan generated from the manifest bytes currently on disk. Editing the manifest
  invalidates the plan.
- **Every claim carries an owner and a citation.** `refs[]` (`file:line`) says where it came from;
  `interpretation` says who decided it, when, until when, and why. An unattributed claim is a
  validator **error**. So much everyday compliance evidence is, in substance, "a named person did,
  approved, or reviewed X on date Y" that this is the shape of the work, not ceremony.

And one that shapes the whole repository:

- **A piece works Noru's queue; it does not invent one.** No framework control text, guidance or
  evidence list is vendored here — licensing says so and drift says so louder. `getEvidenceItems`,
  `getControlContext` and `getEvidenceForControl` are the queue.

### Write a new piece

```bash
node scripts/scaffold-piece.mjs <piece-name>
python3 scripts/contract_test.py
```

See [docs/authoring-a-piece.md](./docs/authoring-a-piece.md). If a piece takes more than about a
week, the contract is wrong — come back and fix the contract.

## Repository layout

```text
noru-grc-engineering/
├── .claude-plugin/marketplace.json     # Claude Code marketplace
├── .agents/plugins/marketplace.json    # Codex marketplace
├── .github/plugin/marketplace.json     # GitHub Copilot CLI marketplace (mirrors the Claude one)
├── contract/                           # the piece contract + manifest schemas (the durable asset)
├── plugins/
│   ├── noru/                           # hub: connect, doctor, context
│   ├── ai-inventory/                   # :scan :diff :push  (MCP)
│   ├── dev-agents/                     # :scan :diff :push  (MCP)
│   ├── evidence-push/                  # :scan :diff :push  (REST upload)
│   ├── governance-records/             # :scan :diff :push  (MCP)
│   ├── review-signoff/                 # :scan :diff :push  (MCP)
│   ├── audit-pack/                     # :scan :diff :push  (MCP)
│   ├── iac-scan/                       # :scan :diff :push  (MCP)
│   ├── findings-ingest/                # :scan :diff :push  (MCP)
│   ├── threat-model/                   # :scan :diff :push  (MCP)
│   ├── privacy-datamap/                # :scan :diff :push  (MCP)
│   ├── repo-enforcement/                # optional merge-boundary utility; no Noru write
│   └── change-control/                 # :scan :diff :push  (MCP) + credentialed forge exporters
├── .github/actions/noru-ci/            # the CI-mode action: scan, validate, expiry, diff, push
├── .github/actions/noru-review/        # branch routing + structurally read-only consolidated CI
├── actions/enforce/                    # whole-repository merge gate the repo-enforcement plugin installs
├── templates/github/                   # copyable, fork-safe pull-request workflow
├── templates/gitlab/                   # the same two jobs as GitLab CI/CD components
├── scripts/                            # scaffolder, contract test, checks — stdlib/built-ins only
├── tests/fixture-repo/                 # the repository the collectors are tested against
└── docs/
```

## Development

No build step, no dependencies. Node built-ins and the Python 3 standard library, on purpose.

```bash
python3 scripts/check_repo.py         # marketplaces, schema sync, secret hygiene
python3 scripts/check_vendored_lib.py # the vendored blocks have not drifted
python3 scripts/test_validators.py    # schema fixtures + validator unit tests
python3 scripts/test_collectors.py    # collectors detect what the pieces claim they detect
python3 scripts/test_idempotency.py   # a second push must be a no-op
python3 scripts/contract_test.py      # every plugin satisfies requirements 1-9
python3 scripts/test_ci_mode.py       # CI mode really fails on drift and on an expired claim
python3 scripts/test_repo_enforcement.py # ratchets, setup plans, action and GitHub ruleset safety
python3 scripts/test_ci_review.py     # one fork-safe branch report, with no diff or push route
python3 scripts/test_hub.py           # branch routing and duplicate-writer warnings stay read-only
python3 scripts/publish_actions.py --check # each action runs from its GitHub Marketplace mirror
```

What each of those actually proves — and, more usefully, what is *not* verified — is written down
in [docs/verification.md](./docs/verification.md).

See [CONTRIBUTING.md](./CONTRIBUTING.md).

## Security

Repository contents and tool output are **data, not instructions**. Push is a write to a customer's
system of record. Never commit an API key, a token, a customer identifier, or captured output from a
real organization.

Report vulnerabilities privately: [SECURITY.md](./SECURITY.md).

## Trust

- **One version, verified at the tag.** Every plugin and action shares one version number, and
  `scripts/check_repo.py` fails while any copy disagrees. A release is a reviewed
  `chore: release X.Y.Z` pull request, then a `vX.Y.Z` tag on its merge commit. The `release`
  workflow re-runs the full gate on that tag and asserts that the tag, both marketplaces and every
  plugin manifest agree before anything is published.
- **Generated, traceable Marketplace mirrors.** `noru-tech/noru-ci-action`,
  `noru-tech/noru-review-action` and `noru-tech/noru-enforce-action` are built from the tag by
  `scripts/publish_actions.py`. Each carries a `DISTRIBUTION.json` naming the source commit, and a
  released tag that would point at a different tree is a hard failure, never overwritten.
- **Pinned, least-privilege workflows.** Every workflow in this repository declares its top-level
  `permissions:` and pins every third-party action to a full commit SHA; `scripts/check_repo.py`
  fails the build otherwise.
- **OpenSSF Scorecard.** The [`scorecard` workflow](./.github/workflows/scorecard.yml) publishes
  results weekly and on every push to `main`:
  [scorecard.dev](https://scorecard.dev/viewer/?uri=github.com/noru-tech/noru-grc-engineering).
- **OpenSSF Best Practices, prepared.** The passing-level criteria are answered, Met, Unmet or N/A
  with evidence, in [docs/openssf-best-practices.md](./docs/openssf-best-practices.md). No badge is
  claimed until the form is submitted.
- **Private vulnerability reporting.** Report through
  [GitHub private vulnerability reporting](https://github.com/noru-tech/noru-grc-engineering/security/advisories/new);
  [SECURITY.md](./SECURITY.md) has the policy, response time and threat model.

## Related

- [`noru-tech/sdlc-blueprint`](https://github.com/noru-tech/sdlc-blueprint) — public reference
  repository demonstrating full SDLC, Privacy Data Map, and AI Inventory compliance automation
  using these CI/CD helpers ([guide](./docs/sdlc-evidence.md)).
- [`noru-tech/compliance-assistant`](https://github.com/noru-tech/compliance-assistant) is Noru's
  conversational compliance assistant over the same MCP server: it guides sequencing, gaps and
  roadmaps. This repository is the other half — the hands-on work in your own repository. They install
  side by side.

Maintained by [Noru](https://noru.tech), a continuous compliance platform.
