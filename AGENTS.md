# Global notes (this machine: /home/kim)

## Cross-project review tooling

The agentic-maintainer repo lives at `/home/kim/github-repos/agentic-maintainer/`. It is the source of truth for PR/issue review prompts and rules used by the `/review-pr` and `/triage-prs` skills.

Layout:
- `prompts/pr-review.md` — workflow steps for reviewing external PRs (verdict + scoring label)
- `prompts/label.md` — label rubric (`feature`/`bug`/`enhancement`/`refactor`) used by the production Cloudflare worker
- `rules/default.md` — review rules applied to all repos
- `rules/{repo}.md` — per-repo overrides (gittensor, gittensor-ui, gittensor-db, das-gittensor, gt-utils)
- `worker/` — Cloudflare worker that runs labeling in production
- `configs/` — subnet distribution configs

## Path mismatch caveat

The `/review-pr` shim at `~/.claude/commands/review-pr.md` hardcodes `/home/ander/github-repositories/...` (other machine). On this machine the same files are at `/home/kim/github-repos/...`. When the shim runs, it can't read its own context files — find them under `/home/kim/github-repos/agentic-maintainer/` instead. Worth fixing the shim with an env var or symlink, but until then, translate paths manually.

## Repo locations on this machine

All under `/home/kim/github-repos/`:
- `gittensor`, `gittensor-ui`, `gittensor-db`, `gittensor-docs-ui`, `das-gittensor`
- `agentic-maintainer`, `gt-utils`
- `allways-ui`, `allways-db`, `das-allways`, `das-github-mirror`
