# skills4sh

Practical skills for developers and their agents: preserve project understanding, turn designs into code, verify interfaces, and maintain reusable workflows.

Each skill is an [Agent Skills](https://agentskills.io/specification) folder. The core workflows are portable. Installation paths and host-specific capabilities are documented separately; each skill tells the agent when differences in tools, permissions, or instruction loading affect execution.

## Choose a skill

| Skill | What it helps you do | Version |
|-------|---------------------|---------|
| [agent-memory](skills/agent-memory/) | Share project decisions, rationale, conventions, and handoffs across developers and agents through Git | 3.2.0 |
| [discord-harvest](skills/discord-harvest/) | Archive Discord images and attachments, and catalog shared links, using authorized bot access or supplied exports | 4.0.1 |
| [eleventy-nunjucks](skills/eleventy-nunjucks/) | Build, debug, and review Eleventy sites and Nunjucks templates, with a separate Build Awesome prerelease migration guide | 1.3.3 |
| [init-rulebook](skills/init-rulebook/) ⭐ | Keep one personal rulebook that every agent loads: only the rules that apply, reloaded after compaction, with action gates read just in time | 3.0.1 |
| [localhost-screenshots](skills/localhost-screenshots/) | Capture responsive screenshots and compare interface changes on a local development server | 4.1.1 |
| [skill-architect](skills/skill-architect/) | Create, review, and improve skills with clear triggers, reusable procedures, and meaningful verification | 2.1.2 |

## Start here: init-rulebook

**Write your rules once. Every agent loads the ones that apply, every session.**

Agent setups tend to grow by accretion: a `CLAUDE.md` here, a Cursor rule there, and "never push without asking" pasted into each. `init-rulebook` replaces that with one personal rulebook, a plain `AGENTS.md` index with optional rule files, kept wherever you like. Each host gets a short startup pointer; the skill does the loading.

| What you get | How it works |
|---|---|
| **One rulebook for every agent** | Claude Code, Codex, Cursor, and other Agent Skills hosts point at the same index. Changing tools doesn't mean rewriting your preferences. |
| **Only the rules that apply** | Rules are always on, task-conditional, or action-gated, using headings you choose. A documentation task loads your documentation rules; production rules stay unread until production work starts. |
| **Rules that arrive when they matter** | Action-gated rules, such as commit or release policy, are read immediately before that action, not at session start where they would be long out of view. |
| **Still in force after compaction** | When the context is summarized, the skill reloads from disk and treats remembered rule text as stale, so long sessions keep following your current rules. |
| **Drift is reported** | `status` lists missing, orphaned, duplicated, and unreadable rule files instead of skipping them. |
| **Visible loads and user-managed setup** | Every load reports the selected rulebook and rules. `load` and `status` never write. Setup prepares pointers and links for you to apply, and update reviews compare local files before you use your installer. |

An index can be this small:

```markdown
# AGENTS.md
## Always on
- [Core](rules/00-core.md)
## Activate when code is involved
- [Code posture](rules/20-code.md)
## Action-gated: immediately before a commit
- [Commit rules](rules/02-commits.md)
```

> Try: “Set up my personal agent rulebook.” Then, in a fresh session: “init-rulebook: status.”

Stable since 1.0.0: changes to its triggers or scope require a major version. Its scenario catalog covers all six modes, compaction, action gates, and inventory failures. See [Manage your own agent rules](#manage-your-own-agent-rules) for every mode.

## More places to start

### agent-memory — a shared brain for your codebase and team

**The repo is the room. Git carries the context.**

Preserve decisions, rationale, conventions, and handoffs as reviewable Markdown alongside the code. Commit and share that context so another developer—and their agent—can pick up the reasoning behind the work. It helps a solo developer resume a project, a team onboard a colleague, or collaborators continue across different agent tools.

Memory belongs to the project. Branches can carry exploratory thinking; review and merge establish what the team accepts. For work spanning repositories, record relevant context in each project and reference shared decisions deliberately. The skill does not automatically synchronize memory between repositories or provide per-person access controls.

> Try: “Save why we chose this approach in project memory so the next developer and their agent can continue from here.”

For unfinished work, save a short workstream card in `.agent-memory/context/`. Each task keeps its own file across agent changes and branch renames. Existing notes still work. Cards and index checks need only file access. A briefing covers the current checkout by default. Ask explicitly to compare other accessible branches or worktrees.

> “Save where we left off on search ranking, including the failed test and what needs approval.” In a new session, ask “Where did we leave off on search ranking?”

For a mid-task switch, ask “Give Claude a handoff for this checkout.” The reply identifies the working files, the last check and its result, and the next action. Ask to save it if the project needs a lasting record.

### skill-architect — make skills easier to find, follow, and verify

Turn a useful working method into a reusable skill, or audit an existing one for vague triggers, confusing steps, stale guidance, and missing checks. It helps keep the entry point concise, move detail into references, and distinguish mechanical validation from behavior that needs an actual trial.

> Try: “Review this skill: would an agent know when to load it, what to do, and how to verify completion?”

### localhost-screenshots — see what changed

Give interface work visible evidence. Capture a local page at requested viewport sizes, compare before and after, and investigate responsive layout problems. Use a connected Chrome workflow for quick inspection or Playwright for repeatable capture sets and visual comparisons.

> Try: “Capture this local page at desktop and mobile sizes, then compare it with the screenshots from before the layout change.”

## Install and try it

These are plain [Agent Skills](https://agentskills.io/specification): folders with a `SKILL.md` entry point plus optional references and assets. Choose one skill from the table, install it, and ask your agent to use it on a relevant task.

```bash
npx skills@latest add t4sh/skills4sh --skill agent-memory --copy
```

Replace `agent-memory` with any skill name above. Select the target agents. The `--copy` flag keeps each installation independent of the source folder. To browse the collection without installing, run this command.

```bash
npx skills@latest add t4sh/skills4sh --list
```

For a global install targeting Codex:

```bash
npx skills@latest add t4sh/skills4sh --skill agent-memory -g -a codex --copy
```

To install from a branch, replace `<branch>` with its name. The skills CLI records the branch as `ref` in its lock entry.

```bash
npx skills@latest add 't4sh/skills4sh#<branch>' --skill agent-memory -g -a codex --copy
```

Use `#ref` for branch names that contain `/`, such as `fix/my-change`. In a GitHub `/tree/` URL, the CLI reads the segments after the first branch segment as a path. Reinstall from `t4sh/skills4sh` without a ref to return to the default branch.

Replace `codex` with a supported target such as `claude-code`, `cursor`, `grok`, `openclaw`, or `github-copilot`. The [skills CLI supported-agents catalog](https://github.com/vercel-labs/skills/blob/main/docs/agents.md) lists current `--agent` values and paths. Reload or restart as required by the host.

| Runtime | `--agent` | Project root | Global root |
|---|---|---|---|
| Claude Code | `claude-code` | `.claude/skills/` | `~/.claude/skills/` |
| Codex | `codex` | `.agents/skills/` | `~/.agents/skills/` |
| Cursor | `cursor` | `.agents/skills/` | `~/.cursor/skills/` |
| GitHub Copilot | `github-copilot` | `.agents/skills/` | `~/.copilot/skills/` |
| Grok | `grok` | `.grok/skills/` | `~/.grok/skills/` |
| OpenClaw | `openclaw` | `skills/` | `~/.openclaw/skills/` |
| Generic / shared | `universal` | `.agents/skills/` | `~/.config/agents/skills/` |

Codex scans project `.agents/skills/` from the working directory up to the repository root and user `~/.agents/skills/`, and reads each skill's optional `agents/openai.yaml` for its `/skills` display name, short description, and default prompt (checked 2026-10-20 against the [Codex skills guide](https://learn.chatgpt.com/docs/build-skills)).

Pointer files (`AGENTS.md`, `CLAUDE.md`, Cursor rules, and similar) are documented per skill when a workflow writes them — see `agent-memory` [agent-pointers.md](skills/agent-memory/references/agent-pointers.md). They do not change the skill's commands.

### Skill scope is different from memory scope

| Item | Where it belongs |
|------|------------------|
| **Project skill installation** | In the current project, available to agents configured to read it; share through Git when appropriate |
| **Global skill installation** (`-g`) | In your user directory, reusable across projects |
| **Project memory** | In that project's `.agent-memory/`, shared only when deliberately committed and distributed |
| **Agent-native memory** | In the agent's own managed store, separate from this skill's project memory |

**Installing `agent-memory` globally makes the workflow reusable. It does not create one global memory shared across all your projects.**

Installing a skill also does not provision its dependencies. Screenshot workflows need a running local site and browser tooling. Check each skill's compatibility notes for macOS, Windows, Linux, and runtime requirements.

### Try the other workflows

| Skill | Example request |
|-------|-----------------|
| init-rulebook | “Set up my personal agent rulebook.” |
| discord-harvest | “Archive the images and attachments from this Discord export.” |
| eleventy-nunjucks | “Help me debug the layout chain in this Eleventy site.” |

### Manage your own agent rules

Every `init-rulebook` mode, as introduced in [Start here](#start-here-init-rulebook). Start with one `~/.agents/AGENTS.md` and split it into linked rule files when conditional loading would save work.

| Request | Result |
|---|---|
| `init-rulebook: setup` | Adopt your existing rulebook or create the default `~/.agents/AGENTS.md`, then get the pointer to add to your host's startup instructions |
| `init-rulebook: setup in /path/to/my-rules` | Use a custom folder; choose personal or project scope for the pointer |
| `init-rulebook: load` | Read the selected index and all rules applicable to the current task |
| `init-rulebook: fine-tune` | Improve rule wording, grouping, and loading triggers |
| `init-rulebook: link-dot-files` | Inspect an existing dotfiles rulebook and prepare or verify its link and startup pointer |
| `init-rulebook: update` | Review the installed skill and a locally supplied update before you update it using your installer |
| `init-rulebook: update rules` | Review the separately managed rulebook's update state |
| `init-rulebook: update pointer` | Prepare or verify a replacement startup pointer |
| `init-rulebook: status` | Check the pointer and inventory, and read the rules that would load, without changing anything |

These are requests to your agent, not shell commands. Your rules stay outside the installed skill, so updating it from `t4sh/skills4sh` preserves your setup. Existing `~/.agents` symlinks and startup bridges can remain in place. The public [t4sh/dotfiles rule set](https://github.com/t4sh/dotfiles/tree/main/agents) is an optional example; adopting it keeps `~/.agents` as the tree and leaves its `~/.agents/rules/*.md` inventory sentence unchanged.

**Host compatibility:** `~/.agents/AGENTS.md` is this skill's default shared rulebook location. Codex reads global instructions from its home directory (normally `~/.codex/AGENTS.md`, subject to overrides); setup puts the pointer in the effective instruction file. Codex also discovers user skills in `~/.agents/skills/`. The skill uses the portable `SKILL.md` format; each host's startup discovery still needs configuration. See the official [AGENTS.md guide](https://learn.chatgpt.com/docs/agent-configuration/agents-md) and [skills guide](https://learn.chatgpt.com/docs/build-skills).

<details>
<summary>Update, install the collection, or uninstall</summary>

Update an installed skill from upstream. Preserve any local customizations before updating or reinstalling:

```bash
npx skills@latest update agent-memory
```

To install every skill, run this command and select the target agents.

```bash
npx skills@latest add t4sh/skills4sh --skill '*' --copy
```

Remove a selected skill:

```bash
npx skills@latest remove agent-memory
```

Add `-g` to remove from global scope. Broad removal commands can remove skills from other repositories too; select the skill you intend to remove.

</details>

### Manual installation from a release

1. Choose a version on [GitHub Releases](https://github.com/t4sh/skills4sh/releases). For a fixed source, verify the signed tag and use its source archive. See [release integrity](SECURITY.md#release-integrity-chain-consumer-verifiable).
2. Extract into a fresh folder. Copy the entire `skills/<skill-name>/` directory into the project or global root in the table above. For example, copy `skills/agent-memory/` to `.agents/skills/agent-memory/` for a Codex project. Include `LICENSE`, `references/` and `assets/` when present.
3. If a destination exists, compare it first and preserve local edits. Verify that the copied files match the release, then reload the host. To remove a manual copy, remove only that skill's folder after saving any changes.

The `skills4sh` npm package and its custom installer are retired. Existing copies keep working. For updates, use the [Skills CLI](https://github.com/vercel-labs/skills) above or replace your manual copy from a verified release. A default-branch installation follows current development and can differ from the latest release.

## Structure and verification

```text
skills/<skill-name>/
├── SKILL.md          # Metadata, triggers, and operating instructions
├── LICENSE
├── references/       # Optional supporting documentation
└── assets/           # Optional icons, fixtures, or helper scripts
```

Repository checks validate skill metadata, reference links, version consistency, and file hashes. Security scans use pinned [guardskills](https://www.npmjs.com/package/guardskills) `1.6.0`, with documented expected findings. These checks cover specific properties; behavioral fixtures and review provide additional evidence, and an eval scenario alone is not a recorded passing result.

See [SECURITY.md](SECURITY.md) for scan details, expected findings, and vulnerability reporting; [`.security/`](.security/) contains per-skill integrity manifests. The [skill authoring standard](docs/SKILL_AUTHORING_STANDARD.md) describes the review and verification requirements.

Skill files do not execute themselves. Agents may follow their instructions and run optional helpers when the task and permissions allow.

> **Stability:** `agent-memory`, `discord-harvest`, `eleventy-nunjucks`, `init-rulebook`, `localhost-screenshots`, and `skill-architect` reserve breaking changes for major versions.

## License

MIT — see [LICENSE](LICENSE).
