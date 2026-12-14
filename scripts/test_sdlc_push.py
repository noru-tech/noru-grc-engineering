#!/usr/bin/env python3
"""Tests for scripts/sdlc_collect_and_push.mjs — normalizers, snippet stripping, OIDC exchange, and batch push.

Stdlib only; runs against an ephemeral loopback HTTP server.
"""
import http.server
import json
import os
import pathlib
import subprocess
import sys
import tempfile
import threading
import unittest
import urllib.parse

ROOT = pathlib.Path(__file__).resolve().parent.parent
SCRIPT = ROOT / "scripts" / "sdlc_collect_and_push.mjs"


class LoopbackNoruServer:
    """Ephemeral loopback mock of GitHub OIDC + Noru REST API."""

    def __init__(self, redirect_exchange=False):
        self.redirect_exchange = redirect_exchange
        self.requests = []
        self.issued_token = "ci_tok_ephemeral_test_value_12345"
        self.id_token = "eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiJyZXBvOmFjbWUvYXBwIn0.sig_test"

        outer = self

        class Handler(http.server.BaseHTTPRequestHandler):
            def log_message(self, format, *args):
                pass

            def do_GET(self):
                parsed = urllib.parse.urlsplit(self.path)
                outer.requests.append(("GET", parsed.path, parsed.query, dict(self.headers), None))
                if parsed.path == "/oidc-request":
                    body = json.dumps({"value": outer.id_token}).encode("utf-8")
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json")
                    self.send_header("Content-Length", str(len(body)))
                    self.end_headers()
                    self.wfile.write(body)
                    return
                self.send_response(404)
                self.end_headers()

            def do_POST(self):
                length = int(self.headers.get("Content-Length") or 0)
                raw = self.rfile.read(length).decode("utf-8") if length else ""
                outer.requests.append(("POST", self.path, "", dict(self.headers), raw))

                if self.path == "/v1/oidc/token":
                    if outer.redirect_exchange:
                        self.send_response(302)
                        self.send_header("Location", "https://evil.example/steal")
                        self.end_headers()
                        return
                    form = urllib.parse.parse_qs(raw)
                    body = json.dumps({
                        "access_token": outer.issued_token,
                        "token_type": "Bearer",
                        "expires_in": 900,
                        "scope": (form.get("scope") or [""])[0],
                    }).encode("utf-8")
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json")
                    self.send_header("Content-Length", str(len(body)))
                    self.end_headers()
                    self.wfile.write(body)
                    return

                if self.headers.get("Authorization") != f"Bearer {outer.issued_token}":
                    self.send_response(401)
                    self.end_headers()
                    return

                if self.path == "/v1/sdlc/evidence/batch":
                    payload = json.loads(raw)
                    items = payload.get("items", [])
                    body = json.dumps({
                        "data": {
                            "results": [
                                {"kind": item["kind"], "created": idx % 2 == 0, "evidenceId": f"ev_{idx}"}
                                for idx, item in enumerate(items)
                            ]
                        }
                    }).encode("utf-8")
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json")
                    self.send_header("Content-Length", str(len(body)))
                    self.end_headers()
                    self.wfile.write(body)
                    return

                if self.path == "/v1/privacy/datamaps":
                    body = json.dumps({"data": {"unchanged": False}}).encode("utf-8")
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json")
                    self.send_header("Content-Length", str(len(body)))
                    self.end_headers()
                    self.wfile.write(body)
                    return

                if self.path == "/v1/ai-register/inventory":
                    body = json.dumps({"data": {"unchanged": False}}).encode("utf-8")
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json")
                    self.send_header("Content-Length", str(len(body)))
                    self.end_headers()
                    self.wfile.write(body)
                    return

                self.send_response(404)
                self.end_headers()

        self.server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        self.port = self.server.server_port
        self.origin = f"http://127.0.0.1:{self.port}"
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)

    def __enter__(self):
        self.thread.start()
        return self

    def __exit__(self, *args):
        self.server.shutdown()
        self.server.server_close()


def create_sample_repo(base: pathlib.Path):
    (base / ".github" / "workflows").mkdir(parents=True)
    (base / "infra").mkdir(parents=True)
    (base / "tests" / "fixtures").mkdir(parents=True)
    (base / "security").mkdir(parents=True)
    (base / ".fides").mkdir(parents=True)
    (base / ".noru").mkdir(parents=True)

    (base / "README.md").write_text("# Sample App\n", encoding="utf-8")
    (base / "SECURITY.md").write_text("# Security\n", encoding="utf-8")
    (base / "LICENSE").write_text("MIT\n", encoding="utf-8")
    (base / "CHANGELOG.md").write_text("# Changelog\n", encoding="utf-8")
    (base / "package.json").write_text('{"name":"sample","version":"1.0.0"}\n', encoding="utf-8")
    (base / ".nvmrc").write_text("22\n", encoding="utf-8")
    (base / ".github" / "CODEOWNERS").write_text("* @acme/security\n", encoding="utf-8")
    (base / ".github" / "dependabot.yml").write_text(
        "version: 2\nupdates:\n"
        "  - package-ecosystem: npm\n    directory: /\n"
        "  - package-ecosystem: github-actions\n    directory: /\n"
        "  - package-ecosystem: docker\n    directory: /infra\n"
        "  - package-ecosystem: terraform\n    directory: /infra\n",
        encoding="utf-8",
    )
    (base / ".github" / "workflows" / "ci.yml").write_text(
        "name: ci\non: [push]\npermissions:\n  contents: read\njobs:\n  test:\n    runs-on: ubuntu-latest\n"
        "    steps:\n      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1\n"
        "      - run: npm test\n",
        encoding="utf-8",
    )
    (base / ".github" / "workflows" / "release.yml").write_text(
        "name: release\non: [push]\npermissions:\n  contents: read\njobs:\n  rel:\n    runs-on: ubuntu-latest\n"
        "    steps:\n      - uses: actions/attest-build-provenance@1c608d11d69870c2092266b3f9a6f3abbf17002c\n",
        encoding="utf-8",
    )
    (base / "infra" / "main.tf").write_text("# terraform\n", encoding="utf-8")
    (base / "infra" / "Dockerfile").write_text(
        "FROM node:22-slim@sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef\n"
        "USER node\n",
        encoding="utf-8",
    )
    (base / "tests" / "fixtures" / "users.json").write_text(
        json.dumps([{"email": "alice@example.com"}]), encoding="utf-8"
    )
    (base / "security" / "app.otm.json").write_text(
        json.dumps({"otmVersion": "0.2.0", "project": {"name": "Sample"}, "threats": [{"id": "T1"}], "mitigations": [{"id": "M1"}]}),
        encoding="utf-8",
    )
    (base / ".fides" / "datamap.yml").write_text(
        "system:\n  - fides_key: sample_app\n    name: Sample App\ndataset:\n  - fides_key: users_db\n    name: Users\n",
        encoding="utf-8",
    )
    (base / ".noru" / "ai-inventory.yml").write_text(
        "schema_version: '0.1'\nsystems:\n  - id: summarizer\n    name: Summarizer\n",
        encoding="utf-8",
    )


def write_sample_artifacts(tmp: pathlib.Path):
    sast = tmp / "sast.sarif"
    sast.write_text(json.dumps({
        "version": "2.1.0",
        "runs": [{
            "tool": {"driver": {"name": "semgrep", "version": "1.90.0", "rules": [{"id": "js.xss"}]}},
            "artifacts": [{"location": {"uri": "src/server.ts"}}],
            "results": [{
                "ruleId": "js.xss",
                "level": "warning",
                "locations": [{"physicalLocation": {
                    "artifactLocation": {"uri": "src/server.ts"},
                    "region": {"snippet": {"text": "PROPRIETARY_CODE_SHOULD_NEVER_UPLOAD"}}
                }}]
            }]
        }]
    }), encoding="utf-8")

    secrets = tmp / "secrets.sarif"
    secrets.write_text(json.dumps({
        "version": "2.1.0",
        "runs": [{
            "tool": {"driver": {"name": "gitleaks", "version": "8.21.0"}},
            "artifacts": [{"location": {"uri": "src/config.ts"}}],
            "results": [{
                "ruleId": "generic-api-key",
                "level": "error",
                "message": {"text": "Secret detected: SUPER_SECRET_VALUE_DO_NOT_SEND"},
                "locations": [{"physicalLocation": {
                    "artifactLocation": {"uri": "src/config.ts"},
                    "region": {"snippet": {"text": "SUPER_SECRET_VALUE_DO_NOT_SEND"}}
                }}]
            }]
        }]
    }), encoding="utf-8")

    osv = tmp / "osv.json"
    osv.write_text(json.dumps({
        "results": [{
            "source": {"path": "package-lock.json"},
            "packages": [
                {"package": {"name": "zod", "version": "3.23.8"}, "vulnerabilities": []},
                {"package": {"name": "foo", "version": "1.0.0"}, "vulnerabilities": [
                    {"id": "GHSA-0001", "database_specific": {"severity": "LOW"}}
                ]},
            ]
        }]
    }), encoding="utf-8")

    sbom = tmp / "sbom.cdx.json"
    sbom.write_text(json.dumps({
        "bomFormat": "CycloneDX",
        "specVersion": "1.5",
        "components": [
            {"name": "zod", "version": "3.23.8", "licenses": [{"license": {"id": "MIT"}}]},
            {"name": "hono", "version": "4.6.0", "licenses": [{"license": {"id": "MIT"}}]},
        ]
    }), encoding="utf-8")

    acc = tmp / "acc.json"
    acc.write_text(json.dumps({
        "changes": [
            {"key": "#1", "kind": "pull_request", "violations": []},
            {"key": "#2", "kind": "pull_request", "violations": [
                {"rule": "merged_without_independent_approval", "disposition": "retrospectively_reviewed"}
            ]},
        ]
    }), encoding="utf-8")

    return {"sast": sast, "secrets": secrets, "osv": osv, "sbom": sbom, "acc": acc}


class SdlcPushTests(unittest.TestCase):
    def clean_env(self):
        env = dict(os.environ)
        for key in ("NORU_API_KEY", "NORU_API_URL", "NORU_TRUST_ID", "NORU_ID_TOKEN",
                    "ACTIONS_ID_TOKEN_REQUEST_URL", "ACTIONS_ID_TOKEN_REQUEST_TOKEN"):
            env.pop(key, None)
        return env

    def test_dry_run_normalizes_all_inputs_and_strips_snippets(self):
        with tempfile.TemporaryDirectory() as td:
            base = pathlib.Path(td)
            repo = base / "repo"
            repo.mkdir()
            create_sample_repo(repo)
            arts = write_sample_artifacts(base)
            out = base / "report.json"
            summary = base / "summary.md"

            proc = subprocess.run([
                "node", str(SCRIPT),
                f"--repo={repo}",
                "--repository=acme/payments",
                "--branch=main",
                "--commit-sha=abcdef1234567",
                "--repo-scan",
                "--tests-passed",
                f"--sarif-sast={arts['sast']}",
                f"--sarif-secrets={arts['secrets']}",
                f"--osv={arts['osv']}",
                f"--sbom={arts['sbom']}",
                f"--acc-manifest={arts['acc']}",
                f"--threat-model={repo / 'security' / 'app.otm.json'}",
                f"--datamap={repo / '.fides' / 'datamap.yml'}",
                f"--ai-inventory={repo / '.noru' / 'ai-inventory.yml'}",
                "--dry-run",
                f"--out={out}",
                f"--summary={summary}",
            ], env=self.clean_env(), capture_output=True, text=True)

            self.assertEqual(proc.returncode, 0, proc.stderr)
            raw_report = out.read_text(encoding="utf-8")
            # Critical security invariant: no raw code or matched secret values ever enter payload.
            self.assertNotIn("PROPRIETARY_CODE_SHOULD_NEVER_UPLOAD", raw_report)
            self.assertNotIn("SUPER_SECRET_VALUE_DO_NOT_SEND", raw_report)

            report = json.loads(raw_report)
            self.assertEqual(report["status"], "dry-run")
            by_kind = {item["kind"]: item["data"] for item in report["items"]}

            self.assertEqual(by_kind["sast"]["severities"]["medium"], 1)
            self.assertEqual(by_kind["secrets_scan"]["possible_secrets"], 1)
            self.assertEqual(by_kind["dependencies"]["packages"], 2)
            self.assertEqual(by_kind["dependencies"]["severities"]["low"], 1)
            self.assertEqual(by_kind["sbom"]["packages"], 2)
            self.assertEqual(by_kind["licenses"]["licensed_packages"], 2)
            self.assertEqual(by_kind["pr_review"]["merged_pull_requests"], 2)
            self.assertEqual(by_kind["pr_review"]["unresolved_unreviewed_pull_requests"], 0)
            self.assertEqual(by_kind["pr_review"]["resolved_exceptions"], 1)
            self.assertTrue(by_kind["repo_docs"]["codeowners_cover_everything"])
            self.assertEqual(by_kind["actions_hardening"]["unpinned_actions"], 0)
            self.assertEqual(by_kind["container_images"]["floating"], 0)
            self.assertEqual(by_kind["eol_runtimes"]["end_of_life"], 0)
            self.assertEqual(by_kind["test_data"]["possible_pii_hits"], 0)
            self.assertTrue(by_kind["threat_model"]["has_threat_model"])
            self.assertTrue(by_kind["provenance"]["has_provenance"])
            self.assertIn("Noru SDLC Evidence", summary.read_text(encoding="utf-8"))

    def test_missing_credential_skips_safely_on_forks(self):
        with tempfile.TemporaryDirectory() as td:
            base = pathlib.Path(td)
            repo = base / "repo"
            repo.mkdir()
            create_sample_repo(repo)
            out = base / "report.json"

            proc = subprocess.run([
                "node", str(SCRIPT),
                f"--repo={repo}",
                "--repository=acme/payments",
                "--repo-scan",
                f"--out={out}",
            ], env=self.clean_env(), capture_output=True, text=True)

            self.assertEqual(proc.returncode, 0, proc.stderr)
            report = json.loads(out.read_text(encoding="utf-8"))
            self.assertEqual(report["status"], "skipped")

    def test_oidc_token_exchange_and_full_push_loopback(self):
        with LoopbackNoruServer() as srv, tempfile.TemporaryDirectory() as td:
            base = pathlib.Path(td)
            repo = base / "repo"
            repo.mkdir()
            create_sample_repo(repo)
            out = base / "report.json"

            env = self.clean_env()
            env["NORU_API_URL"] = srv.origin
            env["NORU_TRUST_ID"] = "trust_test_123"
            env["ACTIONS_ID_TOKEN_REQUEST_URL"] = f"{srv.origin}/oidc-request"
            env["ACTIONS_ID_TOKEN_REQUEST_TOKEN"] = "gh_req_token_secret_12345"

            proc = subprocess.run([
                "node", str(SCRIPT),
                f"--repo={repo}",
                "--repository=acme/payments",
                "--branch=main",
                "--commit-sha=abcdef1234567",
                "--repo-scan",
                f"--datamap={repo / '.fides' / 'datamap.yml'}",
                f"--ai-inventory={repo / '.noru' / 'ai-inventory.yml'}",
                f"--out={out}",
            ], env=env, capture_output=True, text=True)

            self.assertEqual(proc.returncode, 0, proc.stderr)
            report = json.loads(out.read_text(encoding="utf-8"))
            self.assertEqual(report["status"], "pushed")
            self.assertEqual(report["datamap_status"], "published")
            self.assertEqual(report["ai_inventory_status"], "published")
            self.assertGreater(report["created"] + report["updated"], 0)

            paths = [req[1] for req in srv.requests]
            self.assertIn("/oidc-request", paths)
            self.assertIn("/v1/oidc/token", paths)
            self.assertIn("/v1/sdlc/evidence/batch", paths)
            self.assertIn("/v1/privacy/datamaps", paths)
            self.assertIn("/v1/ai-register/inventory", paths)

            # Verify requested OIDC scopes match exactly the payloads sent.
            exchange_body = [req[4] for req in srv.requests if req[1] == "/v1/oidc/token"][0]
            scopes = urllib.parse.parse_qs(exchange_body)["scope"][0].split()
            self.assertEqual(sorted(scopes), ["write:ai-inventory", "write:evidence", "write:privacy"])

            # Verify no token leaked to stdout/stderr/report.
            combined = proc.stdout + proc.stderr + out.read_text(encoding="utf-8")
            self.assertNotIn(srv.issued_token, combined)
            self.assertNotIn(srv.id_token, combined)
            self.assertNotIn("gh_req_token_secret_12345", combined)

    def test_oidc_redirect_is_refused(self):
        with LoopbackNoruServer(redirect_exchange=True) as srv, tempfile.TemporaryDirectory() as td:
            base = pathlib.Path(td)
            repo = base / "repo"
            repo.mkdir()
            create_sample_repo(repo)

            env = self.clean_env()
            env["NORU_API_URL"] = srv.origin
            env["NORU_TRUST_ID"] = "trust_test_123"
            env["NORU_ID_TOKEN"] = "eyJhbGciOiJSUzI1NiJ9.payload.sig_test"

            proc = subprocess.run([
                "node", str(SCRIPT),
                f"--repo={repo}",
                "--repository=acme/payments",
                "--repo-scan",
            ], env=env, capture_output=True, text=True)

            self.assertEqual(proc.returncode, 1)
            self.assertIn("redirect", proc.stderr.lower())

    def test_yaml_loading_works_without_pyyaml(self):
        with tempfile.TemporaryDirectory() as td:
            base = pathlib.Path(td)
            repo = base / "repo"
            repo.mkdir()
            create_sample_repo(repo)
            # Shadow PyYAML with a broken stub that raises ImportError so the bundled fallback runs
            # even on machines that have PyYAML installed.
            blocker = base / "no_yaml"
            blocker.mkdir()
            (blocker / "yaml.py").write_text("raise ImportError('pyyaml blocked for test')\n", encoding="utf-8")
            out = base / "report.json"

            env = self.clean_env()
            env["PYTHONPATH"] = str(blocker)

            proc = subprocess.run([
                "node", str(SCRIPT),
                f"--repo={repo}",
                "--repository=acme/payments",
                f"--datamap={repo / '.fides' / 'datamap.yml'}",
                f"--ai-inventory={repo / '.noru' / 'ai-inventory.yml'}",
                "--dry-run",
                f"--out={out}",
            ], env=env, capture_output=True, text=True)

            self.assertEqual(proc.returncode, 0, proc.stderr)
            report = json.loads(out.read_text(encoding="utf-8"))
            self.assertEqual(report["datamap_status"], "prepared")
            self.assertEqual(report["ai_inventory_status"], "prepared")


if __name__ == "__main__":
    unittest.main()
