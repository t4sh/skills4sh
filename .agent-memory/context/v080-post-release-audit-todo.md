---
id: context/v080-post-release-audit-todo
type: context
title: "Pending repository work and deferred decisions after the 0.8.0 audit"
description: >-
  Open defects, verification gaps, maintenance work and deferred decisions for skills4sh,
  with closure criteria, source records and the disposition of older notes.
tags: [todo, audit, skills, verification, release, governance]
source: codex
created: 2026-11-21
updated: 2026-12-15
status: active
expires: 2026-12-21
---

The 2026-11-21 audit checked the published `v0.8.0` package against `main` after PR #63. All 78 skill files matched, all six installer hashes verified, and 542 tests passed with zero skips. The fixtures below exposed gaps in that coverage.

Mark an item complete here when its fix, verification result or maintainer decision has a durable reference. The review date applies to the inventory. Items with a release milestone can remain open beyond it.

## Workflows that can report success after failure

- [x] **P1 · Screenshot comparison in CI.** Directory errors exit 2. The CI example requires a fresh, complete report before warning on visual differences. [Review and tests](https://github.com/t4sh/skills4sh/pull/68)
- [x] **P2 · Host-browser HTTP errors.** Verified the page-specific heading fallback on a normal page, an unexpected 404 and a requested 404. HTTP status was checked separately. The host tool did not expose the response status. [Review and tests](https://github.com/t4sh/skills4sh/pull/68)
- [x] **P2 · Discord staging input.** The helper fails on an inaccessible staging list. Tests exercise missing, unreadable and valid input. [Review and tests](https://github.com/t4sh/skills4sh/pull/68)

## Other findings from the 0.8.0 audit

- [x] **Upstream drift tracking.** Strict checks distinguish incomplete verification from recovery. A 503 cannot close the issue. [Outage and recovery tests](../../tests/upstream-check.test.mjs) · [Workflow](../../.github/workflows/upstream-drift.yml)
- [x] **npm signature runbook.** Superseded. The 0.8.0 signature probe required an installed dependency tree. The [GitHub runbook](../../docs/RELEASE_PROCESS.md) now verifies the signed tag and source archives.
- [x] **Eleventy deployment guidance.** Header checks now cover the current host with nginx as an optional example. [Review and tests](https://github.com/t4sh/skills4sh/pull/68)
- [x] **Memory calendar dates.** The date validator preserves years before 0100 and rejects impossible dates. [Review and tests](https://github.com/t4sh/skills4sh/pull/68)
- [x] **Release handoff evidence.** The [corrected handoff](../sessions/20261121-skills-review-v080-release.md#open-threads) distinguishes feature-branch fixtures, startup controls and published-package checks. The exact fixture revision was not recorded.

## Release tooling and repository settings

- [x] **Registry visibility after publishing.** Superseded. The 0.8.0 [registry timeout](../sessions/20261121-skills-review-v080-release.md#open-threads) concerned the retired npm verifier.
- [x] **CI and publish Python.** [Validation](../../.github/workflows/validate.yml) pins Python 3.14. The [helper requirements](../../skills/skill-architect/assets/scripts/requirements.txt) now include PyYAML 6.0.5 wheels tested with Python 3.14 and 3.15. The npm workflow was retired.
- [x] **Repo-settings drift check.** Required by the [protection snapshot](../../.github/branch-protection.expected.json) after successful PR runs including [#70](https://github.com/t4sh/skills4sh/pull/70). The [guide](../../.github/REPO_SETTINGS.md) describes the GraphQL query.
- [x] **Required GuardSkills coverage.** Require all six skills on both Node versions. [Matrix](../../.github/workflows/guardskills.yml) · [Protection contract](../../.github/BRANCH_PROTECTION.md)

## Verification gaps

- [ ] **Screenshot redirect guard.** Exercise the current guard with trusted HTTPS and a real Portless route, and on Linux and Windows. Older real Portless HTTP captures passed. Portless 0.15.6 returned a 404 for a trailing-dot Host, so verify the case on the supported version before claiming compatibility. The live host-tool acceptance check is in the P2 HTTP-error item above. [Earlier Portless run](https://github.com/t4sh/skills4sh/pull/49) · [Release handoff](../sessions/20261121-skills-review-v080-release.md#open-threads)
- [ ] **Visual comparison measurements.** Measure unchanged and deliberately changed pages across machines and on more than one page. The per-pixel sensitivity was calibrated on one macOS fixture. A separate fixture detected a changed heading. Use the results for the pixel-allowance decision below. [Measurements and defaults](../../skills/localhost-screenshots/references/visual-regression.md)
- [ ] **Six skill eval catalogs.** [PR #68](https://github.com/t4sh/skills4sh/pull/68) records 17 case comparisons including partial results. Map remaining scenarios to evidence before claiming full coverage. One fresh agent exercised each repo skill on the review branch, and six earlier `init-rulebook` scenarios ran at its 1.0 promotion. Codex project-relative startup and a particular Cursor startup/compaction setup have native evidence. Record host-specific results before extending those claims to other hosts or compaction paths. [October handoff](../sessions/20261021-v070-release.md#open-threads) · [Cursor run](https://github.com/t4sh/skills4sh/pull/49) · [November review](https://github.com/t4sh/skills4sh/pull/62)
- [ ] **Live Discord bot workflow.** Record an end-to-end run against Discord using an authorized bot and channel. Existing evidence covers local imports, fixtures, curl against a controlled service, and interruption handling. [October verification scope](https://github.com/t4sh/skills4sh/pull/55) · [November tests](https://github.com/t4sh/skills4sh/pull/62)

## Maintainer decisions and deferred milestones

- [ ] **Cross-machine pixel allowance.** After reviewing the measurements above, retain or relax the default of zero differing pixels. Record the allowed count separately from the per-pixel sensitivity. [Decision record](../decisions/skills-review-2026-11.md#left-for-the-maintainer)
- [ ] **Discord User-Agent.** Retain or change the default bot identity and record the rationale. An override already exists through `DISCORD_USER_AGENT`. [Decision record](../decisions/skills-review-2026-11.md#left-for-the-maintainer)
- [ ] **Compaction-reload hook.** Decide whether to keep the optional `init-rulebook` recipe that edits host settings on request. [Decision record](../decisions/skills-review-2026-11.md#left-for-the-maintainer)
- [ ] **Eleventy skill 2.0 / Build Awesome v4 GA.** Split or remove the opt-in nginx, Tailwind and soft-navigation profile at this milestone. [November decision](../decisions/skills-review-2026-11.md)
- [x] **Installer v1.0.** Superseded. The entire installer, including both force flags, was retired. See the [migration instructions](../../README.md#install-and-try-it).
- [ ] **Repository v1.0+ governance.** Revisit separate release-signing keys and multi-key approval if maintainer governance grows. The current policy accepts single-maintainer risk. [Security policy](../../SECURITY.md)

## Smaller maintenance items

- [ ] **Markdown heading fragments.** Linked headings currently avoid backticks because the drift checker and GitHub generate different fragments for inline code. If lifting that restriction, align the slugger and add fixtures for those links. [Checker](../../bin/drift-check.mjs) · [Release handoff](../sessions/20261121-skills-review-v080-release.md#open-threads)
- [x] **Installer post-mortem reference.** Superseded. The obsolete comment about the v0.3.1 invocation bug was in the [retired installer](https://github.com/t4sh/skills4sh/blob/v0.8.0/bin/install.mjs).
- [x] **Historical architect decision.** The [decision record](../decisions/skill-architect-central-rubric.md) now cites the shipped 1.0 promotion.
- [ ] **Historical changelog coverage (optional).** Comparing tags with the changelog turned up missing comparison definitions for v0.5.2 and v0.5.4, and missing release headings for those two, v0.4.8 and v0.4.10. The previously stale Unreleased comparison has been corrected. [Changelog](../../CHANGELOG.md) · [October PR](https://github.com/t4sh/skills4sh/pull/55) · [Release history](https://github.com/t4sh/skills4sh/releases)

## Accepted limitations and recurring checks

- **Discord forced termination.** Normal return and handled signals clean up the mode-0600 credential file. SIGKILL can leave it behind. The release handoff records this risk without a planned redesign. [Release handoff](../sessions/20261121-skills-review-v080-release.md#open-threads)
- **Manual upstream links.** Verify the three skipped Discord Help Center links when relying on them. Automated requests received HTTP 403. [Exception list](../../.github/upstream-pins.json)
- **Dependabot workflow PRs.** [PR #70](https://github.com/t4sh/skills4sh/pull/70) supersedes the release workaround. Only [verified pin changes](../../.github/scripts/dependabot-pins.mjs) by Dependabot can bypass the PR body audit. All other changes follow the regular review flow.

## Closed items from earlier notes

- The project-relative native Codex startup check passed with a negative control. See the corrected November release handoff.
- The v0.4.13 architect and description follow-ups, v0.4.14 review fixes, v0.5.x release checklists, v0.6.0 architect promotion and v0.7.x refresh holds have release or closure records. The changelog date in the published 0.7.0 tarball is historical. [June closeout](../sessions/20260619-pr26-release-cleanup.md) · [Archived plan](next-package-release.md) · [October handoff](../sessions/20261021-v070-release.md) · [Releases](https://github.com/t4sh/skills4sh/releases)
- Both Figma skills and their plugin were retired. Version 0.8.0 shipped the patched undici dependency. A Paper successor would require a new proposal. [Retirement decision](../decisions/retire-figma-skills.md) · [Operations note](../sessions/20261120-figma-retirement-undici-fix.md)
- Auto-delete for merged branches is enabled. Gitleaks and branch-protection drift are required. The proposed quality gate was conditional on a workflow that PR #11 did not add. Ubuntu CI now runs the Eleventy shell audit fixtures previously checked locally with BSD grep and ugrep. [PR #11](https://github.com/t4sh/skills4sh/pull/11) · [Protection snapshot](../../.github/branch-protection.expected.json) · [Shell fixtures](../../tests/eleventy-snippets.test.mjs) · [Validation workflow](../../.github/workflows/validate.yml)

## Historical inventory from November 21, 2026

The 2026-11-21 reconciliation covered public main through PR #63, the PR #64 branch, tracked project memory, 224 reachable commits, 64 PRs and their review records, and 37 GitHub releases. GitHub showed zero issues, zero open milestones, one open PR (#64) and zero open Dependabot, code-scanning or secret-scanning alerts. Discussions were disabled. Board-only draft items remain unverified because the inspection lacked GitHub Projects read access. [Issues](https://github.com/t4sh/skills4sh/issues) · [PR #64](https://github.com/t4sh/skills4sh/pull/64) · [Releases](https://github.com/t4sh/skills4sh/releases)
