# Contributing to skills4sh

Thanks for your interest. GitHub Releases distribute the skills. Users install them with the Skills CLI or copy a complete skill folder. Most contributions fall into one of these shapes:

1. **Adding or updating a skill** — covered in detail below.
2. **Changing installation guidance, tooling or CI** — see [SECURITY.md](SECURITY.md) for the supply-chain posture and [.github/BRANCH_PROTECTION.md](.github/BRANCH_PROTECTION.md) for the required-checks matrix.
3. **Adding or updating a plugin or script** — see [Plugins and scripts](#plugins-and-scripts) below. Unlike skills, these contain executable code and are documented per-folder rather than through the skill version-sync surface.

If you are unsure whether a change fits, open a draft PR or an issue first.

---

## Issues and pull requests

Use the structured issue forms so every report names the affected skill, plugin, or general repository area clearly:

- **Bug report** — reproducible broken behavior in a skill, plugin, installation instructions, CI, docs, or repository workflow.
- **Feature request** — new behavior or capability.
- **Suggestion or improvement** — refinement, cleanup, wording improvement, or process change that is not a full feature.
- **Question or clarification** — non-security usage, contribution-process, or project-direction questions.

Security vulnerabilities are not tracked in public issues; follow the private disclosure process in [SECURITY.md](SECURITY.md).

PRs should use the branch/category prefix that best describes the work:

- `feature/` — new capability or behavior.
- `fix/` — bug fix or correctness/security fix.
- `docs/` — documentation-only change.
- `chore/` — maintenance, CI, release, dependency, or repo hygiene.
- `update/` — content refresh, version/hash sync, or non-behavioral skill/plugin update.

Every PR, including maintainer PRs, must identify the exact affected area: specific skill, specific plugin, installation, CI/release/security, docs, or repository/general.

## Repository layout

```text
skills/<name>/              # the skill itself (SKILL.md + references/ + optional assets/)
.security/<name>.yaml       # OWASP AST10 manifest mirroring the skill
skills-lock.json            # canonical version + computed folder hash per skill
bin/                        # validation and release scripts (Node 22+, ESM)
plugins/<name>/             # standalone plugins (executable code + per-folder README)
.github/workflows/          # 9 workflows: validate, guardskills, release, codeql, dependency-review, gitleaks, branch-protection-drift, repo-settings-drift, upstream-drift
tests/                      # skill, tooling and integration tests (node:test)
```

A skill folder includes instructions and may contain references, examples and optional helper scripts. Copying a skill runs no hooks. Review executable helpers before running them. Repository checks in `bin/` and standalone plugins in `plugins/` stay outside the skill folders.

---

## Adding a new skill

Follow the repository [Skill Authoring Standard](docs/SKILL_AUTHORING_STANDARD.md) for structure, frontmatter, body-size targets, progressive disclosure, and validation expectations. Use `skill-architect` as the operational planning/review skill; the local standard governs how upstream structural, validation, and compatibility guidance applies.

### 1. Create the skill directory

```text
skills/<your-skill>/
├── SKILL.md             # required
├── references/          # optional, recommended for anything beyond a one-liner
│   └── *.md
└── assets/              # optional — icons, snippet files, etc.
```

### 2. Required SKILL.md frontmatter

```yaml
---
name: <your-skill>                # MUST match the directory name
description: "..."                # one-paragraph trigger description; aim for retrieval, not marketing
license: MIT
compatibility: macOS, Linux, or Windows
metadata:
  author: <you>
  version: "0.1.0"                # semver; start at 0.1.0 for pre-1.0 skills
  tags: comma, separated, list
---
```

The `description` is what an LLM agent matches against to decide whether to load the skill. Be specific about the *kinds of request phrases* and *file paths* it covers. Avoid generic adjectives.

### 3. Create the `.security/<name>.yaml` manifest

Copy an existing manifest as a template (the `agent-memory.yaml` is the simplest, `eleventy-nunjucks.yaml` is the fullest). The schema is the OWASP **Agentic Skills Top 10 (AST10)** manifest format.

Required top-level keys:

| Key | Purpose |
|---|---|
| `skill.name`, `skill.version`, `skill.license`, `skill.author`, `skill.repository`, `skill.path` | Identity — must match SKILL.md |
| `integrity.hash_algorithm: sha256` | Always sha256 |
| `integrity.files` | Map of every file in the skill → its SHA-256 hash |
| `permissions.alwaysAllow` | Pre-approved tool permissions (usually `[]`) |
| `permissions.rationale` | One-line explanation |
| `execution_context` | `sandbox`, `network`, `filesystem`, `shell`, `risk_tier` |
| `dependencies` | npm/system packages the skill instructs the agent to invoke |
| `scanning.guardskills` | `SAFE` after a clean local scan |
| `scanning.expected_findings` | Documented false positives — see "Expected findings" below |

### 4. Wire the skill into the seven-place version-sync surface

[`bin/drift-check.mjs`](bin/drift-check.mjs) reconciles the same skill's identity across **seven places**. Every place must agree or `npm run check:drift` fails:

1. `skills/<name>/SKILL.md` — `metadata.version` in frontmatter
2. `skills-lock.json` — `skills.<name>.version` + `computedHash`
3. `README.md` — the skill table row (description + version cell)
4. `AGENTS.md` — the skill table row
5. `SECURITY.md` — the supported-versions table + the security manifest table
6. `.cursor-plugin/plugin.json` — the `skills[]` entry
7. `.security/<name>.yaml` — manifest version + every file's SHA-256 hash

`.claude-plugin/marketplace.json` description must also reference the skill by name (drift-check enforces this too).

Run `npm run check:drift` locally before pushing. The script prints actionable errors for each mismatch.

### 5. Compute hashes

Two hashes need updating whenever a skill's content changes:

- **Per-file SHA-256s** in `.security/<name>.yaml#integrity.files` — one line per file.
- **Folder-level computedHash** in `skills-lock.json#skills.<name>.computedHash` — sha256 of sorted `relPath + content` for the whole folder. The [repository checker](bin/hash-check.mjs) uses the version-1 format. A Skills CLI version-2 digest uses a different algorithm. Compare paths and file bytes across formats.

Run `shasum -a 256` on each changed file and update its manifest entry. Account for additions and deletions, then run `node bin/hash-check.mjs --write` and `npm run check:drift`.

### 6. Test the skill in a host

Skill behavior needs a forward test or runnable eval with explicit expectations. Installation and mechanical checks alone do not establish behavior quality. To exercise a skill in a fresh session:

```bash
# From the repository root, substitute your skill name and host.
repo=$PWD
project=$(mktemp -d)
(cd "$project" && npx skills@latest add "$repo" --skill agent-memory -a codex --copy -y)
```

Check the copied files against the source and open the target runtime in the temporary project and invoke a request that should match the skill's trigger phrasing. Keep prompt catalogs separate from observed run evidence. The repository also exercises portable helper scripts and extracted Eleventy/Nunjucks code examples against pinned fixtures.

---

## Updating an existing skill

1. Edit files under `skills/<name>/`.
2. During planning, analysis, and testing, keep the current version. At the merge decision, bump `metadata.version` in `skills/<name>/SKILL.md` (semver — patch for typos, minor for additive content, major for breaking changes to triggers or scope).
3. Regenerate hashes (see step 5 above).
4. When the merge-time bump is chosen, update the version in **all seven places** (drift-check will tell you which).
5. Add a CHANGELOG entry under `[Unreleased]` describing the change.
6. Run the full local check suite (next section) and open a PR.

**Semver monotonicity is enforced.** `npm run check:drift` compares the current SKILL.md version against the released baseline and fails if it went below it. The baseline is the merge base with the default branch (`origin/main`, or local `main`); on the default branch itself it is the latest `v*` tag, and only without either does it fall back to the previous commit (`HEAD^`). Lowering an unreleased draft bump on a branch therefore passes, as long as the version stays at or above the released one. The check skips when no baseline is reachable (for example a shallow clone) or the skill is new. A rollback of released content still needs a new version; a commit message cannot bypass this gate.

---

## Plugins and scripts

`plugins/<name>/` and `bin/` hold **executable code**, not documentation bundles. They do not have a `.security/<name>.yaml` manifest, do not appear in `skills-lock.json`, and are not part of the seven-place version-sync surface. They are reviewed as code and documented in-folder.

### Adding a plugin

```text
plugins/<your-plugin>/
├── README.md            # required — what it does, the data/flow, setup, and any access scopes
├── <entry files>        # the plugin's own runtime files (e.g. manifest.json, code.js, ui.html)
└── ...
```

Requirements:

1. **Folder name is kebab-case** and matches the plugin's stable id. The host-facing *display* name may differ and is set in the plugin's own manifest.
2. **A per-folder `README.md`** that explains: what the plugin does, the data flow / contract (document any JSON or message schema it consumes), setup steps, and every external access scope it requests (network domains, document/filesystem access) with the reason.
3. **No private or project-internal identifiers.** No customer names, internal collection/page names, internal hostnames, or org jargon hardcoded in source. Use generic, configurable names. This repo is public.
4. **No secrets.** No tokens, gist URLs tied to a private account, or credentials committed. User-supplied URLs/keys belong in plugin UI inputs, not source.
5. **Least-privilege access.** Declare the narrowest host/permission scope the plugin needs (e.g. an explicit `networkAccess.allowedDomains` allowlist rather than allow-all) and justify it in the README.
6. **License.** Include a folder-local `LICENSE` file and state `MIT - see [LICENSE](LICENSE) for Details.` in the plugin README.

Plugins are not delivered by `npx skills@latest add`; they are imported directly into their host per the plugin README.

### Changing scripts (`bin/`)

Use npm 12.0.2 (pinned in `package.json#packageManager`) with Node 22.23.1 or a compatible newer release. The private root project has no runtime dependencies. Use Python 3.10–3.15 with a matching PyYAML 6.0.5 wheel. CI uses Python 3.14. Install jq for Discord message-staging fixtures. Set up the isolated helper and rendering fixtures before running the suite.

```bash
npm ci --ignore-scripts --no-audit --no-fund
python3 -m venv /tmp/skills4sh-python
/tmp/skills4sh-python/bin/python -m pip --isolated install --require-hashes --only-binary=:all: -r skills/skill-architect/assets/scripts/requirements.txt
export SKILL_TEST_PYTHON=/tmp/skills4sh-python/bin/python
npm ci --prefix tests/fixtures/eleventy --ignore-scripts --no-audit --no-fund
npm ci --prefix tests/fixtures/buildawesome --ignore-scripts --no-audit --no-fund
npm ci --prefix tests/fixtures/visual --ignore-scripts --no-audit --no-fund
```

Isolation tests require `uv` 0.12.16+ on `PATH` (CI pins that version with `astral-sh/setup-uv`). On Windows, use the virtual environment's `Scripts/python.exe` and set `SKILL_TEST_PYTHON` in the calling shell. The three fixtures use separate lockfiles. PNG comparison tests run the bundled `compare.js` against real PNGs with pixelmatch 8.0.0. Stable tests cover Eleventy 3.2.0, Nunjucks 3.2.4, markdown-it 14.4.0 and the Tailwind 4.3.5 selector recipe. The Build Awesome fixture exercises specific v4 migration cases with emitted files. Verify site-specific migrations, watch behavior and deployment separately.

The weekly Upstream Drift workflow audits each fixture lockfile. Run `npm audit --prefix tests/fixtures/eleventy --package-lock-only --ignore-scripts` for the stable fixture and repeat for `buildawesome` and `visual`. Update copied stable manifests in the Eleventy evaluation catalog alongside the fixture and its lockfile. Track the compatible markdown-it release line in `.github/upstream-pins.json`.

`bin/` contains the repository checks (Node 22+, ESM). Changes here are tooling changes — keep them covered by `tests/`, run the full local check suite, and follow the supply-chain posture in [SECURITY.md](SECURITY.md).

---

## Local check suite

Run these before pushing. CI runs the same set. If a check cannot run, record the reason in the PR template; this applies to maintainer PRs too.

```bash
npm run check:skill-standard # objective Skill Authoring Standard gate
npm run check:pr-skill-audit # PR-body evidence packet check for skill/standard changes
npm run check:drift          # cross-file metadata + semver monotonicity
npm run check:guardskills    # security scan vs. .security/*.yaml expected findings
node bin/hash-check.mjs      # skills-lock.json hash verification
npm test                     # unit and integration tests
```

Run `npm run check:distribution` on the committed candidate. It checks a Git archive of HEAD. The [release runbook](docs/RELEASE_PROCESS.md) reserves `npm run check:release` for the signed tag after merge.

The pre-commit hook runs `bin/hash-check.mjs` automatically once wired:

```bash
bash bin/setup-hooks.sh
```

This setup is opt-in because it changes the clone's Git configuration.

---

## Expected security findings

When `guardskills@1.6.0 scan-local` flags something that is **definitively not a vulnerability** (e.g., a `grep` pattern in a documentation snippet, or an env-var read used as a teaching example), declare it as an expected finding in `.security/<name>.yaml#scanning.expected_findings`.

Schema per finding:

```yaml
- id: R005_SECRET_READ              # the guardskills rule id
  severity: high                    # low | medium | high | critical
  confidence: medium                # optional
  acknowledged: true                # REQUIRED if severity is high or critical
  file: references/build-pipeline.md
  reason: "False positive — security-hardening grep examples; no secret material."
```

### Severity floor (HIGH/CRITICAL require acknowledgement)

`bin/guardskills-check.mjs` enforces a **default-deny** policy on HIGH/CRITICAL findings:

- If the scan reports a HIGH or CRITICAL finding and no matching `expected_findings` entry exists → **fail**.
- If a matching entry exists but **lacks `acknowledged: true`** → **fail**.
- LOW/MEDIUM findings only need to match by `id` + `file`.

`acknowledged: true` is a deliberate review surface. A reviewer should ask: "why is this acknowledged HIGH?" The `reason:` field must answer it.

Never declare a real security issue as `acknowledged: true`. If the underlying issue is real, fix the code instead.

---

## Pull request expectations

1. Use the [PR template](.github/PULL_REQUEST_TEMPLATE.md) — the Skill authoring audit section and OWASP AST10 checklist are the bar for skill changes.
2. Required CI checks (configured in [.github/BRANCH_PROTECTION.md](.github/BRANCH_PROTECTION.md)) — all must pass:
   - `validate` (Node 22 + 24)
   - `guardskills` (each skill in the workflow matrix × Node 22 + 24)
   - `release-guards` (bin-tag-parity)
   - `codeql`
   - `dependency-review`
3. Branch must be up to date with `main` before merge.
4. **No commit attribution trailers.** No `Co-Authored-By`, no `Signed-off-by`, no `Generated-by` lines. The git `author` field is the complete record.

## Reporting vulnerabilities

Do not open a public issue for security problems. See [SECURITY.md](SECURITY.md) for the disclosure process — 48h acknowledgement, 7d fix for critical.

## License

By contributing, you agree your contribution is licensed under the [MIT License](LICENSE).
