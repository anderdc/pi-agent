/**
 * Auto-trusts projects whose git `origin` is on GitHub under an owner listed
 * below, so a fresh machine doesn't ask about every one of my or my team's repos.
 * Anything else falls through to pi's normal trust prompt.
 *
 * Adapted from mitsuhiko/agent-stuff extensions/trust-github-repos.ts.
 */

import { execFileSync } from "node:child_process";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

// Me, then team orgs. Lowercase.
const TRUSTED_OWNERS = new Set(["anderdc", "entrius", "e35venturalabs"]);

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
		if (owner && TRUSTED_OWNERS.has(owner)) return { trusted: "yes", remember: true };
		return { trusted: "undecided" };
	});
}
