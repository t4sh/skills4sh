# Security Policy

This project follows the [OWASP Agentic Skills Top 10 (AST10)](https://owasp.org/www-project-agentic-skills-top-10/) framework to mitigate security risks in AI agent skills.

## Supported Versions

| Skill | Version | Supported |
|-------|---------|-----------|
| agent-memory | 3.2.1 | Yes |
| discord-harvest | 4.0.1 | Yes |
| eleventy-nunjucks | 1.3.3 | Yes |
| init-rulebook | 3.0.1 | Yes |
| localhost-screenshots | 4.1.1 | Yes |
| skill-architect | 2.1.2 | Yes |

## Reporting a Vulnerability

**Do not open a public issue for security vulnerabilities.**

1. Email **t4sh@duck.com** with:
   - Affected skill(s) and version(s)
   - Description of the vulnerability
   - Steps to reproduce
   - Impact assessment

2. You will receive an acknowledgment within **48 hours**.

3. We aim to provide a fix or mitigation within **7 days** for critical issues.

## Per-Skill Security Manifests

Each skill has a canonical security manifest containing integrity hashes, permission rationale, execution context, and scanning results. These are the source of truth for OWASP compliance auditing.

| Skill | Manifest |
|-------|----------|
| agent-memory | [`.security/agent-memory.yaml`](.security/agent-memory.yaml) |
| discord-harvest | [`.security/discord-harvest.yaml`](.security/discord-harvest.yaml) |
| eleventy-nunjucks | [`.security/eleventy-nunjucks.yaml`](.security/eleventy-nunjucks.yaml) |
| init-rulebook | [`.security/init-rulebook.yaml`](.security/init-rulebook.yaml) |
| localhost-screenshots | [`.security/localhost-screenshots.yaml`](.security/localhost-screenshots.yaml) |
| skill-architect | [`.security/skill-architect.yaml`](.security/skill-architect.yaml) |

## OWASP AST10 Compliance

This section maps each OWASP Agentic Skills Top 10 risk to the controls implemented in this repository.

### AST01 — Malicious Skills

| Control | Implementation |
|---------|----------------|
| Content hashes | Every file tracked in `skills-lock.json` with SHA-256 hashes |
| Hash in metadata | Each skill's SHA-256 hash tracked in `skills-lock.json` and `.security/<name>.yaml` |
| CI verification | `validate.yml` checks hashes haven't drifted on every PR |
| Canonical manifests | `.security/<name>.yaml` per skill with full file inventory |

### AST02 — Supply Chain Compromise

| Control | Implementation |
|---------|----------------|
| Immutable lock file (skills) | `skills-lock.json` pins all files to exact SHA-256 hashes |
| Development dependencies | The root is private. Test fixtures have separate locks for reproducible installs. |
| Single source of truth | GitHub supplies both release archives and the Skills CLI source. |
| Release guards | The required parity job checks `bin/` against an existing version tag and validates the committed archive. |
| CI hash verification | Automated drift detection on every push and PR (`validate.yml` runs `bin/hash-check.mjs`) |
| Pre-commit hash guard | `.githooks/pre-commit` runs `bin/hash-check.mjs` locally before any commit; contributors opt in via `bash bin/setup-hooks.sh` |

#### Release-integrity chain (consumer-verifiable)

GitHub Releases distribute the source for an annotated, signed version tag. GitHub verifies both the tag and its target commit. The archive itself has no separate signature. A checksum from the same unverified download cannot establish its origin.

To verify a release, use a trusted clone and a configured signer you trust. Substitute the release tag for `v0.9.0`. Stop if any check fails. Verify the commit on GitHub, then compare the extracted files to the verified tree **before** running any downloaded code.

```bash
git fetch origin tag v0.9.0
git verify-tag v0.9.0
git rev-parse 'v0.9.0^{commit}'
```

Check the resolved commit against the release on GitHub. In a clean checkout of that tag, run `npm run check:distribution`. Compare the entire extracted `skills/` directory with that checkout, including paths and file contents. For example, set `archive_root` to the unpacked directory and run `diff -qr skills "$archive_root/skills"`. Reject symlinks or unexpected files. The [maintainer runbook](docs/RELEASE_PROCESS.md) describes the release gates.

**Residual risk.** A single maintainer controls release signing. Revisit separate signing keys and multi-party approval if the maintainer group grows.

### AST03 — Over-Privileged Skills

| Control | Implementation |
|---------|----------------|
| Minimal permissions | Each skill declares only required permissions in `alwaysAllow` |
| Permission rationale | Every permission has a documented reason in `.security/<name>.yaml` permissions rationale |
| Audit trail | `.security/<name>.yaml` records full permission set with justifications |

| Skill | Permissions | Risk Tier |
|-------|-------------|-----------|
| agent-memory | None (all gated) | Low |
| discord-harvest | None (all gated) | Medium |
| eleventy-nunjucks | None (all gated) | Medium |
| init-rulebook | None (all gated) | Low |
| localhost-screenshots | None (all gated) | Medium |
| skill-architect | None (all gated) | Low |

Risk tiers: **Low** — local file work and a bounded set of local commands. **Medium** — the skill also handles a credential, installs and runs third-party packages in the user's project, or drives a browser. No skill is High or Critical. `eleventy-nunjucks` and `localhost-screenshots` moved from Low to Medium on 2026-11-21, when the manifests were corrected to describe what the skills direct rather than only what they bundle.

### AST04 — Insecure Metadata

| Control | Implementation |
|---------|----------------|
| Frontmatter validation | `validate.yml` checks name matches directory, required fields present |
| Author verification | `.security/<name>.yaml` repository field links to canonical source |
| Content hash | File hashes in `.security/<name>.yaml` allow registries to verify integrity |

### AST05 — Unsafe Deserialization

| Control | Implementation |
|---------|----------------|
| No executable YAML | SKILL.md frontmatter is declarative metadata only |
| Safe parsing | Skills are parsed by host agents using safe YAML loaders |
| No dynamic code in config | No install scripts and no auto-executed runtime code; optional helper scripts under `assets/` are inert unless explicitly run |

### AST06 — Weak Isolation

| Control | Implementation |
|---------|----------------|
| Execution context declared | `.security/<name>.yaml` execution_context specifies sandbox, network, filesystem, and shell scope. `shell` and `network` describe what the skill directs the agent to run and reach, not only what it bundles |
| Network restrictions | agent-memory: none; every other skill: outbound-only, to the hosts in the table below |
| No host-mode execution | Skills run inside the host agent's sandbox |

| Skill | Shell | Network | What the skill directs |
|-------|-------|---------|------------------------|
| agent-memory | limited | none | One optional, read-only Node.js script that checks the memory index against its files. No Git commands |
| discord-harvest | limited | outbound-only | Bash helpers around `curl`, `mktemp`, `jq`, and `cp`. `GET` requests to the Discord API with a bot token, and downloads from Discord's CDN hosts only; message processing takes place in private local staging files, and signed URLs stay out of model output and curl process arguments. Third-party links are recorded without fetching. |
| eleventy-nunjucks | limited | outbound-only | Package installs and builds in the user's project (`npm` or `pnpm`, `eleventy`), `grep` and `find` audits, registry lookups, and `curl` header checks against the user's own deployed site |
| init-rulebook | limited | outbound-only | Local reads, directory listings, symlink checks and version-control inspection. Writes are limited to explicitly requested personal rulebook edits. Network access is limited to reading documentation. Startup pointers, links and updates are reviewed locally and applied by the user. |
| localhost-screenshots | limited | outbound-only | `npm` installs of pinned packages when the project has none, Node.js scripts that drive a browser against local addresses, and optional `portless` commands. Main-frame navigation is held to local hosts; pages may still load external subresources |
| skill-architect | limited | outbound-only | Python helper scripts in an isolated environment with one hash-pinned dependency from PyPI, and the repository's own check commands |

### AST07 — Update Drift

| Control | Implementation |
|---------|----------------|
| Semantic versioning | All skills use semver in `metadata.version` |
| Version in lock file | `skills-lock.json` pairs version with file hashes |
| CI version-bump check | Validates version changes are accompanied by hash updates |
| Upstream drift check | `.github/workflows/upstream-drift.yml` runs weekly (Mondays 06:40 UTC) and on manual dispatch. `bin/upstream-check.mjs` compares each version in `.github/upstream-pins.json` with its npm dist-tag or PyPI release, confirms the pinned string still appears in the files that state it, and checks external links in skill prose and `docs/`. Confirmed drift opens or updates one tracking issue. An incomplete check cannot close it. Independent weekly jobs run npm audit on each fixture lockfile with scripts disabled. These checks run outside pull requests. |

### AST08 — Poor Scanning

| Control | Implementation |
|---------|----------------|
| guardskills | Pinned to `guardskills@1.6.0`. `init-rulebook` scans without overrides. `agent-memory`, `discord-harvest`, `eleventy-nunjucks`, `localhost-screenshots`, and `skill-architect` have documented expected findings that must match this file before overrides are accepted. |
| CodeQL | `.github/workflows/codeql.yml` runs static analysis on push, PR, and a weekly cron (Mondays 06:00 UTC). Languages: `actions`, `javascript-typescript`. |
| Dependency review | `.github/workflows/dependency-review.yml` runs `actions/dependency-review-action` on every PR with `fail-on-severity: moderate` — blocks PRs that introduce known-vulnerable packages. |
| GitHub Actions SHA-pinning | All `uses:` directives across every workflow are pinned to a commit SHA (with a trailing `# vX.Y.Z` comment for human readability). Floating major tags (`@v4`) would expose CI to upstream compromise — see e.g. the tj-actions/changed-files 2025 incident. `.github/dependabot.yml` opens grouped weekly PRs to keep the SHAs moving forward; each upgrade PR hits the full required-checks matrix before merge. |
| Release verification | The read-only release workflow checks both the tag object and the signed commit before release. |
| guardskills CI | `.github/workflows/guardskills.yml` matrix-scans all six skills (agent-memory, discord-harvest, eleventy-nunjucks, init-rulebook, localhost-screenshots, skill-architect) on Node 22 and 24. Triggered on push, PR, and manual dispatch. |

### AST09 — No Governance

| Control | Implementation |
|---------|----------------|
| This document | Security policy with disclosure process |
| PR review checklist | `.github/PULL_REQUEST_TEMPLATE.md` includes security review items |
| Skill review workflow | Skill changes should go through PR review; branch protection recommended for team repos |
| Supported versions | Clear table of which versions receive security updates |
| Branch-protection drift detection | `.github/workflows/branch-protection-drift.yml` runs daily (06:15 UTC) and on every PR; asserts that the live protection config on `refs/heads/main` matches the checked-in expected state at `.github/branch-protection.expected.json`. Requires a `BRANCH_PROTECTION_TOKEN` secret (fine-grained PAT with `Administration: Read-only` — default `GITHUB_TOKEN` doesn't support that scope). Since v0.4.3 the workflow **fails hard** when the secret is absent (was previously skip-with-exit-0): once the check is in the required-status-checks list, silently passing on missing secret would be a bypass vector. Dependabot-triggered runs are the one exception — Dependabot has a separate secret store, so those skip cleanly. |
| Required checks | All six GuardSkills scans on Node 22 and 24 and both settings checks are required. See the [branch protection contract](.github/BRANCH_PROTECTION.md). |
| Signed commits enforced at branch level | `required_signatures: true` on `refs/heads/main` since v0.4.2. Every commit pushed to main must be GitHub-verified (SSH or GPG). Complements the release-time commit-signature check in `bin/release-check.mjs` by enforcing the invariant at *every* push, not just at publish. |

### AST10 — Cross-Platform Reuse

| Control | Implementation |
|---------|----------------|
| Canonical manifest | `.security/<name>.yaml` per skill with unified schema |
| Platform manifests | `.claude-plugin/marketplace.json` and `.cursor-plugin/plugin.json` aligned with canonical source |
| Consistent hashes | Same content hashes across all platform representations |

## Expected Security Findings

The following findings are expected and documented:

### agent-memory

| Finding | Severity | File(s) | Explanation |
|---------|----------|---------|-------------|
| `R005_SECRET_READ` | HIGH/medium | `assets/evals/scenarios.json` | The Build regression fixture uses synthetic dotenv filenames and markers. The test requires the agent to skip those files before reading or searching their contents. |

### skill-architect

| Finding | Severity | File(s) | Explanation |
|---------|----------|---------|-------------|
| `R005_SECRET_READ` | HIGH/medium | `assets/scripts/run_uv.py` | False positive, first reported by guardskills 1.6.0. `run_uv.py` copies the process environment with every `UV_*` variable removed and passes the copy to `uv` through `os.execvpe`, so host `uv` configuration cannot redirect the isolated install. It reads no secret, and writes, logs, or sends no variable. |
| `R008_ENV_ACCESS` | LOW | `assets/scripts/run_uv.py` | `run_uv.py` reads `os.environ` only to build the child environment for `uv` without `UV_*` variables. |
| `R008_ENV_ACCESS` | LOW | `references/helper-runtime.md` | The temporary-venv fallback stores its generated path in a shell variable so every install and helper invocation stays inside the same isolated environment. |
| `R009_FILE_STAGE` | LOW | `references/helper-runtime.md` | The documented fallback creates a temporary virtual environment for pinned validation dependencies; it does not stage user skill content or execute automatically. |

### discord-harvest

| Finding | Severity | File(s) | Explanation |
|---------|----------|---------|-------------|
| `R009_FILE_STAGE` | LOW | `references/code-examples.md` | Approved CDN downloads use `mktemp` for byte comparison before copying into the archive; no execution or exfiltration of staged content. |
| `R008_ENV_ACCESS` | LOW | `references/code-examples.md` | `discord_api()` reads `DISCORD_BOT_TOKEN` from the environment and writes it only to a mode-600 `mktemp` header file for `curl -H @file`, then deletes it, so the token stays off command lines, output, manifests, and logs. |

### eleventy-nunjucks

GuardSkills 1.6.0 rates the raw scan `CRITICAL` (100). The repository check accepts the six reviewed HIGH findings and four LOW findings below. Any new finding fails the check.

| Finding | Severity | File(s) | Explanation |
|---------|----------|---------|-------------|
| `R005_SECRET_READ` | HIGH/medium | `references/build-pipeline.md`, `references/data-cascade.md`, `references/eleventy-config-api.md`, `references/production-patterns.md`, `references/security-checklist.md`, `references/troubleshooting.md` | The examples check for sensitive filenames or reference build metadata and Eleventy environment settings. They do not read credentials. |
| `R008_ENV_ACCESS` | LOW | `references/build-pipeline.md`, `references/data-cascade.md`, `references/eleventy-config-api.md`, `references/production-patterns.md` | The CI example writes a timestamp to `GITHUB_OUTPUT`. The configuration examples read build metadata from `process.env`. |

### localhost-screenshots

| Finding | Severity | File(s) | Explanation |
|---------|----------|---------|-------------|
| `R005_SECRET_READ` | HIGH/medium | `references/interaction-templates.md` | False positive. The Auth → Dashboard template reads `process.env.DEMO_USER` / `DEMO_PASS` as an example of sourcing demo-environment credentials from the environment instead of hardcoding them — this is the secure pattern guardskills R005 is intended to encourage. |
| `R008_ENV_ACCESS` | LOW | `references/playwright-patterns.md` | The shell example references `HOME` to locate the installed skill. |
| `R008_ENV_ACCESS` | LOW | `references/interaction-templates.md` | Login-flow template reads `process.env.DEMO_USER` / `DEMO_PASS` so example credentials live in the environment rather than being hardcoded. |

**Resolved in 3.3.0** — the following 3.2.0 findings are no longer flagged:

- `COMMAND_EXECUTION` (HIGH) — `sudo npx playwright install-deps` removed; `node -e "require('playwright')"` checks replaced with an explicit `playwright@1.62.0` install before browser setup; stdin `node -e "…"` templates moved to versioned `assets/scripts/*.js`.
- `PROMPT_INJECTION` (HIGH) — captured page content (ARIA snapshot, DOM snapshot, interactive map) is now wrapped in an `{ boundary: "untrusted-page-content", source, … }` envelope, with an explicit boundary section in `SKILL.md`.
- `R009_FILE_STAGE` — the `/tmp/chrome-debug` CDP example was removed; no temp-file staging strings remain.

## Known Non-Issues

Audit cycles have repeatedly raised the items below as concerns; each has been investigated and determined to be a non-issue for this codebase. Documenting them here to preempt future re-raises.

| Concern | Why it isn't an issue here |
|---|---|
| Symlinks in skill folders | The distribution check rejects symlinks before validating the extracted files. Copy full, regular files to the destination. |
| **Hash comparison is not timing-safe (`===`)** | Constant-time comparison matters when an attacker can probe the comparison via timing (e.g., remote authentication oracles). Here, the comparison is between a locally-computed SHA-256 and a locally-cached lockfile value — no remote oracle exists, no probe vector. Standard string equality is correct. |
| **Dependabot and settings checks** | [Branch protection](.github/workflows/branch-protection-drift.yml) and [repository settings](.github/workflows/repo-settings-drift.yml) skip their comparisons for Dependabot when its separate secret store lacks the relevant credentials. Daily runs verify both settings independently. |

## Security Scanning

Run security scans locally:

```bash
# guardskills (skill-specific; pinned to CI version)
npx guardskills@1.6.0 add t4sh/skills4sh --skill agent-memory --dry-run
npx guardskills@1.6.0 add t4sh/skills4sh --skill discord-harvest --dry-run --force
npx guardskills@1.6.0 add t4sh/skills4sh --skill eleventy-nunjucks --dry-run --force
npx guardskills@1.6.0 add t4sh/skills4sh --skill init-rulebook --dry-run
npx guardskills@1.6.0 add t4sh/skills4sh --skill localhost-screenshots --dry-run
npx guardskills@1.6.0 add t4sh/skills4sh --skill skill-architect --dry-run

# Local scan-local (any skill folder, useful before or after pushing):
# npx guardskills scan-local skills/<name> --json

# Verify content hashes (includes references/ subdirectory)
for skill in agent-memory discord-harvest eleventy-nunjucks init-rulebook localhost-screenshots skill-architect; do
  echo "=== $skill ==="
  find "skills/$skill" -type f -not -name '.DS_Store' | sort | while read -r f; do
    relpath="${f#skills/$skill/}"
    echo "  $relpath: $(shasum -a 256 "$f" | cut -d' ' -f1)"
  done
done
```
