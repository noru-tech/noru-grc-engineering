# `noru-sdlc-push`

Composite GitHub Action that normalizes SDLC scanner outputs, repository posture signals,
Privacy Data Maps (`.fides/datamap.yml`), and AI Inventories (`.noru/ai-inventory.yml`) and
pushes them to Noru using RFC 8693 OIDC token exchange (`POST /v1/oidc/token`).

## Endpoints used

- `POST /v1/oidc/token` — exchanges the workflow OIDC ID token for a 15-minute scoped bearer token (`NORU_TRUST_ID`).
- `POST /v1/sdlc/evidence/batch` (`write:evidence`) — idempotently upserts structured SDLC evidence summaries.
- `POST /v1/privacy/datamaps` (`write:privacy`) — optional, when `datamap` is provided.
- `POST /v1/ai-register/inventory` (`write:ai-inventory`) — optional, when `ai-inventory` is provided.

## Security guarantees

- Zero third-party installs at runtime (Node 20+ built-ins and Python 3 stdlib only).
- Raw source code snippets and matched secret values are never extracted or uploaded — only counts, severities, and rule identifiers.
- Redirects are refused on all credentialed requests.
- Fork-safe by default: when neither `trust-id` nor `NORU_API_KEY` is configured (or `dry-run: "true"`), it writes the normalized JSON report and exits `0` without making network calls.

See [`docs/sdlc-evidence.md`](../../../docs/sdlc-evidence.md) for the full workflow guide.
