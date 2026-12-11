# Pi agent config

Personal Pi configuration, cloned in place as `~/.pi/agent` (override with `PI_CODING_AGENT_DIR`).

## Convention: `~/.claude` is the source of truth

Skills, prompt commands and global instructions live once, in `~/.claude` (the claude-files repo). Pi points at them and never keeps copies:

| What | Where pi gets it |
|---|---|
| Skills | `settings.json` → `"skills": ["~/.claude/skills"]` |
| Prompt commands | `settings.json` → `"prompts": ["~/.claude/commands"]` |
| Global instructions | `AGENTS.md` → relative symlink `../../.claude/CLAUDE.md` |

This repo holds only what is specific to pi: `settings.json`, `models.json`, `extensions/`, `themes/`, and the few pi-only skills under `skills/`. **No absolute paths or usernames.** Use `~`, relative symlinks, or `getAgentDir()`, so a clone works for any user on any machine.

## Models

- **Chutes**: `extensions/chutes-models.ts` builds the provider from Chutes' live `/v1/models` (TEE models only). The list is cached in `chutes-models.cache.json` (gitignored) and refreshed in the background, so startup never waits on the network after the first run. Per-model tweaks go in `models.json` under `providers.chutes.modelOverrides`.
- **engy**: listed in `models.json`.
- **openai-codex**: built in; run `/login` once per machine.
- **Machine-local models** (ollama, llama.cpp): in a gitignored `local-models.json`, loaded by a gitignored `extensions/local-models.ts`. They exist only on the machine that runs them.
- Keys are read from `chutes.key` / `engy.key` in this dir (gitignored), so each machine needs them copied in.

## Extensions

- `chutes-models.ts`: live Chutes model list (above).
- `trust-own-repos.ts`: auto-trusts projects whose GitHub origin owner is me or a team org.
- `claude-bash-guard.ts`: applies the Claude Code bash guard hook (`~/.claude/hooks/block-raspi.sh`) to pi's bash tool.
- `herdr-agent-state.ts`, `omarchy-system-theme.ts`: Herdr status and the Omarchy light/dark theme.
- Package `npm:pi-tps-meter` (in `settings.json` `packages`): live tokens/s in the footer. Pi installs it on first start.

## Ignored

Auth and `*.key` files, sessions, model caches, trust state, logs, pi's managed install (`bin/`, `install/`), `*.bak-*` backups, Orca-generated `extensions/orca-*`, the Omarchy symlinks (`skills/omarchy*`, `extensions/omarchy`), and this machine's local-models files.
