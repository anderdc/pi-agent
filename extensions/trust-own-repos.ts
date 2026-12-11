/**
 * Auto-trusts projects whose git `origin` is on GitHub under an owner listed in
 * trusted-github-owners.txt in the agent dir (one owner per line, gitignored, so
 * the list stays local to each machine). No file means no auto-trust.
 * Anything else falls through to pi's normal trust prompt.
 *
 * Adapted from mitsuhiko/agent-stuff extensions/trust-github-repos.ts.
 */

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { type ExtensionAPI, getAgentDir } from "@earendil-works/pi-coding-agent";

function trustedOwners(): Set<string> {
	const path = join(getAgentDir(), "trusted-github-owners.txt");
	if (!existsSync(path)) return new Set();
	return new Set(
		readFileSync(path, "utf-8")
			.split("\n")
			.map((l) => l.replace(/#.*/, "").trim().toLowerCase())
			.filter(Boolean),
	);
}

function originOwner(cwd: string): string | undefined {
	try {
		const url = execFileSync("git", ["-C", cwd, "remote", "get-url", "origin"], {
			encoding: "utf-8",
			stdio: ["ignore", "pipe", "ignore"],
			timeout: 2000,
		}).trim();
		// git@github.com:owner/repo(.git)  or  https://github.com/owner/repo(.git)
		return url.match(/github\.com[:/]([^/]+)\//i)?.[1]?.toLowerCase();
	} catch {
		return undefined; // not a git repo, or no origin
	}
}

export default function (pi: ExtensionAPI) {
	pi.on("project_trust", async (event) => {
		const owner = originOwner(event.cwd);
		if (owner && trustedOwners().has(owner)) return { trusted: "yes", remember: true };
		return { trusted: "undecided" };
	});
}
