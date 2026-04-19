# `.ai-agents/` — Cross-IDE Agent Registry

Single source of truth for every custom AI agent / slash command used by this repo. Each agent lives as **one canonical Markdown file** here; per-IDE entry points are **symbolic links** that point to it, so an edit in this directory propagates to every IDE at once.

## Agents shipped

| Agent | Canonical file | Invocation |
|-------|----------------|------------|
| **tdd-jest** | [`tdd_jest.md`](./tdd_jest.md) | `/tdd_jest <us-file>` &nbsp;·&nbsp; `tdd_jest@<us-file>` |

## Symlink topology

```
.ai-agents/tdd_jest.md   ◄──────────────────┐
                                            │ symlinks
.claude/commands/tdd_jest.md       ─────────┤
.claude/agents/tdd-jest.md         ─────────┤
.github/prompts/tdd_jest.prompt.md ─────────┤
.cursor/commands/tdd_jest.md       ─────────┘
```

Supported IDEs / copilots out of the box:

| IDE / copilot | Entry point | How the user invokes it |
|---------------|-------------|--------------------------|
| Claude Code (slash command) | `.claude/commands/tdd_jest.md` | `/tdd_jest @docs/US-01.md` |
| Claude Code (sub-agent)     | `.claude/agents/tdd-jest.md` | via the `Task`/`Agent` tool |
| GitHub Copilot Chat (VS Code) | `.github/prompts/tdd_jest.prompt.md` | `/tdd_jest docs/US-01.md` in Chat |
| Cursor (custom command)     | `.cursor/commands/tdd_jest.md` | `/tdd_jest docs/US-01.md` |
| Antigravity / generic LLM   | copy the body of `tdd_jest.md` into the system prompt, then type `tdd_jest@docs/US-01.md` |

## Re-creating the symlinks

Git preserves symlinks on macOS and Linux by default (`core.symlinks=true`). On Windows or after a broken checkout, regenerate them with:

```sh
bash .ai-agents/install.sh
```

The script is idempotent — running it again is always safe.

## Adding a new agent

1. Create `.ai-agents/<agent-name>.md` with unified frontmatter (`name`, `description`, `argument-hint`, `allowed-tools`/`tools`, `model`, `mode: agent`).
2. Append four new lines to `install.sh`'s `LINKS` array (one per IDE).
3. Run `bash .ai-agents/install.sh`.
4. Document it in the table above.

## Why a single canonical file?

- **One edit, all IDEs updated** — no drift between Claude, Cursor, Copilot.
- **Reviewable** — diffs are against one file, not four near-identical copies.
- **Portable** — a new IDE just needs one more symlink.
- **Frontmatter is tolerant** — unknown keys are ignored by every supported copilot, so a union frontmatter works everywhere.
