# Pi agent config

Personal Pi configuration for `~/.pi/agent`.

Tracked: global instructions, settings, models, extensions, local skills, and the `prompts` symlink to `~/.claude/commands`.

Ignored: auth tokens and `*.key` files, sessions, generated model caches, trust state, package installs, logs, pi's managed install (`bin/`, `install/`), `*.bak-*` backups, Orca-generated `extensions/orca-*`, and the Omarchy symlinks (`skills/omarchy*`, `extensions/omarchy`) that Omarchy creates on its own machines.

Useful paths:
- Pi config dir: `~/.pi/agent` (override with `PI_CODING_AGENT_DIR`)
- Skills: `~/.pi/agent/skills`, plus `~/.claude/skills` via `settings.json`
- Prompt commands: `~/.pi/agent/prompts -> ~/.claude/commands`
