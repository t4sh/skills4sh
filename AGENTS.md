# Agent Instructions

This is a mono-repo of agent skills. Each skill lives in `skills/<skill-name>/` with a `SKILL.md` file.

## First Steps

1. Read this file.
2. Read `.agent-memory/index.yaml` to discover project memory when `.agent-memory/` exists.
3. Load relevant memory files for the task before changing skill content, release metadata, gates, or repo conventions.

## When asked to install a skill

1. Confirm the host and project or global scope if unspecified. Use the [README destination table](README.md#install-and-try-it).
2. Inspect the destination. Preserve local changes and ask before replacing a directory or a symlink.
3. Use the Skills CLI in copy mode or copy the entire skill folder from a verified GitHub release. Include `SKILL.md`, `LICENSE`, `references/` and any `assets/`. Never symlink.
4. Verify the copy, report its location and explain how to reload the host.

## GitHub releases

Use the [release runbook](docs/RELEASE_PROCESS.md). Create a signed, annotated `vX.Y.Z` tag only after the matching collection version merges into `main`. Wait for tag verification before publishing the GitHub Release. The root npm project is private and supports development only.

## Draft skill work

Planning, analysis, and testing commits do not require version bumps. Defer bumps until the merge decision, then synchronize the final versions before merge. Keep content hashes and checks current throughout; follow the [authoring standard](docs/SKILL_AUTHORING_STANDARD.md#frontmatter).

## Skill authoring standard

When creating, reviewing, or improving skills in this repository, use
[`docs/SKILL_AUTHORING_STANDARD.md`](docs/SKILL_AUTHORING_STANDARD.md) as the canonical rubric and [`skills/skill-architect/`](skills/skill-architect/) as the in-house planning/review skill.

In summary:
- `skill-architect` is the operational planning/review skill for this repo's skill work.
- `Skill Development` supplies structural patterns that `skill-architect` bridges into the local rubric.
- `writing-skills` contributes validation discipline through `skill-architect` and the local standard.
- Anthropic/OpenAI `skill-creator` patterns inform evals and compatibility; they are inputs, not the repo's primary rubric.

## Available skills

| Skill | Path |
|-------|------|
| agent-memory | `skills/agent-memory/` |
| discord-harvest | `skills/discord-harvest/` |
| eleventy-nunjucks | `skills/eleventy-nunjucks/` |
| init-rulebook | `skills/init-rulebook/` |
| localhost-screenshots | `skills/localhost-screenshots/` |
| skill-architect | `skills/skill-architect/` |
