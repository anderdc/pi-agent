# Pi agent config

Pi loads skills, prompts and global instructions from `~/.claude` (claude-files); this repo holds only pi-specific config.

## One-time setup on a machine

```sh
git clone <your-claude-config-repo> ~/.claude                 # first: pi points into it
mv ~/.pi/agent ~/.pi/agent.orig 2>/dev/null                   # keep auth.json/sessions from here if wanted
git clone https://github.com/anderdc/pi-agent.git ~/.pi/agent
ln -s ~/.claude/CLAUDE.md ~/.pi/agent/AGENTS.md
```

Per machine, never committed: API keys (`chutes.key`, `engy.key`, `chmod 600`) and `trusted-github-owners.txt` (one GitHub owner per line) in `~/.pi/agent/`.
